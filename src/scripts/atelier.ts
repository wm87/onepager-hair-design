import { formatDauer, formatZeitpunkt, inOrtszeit, plusTage, type Tag } from "@/lib/kalender";
import {
  beschreibeLook,
  KUERZESTER_REST,
  leistungFuer,
  reichweite,
  type Form,
  type Look,
} from "@/lib/look";
import { ersterFreierTermin, type Belegung } from "@/lib/termine";
import { meldeHaarlaenge } from "@/scripts/haarlaenge";
import { merkeLook } from "@/scripts/locke";
import type { Haarstraehne } from "@/scripts/haarstraehne";
import type { Farbton } from "@/scripts/haarzeichner";
import { leseTermindaten } from "@/scripts/termindaten";
import { erstelleFinder } from "@/scripts/terminelemente";
import { erstelleTerminquelle } from "@/scripts/terminquelle";
import { alsBelegung, ladeTermine, TERMINE_GEAENDERT } from "@/scripts/terminspeicher";

/** So viel fällt mit jedem Druck auf „Schneiden“, gemessen am heutigen Haar. */
const SCHNITTWEITE = 0.12;

/** Farben für Schmuck auf der ganzen Seite; Texte behalten ihre geprüften Kontraste. */
const trageFarbe = ([, grundton, mitte]: Farbton) => {
  const { style } = document.documentElement;
  style.setProperty("--haarton", mitte);
  style.setProperty("--haarton-dunkel", grundton);
};

/** Das Haaratelier: Was man mit der Strähne macht, wird zum Look, zum Preis und zum Termin. */
export function initAtelier(): void {
  const atelier = document.querySelector<HTMLElement>("[data-atelier]");
  const daten = leseTermindaten();
  if (!atelier || !daten) return;

  const { finde, findeAls } = erstelleFinder(atelier);
  const { termine: zuordnung, startton } = daten.atelier;
  const canvas = atelier.querySelector("canvas");
  if (!canvas) return;
  const werkzeuge = finde("werkzeuge");
  const nachwachsen = findeAls(HTMLButtonElement, "nachwachsen");
  const nehmen = atelier.querySelector<HTMLAnchorElement>("[data-termin-nehmen]");
  const andereZeit = atelier.querySelector<HTMLAnchorElement>("[data-andere-zeit]");
  const leistungen = daten.gruppen.flatMap((gruppe) => gruppe.leistungen);
  const quelle = erstelleTerminquelle(daten);

  const gewaehlt = (name: string) =>
    werkzeuge.querySelector<HTMLInputElement>(`input[name="atelier-${name}"]:checked`);
  const farben = () => (gewaehlt("ton")?.dataset["farben"]?.split(" ") ?? startton) as Farbton;
  const heute = () => reichweite(gewaehlt("laenge")?.value ?? "");
  let straehne: Haarstraehne | null = null;
  /** So viel vom heutigen Haar ist noch da, 1 heißt ungeschnitten. */
  let rest = 1;

  const look = (): Look => ({
    farbe: gewaehlt("ton")?.value ?? null,
    laenge: gewaehlt("laenge")?.value ?? "",
    schnitt: 1 - rest,
    form: (gewaehlt("form")?.value ?? "glatt") as Form,
  });

  /* ---------- Angebot ---------- */

  let kalender: { geladenAm: Tag; belegungen: Promise<Belegung[]> } | null = null;
  /** Belegungen des Salons, höchstens einmal am Tag geladen; eigene Termine kommen frisch dazu. */
  const ladeBelegungen = async (heutigerTag: Tag) => {
    if (kalender?.geladenAm !== heutigerTag) {
      const bis = plusTage(heutigerTag, daten.regeln.maxTageImVoraus);
      kalender = {
        geladenAm: heutigerTag,
        belegungen: quelle.ladeBelegungen(heutigerTag, bis),
      };
    }
    try {
      return await kalender.belegungen;
    } catch {
      // Beim nächsten Mal wird es wieder versucht; Preis und Dauer stehen auch ohne Kalender fest.
      kalender = null;
      return null;
    }
  };

  const zeigeAngebot = (...zeilen: string[]) => {
    finde("angebot").replaceChildren(
      ...zeilen.map((text) => Object.assign(document.createElement("span"), { textContent: text })),
    );
  };

  let vorgang = 0;
  const aktualisiere = async () => {
    const nummer = ++vorgang;
    const wunsch = look();
    const zeile = beschreibeLook(wunsch, {
      laenge: gewaehlt("laenge")?.dataset["name"] ?? "",
      form: gewaehlt("form")?.dataset["name"] ?? "",
    });
    finde("look").textContent = zeile;
    nachwachsen.hidden = rest === 1;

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

    const jetzt = inOrtszeit(new Date());
    const belegungen = nehmen ? await ladeBelegungen(jetzt.tag) : null;
    if (nummer !== vorgang) return;
    const mitglieder = daten.mitglieder.filter(({ leistungen: kann }) =>
      kann.includes(leistung.id),
    );
    const frei =
      belegungen &&
      ersterFreierTermin({
        dauer,
        mitglieder,
        belegungen: [...belegungen, ...(ladeTermine(jetzt) ?? []).map(alsBelegung)],
        regeln: daten.regeln,
        jetzt,
      });
    const person = mitglieder.find(({ id }) => id === frei?.mitglied)?.name;
    zeigeAngebot(
      titel,
      angabe,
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
      wunsch: `Mein Look: ${zeile}`,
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
  const zeigeLook = () => {
    merkeLook({ farben: farben(), form: look().form, laenge: rest * heute() });
    void aktualisiere();
  };

  werkzeuge.addEventListener("change", ({ target }) => {
    if (!(target instanceof HTMLInputElement)) return;
    if (target.name === "atelier-ton") {
      straehne?.faerbe(farben());
      trageFarbe(farben());
    } else if (target.name === "atelier-form") {
      straehne?.forme(look().form);
    } else {
      rest = 1;
      straehne?.wachse(heute());
      meldeHaarlaenge(target.value, target);
    }
    zeigeLook();
  });
  finde("kuerzer").addEventListener("click", () => {
    schneideBei((rest - SCHNITTWEITE) * heute());
  });
  nachwachsen.addEventListener("click", () => {
    schneideBei(heute());
    // Die Schaltfläche verschwindet, der Fokus braucht einen neuen Platz.
    finde("kuerzer").focus({ preventScroll: true });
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

  const starte = async () => {
    const anfang = { farben: farben(), look: look(), laenge: rest * heute() };
    const { starteHaarstraehne } = await import("@/scripts/haarstraehne");
    straehne = await starteHaarstraehne(
      canvas,
      { ton: anfang.farben, form: anfang.look.form, laenge: anfang.laenge },
      { text: finde("atelier-text"), auswahl: finde("atelier-wahl") },
    );
    if (!straehne) {
      // Ohne WebGL steht hier ein Bild; Look, Preis und Termin funktionieren trotzdem.
      canvas.hidden = true;
      finde("ersatzbild").hidden = false;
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
      void starte();
    },
    { rootMargin: "0px 0px -1px" },
  );
  beobachter.observe(atelier);
  document.addEventListener(TERMINE_GEAENDERT, () => void aktualisiere());
  werkzeuge.hidden = false;
}
