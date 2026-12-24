import { formatDauer, formatZeitpunkt, inOrtszeit, plusTage } from "@/lib/kalender";
import {
  beschreibeHandwerk,
  beschreibeLook,
  KUERZESTER_REST,
  leistungFuer,
  reichweite,
  type Form,
  type Look,
} from "@/lib/look";
import { ersterFreierTermin } from "@/lib/termine";
import { beachteHaarlaenge, gemerkteHaarlaenge, meldeHaarlaenge } from "@/scripts/haarlaenge";
import { merkeLook } from "@/scripts/locke";
import type { Haarstraehne } from "@/scripts/haarstraehne";
import type { Farbton } from "@/scripts/haarzeichner";
import { erinnere, merke } from "@/scripts/sitzung";
import { leseTermindaten } from "@/scripts/termindaten";
import { erstelleFinder } from "@/scripts/terminelemente";
import { erstelleTerminquelle } from "@/scripts/terminquelle";
import { alsBelegung, ladeTermine, TERMINE_GEAENDERT } from "@/scripts/terminspeicher";

/** So viel fällt mit jedem Druck auf „Schneiden“, gemessen am heutigen Haar. */
const SCHNITTWEITE = 0.12;

/** Der Look, wie er bis zum Schließen des Tabs gemerkt wird; die Haarlänge gilt für die ganze Seite. */
interface Gemerkt {
  farbe: string;
  form: Form;
  rest: number;
}
const NAME = "atelier";

/** Helligkeit einer Farbe wie `#deaa54`, wie das Auge sie empfindet: 0 bis 255. */
const helligkeit = (hex: string) =>
  [0.3, 0.59, 0.11].reduce(
    (summe, anteil, i) => summe + anteil * parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16),
    0,
  );

/** Farben für Schmuck auf der ganzen Seite; Texte behalten ihre geprüften Kontraste. */
const trageFarbe = (ton: Farbton | null) => {
  const { style } = document.documentElement;
  if (!ton) {
    style.removeProperty("--haarton");
    style.removeProperty("--haarton-dunkel");
    return;
  }
  const [, grundton, mitte, glanz] = ton;
  // Dunkle Töne wären auf dem dunklen Logo nicht zu sehen, dort zählt ihr Glanz.
  style.setProperty("--haarton", helligkeit(mitte) < 110 ? glanz : mitte);
  style.setProperty("--haarton-dunkel", grundton);
};

/** Das Haaratelier: Was man mit der Strähne macht, wird zum Look, zum Preis und zum Termin. */
export function initAtelier(): void {
  const atelier = document.querySelector<HTMLElement>("[data-atelier]");
  const daten = leseTermindaten();
  if (!atelier || !daten) return;

  const { finde, findeAls } = erstelleFinder(atelier);
  const { termine: zuordnung, startton, toene } = daten.atelier;
  const canvas = atelier.querySelector("canvas");
  if (!canvas) return;
  const werkzeuge = finde("werkzeuge");
  const ergebnis = finde("ergebnis");
  const kuerzer = finde("kuerzer");
  const nachwachsen = findeAls(HTMLButtonElement, "nachwachsen");
  const nehmen = atelier.querySelector<HTMLAnchorElement>("[data-termin-nehmen]");
  const andereZeit = atelier.querySelector<HTMLAnchorElement>("[data-andere-zeit]");
  const leistungen = daten.gruppen.flatMap((gruppe) => gruppe.leistungen);
  const quelle = erstelleTerminquelle(daten);

  const gewaehlt = (name: string) =>
    werkzeuge.querySelector<HTMLInputElement>(`input[name="atelier-${name}"]:checked`);
  /** Wählt eine Option aus; `false`, wenn sie es schon war oder es sie nicht gibt. */
  const waehle = (name: string, wert: string): boolean => {
    const feld = werkzeuge.querySelector<HTMLInputElement>(
      `input[name="atelier-${name}"][value="${CSS.escape(wert)}"]`,
    );
    if (!feld || feld.checked) return false;
    feld.checked = true;
    return true;
  };
  /** Der gewählte Ton; `null` bei „Meine Farbe“. */
  const ton = () => toene[gewaehlt("ton")?.value ?? ""] ?? null;
  const farben = () => ton() ?? startton;
  const heute = () => reichweite(gewaehlt("laenge")?.value ?? "");
  let straehne: Haarstraehne | null = null;
  /** So viel vom heutigen Haar ist noch da, 1 heißt ungeschnitten. */
  let rest = 1;

  const look = (): Look => {
    const farbe = gewaehlt("ton")?.value ?? "";
    return {
      farbe: farbe === "" ? null : farbe,
      laenge: gewaehlt("laenge")?.value ?? "",
      schnitt: 1 - rest,
      form: (gewaehlt("form")?.value ?? "glatt") as Form,
    };
  };

  /* ---------- Angebot ---------- */

  const alsSpannen = (texte: readonly string[]) =>
    texte.map((text) => Object.assign(document.createElement("span"), { textContent: text }));
  const zeigeAngebot = (...zeilen: string[]) => {
    finde("angebot").replaceChildren(...alsSpannen(zeilen));
  };

  let vorgang = 0;
  /** Beschreibt Look, Preis und Termin. `leise` heißt: Vorleseprogramme melden es nicht. */
  const aktualisiere = async (leise = false) => {
    const nummer = ++vorgang;
    ergebnis.setAttribute("aria-live", leise ? "off" : "polite");
    const wunsch = look();
    const form = gewaehlt("form")?.dataset ?? {};
    const zeile = beschreibeLook(wunsch, {
      laenge: gewaehlt("laenge")?.dataset["name"] ?? "",
      form: form["name"] ?? "",
    });
    // Umbrochen wird nur nach einem Komma, nicht mitten in „ein Viertel kürzer“ oder „x-lang“.
    const teile = alsSpannen(zeile.replaceAll(", ", ",\n").split("\n"));
    finde("look").replaceChildren(...teile.flatMap((teil, i) => (i ? [" ", teil] : [teil])));
    nachwachsen.hidden = rest === 1;
    const kuerzerGehtNicht = rest * heute() <= KUERZESTER_REST + 0.001;
    if (kuerzerGehtNicht) kuerzer.setAttribute("aria-disabled", "true");
    else kuerzer.removeAttribute("aria-disabled");

    const leistung = leistungen.find(({ id }) => id === leistungFuer(wunsch, zuordnung));
    if (!leistung) {
      zeigeAngebot("So tragen Sie es heute.", "Färben, formen oder schneiden Sie los.");
      beschrifteLinks(null);
      return;
    }
    const { titel } = leistung;
    const dauer =
      typeof leistung.dauer === "number" ? leistung.dauer : (leistung.dauer[wunsch.laenge] ?? 0);
    const preis =
      typeof leistung.preis === "string" ? leistung.preis : (leistung.preis[wunsch.laenge] ?? "");
    // Preis und Dauer brechen nicht mitten in der Angabe um.
    const angabe = `${preis}, ${formatDauer(dauer)}`.replaceAll(" ", "\u00a0");
    // Locken und Zöpfe sind eigene Leistungen: Nach Farbe oder Schnitt kommen sie noch dazu.
    const nichtDabei = leistung.id !== zuordnung.formen[wunsch.form] && form["styling"];
    const zusatz = nichtDabei ? `, ${nichtDabei}\u00a0extra` : "";

    const jetzt = inOrtszeit(new Date());
    // Preis und Dauer stehen auch ohne Kalender fest.
    const belegungen = nehmen
      ? await quelle
          .bekannteBelegungen(jetzt.tag, plusTage(jetzt.tag, daten.regeln.maxTageImVoraus))
          .catch(() => null)
      : null;
    if (nummer !== vorgang) return;
    const mitglieder = daten.mitglieder.filter(({ leistungen: kann }) =>
      kann.includes(leistung.id),
    );
    // Wer selbst schon einen Termin hat, kann zur selben Zeit auch zu niemand anderem.
    const eigene = ladeTermine(jetzt).flatMap((termin) =>
      mitglieder.map(({ id }) => ({ ...alsBelegung(termin), mitglied: id })),
    );
    const frei =
      belegungen &&
      ersterFreierTermin({
        dauer,
        mitglieder,
        belegungen: [...belegungen, ...eigene],
        regeln: daten.regeln,
        jetzt,
      });
    const person = mitglieder.find(({ id }) => id === frei?.mitglied)?.name;
    zeigeAngebot(
      titel,
      angabe + zusatz,
      ...(frei
        ? [`Frei: ${formatZeitpunkt(frei.tag, frei.beginn, jetzt.tag)} bei ${person ?? ""}`]
        : belegungen
          ? ["In den nächsten Wochen ist dafür nichts mehr frei."]
          : []),
    );
    beschrifteLinks({
      leistung: leistung.id,
      laenge: wunsch.laenge,
      farbe: wunsch.farbe ?? "",
      // Farbe und Haarlänge haben in der Buchung eigene Felder.
      wunsch: `Mein Look: ${beschreibeHandwerk(wunsch, form["name"] ?? "")}`,
      tag: frei?.tag ?? "",
      beginn: frei ? String(frei.beginn) : "",
      person: frei?.mitglied ?? "",
    });
  };

  /** Gibt der Buchung mit, was sie übernehmen soll; „Andere Zeit“ lässt den Zeitpunkt offen. */
  const beschrifteLinks = (
    auftrag: Record<
      "leistung" | "laenge" | "farbe" | "wunsch" | "tag" | "beginn" | "person",
      string
    > | null,
  ) => {
    if (!nehmen || !andereZeit) return;
    const sofort = Boolean(auftrag?.tag);
    andereZeit.hidden = !sofort;
    const text = nehmen.querySelector("span");
    if (text) text.textContent = sofort ? "Diesen Termin nehmen" : "Termin online buchen";
    for (const link of [nehmen, andereZeit]) {
      for (const feld of ["leistung", "laenge", "farbe", "wunsch"] as const) {
        link.dataset[feld] = auftrag?.[feld] ?? "";
      }
    }
    for (const feld of ["tag", "beginn", "person"] as const) {
      nehmen.dataset[feld] = auftrag?.[feld] ?? "";
    }
  };

  /* ---------- Handwerk ---------- */

  /** Schneidet oder lässt wachsen; `stelle` zählt auf der ganzen Strähne, nicht am eigenen Haar. */
  const schneideBei = (stelle: number) => {
    const neu = Math.max(KUERZESTER_REST, Math.min(stelle, heute()));
    const vorher = rest;
    // Fast wieder ganz lang heißt: nichts geschnitten.
    rest = neu > heute() - 0.02 ? 1 : neu / heute();
    if (rest === vorher) return;
    if (rest < vorher) straehne?.schneide(rest * heute());
    else straehne?.wachse(rest * heute());
    zeigeLook();
  };

  /** Alles, was vom Look abhängt: Angebot, Buchung und die Locke, die sie begleitet. */
  const zeigeLook = (leise = false) => {
    const { farbe, form } = look();
    merke(NAME, { farbe: farbe ?? "", form, rest } satisfies Gemerkt);
    merkeLook({ farben: farben(), form, laenge: rest * heute() });
    void aktualisiere(leise);
  };
  const istGestaltet = () => Boolean(finde("look").textContent);

  werkzeuge.addEventListener("change", ({ target }) => {
    if (!(target instanceof HTMLInputElement)) return;
    if (target.name === "atelier-ton") {
      straehne?.faerbe(farben());
      trageFarbe(ton());
    } else if (target.name === "atelier-form") {
      straehne?.forme(look().form);
    } else {
      rest = 1;
      straehne?.wachse(heute());
      meldeHaarlaenge(target.value, target);
    }
    zeigeLook();
  });
  beachteHaarlaenge(atelier, (laenge) => {
    if (!waehle("laenge", laenge)) return;
    // „Ein Viertel kürzer“ bleibt ein Viertel, nur eben vom Haar, wie es wirklich ist.
    if (rest < 1) rest = Math.max(rest, KUERZESTER_REST / heute());
    straehne?.wachse(rest * heute());
    if (istGestaltet()) zeigeLook(true);
  });
  kuerzer.addEventListener("click", () => {
    schneideBei((rest - SCHNITTWEITE) * heute());
  });
  nachwachsen.addEventListener("click", () => {
    schneideBei(heute());
    // Die Schaltfläche verschwindet, der Fokus braucht einen neuen Platz.
    kuerzer.focus({ preventScroll: true });
  });

  /* Streichen kämmt, Tippen schneidet. Wer dabei weiter als ein paar Pixel kommt, hat gekämmt. */
  let druck = { x: 0, y: 0 };
  const imHaar = (event: MouseEvent) =>
    event.target instanceof Element && !event.target.closest("[data-atelier-wahl], a, button");
  atelier.addEventListener("pointerdown", ({ clientX, clientY }) => {
    druck = { x: clientX, y: clientY };
  });
  atelier.addEventListener("click", (event) => {
    const { clientX, clientY } = event;
    if (!imHaar(event) || Math.hypot(clientX - druck.x, clientY - druck.y) > 8) return;
    const stelle = straehne?.stelleUnter(clientX, clientY);
    if (stelle !== null && stelle !== undefined) schneideBei(stelle);
  });
  atelier.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || !straehne) return;
    const stelle = imHaar(event) ? straehne.stelleUnter(event.clientX, event.clientY) : null;
    straehne.zeigeSchnitt(
      stelle !== null && stelle > KUERZESTER_REST && stelle < rest * heute() ? stelle : null,
    );
  });
  atelier.addEventListener("pointerleave", () => straehne?.zeigeSchnitt(null));

  /* ---------- Start ---------- */

  /** Ohne Haar steht hier ein Bild; Look, Preis und Termin funktionieren trotzdem. */
  const zeigeErsatz = () => {
    straehne = null;
    canvas.hidden = true;
    finde("ersatzbild").hidden = false;
  };
  canvas.addEventListener("webglcontextlost", zeigeErsatz);

  const starte = async () => {
    const anfang = { farben: farben(), look: look(), laenge: rest * heute() };
    const { starteHaarstraehne } = await import("@/scripts/haarstraehne");
    straehne = await starteHaarstraehne(
      canvas,
      { ton: anfang.farben, form: anfang.look.form, laenge: anfang.laenge },
      { text: finde("atelier-text"), auswahl: finde("atelier-wahl") },
    );
    if (!straehne) {
      zeigeErsatz();
      return;
    }
    // Während des Ladens kann schon jemand gewählt haben.
    if (farben().join() !== anfang.farben.join()) straehne.faerbe(farben());
    if (look().form !== anfang.look.form) straehne.forme(look().form);
    if (rest * heute() !== anfang.laenge) straehne.wachse(rest * heute());
    canvas.dataset["bereit"] = "";
  };

  // Laden und Übersetzen kosten Zeit und beginnen deshalb erst beim Scrollen zur Strähne.
  const beobachter = new IntersectionObserver(
    (eintraege) => {
      // Mehrere Meldungen können gebündelt kommen; die erste ist dann oft schon überholt.
      if (!eintraege.some(({ isIntersecting }) => isIntersecting)) return;
      beobachter.disconnect();
      starte().catch(zeigeErsatz);
    },
    { rootMargin: "0px 0px -1px" },
  );
  beobachter.observe(atelier);

  // Ein freier Termin bleibt nicht frei: Das Angebot geht mit der Zeit und mit anderen Tabs.
  const frischeAuf = () => {
    if (istGestaltet() && document.visibilityState === "visible") void aktualisiere(true);
  };
  document.addEventListener(TERMINE_GEAENDERT, frischeAuf);
  document.addEventListener("visibilitychange", frischeAuf);
  window.addEventListener("storage", frischeAuf);
  setInterval(frischeAuf, 60_000);

  // Ein Neuladen oder ein Blick ins Impressum nimmt niemandem seinen Look.
  waehle("laenge", gemerkteHaarlaenge() ?? "");
  const gemerkt = erinnere(NAME) as Gemerkt | null;
  if (gemerkt) {
    waehle("ton", gemerkt.farbe);
    waehle("form", gemerkt.form);
    rest = Math.min(1, Math.max(gemerkt.rest, KUERZESTER_REST / heute()));
    trageFarbe(ton());
    zeigeLook(true);
  }
  werkzeuge.hidden = false;
  ergebnis.hidden = false;
}
