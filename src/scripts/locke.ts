import type { Form } from "@/lib/look";
import type { Farbton, Haarzeichner } from "@/scripts/haarzeichner";

/** Die eigene Strähne aus dem Atelier: Sie begleitet die Buchung und hängt an der Terminkarte. */
export interface Lockenlook {
  farben: Farbton;
  form: Form;
  /** Sichtbare Länge, 0 bis 1. */
  laenge: number;
}

const EREIGNIS = "look-geaendert";
let aktuell: Lockenlook | null = null;

/** Der zuletzt gestaltete Look; `null`, wenn niemand etwas ausprobiert hat. */
export const aktuellerLook = () => aktuell;

export function merkeLook(look: Lockenlook): void {
  aktuell = look;
  document.dispatchEvent(new Event(EREIGNIS));
}

export function beachteLook(reagiere: () => void): void {
  document.addEventListener(EREIGNIS, reagiere);
}

/** Geladen und gezeichnet wird erst, wenn die Locke zu sehen ist. */
const sobaldSichtbar = (element: Element) =>
  new Promise<void>((fertig) => {
    const beobachter = new IntersectionObserver((eintraege) => {
      if (!eintraege.some(({ isIntersecting }) => isIntersecting)) return;
      beobachter.disconnect();
      fertig();
    });
    beobachter.observe(element);
  });

const zeichner = new WeakMap<HTMLCanvasElement, Promise<Haarzeichner | null>>();
const auftraege = new WeakMap<HTMLCanvasElement, number>();
/** Was gerade auf einer Zeichenfläche zu sehen ist, um es in neuer Größe noch einmal zu zeichnen. */
const gezeigt = new WeakMap<Element, Lockenlook>();
let groessen: ResizeObserver | undefined;

/** Bereitet eine Zeichenfläche einmalig vor und hält ihr Bild danach in Form. */
function richteEin(canvas: HTMLCanvasElement): void {
  canvas.addEventListener("webglcontextlost", () => {
    // Die Grafikkarte hat das Bild verworfen: Es bleibt der Haken, bis neu gezeichnet wird.
    canvas.removeAttribute("data-bereit");
    gezeigt.delete(canvas);
    zeichner.delete(canvas);
  });
  groessen ??= new ResizeObserver((eintraege) => {
    for (const { target } of eintraege) {
      const look = gezeigt.get(target);
      if (!(target instanceof HTMLCanvasElement) || !look || !target.clientWidth) continue;
      const passt =
        Math.abs(target.width / target.height - target.clientWidth / target.clientHeight) < 0.01;
      if (!passt) void zeichneLocke(target, look);
    }
  });
  groessen.observe(canvas);
}

/**
 * Zeichnet eine hängende Locke und kennzeichnet `canvas` danach mit `data-bereit`.
 * Mit `waechst` fällt das Haar von oben ins Bild und legt sich dabei in seine Form.
 */
export async function zeichneLocke(
  canvas: HTMLCanvasElement,
  look: Lockenlook,
  { waechst = false } = {},
): Promise<void> {
  const auftrag = (auftraege.get(canvas) ?? 0) + 1;
  auftraege.set(canvas, auftrag);
  const ueberholt = () => auftraege.get(canvas) !== auftrag;

  await sobaldSichtbar(canvas);
  if (ueberholt()) return;
  const { erstelleHaarzeichner, haengendesHaar } = await import("@/scripts/haarzeichner");
  let bereit = zeichner.get(canvas);
  if (!bereit) {
    bereit = erstelleHaarzeichner(canvas, { haare: 1100, abschnitte: 120 });
    zeichner.set(canvas, bereit);
    richteEin(canvas);
  }
  const stift = await bereit;
  if (!stift || ueberholt()) return;

  const dichte = Math.min(window.devicePixelRatio, 2);
  canvas.width = Math.round(canvas.clientWidth * dichte);
  canvas.height = Math.round(canvas.clientHeight * dichte);
  const zeichne = (fortschritt: number) => {
    stift.zeichne(
      haengendesHaar(look, {
        breite: canvas.width,
        hoehe: canvas.height,
        pixel: dichte * 0.8,
        fortschritt,
      }),
    );
  };

  gezeigt.set(canvas, look);
  canvas.dataset["bereit"] = "";
  if (!waechst || stift.still || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    zeichne(1);
    return;
  }
  const beginn = performance.now();
  const schleife = (zeit: number) => {
    if (ueberholt()) return;
    const fortschritt = Math.min(1, Math.max(0, zeit - beginn) / 2600);
    zeichne(fortschritt);
    if (fortschritt < 1) requestAnimationFrame(schleife);
  };
  requestAnimationFrame(schleife);
}
