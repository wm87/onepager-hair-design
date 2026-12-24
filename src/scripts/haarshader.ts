import { PUNKTE } from "@/lib/straehnenverlauf";

/**
 * Shader der Haarsträhne. Jedes Haar ist ein schmales Band aus Dreiecken entlang einer gemeinsamen
 * Kurve. Wo es im Querschnitt liegt, bestimmt die Form: glatt, gewellt, gelockt oder geflochten.
 * Es sind immer dieselben Haare – deshalb gehen die Formen fließend ineinander über.
 */

/** So viele Strähnen drehen sich zu Locken. */
const STRAENGE = 12;

export const VERTEX = `#version 300 es
precision highp float;

in vec2 ecke;     // Stelle auf dem Haar (0 Ansatz, 1 Spitze) und Seite des Bands
in vec4 zufall;   // Lage quer, Reihenfolge von hinten nach vorn, zweimal Zufall
in vec4 anlage;   // Strang, Lage im Strang, Drehung im Strang, Eigensinn

uniform vec2 punkte[${PUNKTE}], traege[${PUNKTE}];
uniform vec3 form[${PUNKTE}];     // Anteile von Wellen, Locken und Zopf je Stützpunkt
uniform vec2 groesse;
uniform vec3 kamm;
uniform vec4 fall;                // Abgeschnittenes: von, bis, Sekunden, Fallbeschleunigung
uniform float breite, pixel, staerke, laenge, wuchs, welle, schnitt;
uniform vec3 alt[4], neu[4];

out vec4 farbe;
out float seite, halbeDicke;

const float KREIS = 6.28318;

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
vec3 formAn(float t) {
  float s = clamp(t, 0., 1.) * float(${PUNKTE - 1});
  int i = min(int(s), ${PUNKTE - 2});
  return mix(form[i], form[i + 1], smoothstep(0., 1., s - float(i)));
}
float streu(float n) { return fract(sin(n * 91.7 + 13.3) * 4375.85); }

/** Lage im Querschnitt in Einheiten der Breite: quer zur Kurve und längs dazu. \`vorn\` bestimmt
 * das Licht, \`ebene\` die Verdeckung: Kreuzen sich zwei Stränge, liegt einer ganz oben. */
vec2 lageIn(float t, vec3 w, out float vorn, out float ebene) {
  float g = max(0., 1. - w.x - w.y - w.z);
  float ansatz = smoothstep(.04, .3, t);

  // Glatt: ein flaches Band, das sich langsam dreht.
  float dreh = t * 5.2 + .35;
  float strang = floor(zufall.x * 4.5) / 4.5;
  float flug = zufall.z > .965 ? 1.7 : 1.;
  float profil = (.42 + .58 * sin(3.1416 * min(1., t * .86 + .1))) * (1. - .18 * t);
  float unruhe = sin(t * 11. + zufall.w * KREIS) * .05 + sin(t * 27. + zufall.z * KREIS) * .012;
  float glatt = (mix(zufall.x, strang, .3) * cos(dreh) * .8
    + (zufall.y - .5) * sin(dreh) * 1.15 + unruhe * flug) * profil * flug;
  vec2 ort = vec2(glatt, 0.) * g;
  vorn = (zufall.y * 1.6 - .8) * g;
  ebene = (zufall.y * 2. - 1.) * g;

  // Wellen: Das Band schwingt als Ganzes, Haar für Haar leicht versetzt.
  if (w.x > .001) {
    float phase = KREIS * 2.7 * t + zufall.x * 1.1 + zufall.y * .9;
    ort += vec2(glatt * 1.02 + sin(phase) * .24 * ansatz, cos(phase) * .05 * ansatz) * w.x;
    float hoch = zufall.y * 1.4 - .7 + .35 * cos(phase);
    vorn += hoch * w.x;
    ebene += (hoch + (zufall.y - .5) * .4) * w.x;
  }

  // Locken: Jeder Strang windet sich um seine eigene Achse, drei Lagen hintereinander.
  if (w.y > .001) {
    float s = floor(anlage.x * ${STRAENGE}.), a = streu(s), b = streu(s + 7.);
    float frei = step(.93, anlage.w);
    float mitte = ((s + .5) / ${STRAENGE}. * 2. - 1.) * .82;
    float radius = (.19 + .08 * a) * ansatz * (1. - .22 * t)
      * (1. + frei * .35 * sin(anlage.w * 900.));
    float winkel = KREIS * (4.6 + 1.2 * b) * pow(t, .95) + a * KREIS
      + (anlage.y - .5) * (1.9 + frei * 2.);
    float fuelle = (.3 + .7 * ansatz) * (.92 + .2 * sin(t * 3.7 + s * 2.1));
    ort += vec2(mitte * fuelle + .1 * sin(t * 5. + s * 1.7) * ansatz + radius * cos(winkel)
      + (anlage.z - .5) * (.05 + .12 * frei), radius * .3 * sin(winkel)) * w.y;
    float hoch = sin(winkel) * .62 + (mod(s * 5., 3.) * .5 - .5) * .75;
    vorn += hoch * w.y;
    ebene += (hoch + (zufall.y - .5) * .4) * w.y;
  }

  // Zopf: Drei Stränge laufen auf einer liegenden Acht und kreuzen sich dabei abwechselnd.
  if (w.z > .001) {
    float phase = KREIS * 3.1 * t + floor(anlage.x * 3.) * KREIS / 3.;
    float bis = t / max(laenge, .01);
    float geflochten = smoothstep(.03, .16, t);
    float quaste = smoothstep(.84, .9, bis);
    float band = exp(-pow((bis - .87) / .022, 2.));
    float lose = step(.955, anlage.w);
    float r = sqrt(anlage.y) * (1. + lose * (.35 + .45 * sin(t * 23. + zufall.w * 40.)
      * sin(t * 7. + zufall.z * 30.)));
    float winkel = anlage.z * KREIS + t * 3.;
    float quer = (.36 * sin(phase) * (1. - quaste) + .3 * r * cos(winkel) * (1. + .7 * quaste))
      * (1. - .66 * band) * (1. - .12 * t);
    ort += vec2(mix(glatt * .75, quer, geflochten), 0.) * w.z;
    float rund = r * sin(winkel), kreuzung = sin(2. * phase) * (1. - quaste);
    vorn += mix(zufall.y - .5, rund * .9 + .35 * kreuzung, geflochten) * w.z;
    ebene += mix(zufall.y * 2. - 1., kreuzung * 1.3 + rund * .3 + (zufall.y - .5) * .25, geflochten)
      * w.z;
  }
  return ort;
}

vec4 haar(float t) {
  float nachlauf = zufall.w * .9, vorn, ebene;
  vec2 ort = lageIn(t, formAn(t), vorn, ebene) * breite;
  vec2 r = normalize(kurve(t + .012, nachlauf) - kurve(t - .012, nachlauf));
  vec2 p = kurve(t, nachlauf) + vec2(-r.y, r.x) * ort.x + r * ort.y;

  // Der Kamm schiebt Haare zur Seite, genau unter ihm aber keines: Sonst risse dort ein Loch auf.
  vec2 ab = p - kamm.xy;
  float weite = breite * .9;
  float naehe = exp(-dot(ab, ab) / (weite * weite)) * kamm.z;
  p += ab / (length(ab) + .35 * weite) * naehe * breite * (.22 + .4 * zufall.w);

  // Abgeschnittenes Haar fällt, dreht sich, weht auseinander und bleibt am Boden liegen.
  if (fall.w > 0.) {
    vec2 mitte = kurve((fall.x + fall.y) * .5, 0.);
    float g = fall.w * (.7 + .6 * zufall.x * zufall.x);
    float weg = max(0., groesse.y - breite * (.02 + .24 * zufall.z * zufall.z * zufall.z) - mitte.y);
    float zeit = min(fall.z, sqrt(2. * weg / g));
    // Sehr langes Haar reicht schon vor dem Schnitt bis zum Boden: Dann legt es sich nur noch hin.
    float liegt = weg < breite * .5 ? smoothstep(0., .5, fall.z)
      : smoothstep(.5, 1., .5 * g * zeit * zeit / max(weg, 1.));
    float grundlinie = mix(mitte.y, min(mitte.y, groesse.y - breite * .1), liegt);
    float dreh = (zufall.w - .5) * 5. * zeit, c = cos(dreh), s = sin(dreh);
    p = mat2(c, s, -s, c) * (p - mitte);
    p = vec2(mitte.x, grundlinie) + vec2(p.x + (fract(zufall.w * 7.3) - .5) * 5. * breite * zeit,
      .5 * g * zeit * zeit + p.y * mix(1., .05 + .1 * zufall.z, liegt));
  }
  return vec4(p, vorn, ebene);
}

vec3 ton(vec3 t[4], float h) {
  h = clamp(h, 0., 1.) * 3.;
  return h < 1. ? mix(t[0], t[1], h) : h < 2. ? mix(t[1], t[2], h - 1.) : mix(t[2], t[3], h - 2.);
}

void main() {
  float spitze = laenge * (1. - .07 * zufall.w * zufall.w - .02 * zufall.z);
  float t = fall.w > 0. ? mix(fall.x * spitze / laenge, fall.y, ecke.x) : ecke.x * spitze;
  vec4 p = haar(t), q = haar(t + .006);
  vec2 r = normalize(q.xy - p.xy + 1e-5);
  vec3 w = formAn(t);
  float g = max(0., 1. - w.x - w.y - w.z);

  float dicke = (.55 + zufall.z * .85) * pixel * staerke * mix(.9 + .5 * clamp(p.z * .5 + .5, 0., 1.), 1., g);
  halbeDicke = dicke * .5;
  seite = ecke.y * (halbeDicke + 1.);
  vec2 ort = p.xy + vec2(-r.y, r.x) * seite;

  // Glattes Haar glänzt in Bändern, die sich mit der Strähne drehen.
  float dreh = t * 5.2 + .35;
  float reflex = abs(dot(r, normalize(vec2(.86, .5))));
  float glanz = pow(max(0., 1. - reflex * reflex), 7.) * .3
    + pow(max(0., cos((t * 2.1 - .72 + zufall.x * .1 + (zufall.w - .5) * .12) * 3.1416)), 9.) * .52;
  float hellGlatt = .06 + .5 * zufall.y * cos(zufall.x * 1.25 + sin(dreh) * .7)
    + .16 * zufall.w + glanz * (.25 + .75 * zufall.w);

  // Geformtes Haar: Glanz quer zur Faser nach Kajiya und Kay, hinten liegendes Haar ist dunkler.
  vec3 faser = normalize(vec3(q.xy - p.xy, (q.z - p.z) * breite * .4));
  vec3 licht = normalize(vec3(-.45, -.62, .72));
  vec3 halb = normalize(licht + vec3(0., 0., 1. + (zufall.w - .5) * .35));
  float laengs = dot(faser, licht), quer = sqrt(max(0., 1. - pow(dot(faser, halb), 2.)));
  float tief = smoothstep(-.95, .9, p.z);
  float hellGeformt = (.05 + .4 * sqrt(max(0., 1. - laengs * laengs)) * tief + .12 * zufall.w)
    * (.3 + .7 * tief) + (.42 * pow(quer, 38.) + .2 * pow(quer, 9.)) * tief * (.4 + .6 * zufall.w);

  // Eine neue Farbe läuft vom Ansatz zu den Spitzen.
  float gewechselt = smoothstep(-.12, .12, welle * 1.5 - .25 - t + (zufall.w - .5) * .22);
  float hell = mix(hellGeformt, hellGlatt, g);
  vec3 grund = mix(ton(alt, hell), ton(neu, hell), gewechselt);
  // Hier würde geschnitten.
  grund = mix(grund, vec3(1., .97, .9), .85 * exp(-pow((t - schnitt) / .0045, 2.)));

  float gewachsen = smoothstep(0., .06, wuchs * 1.35 - zufall.w * .3 - t);
  // Am Boden liegt nur ein Teil des Haars, und das Licht kommt von oben.
  float gefallen = fall.w > 0. ? step(.45, anlage.w) : 1.;
  if (fall.w > 0.) grund *= mix(1., .82, smoothstep(0., .5, fall.z));
  farbe = vec4(grund,
    mix(1., .5 + .5 * zufall.y, g) * gewachsen * gefallen * smoothstep(1., .965, ecke.x));
  gl_Position = vec4(ort / groesse * vec2(2., -2.) + vec2(-1., 1.), clamp(-p.w * .4, -1., 1.), 1.);
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
in vec4 farbe;
in float seite, halbeDicke;
out vec4 ausgabe;
void main() {
  float deckung = farbe.a * clamp(halbeDicke + .6 - abs(seite), 0., 1.);
  if (deckung < .04) discard;
  ausgabe = vec4(farbe.rgb * deckung, deckung);
}`;
