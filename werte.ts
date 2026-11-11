// Alle festen Zahlen des Spiels und die drei Aufzählungen Paket, Spielart und Phase.
//
// Hier stehen nur Festlegungen und keine Befehle von MakeCode. So können Prüfprogramme auf dem Computer diese Datei
// zusammen mit kern-zufall.ts, wellen.ts und regeln.ts laden und genau wie das Spiel rechnen. (Diese Prüfprogramme
// benutzen die Entwickler; sie liegen nicht in diesem Projekt.)
//
// Werte der Vorlage stehen NICHT noch einmal hier (zum Beispiel Kern.ZEITSCHRITT_MS, Kern.MAX_ZEITSCHRITTE_PRO_BILD,
// Kern.MAX_BILDZEIT_MS, die Zeiten der Banner und Einblendungen, Kern.SPIELENDE_SPERRE_MS, die Tasten
// Eingabe.LINKS bis Eingabe.MENUE).
//
// Zweimal „Kern“: Kern.… mit großem K und Punkt ist der Namensraum der Vorlage mit ihren Grundwerten (zum Beispiel
// Kern.ZEITSCHRITT_MS). Namen wie KERN_MAX, KERNLINIE_Y oder zeichneKern meinen dagegen den Kern auf dem Bildschirm,
// den du mit seinen drei Ringen verteidigst.
//
// Einheiten: ms (Millisekunden), px (Pixel), px/s (Pixel pro Sekunde), Nummern in der Palette (Namen in Grafik). Namen
// mit _B oder _H am Ende sind Breiten oder Höhen in Pixeln. Die Regeln rechnen Positionen in 1/10000 Pixel (Regeln.Q).

namespace Werte {
    // ---- Testschalter (ändere sie nur in einer Kopie zum Ausprobieren) ----
    // Größer als 0: spielStart(100) beginnt dann statt Endlos die Kampagne in diesem Sektor
    export const TEST_SEKTOR: number = 0
    // Größer als 0: im Startsektor gleich mit Welle 1 bis 6 beginnen; 7 = sofort zur Firewall
    export const TEST_WELLE: number = 0
    export const OHNE_RINGVERLUST: boolean = false // Kerntreffer kosten keinen Ring (zum Testen)
    export const PALETTEN_TAUSCH: boolean = true // false: immer nur die Palette von Sektor 1
    // Grenzen der Spuren und über jedem Paket das verlangte Muster als Bits
    export const SPUREN_ZEIGEN: boolean = false
    // Ausgabe im Browser (console.log): jedes Ereignis der Regeln (neues Paket, Treffer, Fehlversuch, Kerntreffer …)
    // mit der Nummer des Zeitschritts
    export const REGELN_PROTOKOLL: boolean = false
    // Sektorwahl: alle Sektoren offen (nur zum Anzeigen, wird nie gespeichert)
    export const ALLES_OFFEN: boolean = false
    // Zum Sparen auf dem Gerät, falls es dort zu langsam läuft. 0 = veröffentlichte Fassung. 1 = höchstens 12 Funken,
    // Warnlinie durchgezogen, Kern und Kernlinie pulsieren nicht. 2 = dazu nur halb so viele Spalten Datenregen im
    // Titel und die Flammenkante der Firewall ohne Zacken. 3 = wie 2.
    export const SPARMODUS: number = 0

    // ---- Aufteilung des Bildschirms ----
    export const LEISTE_H = 10, FELD_Y0 = 10, FELD_Y1 = 92, KERNLINIE_Y = 92, KONSOLE_Y = 94
    export const SPUREN = 6, SPUR_B = 24, SPUR_X0 = 8, PAKET_B = 22, PAKET_H = 12
    export const PAKET_X0 = 9 // Paket in Spur L bei x = PAKET_X0 + SPUR_B * L
    export const START_Y = -2, KERNTREFFER_Y = 80, WARNZONE_Y = 58,
        TUT_VERSATZ = 8, TUT_KERNTREFFER_Y = 72, TUT_WARNZONE_Y = 50
    export const SICHTBAR_Y = 8  // ab hier steht die Ziffer unter der Leiste und ist zu sehen
    export const PORT_X = 80, PORT_Y = 91, STRAHL_MS = 80
    export const ZELLE4_X0 = 38, ZELLE4_DX = 20, ZELLE4_B = 16, ZELLE8_X0 = 36
    export const ZELLE8_DX = 13, ZELLE8_LUECKE = 4, ZELLE8_B = 12
    export const ZELLE_Y = 95, ZELLE_H = 12, PFEIL_Y = 109,
        KERN_X = 18, KERN_Y = 106, KERN_RADIEN = [10, 7, 4]
    export const ZELLE4_ZIFFER_DX = 5, ZELLE8_ZIFFER_DX = 3, ZELLE_ZIFFER_DY = 2 // Ziffer in einer Zelle
    export const PFEIL4_DX = 4, PFEIL8_DX = 2                  // Pfeil unter einer Zelle
    export const KLAMMER_Y = 94                                 // 1 Pixel hohe Klammer über dem aktiven Nibble
    export const STATUS_X = 146, STATUS_Y = 96
    // Linien im Feld: zwei Datenlinien und die gestrichelte Warnlinie (10 Striche zu 8 Pixeln)
    export const DATENLINIE_Y1 = 25, DATENLINIE_Y2 = 41, WARNLINIE_Y = 70, WARN_STRICH = 8, WARN_STRICHE = 10
    // Puls der Kernlinie: zwei 8 Pixel lange Stücke laufen in 300 ms nach außen
    export const KERN_PULS_STUECK = 8, KERN_PULS_LAUF_MS = 300
    // gesperrter Port: Kernlinie gestrichelt, 4 Pixel an, 2 aus
    export const SPERRE_STRICH = 4, SPERRE_LUECKE = 2

    // ---- Regeln: Sperre, Kombo und Punkte je Paketart ----
    // Die Buchstaben sind die Kürzel der Paketarten: N normal, H Hex, M Spiegel, D Doppelt, X Xor, S Splitter. KIND
    // heißen die zwei Pakete, in die ein Splitter zerfällt; sie zählen wie normale Pakete.
    export const SPERRE_MS = 500, KOMBO_FENSTER_MS = 3500, KOMBO_STUFEN = [3, 6, 10, 15], BIT_BONUS = 15
    export const PUNKTE_N = 10, PUNKTE_H = 15, PUNKTE_M = 20, PUNKTE_D = 15
    export const PUNKTE_X = 25, PUNKTE_S = 20, PUNKTE_KIND = 10
    export const PUNKTE_SONDER = 10, PUNKTE_STEIN = 50, PUNKTE_EMP_JE = 10, PUNKTE_MAX = 999999
    export const PUNKTE_SONDE = 10                              // Treffer auf eine Sonde der Firewall
    export const SAUBER_PRO_SEKTOR = 100, PERFEKT_PRO_SEKTOR = 50
    export const FIREWALL_PRO_SEKTOR = 500, SCHLUSS_BONUS = 1000
    export const ENDLOS_WELLE_GRUND = 100, ENDLOS_WELLE_PRO = 10
    export const ENDLOS_FIREWALL_GRUND = 500, ENDLOS_FIREWALL_PRO = 50
    export const ENDLOS_PERFEKT = 50                            // Bonus für „PERFEKT!“ im Endlos-Modus
    export const KERN_MAX = 3, ERSTES_PAKET_MS = 600, PAKET_PLAETZE = 12, MAX_FUNKEN = 24
    export const KIPPEN_LOESCHEN_4BIT = 4 // B löscht alle Bits: das zählt wie viermal Kippen
    export const KIPPEN_NIBBLE = 0      // Nibble wechseln zählt nicht als Kippen
    export const KIPPEN_AUTOBIT = 0     // was Autobit umschaltet, zählt nicht als Kippen
    // Werte der Splitter: 3, 5, 6, 7 und 9 bis 15 (mindestens zwei Bits gesetzt). Die Liste steht
    // in wellen.ts (Wellen.SPLITTER_WERTE).
    export const HEX_MIN = 10, HEX_MAX = 15, SPIEGEL_MAX = 15, N8_MIN = 16, N8_MAX = 255

    // ---- Phasen und Uhren ----
    export const VORLAUF_MS = 1500, WELLE_GESCHAFFT_MS = 1500, FIREWALL_KOMMT_MS = 1500, FIREWALL_GEKNACKT_MS = 1500
    // Der Kernbruch dauert 1700 ms: So lange bleibt das Banner „KERN VERLOREN!“ (Kern.BANNER_MS = 1500) fast bis zum
    // Ende zu sehen.
    export const SEKTOR_SICHER_MS = 2500, SCHLUSS_MS = 3000, KERNBRUCH_MS = 1700, KARTE_MIN_MS = 600
    export const SCHLUSS_MIN_MS = 1000    // Schlusskarte: A oder B überspringt ab 1000 ms
    // „PERFEKT!“ (Einblendung und Ton) kommt 300 ms nach „SAUBER!“
    export const PERFEKT_VERZOEGERUNG_MS = 300
    export const HINWEIS_BREMSE_MS = 1500, HINWEIS_TEMPO_PROZENT = 30
    export const ZEITLUPE_MS = 6000, ZEITLUPE_TEMPO_PROZENT = 50, AUTOBIT_MS = 10000
    export const FIREWALL_Y0 = 10, STEIN_B = 24, STEIN_LUECKE = 2, FIREWALL_SCHUB_PX = 12, FIREWALL_FALL_PX = 6
    // Ein Stein ist 12 Pixel hoch. Die Firewall gleitet von y -14 herein und hat höchstens 6 Steine. Ihre Oberkante bei
    // y 80 heißt: Ihre Unterkante liegt auf der Kernlinie (80 + 12 = 92), sie trifft den Kern.
    export const STEIN_H = 12, FIREWALL_START_Y = -14, STEINE_MAX = 6, FIREWALL_KERNTREFFER_Y = 80
    // Zacken der Flammenkante über der Firewall
    export const FLAMMEN_DY = 3, FLAMMEN_ABSTAND = 6, FLAMMEN_ZACKE = 2
    export const SONDE_ALLE_MS = 4000, SONDEN_MAX = 2, WARN_BLINKEN_MS = 250
    export const STEIN_BLINKEN_MS = 250, KERN_PULS_MS = 1000
    export const SONDEN_MAX_ENDLOS = 3   // im Endlos-Modus ab der dritten Firewall (j ab 3)
    export const KERNTREFFER_ROT_MS = 300, VERSINKEN_MS = 200, STANDBILD_KERNTREFFER_MS = 0
    export const STANDBILD_STEIN_MS = 60, STANDBILD_KERNBRUCH_MS = 300
    export const WACKELN_KERNTREFFER = [200, 2], WACKELN_FIREWALL_UNTEN = [300, 3]
    export const WACKELN_GEKNACKT = [300, 3], WACKELN_KERNBRUCH = [400, 3], WACKELN_EMP = [150, 1]

    // ---- Effekte ----
    export const FUNKEN_TREFFER = 6, FUNKEN_TREFFER_MS = 250,
        FUNKEN_TEMPO_MIN = 40, FUNKEN_TEMPO_MAX = 80, FUNKEN_SCHWERKRAFT = 120
    export const FUNKEN_STEIN = 8, FUNKEN_STEIN_MS = 300, FUNKEN_KERNTREFFER = 10, FUNKEN_KERNTREFFER_MS = 300
    export const FUNKEN_GEKNACKT = 24, FUNKEN_GEKNACKT_MS = 500
    export const FUNKEN_KERN = 12, FUNKEN_KERN_MS = 600, FUNKEN_SPLITTER = 4
    // EMP-Ringe: Radius 10, 20 und 30, dazu wachsen alle drei in 400 ms um 90 Pixel
    export const EMP_RING_MS = 400, EMP_RING_R0 = 10, EMP_RING_DR = 10, EMP_RING_WACHSEN = 90
    export const EINBLENDUNG_KOMBO_X = 50, EINBLENDUNG_KOMBO_Y = 22,
        EINBLENDUNG_PERFEKT_X = 62, EINBLENDUNG_PERFEKT_Y = 50
    export const EINBLENDUNG_X_MIN = 4, EINBLENDUNG_Y_MIN = 12, EINBLENDUNG_X_MAX = 156 // Einblendungen bleiben im Feld
    // Die Einblendung der Kombo-Stufe beginnt bei y 22 und steigt um 10 Pixel bis y 12: nie in die Leiste (y 0 bis 9).
    //
    // Splitter: Die Punkte stehen EINBLENDUNG_SPLITTER_DY Pixel über dem Paket, weil die zwei neuen Pakete daneben in
    // gleicher Höhe erscheinen.
    export const EINBLENDUNG_SPLITTER_DY = 12

    // ---- Wellen und ihre Tabellen ----
    export const TEMPO_MAX_4BIT = 34, TEMPO_MAX_8BIT = 21,
        ANZAHL_MAX = 24, ABSTAND_MIN_MS = 1000, SPUR_ABSTAND_MIN_PX = 20
    // Endlos-Welle w: anzahl = min(12 + w / 4, 24), tempo = min(14 + w / 3, 21), jeweils ohne Rest geteilt
    export const ENDLOS_ANZAHL_GRUND = 12, ENDLOS_TEMPO_GRUND = 14
    // die beiden Teiler der Formeln darüber
    export const ENDLOS_ANZAHL_TEILER = 4, ENDLOS_TEMPO_TEILER = 3
    // Abstand zwischen zwei Paketen: max(2000 - 14 * w, 1000) ms
    export const ENDLOS_ABSTAND_GRUND_MS = 2000, ENDLOS_ABSTAND_MINUS_MS = 14
    // Von Welle 20 bis Welle 40 wandern die Anteile der Paketarten langsam von Wellen.ENDLOS_A zu Wellen.ENDLOS_B
    export const ENDLOS_MISCHUNG_START = 20, ENDLOS_MISCHUNG_ZIEL = 40
    // Steine der Endlos-Firewall j: min(4 + j, 6)
    export const ENDLOS_STEINE_START = 4
    // Tempo der Endlos-Firewall j: 2,5 + 0,25 * j Pixel pro Sekunde, hier mal 100
    export const ENDLOS_FIREWALL_TEMPO100_GRUND = 250, ENDLOS_FIREWALL_TEMPO100_PRO = 25
    // ab der dritten Endlos-Firewall (j ab 3): 4,0 Pixel pro Sekunde
    export const ENDLOS_FIREWALL_TEMPO100_SCHNELL = 400, ENDLOS_FIREWALL_SCHNELL_J = 3
    // damit jede Zahl auf ein Paket passt (höchstens drei Zeichen)
    export const XOR_MAX = 9, DOPPELT_MAX = 9, SONDER_MIN = 1, SONDER_MAX = 15
    // Null-Pakete: höchstens eines je angefangene zehn normale Pakete (etwa 10 %). Die Regel steht in
    // Regeln.brichtRegel; diese Zahl liest das Spiel nicht.
    export const NULLEN_MAX_PROZENT = 10
    // Eine Firewall braucht mindestens 17,5 s bis zum Kern (70 Pixel geteilt durch ihr Tempo). Das Spiel liest die Zahl
    // nicht; die Prüfprogramme der Entwickler vergleichen damit.
    export const FIREWALL_MIN_MS = 17500
    // Paare: Jedes PAAR_ALLE-te Paket bringt ein zweites normales Paket mit (4 oder 8 Bit, je nach Modus), in gleicher
    // Höhe und mindestens PAAR_SPUR_ABSTAND Spuren weit weg. Es zählt als Eintrag der Welle (in anzahl); ist im
    // Speicher kein Platz frei, fällt es weg.
    //
    // Paare gibt es nur in der Kampagne, in den Wellen PAAR_AB_WELLE bis PAAR_BIS_WELLE, gezählt als (Sektor - 1) * 6 +
    // Welle: das sind die Wellen 1.4 bis 3.6 der Sektoren mit 4 Bit. Im Endlos-Modus erst ab Welle PAAR_AB_ENDLOS, also
    // nie (9999). In den Sektoren 4 und 5 und im Endlos-Modus wurde das Spiel mit Paaren zu schwer.
    export const PAAR_ALLE = 3, PAAR_AB_WELLE = 4, PAAR_BIS_WELLE = 18
    export const PAAR_AB_ENDLOS = 9999, PAAR_SPUR_ABSTAND = 2
    // erste 8-Bit-Welle der Kampagne (4.1): Ihre ersten N8_RUND_ERSTE Pakete mit 8 Bit sind Vielfache von 16
    export const N8_RUND_ERSTE = 2

    // ---- Gedachte Spieler für ein Prüfprogramm der Entwickler ----
    // Das Prüfprogramm misst damit, wie schwer das Spiel ist; das Spiel selbst liest diese Werte nicht.
    export const BOT_REAKTION_MS = 390, BOT_ANFAENGER_MS = 260
    export const BOT_UEBUNG_MS = 160, BOT_PROFI_MS = 100, BOT_STRAHL_MS = 150
    export const SICHT_RESERVE_MS = 500 // Reserve, damit die Zeit auch mit nur 25 Bildern pro Sekunde reicht
    export const WARNZEIT_MIN_MS = 900 // so lange soll ein Paket mindestens in der Warnzone sein

    // ---- Leiste oben (y 0 bis 9) ----
    export const LEISTE_TEXT_Y = 1, LEISTE_SEKTOR_X = 2, LEISTE_WELLEN_X = 16
    export const LEISTE_WELLEN_DX = 5, LEISTE_WELLEN_Y = 3, LEISTE_WELLE_GROESSE = 3
    export const LEISTE_WELLE_BLINKEN_MS = 500
    export const LEISTE_FLAMME_X = 16, LEISTE_FLAMME_Y = 1, LEISTE_BALKEN_X = 25
    export const LEISTE_BALKEN_Y = 3, LEISTE_BALKEN_B = 18, LEISTE_BALKEN_H = 3
    export const LEISTE_FLAMME_X_ENDLOS = 28, LEISTE_BALKEN_ENDLOS = [37, 3, 12, 3]
    export const LEISTE_KOMBO_X = 50, LEISTE_FENSTER_X = 64,
        LEISTE_FENSTER_Y = 3, LEISTE_FENSTER_B = 24, LEISTE_FENSTER_H = 2
    export const LEISTE_FENSTER_Y_X5 = 7 // ab x5: Kombo-Zahl (font5) bei y 1, Fensterbalken bei y 7 bis 8
    export const LEISTE_SUMME_X = 92, LEISTE_PUNKTE_RECHTS = 157
    // Tutorial: Summe und Kombo rechts neben den Zellen
    export const TUT_SUMME_X = 118, TUT_SUMME_Y = 89, TUT_KOMBO_Y = 100

    // ---- Karten ----
    export const KARTE_X0 = 12, KARTE_Y0 = 24, KARTE_X1 = 148, KARTE_Y1 = 100
    export const KARTE_TITEL_Y = 32, KARTE_PUNKTE_Y = 48, KARTE_RINGE_Y = 62, KARTE_WEITER_Y = 78
    export const KARTE_ZEILE_Y = 52, KARTE_SCHLUSS_PUNKTE_Y = 66, KARTE_RING_R = 3
    // Karte nach Firewall 3: Häkchen und das Wort aus MENU_ENDLESS
    export const KARTE_ENDLOS_Y = 89, KARTE_SYMBOL_B = 7, KARTE_SYMBOL_ABSTAND = 3
    // Der Calliope Hacker auf den Karten (32 x 20 Pixel, Grafik.zeichneHackerKarte): Auf der Sektorkarte sitzt er links
    // neben den Ringen, zwischen der Zeile mit den Punkten (y 48 bis 55) und der Zeile „Weiter:“ (y 78). Auf der
    // Schlusskarte sitzt er links neben den pulsierenden Ringen unter der Punktezeile (y 66 bis 73).
    //
    // Beim Kernbruch deckt ab KERNBRUCH_FIGUR_MS ein Kasten das Feld y 10 bis 91 ab. Dann sind das Standbild (300 ms)
    // und das Wackeln (400 ms), die zusammen beginnen, vorbei. Die Figur sitzt unter dem Banner „KERN VERLOREN!“ (y 44
    // bis 60), ihr Monitor ist rot.
    //
    // HACKER_CURSOR_MS: Der Cursor auf dem Monitor wechselt nur einmal pro Sekunde (kein schnelles Blinken).
    export const KARTE_FIGUR_X = 16, KARTE_FIGUR_Y = 57, KARTE_SCHLUSS_FIGUR_Y = 77, HACKER_CURSOR_MS = 1000
    export const KERNBRUCH_FIGUR_MS = 400, KERNBRUCH_FIGUR_X = 64, KERNBRUCH_FIGUR_Y = 66

    // ---- Spielarten, Werte für spielStart, Startwerte des Zufalls ----
    export const WELLEN_PRO_SEKTOR = 6, SEKTOREN = 5, ENDLOS_FIREWALL_ALLE = 5
    export const WERT_ENDLOS = 100, ZUSATZ_ENDLOS_GRUND = 100, ZUSATZ_KAMPAGNE_GESCHAFFT = 6
    export const STARTWERT_WELLE_GRUND = 0x1B57, STARTWERT_WELLE_SEKTOR = 101
    export const STARTWERT_WELLE_WELLE = 7, STARTWERT_FIREWALL_GRUND = 0x2F00, STARTWERT_FIREWALL_SEKTOR = 31
    export const STARTWERT_ENDLOS_MISCHUNG = 0x9E37, TUT_STARTWERT = 1, TITEL_STARTWERT = 42

    // ---- Titel und Sektorwahl ----
    export const TITEL_REGEN_SPALTEN = 12, REGEN_X0 = 6
    export const TITEL_REGEN_DX = 13, REGEN_SCHWANZ = 5, TITEL_REGEN_TEMPO = 30
    export const REGEN_ZEICHEN_MS = 300
    export const TITELKASTEN_X0 = 24, TITELKASTEN_Y0 = 6, TITELKASTEN_X1 = 136, TITELKASTEN_Y1 = 42
    export const TITEL_SCHRIFT_Y = 8, TITEL_BAND_Y0 = 52, TITEL_BAND_Y1 = 104
    export const TITEL_ZEILE_RECHTS = 152, TITEL_ZEILE_Y = 108, TITELSTREIFEN_Y0 = 105, TITELSTREIFEN_Y1 = 116
    // solange das Menü zu sehen ist, ab y 42 Tinte: Hinter der Rekordzeile (y 45) fällt kein Regen
    export const TITEL_REKORD_Y0 = 42
    export const WAHL_TITEL_Y = 6, WAHL_ZEILE_Y0 = 20, WAHL_ZEILE_DY = 15
    export const WAHL_SYMBOL_X = 10, WAHL_NUMMER_X = 22, WAHL_NAME_X = 42
    export const WAHL_RECHTS_X = 150, WAHL_VERSCHLOSSEN_Y = 99,
        WAHL_TASTEN_Y = 108, WAHL_RAHMEN_X0 = 6, WAHL_RAHMEN_X1 = 154
    export const WAHL_WIEDERHOLEN_NACH_MS = 400, WAHL_WIEDERHOLEN_MS = 150
    export const BESTE_WELLE_FIREWALL = 7 // beste Welle 7 in einem Sektor = bis zur Firewall gekommen
    export const ENDLOS_AB_SEKTOR = 4 // Endlos ist offen, sobald Sektor 4 erreicht ist (dann kennt man den 8-Bit-Modus)
    // Seite „Endlos verschlossen“ (Seiten.endlos)
    export const ENDLOS_TITEL_Y = 52, ENDLOS_SYMBOL_Y = 64, ENDLOS_VERSCHLOSSEN_Y = 76, ENDLOS_ZURUECK_Y = 92

    // ---- Tutorial ----
    export const TUT_TASTE_X = 149, TUT_TASTE_Y = 97, TUT_HALT_Y = 50, TUT_BLINKEN_NACH_MS = 15000
    export const TUT_TEMPO_HALT = 5, TUT_WELLE_TEMPO = 10, TUT_WELLE_ABSTAND_MS = 2500, TUT_PFEIL_MS = 300
    // Gehaltene Pakete beginnen bei y 16 (ihre unteren 5 Pixel sind schon unter dem Textstreifen y 0 bis 22) und zählen
    // ab y 21 als sichtbar (die Ziffer steht dann unter dem Streifen). Mit 5 Pixeln pro Sekunde sind sie 1,0 Sekunden
    // nach dem Aufbau des Schritts ein Ziel.
    export const TUT_START_Y = 16, TUT_SICHTBAR_Y = 21
    export const TUT_SCHRITTE = 6

    // ---- Intro (die Tabellen stehen als hex in kino.ts) ----
    export const INTRO_SZENEN_MS = 58000                        // 8000 + 10000 + 10000 + 12000 + 11000 + 7000
    export const INTRO_KERNLINIE_Y = 84, INTRO_KERNTREFFER_Y4 = 72
    export const INTRO_WARNZONE_Y4 = 50, INTRO_KERNTREFFER_Y5 = 46, INTRO_WARNZONE_Y5 = 24
    export const INTRO_KONSOLE_Y = 60

    // ---- Hinweis-Bits im Spielstand (HB_ = Hinweis-Bit): ein Bit je erstem Hinweis ----
    export const HB_HEX = 0, HB_SPIEGEL = 1, HB_DOPPELT = 2,
        HB_XOR = 3, HB_8BIT = 4, HB_SPLITTER = 5, HB_EMP = 6
    export const HB_ZEITLUPE = 7, HB_AUTOBIT = 8, HB_FIREWALL = 9, HB_SPERRE = 10, HB_KERNTREFFER = 11

    export const KEINE_EINGABE: Eingabe.TastenZustand = { gehalten: 0, gedrueckt: 0, losgelassen: 0 }
}

// Paketarten. Jede Art hat ein Kürzel aus einem Buchstaben: N H M D X S E O A B (die Prüfprogramme der Entwickler
// benutzen sie). Wellen.artVonBuchstabe(ch) macht daraus die Art (M Spiegel, D Doppelt, E EMP, O Zeitlupe, A
// Autobit, B Stein).
enum Paket {
    Keins = 0, Normal = 1, Hex = 2, Spiegel = 3, Doppelt = 4, Xor = 5,
    Splitter = 6, Emp = 7, Zeitlupe = 8, Autobit = 9, Stein = 10, Sonde = 11
}
// Spielarten für Spiel.starte (Titelbild = Hintergrund des Titels, kein echtes Spiel).
enum Spielart { Kampagne = 0, Endlos = 1, Tutorial = 2, Titelbild = 3 }
// Phasen eines Laufs.
enum Phase {
    Vorlauf = 0, Welle = 1, WelleGeschafft = 2, FirewallKommt = 3, Firewall = 4,
    FirewallGeknackt = 5, SektorSicher = 6, Schluss = 7, Kernbruch = 8, Ende = 9
}
