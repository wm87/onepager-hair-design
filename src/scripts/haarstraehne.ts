import type { Form } from "@/lib/look";
import { legeStraehne, PUNKTE, type Rechteck } from "@/lib/straehnenverlauf";
import {
  alsFarbwerte,
  ANTEILE,
  erstelleHaarzeichner,
  scrollruhe,
  type Farbton,
  type Schnittrest,
} from "@/scripts/haarzeichner";

/**
 * Die große Strähne im Atelier: Man kann sie kämmen, färben, formen und schneiden. Es bewegen sich
 * nur die wenigen Kurvenpunkte an Federn, und gezeichnet wird nur, solange sich etwas bewegt.
 */
export interface Haarstraehne {
  /** Färbt die Strähne vom Ansatz zu den Spitzen um. */
  faerbe(ton: Farbton): void;
  /** Legt dieselben Haare fließend in eine andere Form. */
  forme(form: Form): void;
  /** Schneidet auf den Anteil `laenge` (0 bis 1); das Ende fällt zu Boden. */
  schneide(laenge: number): void;
  /** Lässt das Haar auf den Anteil `laenge` wachsen oder ohne Schere kürzer werden. */
  wachse(laenge: number): void;
  /** Stelle (0 bis 1) unter einem Punkt des Fensters, auch hinter der Schnittkante; sonst `null`. */
  stelleUnter(x: number, y: number): number | null;
  /** Zeigt mit einer feinen Lichtlinie, wo geschnitten würde. */
  zeigeSchnitt(stelle: number | null): void;
}

/** So lange fällt Haar höchstens, in Sekunden; danach liegt es still. */
const FALLZEIT = 1.6;

/** Feinheit in Stufen: Ist ein Gerät zu langsam, geht es eine Stufe weiter. */
const STUFEN = [
  { jedes: 1, pixel: 2 },
  { jedes: 1, pixel: 1.25 },
  { jedes: 2, pixel: 1 },
  { jedes: 4, pixel: 1 },
] as const;
/** Länger darf ein Bild gewöhnlich nicht dauern, in Millisekunden. */
const ZU_LANGSAM = 24;
const VIEL_ZU_LANGSAM = 90;
/** Dauern zwei Bilder hintereinander so lange, steht die ganze Seite spürbar. */
const STOCKT = 250;
/** So viele Bilder genügen für ein Urteil über das Tempo. */
const MESSUNG = 24;

/** Der mittlere Wert der Reihe nach: Ein einzelner Aussetzer verfälscht ihn nicht. */
const mittlere = (werte: readonly number[]) =>
  [...werte].sort((a, b) => a - b)[Math.floor((werte.length - 1) / 2)] ?? 0;

/** Umriss, gemessen ab der linken oberen Ecke von `flaeche`. */
const umrissIn = ({ left, top, right, bottom }: DOMRect, flaeche: DOMRect): Rechteck => ({
  left: left - flaeche.left,
  top: top - flaeche.top,
  right: right - flaeche.left,
  bottom: bottom - flaeche.top,
});

/** Umrisse der Absätze in `element`. Rechts zählt die längste Zeile, nicht der Kasten darum. */
const absaetzeIn = (element: Element, flaeche: DOMRect): Rechteck[] =>
  [...element.children].map((absatz) => {
    const zeilen = document.createRange();
    zeilen.selectNodeContents(absatz);
    const { right } = umrissIn(zeilen.getBoundingClientRect(), flaeche);
    return { ...umrissIn(absatz.getBoundingClientRect(), flaeche), right };
  });

/**
 * Startet die Strähne auf `canvas`. Ohne WebGL 2 ist das Ergebnis `null`.
 * `text` und `auswahl` bleiben frei, damit die Haare nicht über Text liegen.
 */
export async function starteHaarstraehne(
  canvas: HTMLCanvasElement,
  start: { ton: Farbton; form: Form; laenge: number },
  { text, auswahl }: { text: Element; auswahl: Element },
): Promise<Haarstraehne | null> {
  const klein = window.matchMedia("(width < 48rem)").matches;
  const zeichner = await erstelleHaarzeichner(canvas, {
    haare: klein ? 760 : 2200,
    abschnitte: klein ? 96 : 180,
  });
  if (!zeichner) return null;

  const wenigerBewegung = window.matchMedia("(prefers-reduced-motion: reduce)");
  /** Kommt ein Gerät auch mit den wenigsten Haaren nicht mit, bleibt das Haar ab da stehen. */
  let { still } = zeichner;
  /** Dann steht jede Änderung sofort da, statt sich zu bewegen. */
  const istStill = () => still || wenigerBewegung.matches;
  const ruhe = new Float32Array(PUNKTE * 2);
  const versatz = new Float32Array(PUNKTE * 2);
  const tempo = new Float32Array(PUNKTE * 2);
  const nachlauf = new Float32Array(PUNKTE * 2);
  const formen = new Float32Array(PUNKTE * 3);
  const kamm = { x: 0, y: 0, kraft: 0, ziel: 0 };
  const laenge = { ist: start.laenge, ziel: start.laenge };
  /** Was am Boden liegt oder noch fällt; Älteres wird weggekehrt. */
  let reste: Schnittrest[] = [];
  let farben = { alt: alsFarbwerte(start.ton), neu: alsFarbwerte(start.ton) };
  let { form } = start;
  /** Ein Zopf wird von oben geflochten, aber von unten gelöst. */
  let vonUnten = true;
  /** Zum Auftritt kommt die Strähne geflochten ins Bild und öffnet sich dann. */
  let auftritt = istStill() ? 0 : 0.6;
  /** Danach wandert einmal eine Lichtlinie durchs Haar: Hier lässt es sich schneiden. */
  let einladung = istStill() ? 0 : 2.6;
  let breite = 0;
  let flaechenbreite = 0;
  let pixel = 1;
  let wuchs = istStill() ? 1 : 0;
  let welle = 1;
  let schnitt = -1;
  let sichtbar = false;
  let wartetAufRuhe = false;
  let bild = 0;
  let zuletzt = 0;

  const setzeFormen = (ziel: Form) => {
    for (let i = 0; i < PUNKTE; i++) formen.set(ANTEILE[ziel], i * 3);
  };
  setzeFormen(auftritt ? "zopf" : form);

  const zeichne = () => {
    const mit = (abweichung: Float32Array) =>
      ruhe.map((wert, index) => (wert + (abweichung[index] ?? 0)) * pixel);
    zeichner.zeichne({
      punkte: mit(versatz),
      traege: mit(nachlauf),
      formen,
      breite: breite * pixel,
      pixel,
      laenge: laenge.ist,
      farbeAlt: farben.alt,
      farbeNeu: farben.neu,
      wuchs,
      welle,
      schnitt,
      kamm: [kamm.x * pixel, kamm.y * pixel, kamm.kraft],
      reste,
    });
  };

  /* ---------- Bewegen ---------- */

  /** Die neue Form wandert durchs Haar: Jeder Punkt folgt seinem Nachbarn. */
  const bewegeFormen = (sekunden: number): number => {
    const ziel = ANTEILE[auftritt > 0 ? "zopf" : form];
    let unruhe = 0;
    for (let schritt = 0; schritt < PUNKTE; schritt++) {
      const i = vonUnten ? PUNKTE - 1 - schritt : schritt;
      const nachbar = vonUnten ? i + 1 : i - 1;
      for (let k = 0; k < 3; k++) {
        const ist = formen[i * 3 + k] ?? 0;
        const folgt = schritt === 0 ? (ziel[k] ?? 0) : (formen[nachbar * 3 + k] ?? 0);
        const abstand = folgt - ist;
        formen[i * 3 + k] = ist + abstand * Math.min(1, sekunden * 9);
        unruhe = Math.max(unruhe, Math.abs(abstand));
      }
    }
    return unruhe;
  };

  /** Rechnet einen Zeitschritt; `true`, solange noch Bewegung da ist. */
  const bewege = (sekunden: number): boolean => {
    let unruhe = 0;
    // Der Ansatz (Punkt 0) bleibt fest, alles darunter schwingt gedämpft zurück.
    for (let i = 2; i < versatz.length; i++) {
      const hier = versatz[i] ?? 0;
      const oben = versatz[i - 2] ?? 0;
      const unten = versatz[i + 2] ?? hier;
      const kraft = -26 * hier + 90 * (oben + unten - 2 * hier) - 5.5 * (tempo[i] ?? 0);
      const schnell = (tempo[i] ?? 0) + kraft * sekunden;
      const neu = hier + schnell * sekunden;
      const folgt = (nachlauf[i] ?? 0) + (neu - (nachlauf[i] ?? 0)) * Math.min(1, sekunden * 5);
      tempo[i] = schnell;
      versatz[i] = neu;
      nachlauf[i] = folgt;
      unruhe = Math.max(unruhe, Math.abs(schnell) * 0.1, Math.abs(neu), Math.abs(folgt));
    }
    kamm.kraft += (kamm.ziel - kamm.kraft) * Math.min(1, sekunden * 7);
    wuchs = Math.min(1, wuchs + sekunden / 1.6);
    welle = Math.min(1, welle + sekunden / 1.1);
    if (wuchs === 1 && auftritt > 0) auftritt = Math.max(0, auftritt - sekunden);
    laenge.ist += (laenge.ziel - laenge.ist) * Math.min(1, sekunden * 3.5);
    if (Math.abs(laenge.ziel - laenge.ist) < 0.0005) laenge.ist = laenge.ziel;
    for (const rest of reste) rest.seit = Math.min(FALLZEIT, rest.seit + sekunden);
    const formt = bewegeFormen(sekunden) > 0.002;
    if (einladung > 0 && auftritt === 0 && !formt) {
      einladung = Math.max(0, einladung - sekunden);
      // Von den Spitzen bis zur Mitte, dann kurz verweilen.
      const weg = Math.max(0, (einladung - 1) / 1.6) ** 2;
      schnitt = einladung > 0 ? laenge.ist * (0.7 + 0.3 * weg) : -1;
    }
    return (
      formt ||
      unruhe > 0.08 ||
      Math.abs(kamm.ziel - kamm.kraft) > 0.004 ||
      wuchs < 1 ||
      welle < 1 ||
      auftritt > 0 ||
      einladung > 0 ||
      laenge.ist !== laenge.ziel ||
      reste.some(({ seit }) => seit < FALLZEIT)
    );
  };

  /** Bringt alles ohne Bewegung ans Ziel. */
  const springeAnsZiel = () => {
    wuchs = 1;
    welle = 1;
    auftritt = 0;
    nimmEinladungAn();
    for (const rest of reste) rest.seit = FALLZEIT;
    laenge.ist = laenge.ziel;
    kamm.kraft = 0;
    kamm.ziel = 0;
    for (const werte of [versatz, tempo, nachlauf]) werte.fill(0);
    setzeFormen(form);
  };

  /** Richtet Zeichenfläche und Kurve neu aus; `false`, solange die Fläche keine Größe hat. */
  const messeAus = (): boolean => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return false;
    pixel = feinheit(stufe).pixel;
    // In einem anders breiten Fenster hängt das Haar woanders; was am Boden lag, passt nicht mehr.
    if (clientWidth !== flaechenbreite) reste = [];
    flaechenbreite = clientWidth;
    canvas.width = Math.round(clientWidth * pixel);
    canvas.height = Math.round(clientHeight * pixel);
    const flaeche = canvas.getBoundingClientRect();
    const lage = legeStraehne(
      { breite: clientWidth, hoehe: clientHeight },
      {
        text: absaetzeIn(text, flaeche),
        auswahl: umrissIn(auswahl.getBoundingClientRect(), flaeche),
      },
    );
    ruhe.set(lage.punkte.flat());
    breite = lage.breite;
    return true;
  };
  const passeAn = () => {
    // Außerhalb des Bildschirms genügt es, wenn beim Hineinscrollen gezeichnet wird.
    if (messeAus() && sichtbar) zeichne();
  };

  /* ---------- Tempo ---------- */

  let stufe = 0;
  let bilder = 0;
  let gestockt = 0;
  /** Dauer der letzten Bilder und das Urteil je Stufe, beides in Millisekunden. */
  let dauern: number[] = [];
  const gemessen = new Map<number, number>();
  let tempoSteht = false;

  const beginneMessung = () => {
    // Die ersten Bilder nach dem Aufwachen sagen noch nichts über das Tempo.
    bilder = -5;
    gestockt = 0;
    dauern = [];
  };
  const feinheit = (nummer: number) => {
    const { jedes, pixel: hoechstens } = STUFEN[nummer] ?? STUFEN[0];
    return { jedes, pixel: Math.min(window.devicePixelRatio, hoechstens) };
  };
  /** Die nächste Stufe, auf der wirklich weniger zu zeichnen ist; -1, wenn es keine mehr gibt. */
  const naechsteStufe = () => {
    const jetzt = feinheit(stufe);
    return STUFEN.findIndex((_, nummer) => {
      const dann = feinheit(nummer);
      return nummer > stufe && (dann.jedes > jetzt.jedes || dann.pixel < jetzt.pixel);
    });
  };
  const setzeStufe = (neu: number) => {
    if (neu === stufe) return;
    stufe = neu;
    zeichner.lichte(feinheit(stufe).jedes);
    // Gezeichnet wird gleich darauf in der Schleife.
    messeAus();
    beginneMessung();
  };
  /** Hier hilft nur noch die gröbste Stufe. Reicht auch die nicht, wird nichts mehr bewegt. */
  const bremse = () => {
    if (stufe === STUFEN.length - 1) still = true;
    else setzeStufe(STUFEN.length - 1);
  };
  /** Wird das Haar zu langsam gezeichnet, genügen weniger Bildpunkte und weniger Haare. */
  const pruefeTempo = (dauer: number) => {
    if (tempoSteht) return;
    bilder++;
    // Das erste Bild misst noch, was die Seite vorher getan hat.
    gestockt = dauer > STOCKT && bilder > -4 ? gestockt + 1 : 0;
    if (gestockt === 2) {
      bremse();
      return;
    }
    if (bilder <= 0) return;
    dauern = [...dauern.slice(1 - MESSUNG), dauer];
    const bildzeit = mittlere(dauern);
    if (bilder === 4 && bildzeit > VIEL_ZU_LANGSAM) {
      bremse();
      return;
    }
    if (bilder < MESSUNG) return;
    if (bildzeit <= ZU_LANGSAM) {
      tempoSteht = bilder > 90;
      return;
    }
    const naechste = naechsteStufe();
    const ohneGewinn = bildzeit > Math.min(...gemessen.values()) * 0.85;
    gemessen.set(stufe, bildzeit);
    if (naechste > 0 && !(ohneGewinn && feinheit(stufe).jedes > 1)) {
      setzeStufe(naechste);
      return;
    }
    // Auch mit weniger Haaren wird es nicht schneller: Das Gerät bremst aus einem anderen Grund,
    // zum Beispiel im Stromsparmodus. Dann bleibt es bei der schönsten Stufe, die mithält.
    tempoSteht = true;
    const schnellste = Math.min(...gemessen.values());
    setzeStufe([...gemessen].find(([, zeit]) => zeit * 0.85 <= schnellste)?.[0] ?? stufe);
  };

  const schleife = (zeit: number) => {
    const dauer = zeit - zuletzt;
    zuletzt = zeit;
    // Im Hintergrund lassen Browser sich Zeit. Das sagt nichts über das Gerät.
    if (document.hidden) beginneMessung();
    else pruefeTempo(dauer);
    if (istStill()) {
      bild = 0;
      wecke();
      return;
    }
    const weiter = bewege(Math.min(0.032, dauer / 1000));
    zeichne();
    bild = weiter && sichtbar ? requestAnimationFrame(schleife) : 0;
  };
  const wecke = () => {
    if (bild || !sichtbar) return;
    if (istStill()) {
      springeAnsZiel();
      zeichne();
      return;
    }
    zuletzt = performance.now();
    beginneMessung();
    bild = requestAnimationFrame(schleife);
  };

  /* ---------- Anfassen ---------- */

  /** Wer selbst Hand anlegt, braucht keine Einladung mehr. */
  const nimmEinladungAn = () => {
    if (einladung > 0) schnitt = -1;
    einladung = 0;
  };

  const kaemme = (event: PointerEvent) => {
    if (istStill()) return;
    // Wer etwas auswählt, will das Ergebnis sehen und nicht nebenbei kämmen.
    if (event.target instanceof Node && auswahl.contains(event.target)) {
      if (kamm.ziel) lasseLos();
      return;
    }
    const { left, top } = canvas.getBoundingClientRect();
    const x = event.clientX - left;
    const y = event.clientY - top;
    // Nach einer Pause oder beim Eintritt zählt nur die Position, sonst gäbe es einen Ruck.
    const eintritt = kamm.ziel === 0;
    const dx = eintritt ? 0 : Math.max(-60, Math.min(60, x - kamm.x));
    const dy = eintritt ? 0 : Math.max(-60, Math.min(60, y - kamm.y));
    const reichweite = breite * 2.4;
    for (let i = 1; i < PUNKTE; i++) {
      const abstand = Math.hypot(
        (ruhe[i * 2] ?? 0) + (versatz[i * 2] ?? 0) - x,
        (ruhe[i * 2 + 1] ?? 0) + (versatz[i * 2 + 1] ?? 0) - y,
      );
      const wirkung = Math.max(0, 1 - abstand / reichweite) ** 2 * 7;
      tempo[i * 2] = (tempo[i * 2] ?? 0) + dx * wirkung;
      tempo[i * 2 + 1] = (tempo[i * 2 + 1] ?? 0) + dy * wirkung;
    }
    Object.assign(kamm, { x, y, ziel: 1 });
    wecke();
  };
  const lasseLos = () => {
    kamm.ziel = 0;
    wecke();
  };

  const flaeche = canvas.parentElement ?? canvas;
  flaeche.addEventListener("pointermove", kaemme, { passive: true });
  flaeche.addEventListener("pointerdown", kaemme, { passive: true });
  for (const ende of ["pointerleave", "pointercancel", "pointerup"] as const) {
    flaeche.addEventListener(ende, (event) => {
      if (ende !== "pointerup" || event.pointerType !== "mouse") lasseLos();
    });
  }

  document.addEventListener("visibilitychange", beginneMessung);

  let scrollstand = window.scrollY;
  window.addEventListener(
    "scroll",
    () => {
      const weg = Math.max(-90, Math.min(90, window.scrollY - scrollstand));
      scrollstand = window.scrollY;
      if (!sichtbar || istStill()) return;
      for (let i = 1; i < PUNKTE; i++) {
        tempo[i * 2 + 1] = (tempo[i * 2 + 1] ?? 0) - weg * 0.45 * (i / PUNKTE);
      }
      wecke();
    },
    { passive: true },
  );

  const groessen = new ResizeObserver(passeAn);
  for (const element of [canvas, text, auswahl]) groessen.observe(element);
  /** Auf einem Bildschirm mit anderer Dichte bleibt die Größe gleich, die Bildpunkte aber nicht. */
  const beachteDichte = () => {
    window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener(
      "change",
      () => {
        passeAn();
        beachteDichte();
      },
      { once: true },
    );
  };
  beachteDichte();
  new IntersectionObserver(
    (eintraege) => {
      // Bei gebündelten Meldungen gilt die letzte.
      sichtbar = eintraege.at(-1)?.isIntersecting ?? false;
      // Bis zum nächsten Besuch ist gekehrt.
      if (!sichtbar) reste = [];
      else if (!still) wecke();
      else if (!wartetAufRuhe) {
        // Ohne Grafikkarte hielte das Zeichnen alle auf, die gerade nur vorbeiscrollen.
        wartetAufRuhe = true;
        void scrollruhe().then(() => {
          wartetAufRuhe = false;
          wecke();
        });
      }
    },
    { rootMargin: "0px 0px -15% 0px" },
  ).observe(canvas);
  /** Ein kleiner Schwung zeigt, dass sich etwas getan hat. */
  const stosseAn = (kraft: number, abPunkt = PUNKTE / 2) => {
    for (let i = Math.max(1, Math.round(abPunkt)); i < PUNKTE; i++) {
      tempo[i * 2] = (tempo[i * 2] ?? 0) + kraft;
      tempo[i * 2 + 1] = (tempo[i * 2 + 1] ?? 0) - kraft * 0.6;
    }
  };

  /** Ort der Kurve auf der Zeichenfläche an der Stelle `t` von 0 bis 1. */
  const ortAn = (t: number): [x: number, y: number] => {
    const i = Math.min(Math.floor(t * (PUNKTE - 1)), PUNKTE - 2);
    const u = t * (PUNKTE - 1) - i;
    const an = (achse: 0 | 1) => {
      const a = (ruhe[i * 2 + achse] ?? 0) + (versatz[i * 2 + achse] ?? 0);
      const b = (ruhe[i * 2 + 2 + achse] ?? 0) + (versatz[i * 2 + 2 + achse] ?? 0);
      return a + (b - a) * u;
    };
    return [an(0), an(1)];
  };

  return {
    faerbe: (neu) => {
      // Ist die vorige Farbe kaum angekommen, läuft gleich die neue weiter; sonst blitzte sie auf.
      const unterwegs = welle < 0.5;
      farben = { alt: unterwegs ? farben.alt : farben.neu, neu: alsFarbwerte(neu) };
      if (!unterwegs) welle = 0;
      stosseAn(30);
      wecke();
    },
    forme: (neu) => {
      vonUnten = (auftritt > 0 ? "zopf" : form) === "zopf" && neu !== "zopf";
      auftritt = 0;
      form = neu;
      stosseAn(24);
      wecke();
    },
    schneide: (neu) => {
      nimmEinladungAn();
      schnitt = -1;
      if (neu < laenge.ist) {
        // Solange das Haar noch ins Bild wächst, ist an dieser Stelle nichts zum Abschneiden.
        if (!istStill() && wuchs === 1) {
          const rest: Schnittrest = {
            punkte: ruhe.map((wert, index) => wert + (versatz[index] ?? 0)),
            von: neu,
            bis: laenge.ist,
            seit: 0,
            formen: formen.slice(),
            farben: farben.neu,
          };
          reste = klein ? [rest] : [...reste.slice(-1), rest];
        }
        laenge.ist = neu;
        // Ohne das Gewicht der Enden federt der Rest nach oben.
        stosseAn(90, neu * PUNKTE - 3);
      }
      laenge.ziel = neu;
      wecke();
    },
    wachse: (neu) => {
      nimmEinladungAn();
      laenge.ziel = neu;
      stosseAn(20);
      wecke();
    },
    stelleUnter: (x, y) => {
      const { left, top } = canvas.getBoundingClientRect();
      let naechste: number | null = null;
      let abstand = Math.max(breite, 24);
      for (let schritt = 0; schritt <= 80; schritt++) {
        const [ortX, ortY] = ortAn(schritt / 80);
        const hier = Math.hypot(ortX - (x - left), ortY - (y - top));
        if (hier < abstand) {
          abstand = hier;
          naechste = schritt / 80;
        }
      }
      return naechste;
    },
    zeigeSchnitt: (stelle) => {
      // Ohne Stelle unter dem Zeiger darf die Einladung weiterlaufen.
      if (einladung > 0 && stelle === null) return;
      nimmEinladungAn();
      const neu = stelle ?? -1;
      if (neu === schnitt) return;
      schnitt = neu;
      if (!bild) zeichne();
    },
  };
}
