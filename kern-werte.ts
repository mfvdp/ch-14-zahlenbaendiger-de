// Vorlage der Calliope-Hacker-Spiele: Grundwerte und Testschalter, die alle Spiele gemeinsam haben.
// Die Werte nur dieses Spiels (Name, Größe des Spielstands, Farben, Palette) stehen in der Datei mit den Spielwerten.
// Sie steht in pxt.json VOR dieser Datei. Hier stehen nur Festlegungen, kein Befehl wird sofort ausgeführt.
// Zeiten in Millisekunden (ms), Farben als Nummer in der Palette. Ändere diese Datei nicht in einem einzelnen Spiel:
// Sie ist in allen Spielen gleich. Zum Ausprobieren eine Kopie mit anderen Schaltern bauen.

namespace Kern {
    // ---- Testschalter. Für jede veröffentlichte Spieldatei gelten die Werte in Klammern. ----
    export const INTRO = true            // false: ohne Intro und Studiokarte (veröffentlicht: true)
    // Zeile unten links: Bilder pro Sekunde, Zeit pro Bild, Zustand, Objekte (veröffentlicht: false)
    export const DIAGNOSE = false
    // Nummer eines Zustands: nach dem Start sofort dorthin springen (veröffentlicht: -1)
    export const TEST_START_ZUSTAND = -1
    // das Intro beginnt erst an dieser Stelle, zum Testen einer Szene (veröffentlicht: 0)
    export const INTRO_START_MS = 0
    export const TASTEN_PROTOKOLL = false // schreibt jeden gezählten Tastendruck in die Konsole (veröffentlicht: false)
    export const ZUSTAND_PROTOKOLL = false // schreibt jeden Wechsel des Zustands in die Konsole (veröffentlicht: false)

    // ---- Bildschirm ----
    export const BILD_BREITE = 160, BILD_HOEHE = 120
    // Schrift font8 und font5: 6 Pixel pro Zeichen, 26 Zeichen pro Zeile
    export const ZEICHEN_BREITE = 6

    // ---- Hauptschleife ----
    export const MAX_BILDZEIT_MS = 50                // die Zeit pro Bild wird auf 0 bis 50 ms begrenzt
    export const ZEITSCHRITT_MS = 10                 // empfohlener fester Zeitschritt eines Spiels
    export const MAX_ZEITSCHRITTE_PRO_BILD = 5       // mit ZEITSCHRITT_MS: höchstens 50 ms Spielzeit pro Bild

    // ---- Intro, Studiokarte, Titel ----
    export const UEBERSPRINGEN_AB_MS = 500           // A oder B überspringt das Intro ab 500 ms
    export const INTRO_GROESSTER_ZEITSCHRITT_MS = 250 // größter Zeitsprung, den das Intro pro Bild mitmacht
    export const STUDIO_MS = 6000                    // Studiokarte „Calliope Hacker präsentiert“
    export const STUDIO_UEBERSPRINGEN_MS = 1500      // die Karte lässt sich 1,5 s nach dem Start mit A oder B verlassen
    // der Schriftzug des Titels fällt herein; danach erscheinen Menü und Tasten
    export const TITEL_AUFTRITT_MS = 1500
    export const TIPPEN_MS_PRO_ZEICHEN = 40          // Untertitel erscheinen Buchstabe für Buchstabe
    export const UNTERTITEL_GLEITEN_MS = 120         // der Untertitel-Streifen gleitet hoch

    // ---- Menüs, Spielende, Kürzel ----
    // so lange zählen A und B nach dem Spielende und bei den Kürzeln nicht
    export const SPIELENDE_SPERRE_MS = 600
    export const KUERZEL_WIEDERHOLEN_NACH_MS = 400, KUERZEL_WIEDERHOLEN_MS = 150
    export const BESTENLISTE_PLAETZE = 5

    // ---- Banner und kurze Einblendungen ----
    export const BANNER_SCHLANGE = 3, BANNER_MS = 1500, BANNER_AUF_MS = 120
    export const EINBLENDUNG_MS = 400, EINBLENDUNG_HOEHE = 10

    // ---- Tutorial ----
    // nach 40 s gilt ein Schritt als geschafft (so bleibt niemand stecken)
    export const TUT_SCHRITT_MAX_MS = 40000
    export const TUT_ABBRUCH_HALTEN_MS = 1500        // so lange RUNTER halten, um das Tutorial zu verlassen
    export const TUT_MELDUNG_MS = 800                // Banner „Super!“, „Nochmal!“ oder „Zu früh!“
    export const TUT_SCHRITT_PAUSE_MS = 1500         // Pause nach einem geschafften Schritt
    export const TUT_HINWEIS_BLINKEN_MS = 900
    export const TUT_TASTE_BLINKEN_MS = 333          // das Tastensymbol blinkt 3-mal pro Sekunde

    // ---- Ton ----
    export const LAUTSTAERKE_RASTEN = [0, 64, 128, 192, 255]
    export const LAUTSTAERKE_START_RASTE = 3         // Lautstärke 192
    export const MUSIK_ZU_SPAET_MS = 100             // Noten, die schon so lange zu spät sind, werden ausgelassen

    // ---- Schutz vor Lichtblitzen ----
    // ein Blitz über den ganzen Bildschirm höchstens einmal pro Sekunde
    export const BLITZ_ABSTAND_MS = 1000
}
