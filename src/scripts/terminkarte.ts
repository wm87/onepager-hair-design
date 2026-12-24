import type { Lockenlook } from "@/scripts/locke";
import { erstelleHaarzeichner, haengendesHaar } from "@/scripts/haarzeichner";

export interface Kartentext {
  salon: string;
  tag: string;
  zeit: string;
  /** Kleinere Zeilen darunter: Leistung, Person, Adresse. */
  zeilen: string[];
}

const BREITE = 1080;
const HOEHE = 1920;
const RAND = 96;

/** Schreibt eine Zeile und verkleinert die Schrift, bis sie auf die Karte passt. */
function schreibe(
  stift: CanvasRenderingContext2D,
  text: string,
  y: number,
  {
    groesse,
    familie,
    farbe,
    dicke = 500,
  }: Record<"familie" | "farbe", string> & {
    groesse: number;
    dicke?: number;
  },
): void {
  let passend = groesse;
  do {
    stift.font = `${dicke} ${passend}px ${familie}`;
    passend -= 2;
  } while (stift.measureText(text).width > BREITE - 2 * RAND && passend > 20);
  stift.fillStyle = farbe;
  stift.fillText(text, RAND, y);
}

/**
 * Die Terminkarte als Bild im Format eines Sperrbildschirms: die eigene Strähne, darunter Tag und
 * Uhrzeit. Sie entsteht im Browser, nichts davon wird übertragen.
 */
export async function erstelleTerminkarte(
  text: Kartentext,
  look: Lockenlook,
  schriften: { serif: string; sans: string },
): Promise<Blob | null> {
  const karte = document.createElement("canvas");
  karte.width = BREITE;
  karte.height = HOEHE;
  const stift = karte.getContext("2d");
  if (!stift) return null;
  const grund = stift.createLinearGradient(0, 0, BREITE, HOEHE);
  grund.addColorStop(0, "#2c2623");
  grund.addColorStop(0.55, "#1c1917");
  grund.addColorStop(1, "#141210");
  stift.fillStyle = grund;
  stift.fillRect(0, 0, BREITE, HOEHE);

  const haar = document.createElement("canvas");
  haar.width = BREITE;
  haar.height = 1240;
  const zeichner = await erstelleHaarzeichner(haar, { haare: 2200, abschnitte: 180 });
  if (zeichner) {
    zeichner.zeichne(
      haengendesHaar(look, { breite: haar.width, hoehe: haar.height, pixel: 1.5, fortschritt: 1 }),
    );
    stift.drawImage(haar, 0, 0);
  }

  const { serif, sans } = schriften;
  const hell = "#f5f2ee";
  schreibe(stift, text.salon, 1350, { groesse: 46, familie: serif, farbe: "#e7c675" });
  schreibe(stift, text.tag, 1470, { groesse: 112, familie: serif, farbe: hell });
  schreibe(stift, text.zeit, 1556, { groesse: 58, familie: sans, farbe: hell, dicke: 600 });
  text.zeilen.forEach((zeile, index) => {
    schreibe(stift, zeile, 1650 + index * 58, { groesse: 38, familie: sans, farbe: "#d6cfc7" });
  });
  return new Promise((fertig) => {
    karte.toBlob(fertig, "image/png");
  });
}
