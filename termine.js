/* TERMINE: nur diese Liste bearbeiten.
   Datum als Jahr-Monat-Tag. Bei mehreren Tagen zusätzlich "bis" angeben.
   "zeit" und "ort" können fehlen. Vergangene Termine verschwinden von selbst. */
const TERMINE = [
  { datum: "2026-12-29", zeit: "ab 18 Uhr", titel: "5. Hüttenparty", ort: "Kellerberg Zandt", text: "Après-Ski-Hits, Essen und Getränke. Gegen 19:30 Uhr läuten die Zandtner Wolferer den Wolf aus." },
  { datum: "2027-07-03", bis: "2027-07-04", titel: "75-jähriges Gründungsfest", ort: "Zandt", text: "Der 1. Schützenverein Zandt feiert Geburtstag. Das Programm folgt." },
];

{
  const heute = new Date();
  heute.setHours(0, 0, 0, 0);
  const format = new Intl.DateTimeFormat("de-DE", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
  const tag = datum => new Date(datum + "T00:00");

  const kommende = TERMINE
    .map(t => ({ ...t, start: tag(t.datum), ende: tag(t.bis || t.datum) }))
    .filter(t => t.ende >= heute)
    .sort((a, b) => a.start - b.start);

  const el = (name, text) => {
    const e = document.createElement(name);
    e.textContent = text;
    return e;
  };

  for (const liste of document.querySelectorAll("[data-termine]")) {
    const auswahl = kommende.slice(0, Number(liste.dataset.termine) || undefined);
    liste.replaceChildren(...auswahl.map(t => {
      const zeile = document.createElement("li");
      const datum = el("time", t.bis ? format.formatRange(t.start, t.ende) : format.format(t.start));
      datum.dateTime = t.datum;
      const inhalt = document.createElement("div");
      inhalt.append(el("h3", t.titel), el("span", [t.zeit, t.ort].filter(Boolean).join(", ")), el("p", t.text));
      zeile.append(datum, inhalt);
      return zeile;
    }));
    if (!auswahl.length) liste.append(el("li", "Die neuen Termine stehen hier in Kürze."));
  }
}
