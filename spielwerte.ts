// Werte dieses Spiels für die Vorlage (erste Datei in pxt.json, noch vor den Kerndateien).
// Die Kerndateien lesen sie; die Namen hier dürfen sich nicht ändern.

namespace SpielWerte {
    export const ID = "zahlenbaendiger"       // = "name" in pxt.json; Spielstand und Einstellungen hängen daran
    export const TITEL = "ZAHLEN|BÄNDIGER"   // Schriftzug dieser Fassung im Titel, „|“ = Zeilenumbruch
    export const STAND_VERSION = 1     // nur erhöhen, wenn sich die Felder des Spiels im Spielstand ändern
    export const STAND_GROESSE = 88    // 56 Bytes für die Vorlage + 32 Bytes für das Spiel
    export const BESTENLISTE_MIN_PUNKTE = 500 // ab 500 Punkten kommt man mit drei Buchstaben in die Bestenliste

    // Farbrollen der Oberfläche = Nummern in der Palette; sie gelten in jeder Palette der fünf Sektoren gleich
    export const FARBE_GRUND = 15      // TINTE (#06080f): Leiste, Konsole, Kästen, Balken im Intro
    export const FARBE_TEXT = 1        // WEISS (#ffffff)
    export const FARBE_AKZENT = 2      // AKZENT: die Farbe des Sektors
    export const FARBE_AKZENT_TEXT = 15 // dunkler Text auf dem hellen Akzent des Sektors
    export const FARBE_MATT = 8        // MATT (#9aa3b5)
    export const FARBE_RAHMEN = 9      // RAHMEN (#4a5570)
    // Gelb; die Vorlage liest es nicht mehr (die Studiokarte zeigt die Figur), es bleibt nur für die Schnittstelle
    export const FARBE_ZEICHEN = 4

    // Palette von Sektor 1 LOGIN (Terminalgrün), 48 Bytes (16 x Rot, Grün, Blau) = "palette" in
    // pxt.json, gleiche Reihenfolge
    export const PALETTE = hex`
        000000 ffffff 35e07a 148a46 f5e04b 0f2a1c 7df0a8 ff3b4a
        9aa3b5 4a5570 06160e 0d3321 9dffc8 b8ff5c 2a1440 06080f`
}
