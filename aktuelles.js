/* AKTUELLES: nur diese Liste bearbeiten.
   Neue Meldung oben einfügen. "bild", "alt" und "link" können fehlen.
   Bilder liegen im Ordner "bilder". Ein neuer Absatz beginnt mit \n */
const AKTUELLES = [
  {
    datum: "2026-12-06",
    titel: "Einladung zur 5. Hüttenparty",
    bild: "bilder/huettenparty-2026.jpg",
    alt: "Plakat zur Hüttenparty am Kellerberg Zandt am 29. Dezember 2026, Beginn 18 Uhr",
    text: "Am 29. Dezember 2026 feiern wir ab 18 Uhr am Kellerberg in Zandt. Gegen 19:30 Uhr läuten die Zandtner Wolferer den Wolf aus.\nFür Essen, Getränke und Après-Ski-Musik ist gesorgt. Neu auf der Karte sind unter anderem Flying Hirsch, Wuidschütz und Knackersemmeln.",
    link: "https://www.instagram.com/1.sv_zandt/reel/DgnLY33OAv2/"
  },
  {
    datum: "2026-11-22",
    titel: "Jahreshauptversammlung 2026",
    bild: "bilder/jahreshauptversammlung-2026.jpg",
    alt: "Geehrte Mitglieder und Vorstandschaft bei der Jahreshauptversammlung 2026",
    text: "Am 14. November trafen wir uns zum Rehragoutessen und zur Jahreshauptversammlung. 1. Schützenmeister Matthias Seidl berichtete über die elektrischen Schießstände, die wir diesen Winter einbauen, und über das Gründungsfest am 3. und 4. Juli 2027.\nFür ihre Vereinstreue wurden geehrt: Emily Holzer (10 Jahre), Martin Holzapfel und Heinz Kraus (25 Jahre), Ludwig Klement und Sabine Prasch (40 Jahre) sowie Alois und Walter Dorner (50 Jahre).\nDas Protektorabzeichen erhielten Gerhard Greimel und Julia Irlbeck, das große Gauehrenzeichen Bernhard Preischl, Herbert Deser, Katrin Dorner, Stefan Wenzl und Martin Wenzl.",
    link: "https://www.instagram.com/1.sv_zandt/p/DgDM61CiN9X/"
  },
  {
    datum: "2026-09-11",
    titel: "Spende für die Schützenjugend",
    text: "Zum ersten Training nach der Sommerpause besuchte uns die Flammrieder Dorfgemeinschaft. Sie übergab unserer Jugend 150 Euro aus dem Erlös des Flammrieder-Feldweg-Fests. Vielen Dank dafür!",
    link: "https://www.instagram.com/1.sv_zandt/p/DdKZobTIkGs/"
  },
  {
    datum: "2026-07-14",
    titel: "Neue Schützenkönigin und Gemeindemeister",
    text: "Beim Kellerbergfest haben wir unsere Majestäten proklamiert. Schützenkönigin 2026 ist Julia Irlbeck mit einem 28,4-Teiler, vor Johann Vogl und Alois Dorner.\nDie Gemeindemeisterschaft gewannen die Schatzbergschützen Harrling, gefolgt von der Vorstandschaft des FC Zandt und dem Team Früchtl. Bester Einzelschütze wurde Martin Laumer aus Harrling.",
    link: "https://www.instagram.com/1.sv_zandt/p/Daw7LxiCB-a/"
  },
  {
    datum: "2026-05-31",
    titel: "Bernhard Preischl ist 2. Landkreisritter",
    bild: "bilder/landkreisritter-2026.jpg",
    alt: "Bernhard Preischl mit seinem Pokal",
    text: "Mit der Luftpistole setzte sich Bernhard Preischl gegen mehr als 400 Teilnehmer durch und wurde 2. Landkreisritter. Geehrt wurde er beim 100-jährigen Gründungsfest der Edelweißschützen Radling. Wir gratulieren!",
    link: "https://www.instagram.com/1.sv_zandt/p/DZAormziBla/"
  }
];

{
  const format = new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "long", year: "numeric" });
  const el = (name, text) => {
    const e = document.createElement(name);
    if (text) e.textContent = text;
    return e;
  };

  const zeige = meldungen => {
    for (const liste of document.querySelectorAll("[data-aktuelles]")) {
      const kurz = Number(liste.dataset.aktuelles);
      const auswahl = [...meldungen].sort((a, b) => b.datum.localeCompare(a.datum)).slice(0, kurz || undefined);
      liste.replaceChildren(...auswahl.map(m => {
        const artikel = el("article");
        if (m.bild) {
          const bild = el("img");
          bild.src = m.bild;
          bild.alt = m.alt || "";
          artikel.append(bild);
        }
        const inhalt = el("div");
        const datum = el("time", format.format(new Date(m.datum + "T00:00")));
        datum.dateTime = m.datum;
        const absaetze = m.text ? m.text.split("\n") : [];
        inhalt.append(datum, el("h3", m.titel), ...(kurz ? absaetze.slice(0, 1) : absaetze).map(t => el("p", t)));
        if (m.link && !kurz) {
          const link = el("a", "Beitrag auf Instagram ansehen");
          link.href = m.link;
          inhalt.append(link);
        }
        artikel.append(inhalt);
        return artikel;
      }));
    }
  };

  zeige(AKTUELLES);

  // Beiträge mit #svzandt, die GitHub automatisch von Instagram holt. Meldungen aus der Liste oben haben Vorrang.
  const kennung = link => (link || "").match(/\/(?:p|reel)\/([^/?]+)/)?.[1];
  fetch("instagram.json")
    .then(antwort => antwort.ok ? antwort.json() : { beitraege: [] })
    .then(({ beitraege }) => {
      const vorhanden = new Set(AKTUELLES.map(m => kennung(m.link)));
      const neue = beitraege.filter(m => !vorhanden.has(kennung(m.link)));
      if (neue.length) zeige([...AKTUELLES, ...neue]);
    })
    .catch(() => {});
}
