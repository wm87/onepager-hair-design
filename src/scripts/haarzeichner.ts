import type { Form } from "@/lib/look";
import { PUNKTE } from "@/lib/straehnenverlauf";
import { FRAGMENT, VERTEX } from "@/scripts/haarshader";

/** Vier Farben von der Tiefe bis zum Glanz. */
export type Farbton = readonly [string, string, string, string];

/** Ein abgeschnittenes Ende: Es fällt so, wie es beim Schnitt aussah und hing. */
export interface Schnittrest {
  /** Kurve im Moment des Schnitts, anders als im Bild in CSS-Pixeln: Die Feinheit kann wechseln. */
  punkte: Float32Array;
  von: number;
  bis: number;
  /** Sekunden seit dem Schnitt. */
  seit: number;
  formen: Float32Array;
  farben: Float32Array;
}

/** Alles, was ein Bild der Strähne ausmacht. Orte und Breiten in Bildpunkten der Zeichenfläche. */
export interface Haarbild {
  punkte: Float32Array;
  /** Wo die Kurve gleich ankommt; einzelne Haare hängen dem Schwung hinterher. */
  traege: Float32Array;
  formen: Float32Array;
  breite: number;
  pixel: number;
  /** So weit reicht das Haar, 0 bis 1. */
  laenge: number;
  farbeAlt: Float32Array;
  farbeNeu: Float32Array;
  /** Wie weit das Haar ins Bild gewachsen und die neue Farbe gelaufen ist, 0 bis 1. */
  wuchs: number;
  welle: number;
  /** Stelle der Lichtlinie, an der geschnitten würde; negativ heißt keine. */
  schnitt: number;
  kamm: readonly [x: number, y: number, kraft: number];
  reste: readonly Schnittrest[];
}

export interface Haarzeichner {
  /** Ohne Grafikkarte dauert ein Bild zu lange für Bewegung; dann wird nur still gezeichnet. */
  still: boolean;
  zeichne(bild: Haarbild): void;
  /** Zeichnet nur jedes `schritt`-te Haar, dafür kräftiger. */
  lichte(schritt: number): void;
}

/** Anteile von Wellen, Locken und Zopf; ohne sie liegt das Haar glatt. */
export const ANTEILE: Record<Form, readonly [wellen: number, locken: number, zopf: number]> = {
  glatt: [0, 0, 0],
  wellen: [1, 0, 0],
  locken: [0, 1, 0],
  zopf: [0, 0, 1],
};

export const alsFarbwerte = (ton: Farbton) =>
  new Float32Array(
    ton.flatMap((hex) =>
      [1, 3, 5].map((stelle) => parseInt(hex.slice(stelle, stelle + 2), 16) / 255),
    ),
  );

/** Feste Zufallsfolge, damit die Strähne bei jedem Aufruf gleich aussieht. */
const zufall = (nummer: number) => {
  const wert = Math.sin(nummer * 127.1 + 311.7) * 43758.5453;
  return wert - Math.floor(wert);
};

/**
 * Wartet, bis das Scrollen kurz geruht hat. Verglichen wird erst nach einem neuen Bild, sonst sähe
 * eine Seite, die gerade stockt, wie eine ruhende aus.
 */
export async function scrollruhe(): Promise<void> {
  let stand: number;
  do {
    stand = window.scrollY;
    await new Promise((weiter) => setTimeout(weiter, 180));
    await new Promise((weiter) => requestAnimationFrame(weiter));
  } while (window.scrollY !== stand);
}

/**
 * Rechnet statt einer Grafikkarte der Prozessor? Manche Browser geben das nicht von selbst zu.
 * Chrome und Safari nennen den Namen nur auf Nachfrage, Firefox gleich.
 */
function rechnetProzessor(gl: WebGL2RenderingContext): boolean {
  let name = String(gl.getParameter(gl.RENDERER));
  if (name === "WebKit WebGL") {
    const auskunft = gl.getExtension("WEBGL_debug_renderer_info");
    if (auskunft) name = String(gl.getParameter(auskunft.UNMASKED_RENDERER_WEBGL));
  }
  return /swiftshader|llvmpipe|softpipe|basic render/i.test(name);
}

/** Fallendes Haar ist schnell und klein, dafür genügen weniger Abschnitte. */
const ABSCHNITTE_REST = 30;

/**
 * Übersetzt die Shader. Wo der Browser es anbietet, geschieht das im Hintergrund:
 * Erst wenn er fertig ist, wird das Ergebnis abgefragt, sonst stünde die Seite so lange still.
 */
async function erstelleProgramm(gl: WebGL2RenderingContext): Promise<WebGLProgram | null> {
  const programm = gl.createProgram();
  for (const [art, quelltext] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(art);
    if (!shader) return null;
    gl.shaderSource(shader, quelltext);
    gl.compileShader(shader);
    gl.attachShader(programm, shader);
  }
  gl.linkProgram(programm);
  const hintergrund = gl.getExtension("KHR_parallel_shader_compile");
  while (hintergrund && !gl.getProgramParameter(programm, hintergrund.COMPLETION_STATUS_KHR)) {
    if (gl.isContextLost()) return null;
    await new Promise((weiter) => setTimeout(weiter, 16));
  }
  return gl.getProgramParameter(programm, gl.LINK_STATUS) ? programm : null;
}

/** Bereitet `canvas` zum Zeichnen von Haaren vor. Ohne WebGL 2 ist das Ergebnis `null`. */
export async function erstelleHaarzeichner(
  canvas: HTMLCanvasElement,
  { haare, abschnitte: gewuenscht }: { haare: number; abschnitte: number },
): Promise<Haarzeichner | null> {
  const wunsch: WebGLContextAttributes = {
    premultipliedAlpha: true,
    powerPreference: "low-power",
  };
  const schnell = canvas.getContext("webgl2", { ...wunsch, failIfMajorPerformanceCaveat: true });
  const still = !schnell || rechnetProzessor(schnell);
  // Ohne Grafikkarte hält das Übersetzen und Zeichnen die Seite an. Wer nur vorbeiscrollt, zum
  // Beispiel mit einem Klick im Menü, soll davon nichts merken.
  if (still) await scrollruhe();
  // Ohne Grafikkarte rechnet der Prozessor jeden Abschnitt einzeln aus.
  const abschnitte = still ? Math.min(gewuenscht, 96) : gewuenscht;
  const gl = schnell ?? canvas.getContext("webgl2", wunsch);
  const programm = gl && (await erstelleProgramm(gl));
  if (!gl || !programm) return null;
  gl.useProgram(programm);

  const speicher = new Map<string, WebGLBuffer>();
  const belege = (name: string, werte: number[], groesse: number, proHaar: 0 | 1) => {
    const stelle = gl.getAttribLocation(programm, name);
    const puffer = speicher.get(name) ?? gl.createBuffer();
    speicher.set(name, puffer);
    gl.bindBuffer(gl.ARRAY_BUFFER, puffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(werte), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(stelle);
    gl.vertexAttribPointer(stelle, groesse, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(stelle, proHaar);
  };

  // Ein Band für ganze Haare, dahinter ein gröberes für abgeschnittene.
  const band = (anzahl: number) =>
    Array.from({ length: anzahl + 1 }, (_, i) => i / anzahl).flatMap((t) => [t, -1, t, 1]);
  belege("ecke", [...band(abschnitte), ...band(ABSCHNITTE_REST)], 2, 0);

  let anzahl = 0;
  const lichte = (schritt: number) => {
    const nummern = Array.from({ length: Math.ceil(haare / schritt) }, (_, i) => i * schritt);
    anzahl = nummern.length;
    // Von hinten nach vorn sortiert, damit helle Haare über dunklen liegen.
    belege(
      "zufall",
      nummern.flatMap((i) => [zufall(i) * 2 - 1, i / haare, zufall(i + 5000), zufall(i + 9000)]),
      4,
      1,
    );
    belege(
      "anlage",
      nummern.flatMap((i) => [20000, 30000, 40000, 50000].map((start) => zufall(i + start))),
      4,
      1,
    );
  };
  lichte(still ? 3 : 1);

  const ort = (name: string) => gl.getUniformLocation(programm, name);
  const orte = {
    punkte: ort("punkte"),
    traege: ort("traege"),
    form: ort("form"),
    groesse: ort("groesse"),
    kamm: ort("kamm"),
    fall: ort("fall"),
    breite: ort("breite"),
    pixel: ort("pixel"),
    staerke: ort("staerke"),
    laenge: ort("laenge"),
    wuchs: ort("wuchs"),
    welle: ort("welle"),
    schnitt: ort("schnitt"),
    alt: ort("alt"),
    neu: ort("neu"),
  };
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);

  const zeichne = (bild: Haarbild) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2fv(orte.punkte, bild.punkte);
    gl.uniform2fv(orte.traege, bild.traege);
    gl.uniform3fv(orte.form, bild.formen);
    gl.uniform2f(orte.groesse, canvas.width, canvas.height);
    gl.uniform3f(orte.kamm, ...bild.kamm);
    gl.uniform1f(orte.breite, bild.breite);
    gl.uniform1f(orte.pixel, bild.pixel);
    gl.uniform1f(orte.staerke, Math.sqrt(haare / anzahl));
    gl.uniform1f(orte.laenge, bild.laenge);
    gl.uniform1f(orte.wuchs, bild.wuchs);
    gl.uniform1f(orte.welle, bild.welle);
    gl.uniform1f(orte.schnitt, bild.schnitt);
    gl.uniform3fv(orte.alt, bild.farbeAlt);
    gl.uniform3fv(orte.neu, bild.farbeNeu);
    gl.uniform4f(orte.fall, 0, 0, 0, 0);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (abschnitte + 1) * 2, anzahl);

    if (bild.reste.length === 0) return;
    gl.uniform3f(orte.kamm, 0, 0, 0);
    gl.uniform1f(orte.wuchs, 1);
    gl.uniform1f(orte.welle, 1);
    gl.uniform1f(orte.schnitt, -1);
    for (const { punkte, von, bis, seit, formen, farben } of bild.reste) {
      const kurve = punkte.map((wert) => wert * bild.pixel);
      gl.uniform2fv(orte.punkte, kurve);
      gl.uniform2fv(orte.traege, kurve);
      gl.uniform3fv(orte.form, formen);
      gl.uniform3fv(orte.neu, farben);
      gl.uniform1f(orte.laenge, bis);
      gl.uniform4f(orte.fall, von, bis, seit, canvas.height * 2.6);
      gl.drawArraysInstanced(
        gl.TRIANGLE_STRIP,
        (abschnitte + 1) * 2,
        (ABSCHNITTE_REST + 1) * 2,
        anzahl,
      );
    }
  };

  return { zeichne, lichte, still };
}

/**
 * Bild einer ruhig hängenden Locke. `fortschritt` von 0 bis 1: Erst fällt das Haar glatt herab,
 * dann legt es sich von oben nach unten in seine Form.
 */
export function haengendesHaar(
  { farben, form, laenge }: { farben: Farbton; form: Form; laenge: number },
  flaeche: { breite: number; hoehe: number; pixel: number; fortschritt: number },
): Haarbild {
  const { breite, hoehe, pixel, fortschritt } = flaeche;
  const punkte = new Float32Array(PUNKTE * 2);
  const formen = new Float32Array(PUNKTE * 3);
  for (let i = 0; i < PUNKTE; i++) {
    const t = i / (PUNKTE - 1);
    punkte[i * 2] = (0.5 + 0.05 * Math.sin(t * 5 + 0.4)) * breite;
    punkte[i * 2 + 1] = (-0.14 + 1.08 * t) * hoehe;
    const anteil = Math.max(0, Math.min(1, (fortschritt - 0.35 - t * 0.35) / 0.3));
    formen.set(
      ANTEILE[form].map((wert) => wert * anteil * anteil * (3 - 2 * anteil)),
      i * 3,
    );
  }
  const farbwerte = alsFarbwerte(farben);
  return {
    punkte,
    traege: punkte,
    formen,
    breite: Math.min(breite * 0.36, hoehe * 0.2),
    pixel,
    laenge: Math.max(0.5, laenge),
    farbeAlt: farbwerte,
    farbeNeu: farbwerte,
    wuchs: Math.min(1, fortschritt / 0.5),
    welle: 1,
    schnitt: -1,
    kamm: [0, 0, 0],
    reste: [],
  };
}
