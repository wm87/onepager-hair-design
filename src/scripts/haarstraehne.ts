/**
 * Bewegliche Haarsträhne: Jedes Haar ist ein schmales Band entlang einer gemeinsamen Kurve.
 * Die Grafikkarte berechnet alle Haare; hier bewegen sich nur die wenigen Kurvenpunkte an Federn.
 * Gezeichnet wird ausschließlich, solange sich etwas bewegt.
 */

type Farbton = readonly [string, string, string, string];

const PUNKTE = 8;
const ABSCHNITTE = 72;

/** Verlauf der Strähne in Anteilen der Zeichenfläche, vom Ansatz oben bis zur Spitze unten. */
const VERLAUF = {
  quer: [
    [1.08, -0.14],
    [0.93, 0.08],
    [0.8, 0.33],
    [0.66, 0.48],
    [0.52, 0.59],
    [0.37, 0.77],
    [0.2, 0.96],
    [0, 1.12],
  ],
  /* Im Hochformat zählt die Höhe innerhalb des freien Platzes: 0 ist dessen Oberkante, 1 die Unterkante. */
  hoch: [
    [1.2, -0.42],
    [1.02, -0.08],
    [0.85, 0.24],
    [0.66, 0.44],
    [0.46, 0.53],
    [0.26, 0.62],
    [0.06, 0.74],
    [-0.2, 0.82],
  ],
} as const;

const VERTEX = `#version 300 es
precision highp float;
in vec2 ecke;
in vec4 zufall;
uniform vec2 punkte[${PUNKTE}];
uniform vec2 traege[${PUNKTE}];
uniform vec2 groesse;
uniform vec3 kamm;
uniform float breite, pixel, wuchs, welle;
uniform vec3 alt[4], neu[4];
out vec4 farbe;
out float seite;

vec2 rom(vec2 a, vec2 b, vec2 c, vec2 d, float u) {
  return .5 * (2. * b + (c - a) * u + (2. * a - 5. * b + 4. * c - d) * u * u
    + (3. * b - a - 3. * c + d) * u * u * u);
}
vec2 kurve(float t, float nachlauf) {
  float s = clamp(t, 0., 1.) * float(${PUNKTE - 1});
  int i = min(int(s), ${PUNKTE - 2});
  int a = max(i - 1, 0), d = min(i + 2, ${PUNKTE - 1});
  float u = s - float(i);
  return mix(rom(punkte[a], punkte[i], punkte[i + 1], punkte[d], u),
    rom(traege[a], traege[i], traege[i + 1], traege[d], u), nachlauf);
}
vec2 haar(float t) {
  float n = zufall.w * .9;
  vec2 mitte = kurve(t, n);
  vec2 r = normalize(kurve(t + .01, n) - kurve(t - .01, n));
  float dreh = t * 5.2 + .35;
  float strang = floor(zufall.x * 4.5) / 4.5;
  float lage = mix(zufall.x, strang, .3) * cos(dreh) * .8 + (zufall.y - .5) * sin(dreh) * 1.15;
  float flug = zufall.z > .965 ? 1.7 : 1.;
  float profil = (.42 + .58 * sin(3.1416 * min(1., t * .86 + .1))) * (1. - .18 * t);
  float locke = sin(t * 11. + zufall.w * 6.283) * .05 + sin(t * 27. + zufall.z * 6.283) * .012;
  vec2 p = mitte + vec2(-r.y, r.x) * (lage + locke * flug) * breite * profil * flug;
  vec2 ab = p - kamm.xy;
  float weite = breite * .9;
  float naehe = exp(-dot(ab, ab) / (weite * weite)) * kamm.z;
  return p + normalize(ab + .001) * naehe * breite * (.22 + .4 * zufall.w);
}
vec3 ton(vec3 t[4], float h) {
  h = clamp(h, 0., 1.) * 3.;
  return h < 1. ? mix(t[0], t[1], h) : h < 2. ? mix(t[1], t[2], h - 1.) : mix(t[2], t[3], h - 2.);
}
void main() {
  float t = ecke.x;
  vec2 p = haar(t);
  vec2 r = normalize(haar(t + .008) - haar(t - .008));
  float dicke = (.55 + zufall.z * .85) * pixel;
  p += vec2(-r.y, r.x) * ecke.y * (dicke * .5 + 1.);

  float dreh = t * 5.2 + .35;
  float woelbung = cos(zufall.x * 1.25 + sin(dreh) * .7);
  float reflex = abs(dot(r, normalize(vec2(.86, .5))));
  float glanz = pow(max(0., 1. - reflex * reflex), 7.) * .3
    + pow(max(0., cos((t * 2.1 - .72 + zufall.x * .1 + (zufall.w - .5) * .12) * 3.1416)), 9.) * .52;
  float hell = .06 + .5 * zufall.y * woelbung + .16 * zufall.w + glanz * (.25 + .75 * zufall.w);

  float front = welle * 1.5 - .25;
  float gewechselt = smoothstep(-.12, .12, front - t + (zufall.w - .5) * .22);
  vec3 grund = mix(ton(alt, hell), ton(neu, hell), gewechselt);
  float grenze = wuchs * 1.35 - zufall.w * .3;
  farbe = vec4(grund, (.5 + .5 * zufall.y) * smoothstep(0., .06, grenze - t));
  seite = ecke.y * (dicke * .5 + 1.);
  gl_Position = vec4(p / groesse * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec4 farbe;
in float seite;
uniform float pixel;
out vec4 ausgabe;
void main() {
  float deckung = farbe.a * clamp(1.4 - abs(seite) / (.55 * pixel), 0., 1.);
  ausgabe = vec4(farbe.rgb * deckung, deckung);
}`;

const alsFarbwerte = (ton: Farbton) =>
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

export interface Haarstraehne {
  /** Färbt die Strähne vom Ansatz zu den Spitzen um. */
  faerbe(ton: Farbton): void;
}

/**
 * Startet die Strähne auf `canvas`. Ohne WebGL 2 ist das Ergebnis `null`.
 * `oben` und `unten` begrenzen im Hochformat den Platz, damit die Haare nicht über Text liegen.
 */
export async function starteHaarstraehne(
  canvas: HTMLCanvasElement,
  ton: Farbton,
  { oben, unten }: { oben: Element; unten: Element },
): Promise<Haarstraehne | null> {
  const gl = canvas.getContext("webgl2", {
    premultipliedAlpha: true,
    powerPreference: "low-power",
  });
  const programm = gl && (await erstelleProgramm(gl));
  if (!gl || !programm) return null;

  const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)");
  const anzahl = window.matchMedia("(width < 48rem)").matches ? 620 : 1100;
  gl.useProgram(programm);

  const belege = (name: string, werte: number[], groesse: number, proHaar: 0 | 1) => {
    const stelle = gl.getAttribLocation(programm, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(werte), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(stelle);
    gl.vertexAttribPointer(stelle, groesse, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(stelle, proHaar);
  };
  const ecken = Array.from({ length: ABSCHNITTE + 1 }, (_, i) => i / ABSCHNITTE);
  belege(
    "ecke",
    ecken.flatMap((t) => [t, -1, t, 1]),
    2,
    0,
  );
  // Von hinten nach vorn sortiert, damit helle Haare über dunklen liegen.
  const haare = Array.from({ length: anzahl }, (_, i) => [
    zufall(i) * 2 - 1,
    i / anzahl,
    zufall(i + 5000),
    zufall(i + 9000),
  ]);
  belege("zufall", haare.flat(), 4, 1);

  const uniform = (name: string) => gl.getUniformLocation(programm, name);
  const orte = {
    punkte: uniform("punkte"),
    traege: uniform("traege"),
    groesse: uniform("groesse"),
    kamm: uniform("kamm"),
    breite: uniform("breite"),
    pixel: uniform("pixel"),
    wuchs: uniform("wuchs"),
    welle: uniform("welle"),
    alt: uniform("alt"),
    neu: uniform("neu"),
  };
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const ruhe = new Float32Array(PUNKTE * 2);
  const versatz = new Float32Array(PUNKTE * 2);
  const tempo = new Float32Array(PUNKTE * 2);
  const nachlauf = new Float32Array(PUNKTE * 2);
  const kamm = { x: 0, y: 0, kraft: 0, ziel: 0 };
  let farben = { alt: alsFarbwerte(ton), neu: alsFarbwerte(ton) };
  let breite = 0;
  let pixel = 1;
  let wuchs = ruhig.matches ? 1 : 0;
  let welle = 1;
  let sichtbar = false;
  let bild = 0;
  let zuletzt = 0;

  const zeichne = () => {
    const mit = (abweichung: Float32Array) =>
      ruhe.map((wert, index) => (wert + (abweichung[index] ?? 0)) * pixel);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2fv(orte.punkte, mit(versatz));
    gl.uniform2fv(orte.traege, mit(nachlauf));
    gl.uniform2f(orte.groesse, canvas.width, canvas.height);
    gl.uniform3f(orte.kamm, kamm.x * pixel, kamm.y * pixel, kamm.kraft);
    gl.uniform1f(orte.breite, breite * pixel);
    gl.uniform1f(orte.pixel, pixel);
    gl.uniform1f(orte.wuchs, wuchs);
    gl.uniform1f(orte.welle, welle);
    gl.uniform3fv(orte.alt, farben.alt);
    gl.uniform3fv(orte.neu, farben.neu);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, ecken.length * 2, anzahl);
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
    wuchs = Math.min(1, wuchs + sekunden / 2.2);
    welle = Math.min(1, welle + sekunden / 1.1);
    return unruhe > 0.08 || Math.abs(kamm.ziel - kamm.kraft) > 0.004 || wuchs < 1 || welle < 1;
  };

  const schleife = (zeit: number) => {
    const sekunden = Math.min(0.032, (zeit - zuletzt) / 1000);
    zuletzt = zeit;
    const weiter = bewege(sekunden);
    zeichne();
    bild = weiter && sichtbar ? requestAnimationFrame(schleife) : 0;
  };
  const wecke = () => {
    if (bild || !sichtbar) return;
    if (ruhig.matches) {
      wuchs = 1;
      welle = 1;
      zeichne();
      return;
    }
    zuletzt = performance.now();
    bild = requestAnimationFrame(schleife);
  };

  const passeAn = () => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    pixel = Math.min(window.devicePixelRatio, 2);
    canvas.width = Math.round(clientWidth * pixel);
    canvas.height = Math.round(clientHeight * pixel);
    const hochformat = clientWidth < clientHeight * 0.95;
    const rand = canvas.getBoundingClientRect().top;
    const start = hochformat ? oben.getBoundingClientRect().bottom - rand : 0;
    const hoehe = hochformat ? unten.getBoundingClientRect().top - rand - start : clientHeight;
    VERLAUF[hochformat ? "hoch" : "quer"].forEach(([x, y], index) => {
      ruhe[index * 2] = x * clientWidth;
      ruhe[index * 2 + 1] = start + y * hoehe;
    });
    breite = hochformat
      ? Math.min(clientWidth * 0.26, hoehe * 0.4, 170)
      : Math.min(clientHeight * 0.2, clientWidth * 0.12);
    zeichne();
  };

  const kaemme = (event: PointerEvent) => {
    if (ruhig.matches) return;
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

  let scrollstand = window.scrollY;
  window.addEventListener(
    "scroll",
    () => {
      const weg = Math.max(-90, Math.min(90, window.scrollY - scrollstand));
      scrollstand = window.scrollY;
      if (!sichtbar || ruhig.matches) return;
      for (let i = 1; i < PUNKTE; i++) {
        tempo[i * 2 + 1] = (tempo[i * 2 + 1] ?? 0) - weg * 0.45 * (i / PUNKTE);
      }
      wecke();
    },
    { passive: true },
  );

  const groessen = new ResizeObserver(passeAn);
  for (const element of [canvas, oben, unten]) groessen.observe(element);
  new IntersectionObserver(
    (eintraege) => {
      // Bei gebündelten Meldungen gilt die letzte.
      sichtbar = eintraege.at(-1)?.isIntersecting ?? false;
      wecke();
    },
    { rootMargin: "0px 0px -15% 0px" },
  ).observe(canvas);
  canvas.addEventListener("webglcontextlost", () => {
    canvas.hidden = true;
  });

  return {
    faerbe: (neu) => {
      farben = { alt: farben.neu, neu: alsFarbwerte(neu) };
      welle = 0;
      // Ein kleiner Schwung zeigt, dass sich etwas getan hat.
      tempo[PUNKTE] = (tempo[PUNKTE] ?? 0) + 120;
      wecke();
    },
  };
}
