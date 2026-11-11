// Textkatalog des Spiels SpielTexte.katalog: 67 Schlüssel. Die 35 Schlüssel des Grundkatalogs kommen aus kern-texte.ts.
//
// Ein Text je Schlüssel, jede Zeile mit „// max N“: So viele Zeichen passen an ihre Stelle. Ein Prüfprogramm zählt
// alle Einträge, zusammen 102.
//
// Nur Zeichen der Schrift font8 (ASCII und Umlaute); keine typografischen Anführungszeichen, Striche oder
// Auslassungspunkte. Ein Platzhalter {0} zählt als 3 Zeichen.
//
// Überall abgerufen mit Texte.text(schluessel) oder Texte.fuelle(schluessel, a, b).

namespace SpielTexte {
    // Spiel.bannerZeile legt beim Spielen zwei Zeilen dazu: "#S" (aus SECTOR_N) und "#W" (aus WAVE_CLEAN), jeweils mit
    // der Zahl schon eingesetzt. Ein Banner bekommt nämlich nur einen Schlüssel und holt seinen Text erst beim
    // Zeichnen. Diese zwei Zeilen sind keine Schlüssel des Katalogs und werden nicht geprüft.
    export const katalog: { [schluessel: string]: string } = {
        // ---- Untertitel im Intro, Szenen 1 bis 6 (zeile und zeile2 in Kino.introSzenen)
        "I1A": "Nachtdienst. Alles ruhig.", // max 26
        "I1B": "Bis der Scanner anschlägt.", // max 26
        "I2A": "Der Hacker schläft nicht.", // max 26
        "I2B": "Alarm. Der Kern brennt.", // max 26
        "I3A": "Datenströme. Ruhig.", // max 26
        "I3B": "Dann wird alles rot.", // max 26
        "I4A": "Zahlen stürzen zum Kern.", // max 26
        "I4B": "2 Ringe weg. Noch einer.", // max 26
        "I5A": "Vier Bits. Ein Klick.", // max 22
        "I5B": "Lesen. Kippen. Feuern.", // max 24
        "I6A": "5 Sektoren, 5 Firewalls.", // max 26
        "I6B": "Rette den Kern.", // max 18
        // ---- Titelmenü (höchstens 11 Zeichen)
        "MENU_SECTORS": "Sektoren", // max 11
        "MENU_ENDLESS": "Endlos", // max 11
        // Banner zum Start des Endlos-Modus, in Großbuchstaben wie jedes Banner
        "ENDLESS_IN": "ENDLOS", // max 16
        // Namen der Sektoren: Sektorwahl und Sektorkarte (SC_NEXT); die Leiste zeigt nur S1 bis S5
        "SEC_1": "LOGIN", // max 11
        "SEC_2": "ARCHIV", // max 11
        "SEC_3": "NETZ", // max 11
        "SEC_4": "KERNEL", // max 11
        "SEC_5": "KERNZONE", // max 11
        // ---- Leiste und Banner (Banner höchstens 24 Zeichen)
        "HUD_WAVE": "W{0}", // max 5
        "SECTOR_N": "SEKTOR {0}", // max 16
        "WAVE_CLEAN": "SAUBER! +{0}", // max 18
        "PERFECT": "PERFEKT!", // max 10
        "BOSS_IN": "FIREWALL!", // max 14
        "BOSS_LAYER": "ZWEITE SCHICHT!", // max 18
        "BOSS_DOWN": "FIREWALL GEKNACKT!", // max 18
        "GO_CORE": "KERN VERLOREN!", // max 18
        // ---- Sektorkarte und Schlusskarte
        "SC_DONE": "SEKTOR {0} SICHER!", // max 20
        "SC_NEXT": "Weiter:", // max 10
        "END_TITLE": "SYSTEM SICHER!", // max 16
        "END_LINE": "Der Kern hält. Danke!", // max 22
        // ---- Erste Hinweise: Banner, wenn eine Paketart zum ersten Mal kommt, dazu 1,5 Sekunden langsameres Spiel
        "HINT_HEX": "HEX: A-F = 10-15!", // max 24
        "HINT_MIRROR": "SPIEGEL: 15 MINUS ZAHL!", // max 24
        "HINT_DOUBLE": "DOPPELT: ZAHL FÜR ZAHL!", // max 24
        "HINT_XOR": "XOR: NUR UNGLEICHE BITS!", // max 24
        "HINT_8BIT": "B: NIBBLE WECHSELN! x16", // max 24
        "HINT_SPLIT": "SPLITTER: ZERFÄLLT IN 2!", // max 24
        "HINT_EMP": "EMP: RÄUMT ALLES!", // max 24
        "HINT_OVER": "OVERCLOCK: ZEITLUPE!", // max 24
        "HINT_AUTO": "AUTOBIT: LINKS STIMMT!", // max 24
        "HINT_BOSS": "FIREWALL: LINKS ZUERST!", // max 24
        "HINT_JAM": "FEHLSCHUSS: PORT ZU!", // max 24
        "HINT_LEAK": "KERNTREFFER: RING WEG!", // max 24
        // ---- Tutorial: Titel der Schritte (höchstens 20 Zeichen), Hinweise (26), Meldungen (18)
        "TUT_1": "Ein Bit", // max 20
        "TUT_1H": "LINKS: Bit 8 leuchtet auf.", // max 26
        "TUT_2": "Feuer", // max 20
        "TUT_2H": "A schießt auf die 8.", // max 26
        "TUT_3": "Zahlen bauen", // max 20
        "TUT_3H": "5 = 4 + 1: OBEN, RECHTS, A", // max 26
        "TUT_4": "Nur ein Bit", // max 20
        "TUT_4H": "7 = 5 + 2: nur UNTEN, A!", // max 26
        "TUT_5": "Das unterste zuerst", // max 20
        "TUT_5H": "B löscht. Erst die 12!", // max 26
        "TUT_6": "Welle", // max 20
        "TUT_6H": "6 Pakete. Halte den Kern!", // max 26
        "TUT_WRONG": "Falsches Muster!", // max 18
        "TUT_MOREBITS": "Mehr als ein Bit!", // max 18
        "TUT_LOWEST": "Das untere zuerst!", // max 18
        // ---- Sektorwahl. SEL_LOCKED steht auch im Kasten „Endlos verschlossen“: 144 Pixel innen, also höchstens 24
        // Zeichen mit {0} als einer Ziffer
        "SEL_TITLE": "Sektoren", // max 12
        "SEL_LOCKED": "Erst Sektor {0} schaffen", // max 24
        "SEL_KEYS": "A: Start   B: Zurück", // max 24
        // ---- Zeilen beim Spielende (Beschriftungen höchstens 14 Zeichen)
        "GO_SECTOR": "Sektor", // max 9
        "GO_WAVE": "Welle", // max 9
        "GO_NEXT": "Neues Ziel", // max 14
        "GO_FIREWALL": "Firewall", // max 9
        "GO_COMBO": "Kombo", // max 9
    }
}
