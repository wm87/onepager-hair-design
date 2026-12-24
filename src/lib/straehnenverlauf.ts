/** Verlauf der Haarsträhne: eine Kurve durch den Platz, den Text und Farbauswahl frei lassen. */

export type Punkt = readonly [x: number, y: number];

export interface Rechteck {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface Straehnenlage {
  punkte: readonly Punkt[];
  /** Halbe Breite der Strähne an ihrer dicksten Stelle. */
  breite: number;
}

/** Punkte in Anteilen der Fläche, vom Ansatz oben rechts bis zur Spitze unten links. */
const QUER: readonly Punkt[] = [
  [1.08, -0.14],
  [0.93, 0.08],
  [0.8, 0.33],
  [0.66, 0.48],
  [0.52, 0.59],
  [0.37, 0.77],
  [0.2, 0.96],
  [0, 1.12],
];

/** Hier zählt die Höhe innerhalb des freien Platzes: 0 ist dessen Oberkante, 1 die Unterkante. */
const HOCH: readonly Punkt[] = [
  [1.2, -0.32],
  [1.02, -0.02],
  [0.85, 0.27],
  [0.66, 0.44],
  [0.46, 0.53],
  [0.26, 0.62],
  [0.06, 0.74],
  [-0.2, 0.82],
];

/** Ist neben dem Text viel Platz, kommt sie von ganz oben. 1 ist die Oberkante der Auswahl. */
const STEIL: readonly Punkt[] = [
  [1.06, -0.16],
  [0.96, 0.05],
  [0.85, 0.24],
  [0.72, 0.41],
  [0.57, 0.55],
  [0.4, 0.68],
  [0.22, 0.79],
  [0.03, 0.88],
];

/** Anzahl der Stützpunkte; der Shader rechnet mit derselben Zahl. */
export const PUNKTE = QUER.length;

/** Um diese Stelle wird die Kurve steiler gestellt und verschoben. */
const MITTE = 0.6;
const NEIGUNGEN = [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1];
/** So viel der vollen Breite muss frei sein. Darüber streifen nur einzelne Haare den Text. */
const GENUG = 0.87;
/** Einzelne Haare stehen ab. So viel mehr Platz als ihre Breite braucht die Strähne deshalb. */
const LUFT = { quer: 1.05, hoch: 1.22 };
/** So weit rückt die Strähne zwischen Text und Auswahl nach unten, wenn sie oben anstößt. */
const TIEFER = [0, 0.02, 0.04, 0.06, 0.08];
const TIEFER_STEIL = [0, 0.02, 0.04, 0.06, -0.02, -0.04, -0.06];
const VERSCHIEBUNGEN = [0, -0.03, 0.03, -0.06, 0.06, -0.09, 0.09, -0.12, -0.15, -0.18];

/** Halbe Breite an der Stelle `t` (0 bis 1) im Verhältnis zu `breite`, wie im Shader. */
const halbeBreite = (t: number) => {
  const drehung = t * 5.2 + 0.35;
  const profil = (0.42 + 0.58 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.1))) * (1 - 0.18 * t);
  return (0.8 * Math.abs(Math.cos(drehung)) + 0.58 * Math.abs(Math.sin(drehung)) + 0.05) * profil;
};

const abstand = ([x, y]: Punkt, { left, top, right, bottom }: Rechteck) =>
  Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom));

/** Größte Breite, mit der eine Strähne entlang `punkte` keines der `hindernisse` berührt. */
export function freieBreite(punkte: readonly Punkt[], hindernisse: readonly Rechteck[]): number {
  let frei = Infinity;
  const letzter = punkte.length - 1;
  for (let schritt = 0; schritt <= letzter * 8; schritt++) {
    const index = Math.min(Math.floor(schritt / 8), letzter - 1);
    const [a, b] = [punkte[index], punkte[index + 1]];
    if (!a || !b) continue;
    const u = schritt / 8 - index;
    const stelle: Punkt = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const naechstes = Math.min(...hindernisse.map((hindernis) => abstand(stelle, hindernis)));
    frei = Math.min(frei, naechstes / halbeBreite(schritt / 8 / letzter));
  }
  return frei;
}

/**
 * Legt die Strähne in eine Fläche von `breite` × `hoehe`.
 * Stehen Text und Auswahl untereinander, liegt sie dazwischen. Sonst zieht sie schräg durchs Bild
 * und wird in flachen Fenstern so viel steiler und schmaler, dass beides frei bleibt.
 */
export function legeStraehne(
  { breite, hoehe }: { breite: number; hoehe: number },
  { text, auswahl }: { text: readonly Rechteck[]; auswahl: Rechteck },
): Straehnenlage {
  const hindernisse = [...text, auswahl];
  const start = Math.max(...text.map(({ bottom }) => bottom));
  const untereinander = text.some(({ left }) => Math.abs(left - auswahl.left) < 1);
  if (untereinander || breite < hoehe * 0.95) {
    const platz = auswahl.top - start;
    const textrand = Math.max(...text.map(({ right }) => right));
    const steil = textrand < breite * 0.55 && auswahl.top > breite * 0.7;
    const [kurve, verschiebungen, oben, laenge, wunsch] = steil
      ? [STEIL, TIEFER_STEIL, 0, auswahl.top, breite * 0.21]
      : [HOCH, TIEFER, start, platz, Math.min(breite * 0.26, platz * 0.4, 170)];
    const lagen = verschiebungen.map((tiefer): Straehnenlage => {
      const punkte = kurve.map(([x, y]): Punkt => [x * breite, oben + (y + tiefer) * laenge]);
      return { punkte, breite: Math.min(wunsch, freieBreite(punkte, hindernisse) / LUFT.hoch) };
    });
    return lagen.reduce((beste, lage) => (lage.breite > beste.breite ? lage : beste));
  }

  const wunsch = Math.min(hoehe * 0.2, breite * 0.12);
  const kurve = (neigung: number, verschiebung: number) =>
    QUER.map(([x, y]): Punkt => [
      (MITTE + verschiebung + (x - MITTE) * neigung) * breite,
      y * hoehe,
    ]);
  const gewohnt = kurve(1, 0);
  if (freieBreite(gewohnt, hindernisse) >= wunsch * GENUG) {
    return { punkte: gewohnt, breite: wunsch };
  }

  let beste: Straehnenlage = { punkte: gewohnt, breite: 0 };
  let besteNote = -Infinity;
  for (const neigung of NEIGUNGEN) {
    for (const verschiebung of VERSCHIEBUNGEN) {
      const punkte = kurve(neigung, verschiebung);
      const moeglich = Math.min(wunsch, freieBreite(punkte, hindernisse) / LUFT.quer);
      // Eine volle Strähne zählt am meisten, danach die Nähe zum gewohnten Verlauf.
      const note = moeglich / wunsch - 0.35 * (1 - neigung) - Math.abs(verschiebung);
      if (note > besteNote) {
        besteNote = note;
        beste = { punkte, breite: moeglich };
      }
    }
  }
  return beste;
}
