// Gibt die Haken des Spiels an die Vorlage und startet damit das Spiel. Außer den Toneffekten in klang.ts (Klang.X =
// effekt(...)) führt nur diese Datei gleich beim Start Befehle aus.
//
// Die Vorlage (kern-ablauf.ts) zeigt Intro → Studiokarte mit der Figur des Calliope Hackers → Titel → Frage nach dem
// Tutorial → Menü, dazu Pause, drei Buchstaben für die Bestenliste, Spielende und Bestenliste.
//
// Wert für spielStart: 0 bis 5 Kampagne ab Sektor max(wert, 1) (0 kommt vom Ende des Tutorials, Ablauf.spiele(0)), 100
// Endlos (Werte.WERT_ENDLOS). Spiel.aktualisiere liefert Spiel.Ereignis.Ende, wenn der Lauf vorbei ist; dann gibt
// main.ts das Ergebnis an Ablauf.spielende.
//
// Es gibt keinen Haken titelZeile, er würde die Rekordzeile bei y 45 ersetzen. Die Zeile mit Sektor und Welle (zum
// Beispiel „S3 . W17“) zeichnet Kino.zeichneTitel.
//
// Kern.… sind Grundwerte der Vorlage (zum Beispiel Kern.ZEITSCHRITT_MS); den Kern, den du im Spiel verteidigst, findest
// du unter Namen wie KERN_MAX und zeichneKern (mehr dazu oben in werte.ts).

let laufModus = Spielart.Kampagne

Ablauf.starte({
    katalog: SpielTexte.katalog,
    start: () => { Grafik.richteEin(); Regeln.richteEin() },
    aussehen: Grafik.aussehen,
    introSzenen: Kino.introSzenen, introMusik: Klang.introMusik,
    introStart: Kino.introStart, introStopp: Kino.introStopp,
    titelBeginn: Kino.titelBeginn, titelZeichnen: Kino.zeichneTitel,
    titelMotiv: Klang.TITEL_MOTIV, titelTaktMs: Klang.TITEL_TAKT_MS,
    menue: [
        // das Menü hat fünf Einträge, die Vorlage zeigt sie in einer Spalte
        { schluessel: "MENU_SECTORS", aktion: Ablauf.AKTION_SEITE, wert: 0 },
        { schluessel: "MENU_ENDLESS", aktion: Ablauf.AKTION_SEITE, wert: 1 }, // Endlos ab Sektor 4 (Seiten.endlos)
        { schluessel: "MENU_TUTORIAL", aktion: Ablauf.AKTION_TUTORIAL },
        { schluessel: "MENU_SCORES", aktion: Ablauf.AKTION_BESTENLISTE },
        { schluessel: "MENU_INTRO", aktion: Ablauf.AKTION_INTRO }, // das Intro noch einmal ansehen
    ],
    seiten: [Seiten.sektoren, Seiten.endlos],
    spielStart: (wert: number) => {
        if (wert >= Werte.WERT_ENDLOS && Werte.TEST_SEKTOR == 0) {
            laufModus = Spielart.Endlos
            Spiel.starte(laufModus, 0, Zufall.neuerStartwert())
        } else {   // wert 0 = Ende des Tutorials (Ablauf.spiele(0)) → Sektor 1
            laufModus = Spielart.Kampagne
            Spiel.starte(laufModus, wert >= Werte.WERT_ENDLOS ? Werte.TEST_SEKTOR : Math.max(1, wert), 0)
        }
    },
    spielAktualisieren: (dt: number, i: Eingabe.TastenZustand) => {
        if (Spiel.aktualisiere(dt, i) == Spiel.Ereignis.Ende) {
            const r = Spiel.ergebnis()
            Ablauf.spielende(r.punkte, r.zusatz, r.gewertet)
        }
    },
    spielZeichnen: () => { Spiel.zeichne(); Leiste.zeichne(Spiel.ansicht(), false); Anzeige.zeichneObenauf() },
    spielPause: () => { },
    spielWeiter: () => { },
    verlassen: () => {              // Pause → neu starten oder zum Titel
        const r = Spiel.ergebnis()  // bucht beste Kombo und beste Welle (zweimal schadet nicht)
        if (r.gewertet !== false) { // spielendeRekord läuft hier nicht
            if (laufModus == Spielart.Endlos) {
                if (r.punkte > Spielstand.rekordEndlos()) Spielstand.setzeRekordEndlos(r.punkte)
            } else if (r.punkte > Spielstand.rekordKampagne()) Spielstand.setzeRekordKampagne(r.punkte)
        }
        Spiel.stoppe()
        return r
    },
    tutorial: SpielTutorial.plan,
    spielendeZeilen: Leiste.spielendeZeilen,
    spielendeRekord: Leiste.spielendeRekord,
    zusatzText: Leiste.zusatzText,
    testObjekte: Spiel.objektAnzahl,
})
