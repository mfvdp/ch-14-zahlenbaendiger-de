// Leiste oben, Sektorkarte und Schlusskarte, Zeilen beim Spielende, Zusatz in der Bestenliste, Zeile im Titel. Liest
// Spiel.ansicht(), Spielstand und Texte; ändert nie etwas am Lauf.
//
// Jeder Text wird nur neu gebaut, wenn er sich geändert haben kann (ein neuer Wert), nie in jedem Bild; die Schrift
// wird bei jedem Aufruf angegeben.
//
// spielendeRekord liefert den Rekord der Spielart von VOR dem Lauf und bucht den neuen; verlassen() in main.ts bucht
// ihn, wenn man den Lauf über die Pause verlässt.

namespace Leiste {
    const SEKTOR_TEXTE = ["S1", "S2", "S3", "S4", "S5"]
    const FAKTOR_TEXTE = ["x1", "x2", "x3", "x4", "x5"]
    let gemerktePunkte = -1, punkteText = ""
    let gemerkteSumme = -1, summeText = ""
    let gemerkteWelle = -1, welleText = ""
    let gemerkteKombo = -1, komboText = "" // Kombo-Zahl ab x5
    let endlosText = "", endlosFertig = false // „Endlos“ auf der Karte nach Firewall 3
    // Texte der Karten (neu gebaut nur, wenn sich Sorte, Wert oder Sektor ändern)
    let gemerkteSorte = -1, gemerkterKartenWert = -1, gemerkterKartenSektor = -1
    let titelText = "", kartenPunkteText = "", zeilenText = "", punkteWort = ""

    // Leiste y 0 bis 9 (die Fläche zeichnet Spiel.zeichne). Tutorial: Summe und Kombo rechts neben den Zellen (x 118).
    export function zeichne(v: Spiel.Ansicht, imTutorial: boolean): void {
        if (v.muster != gemerkteSumme) { gemerkteSumme = v.muster; summeText = "=" + v.muster }
        const faktor = FAKTOR_TEXTE[Math.max(0, Math.min(4, v.stufe))],
            tc = v.stufe > 0 ? Grafik.GELB : Grafik.MATT
        if (imTutorial) {
            screen.print(summeText, Werte.TUT_SUMME_X, Werte.TUT_SUMME_Y, Grafik.WEISS, image.font8)
            screen.print(faktor, Werte.TUT_SUMME_X, Werte.TUT_KOMBO_Y, tc, image.font8)
            return
        }
        const endlos = v.modus == Spielart.Endlos
        if (endlos) {
            if (v.endlosWelle != gemerkteWelle) {
                gemerkteWelle = v.endlosWelle
                welleText = Texte.fuelle("HUD_WAVE", v.endlosWelle)
            }
            screen.print(welleText, Werte.LEISTE_SEKTOR_X, Werte.LEISTE_TEXT_Y, Grafik.MATT, image.font8)
        } else {
            screen.print(SEKTOR_TEXTE[Math.max(0, Math.min(4, v.sektor - 1))],
                Werte.LEISTE_SEKTOR_X, Werte.LEISTE_TEXT_Y, Grafik.MATT, image.font8)
        }
        const beiFirewall = (v.phase >= Phase.FirewallKommt && v.phase <= Phase.FirewallGeknackt)
            || (v.phase >= Phase.Kernbruch && v.anFirewall)
        if (beiFirewall) {
            // Firewall: Flamme und Balken der übrigen Steine dieser Schicht (GEFAHR auf RAHMEN)
            const balken = Werte.LEISTE_BALKEN_ENDLOS
            const bx = endlos ? balken[0] : Werte.LEISTE_BALKEN_X, bw = endlos ? balken[2] : Werte.LEISTE_BALKEN_B
            screen.drawTransparentImage(Grafik.bildVon(Grafik.SYMBOL_FLAMME),
                endlos ? Werte.LEISTE_FLAMME_X_ENDLOS : Werte.LEISTE_FLAMME_X, Werte.LEISTE_FLAMME_Y)
            screen.fillRect(bx, Werte.LEISTE_BALKEN_Y, bw, Werte.LEISTE_BALKEN_H, Grafik.RAHMEN)
            if (v.steinAnzahl > 0) {
                screen.fillRect(bx, Werte.LEISTE_BALKEN_Y, Math.idiv(bw * v.steineUebrig, v.steinAnzahl),
                    Werte.LEISTE_BALKEN_H, Grafik.GEFAHR)
            }
        } else if (!endlos) {
            // sechs Wellenpunkte: geschafft AKZENT, laufend AKZENT und blinkt alle 500 ms, offen RAHMEN
            const blinkAn = (v.laufMs % (2 * Werte.LEISTE_WELLE_BLINKEN_MS)) < Werte.LEISTE_WELLE_BLINKEN_MS
            for (let i = 0; i < Werte.WELLEN_PRO_SEKTOR; i++) {
                const laufend = i == v.welle - 1
                const fertig = i < v.welle - 1 || (laufend && (v.phase == Phase.WelleGeschafft
                    || v.phase == Phase.SektorSicher || v.phase == Phase.Schluss))
                screen.fillRect(Werte.LEISTE_WELLEN_X + Werte.LEISTE_WELLEN_DX * i,
                    Werte.LEISTE_WELLEN_Y, Werte.LEISTE_WELLE_GROESSE,
                    Werte.LEISTE_WELLE_GROESSE, fertig || (laufend && blinkAn) ? Grafik.AKZENT : Grafik.RAHMEN)
            }
        }
        if (Spiel.verdeckt()) return                                       // die Werte stehen auf der Karte
        screen.print(faktor, Werte.LEISTE_KOMBO_X, Werte.LEISTE_TEXT_Y, tc, image.font8)
        // ab x5 steht die Kombo-Zahl klein über dem Fensterbalken (das Ziel „Kombo n“ beim Spielende zählt sie); der
        // Balken rutscht in die untersten Zeilen der Leiste
        const gross = v.kombo >= Werte.KOMBO_STUFEN[Werte.KOMBO_STUFEN.length - 1]
        if (gross) {
            if (v.kombo != gemerkteKombo) { gemerkteKombo = v.kombo; komboText = "" + v.kombo }
            screen.print(komboText, Werte.LEISTE_FENSTER_X, Werte.LEISTE_TEXT_Y, Grafik.GELB, image.font5)
        }
        if (v.kombo >= 1) {
            screen.fillRect(Werte.LEISTE_FENSTER_X, gross ? Werte.LEISTE_FENSTER_Y_X5 : Werte.LEISTE_FENSTER_Y,
                Math.idiv(Werte.LEISTE_FENSTER_B * v.fensterProzent, 100), Werte.LEISTE_FENSTER_H, Grafik.AKZENT)
        }
        screen.print(summeText, Werte.LEISTE_SUMME_X, Werte.LEISTE_TEXT_Y, Grafik.WEISS, image.font8)
        if (v.punkte != gemerktePunkte) { gemerktePunkte = v.punkte; punkteText = "" + v.punkte }
        screen.print(punkteText, Werte.LEISTE_PUNKTE_RECHTS + 1 - Kern.ZEICHEN_BREITE * punkteText.length,
            Werte.LEISTE_TEXT_Y, Grafik.WEISS, image.font8)
    }

    // Karte: sorte 0 = Sektor sicher (Kasten, „SEKTOR 2 SICHER!“, Punkte des Sektors, drei Ringe, „Weiter: NETZ“),
    // sorte 1 = Schluss (Kasten, END_TITLE, END_LINE, Punkte insgesamt, pulsierende Ringe). Auf beiden sitzt der
    // Calliope Hacker am Schreibtisch links neben den Ringen (32 x 20, Grafik.zeichneHackerKarte; auf der Schlusskarte
    // mit erhobenen Armen).
    export function zeichneKarte(v: Spiel.Ansicht, sorte: number, alterMs: number): void {
        const wert = sorte == 0 ? v.sektorPunkte : v.punkte
        if (sorte != gemerkteSorte || wert != gemerkterKartenWert || v.sektor != gemerkterKartenSektor) {
            gemerkteSorte = sorte; gemerkterKartenWert = wert; gemerkterKartenSektor = v.sektor
            punkteWort = Texte.text("GO_SCORE"); kartenPunkteText = "" + wert
            if (sorte == 0) {
                titelText = Texte.fuelle("SC_DONE", v.sektor)
                zeilenText = Texte.text("SC_NEXT") + " "
                    + Texte.text("SEC_" + Math.min(Werte.SEKTOREN, v.sektor + 1))
            } else { titelText = Texte.text("END_TITLE"); zeilenText = Texte.text("END_LINE") }
        }
        Anzeige.zeichneKasten(Werte.KARTE_X0, Werte.KARTE_Y0, Werte.KARTE_X1, Werte.KARTE_Y1)
        Anzeige.druckeMittig(titelText, Werte.KARTE_TITEL_Y, sorte == 0 ? Grafik.AKZENT : Grafik.GELB)
        let ry = Werte.KARTE_RINGE_Y + Werte.KARTE_RING_R, r = Werte.KARTE_RING_R
        if (sorte == 0) {
            Anzeige.druckeZeile(punkteWort, kartenPunkteText, Werte.KARTE_PUNKTE_Y, 20, 140)
            Anzeige.druckeMittig(zeilenText, Werte.KARTE_WEITER_Y, Grafik.MATT)
            // Calliope Hacker
            Grafik.zeichneHackerKarte(Werte.KARTE_FIGUR_X, Werte.KARTE_FIGUR_Y, false, false, alterMs)
            if (v.modus == Spielart.Kampagne && v.sektor == Werte.ENDLOS_AB_SEKTOR - 1) {
                // Firewall 3 öffnet Endlos: Häkchen und „Endlos“ unter dem nächsten Sektor
                if (!endlosFertig) {
                    endlosFertig = true; endlosText = Texte.text("MENU_ENDLESS")
                }
                const w = Werte.KARTE_SYMBOL_B + Werte.KARTE_SYMBOL_ABSTAND + endlosText.length * Kern.ZEICHEN_BREITE
                const x = (160 - w) >> 1
                screen.drawTransparentImage(Grafik.bildVon(Grafik.SYMBOL_HAEKCHEN), x, Werte.KARTE_ENDLOS_Y)
                screen.print(endlosText, x + Werte.KARTE_SYMBOL_B + Werte.KARTE_SYMBOL_ABSTAND, Werte.KARTE_ENDLOS_Y,
                    Grafik.AKZENT, image.font8)
            }
        } else {
            Anzeige.druckeMittig(zeilenText, Werte.KARTE_ZEILE_Y, Grafik.WEISS)
            Anzeige.druckeZeile(punkteWort, kartenPunkteText, Werte.KARTE_SCHLUSS_PUNKTE_Y, 20, 140)
            // Arme hoch
            Grafik.zeichneHackerKarte(Werte.KARTE_FIGUR_X, Werte.KARTE_SCHLUSS_FIGUR_Y, true, false, alterMs)
            ry = Werte.KARTE_WEITER_Y + Werte.KARTE_RING_R + 4
            r += Animation.dreieck(alterMs, Werte.KERN_PULS_MS) >= 500 ? 1 : 0 // die Ringe pulsieren
        }
        for (let k = 0; k < Werte.KERN_MAX; k++) screen.drawCircle(68 + 12 * k, ry, r, Grafik.KERN_LEUCHTEN)
    }

    // Paare aus Beschriftung und Wert über der Punktezeile im Kasten beim Spielende; einmal je Ergebnis aufgerufen.
    //
    // Neues Ziel in der Kampagne: „Firewall k“ (der Lauf endete in den Wellen eines Sektors, der noch nicht geschafft
    // ist), „Sektor k+1“ (er endete an der Firewall oder in einem schon geschafften Sektor), nach der Schlusskarte
    // (oder wenn nichts mehr bleibt) „Kombo Rekord+5“.
    //
    // Im Endlos-Modus: „Welle max(Rekord, erreicht) + 3“. Beschriftung und Wert zusammen höchstens 22 Zeichen
    // (Anzeige.druckeZeile von x 12 bis 148).
    export function spielendeZeilen(o: Speicher.Ausgang): string[] {
        const v = Spiel.ansicht()
        const zielWort = Texte.text("GO_NEXT")
        if (v.modus == Spielart.Endlos) {
            const w = o.zusatz - Werte.ZUSATZ_ENDLOS_GRUND, lw = Texte.text("GO_WAVE")
            return [lw, "" + w, zielWort, lw + " " + (Math.max(Spielstand.besteWelle(), w) + 3)]
        }
        const k = Math.max(1, Math.min(Werte.SEKTOREN, o.zusatz)), ls = Texte.text("GO_SECTOR")
        let ziel = ""
        if (o.zusatz < Werte.ZUSATZ_KAMPAGNE_GESCHAFFT) {
            if (!v.anFirewall && !Spielstand.sektorGeschafft(k)) ziel = Texte.text("GO_FIREWALL") + " " + k
            else if (k < Werte.SEKTOREN) ziel = ls + " " + (k + 1)
            else if (v.anFirewall) ziel = Texte.text("GO_FIREWALL") + " " + k
        }
        if (ziel.length == 0) ziel = Texte.text("GO_COMBO") + " " + (Spielstand.besteKombo() + 5)
        return [ls, "" + k, zielWort, ziel]
    }

    // Bestenliste: "S3" Kampagne, "S*" Kampagne geschafft, "W17" Endlos
    export function zusatzText(v: number): string {
        if (v >= Werte.ZUSATZ_ENDLOS_GRUND) return "W" + (v - Werte.ZUSATZ_ENDLOS_GRUND)
        if (v >= Werte.ZUSATZ_KAMPAGNE_GESCHAFFT) return "S*"
        return v > 0 ? "S" + v : ""
    }

    // Rekord der Spielart VOR diesem Lauf; bucht den neuen (gespeichert vom folgenden trageErgebnisEin und speichere)
    export function spielendeRekord(punkte: number): number {
        if (Spiel.ansicht().modus == Spielart.Endlos) {
            const vorher = Spielstand.rekordEndlos()
            if (punkte > vorher) Spielstand.setzeRekordEndlos(punkte)
            return vorher
        }
        const vorher = Spielstand.rekordKampagne()
        if (punkte > vorher) Spielstand.setzeRekordKampagne(punkte)
        return vorher
    }

    // "S3 . W17": von Kino.zeichneTitel bei y 108 gezeichnet (kein Haken titelZeile, der würde die Rekordzeile bei y 45
    // ersetzen). Den Endlos-Teil gibt es erst nach einem Endlos-Lauf ("S1" bei einem neuen Spielstand, nie "W0").
    export function titelZeile(): string {
        const w = Spielstand.besteWelle()
        return "S" + Spielstand.offenBis() + (w > 0 ? " . W" + w : "")
    }
}
