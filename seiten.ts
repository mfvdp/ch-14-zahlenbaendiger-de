// Eigene Seiten über dem Hintergrund des Titels: die Sektorwahl (erste Seite).
//
// Aufteilung: Kasten über den ganzen Bildschirm, SEL_TITLE bei y 6; fünf Zeilen bei y = 20 + 15 * i mit einem Symbol
// für den Zustand bei (10, y - 1) (geschafft: Häkchen in AKZENT, offen: Kreis mit Radius 2 in WEISS, verschlossen:
// großes Schloss in RAHMEN), "S1" bis "S5" bei x 22 in MATT, Name SEC_i bei x 42 (verschlossen in RAHMEN), beste Welle
// "W1" bis "W6" oder "FW" rechtsbündig bis x 150 (MATT), Rahmen um die Auswahl (6, y - 3) bis (154, y + 11) in AKZENT;
// bei y 99 SEL_LOCKED, solange die Auswahl auf einem verschlossenen Sektor steht, bei y 108 SEL_KEYS.
//
// Tasten nur über den TastenZustand des Ablaufs: HOCH und RUNTER im Kreis, gehaltene Tasten wiederholen nach 400 ms
// alle 150 ms, gemessen mit Ablauf.alter() (aktualisieren bekommt bei einer Seite keine Zeit dt); ein neuer Druck auf
// die Taste startet die Wartezeit neu. A auf einem offenen oder geschafften Sektor → Ablauf.spiele(i + 1), auf einem
// verschlossenen Klang.ABGELEHNT; B → zurück zum Titel. beginn wählt vorher den höchsten freigeschalteten Sektor.
//
// Texte werden nur neu gebaut, wenn sie sich geändert haben können (wenn die Auswahl wandert); Namen, Titel und Tasten
// nur einmal. Die Nummern und die besten Wellen sind feste Texte.
//
// Seite „endlos“ (zweite Seite): Der Menüeintrag Endlos öffnet sie. Ist Sektor 4 erreicht (Spielstand.offenBis() ab
// Werte.ENDLOS_AB_SEKTOR, dann kennt man den 8-Bit-Modus), startet sie sofort den Endlos-Modus (Ablauf.spiele(100); in
// diesem einen Bild zeichnet die Seite nichts). Vorher zeigt sie MENU_ENDLESS, das große Schloss und SEL_LOCKED mit 3
// („Erst Sektor 3 schaffen“); A oder B → zurück zum Titel.

namespace Seiten {
    const SEKTOR_TEXTE = ["S1", "S2", "S3", "S4", "S5"]
    // Spielstand.besteWelleImSektor 0 bis 7 (7 = Firewall)
    const BESTE_WELLE_TEXTE = ["", "W1", "W2", "W3", "W4", "W5", "W6", "FW"]
    const namen: string[] = ["", "", "", "", ""]
    let wahl = 0
    let texteFertig = false, textWahl = -1
    let titelText = "", tastenText = "", verschlossenText = ""
    let wiederholRichtung = 0, wiederholMs = 0

    function istOffen(i: number): boolean { return Werte.ALLES_OFFEN || i + 1 <= Spielstand.offenBis() }

    function baueTexte(): void {
        if (!texteFertig) {
            texteFertig = true
            for (let i = 0; i < Werte.SEKTOREN; i++) namen[i] = Texte.text("SEC_" + (i + 1))
            titelText = Texte.text("SEL_TITLE")
            tastenText = Texte.text("SEL_KEYS")
            textWahl = -1
        }
        // „Erst Sektor {0} schaffen“: der Sektor direkt vor dem verschlossenen (das stimmt immer)
        if (textWahl != wahl) { textWahl = wahl; verschlossenText = Texte.fuelle("SEL_LOCKED", wahl) }
    }

    function bewege(d: number): void {
        wahl = (wahl + d + Werte.SEKTOREN) % Werte.SEKTOREN
        Ton.spiele(Ton.MENUE_SCHRITT)
    }

    let endlosTexteFertig = false
    let endlosTitelText = "", endlosVerschlossenText = "", zurueckText = ""

    function endlosOffen(): boolean {
        return Werte.ALLES_OFFEN || Spielstand.offenBis() >= Werte.ENDLOS_AB_SEKTOR
    }

    export const endlos: Ablauf.Seite = {
        aktualisieren: (i: Eingabe.TastenZustand) => {
            if (endlosOffen()) { Ablauf.spiele(Werte.WERT_ENDLOS); return false }
            if (i.gedrueckt & (Eingabe.A | Eingabe.B)) { Ton.spiele(Ton.MENUE_ZURUECK); return true }
            return false
        },
        zeichnen: () => {
            if (endlosOffen()) return
            if (!endlosTexteFertig) {
                endlosTexteFertig = true
                endlosTitelText = Texte.text("MENU_ENDLESS")
                endlosVerschlossenText = Texte.fuelle("SEL_LOCKED", Werte.ENDLOS_AB_SEKTOR - 1)
                zurueckText = Texte.text("BACK")
            }
            Anzeige.zeichneKasten(8, 46, 152, 106) // unter dem Schriftzug, wie die Frage nach dem Tutorial
            Anzeige.druckeMittig(endlosTitelText, Werte.ENDLOS_TITEL_Y, Grafik.AKZENT)
            screen.drawTransparentImage(Grafik.bildVon(Grafik.SYMBOL_SCHLOSS_GROSS), 78, Werte.ENDLOS_SYMBOL_Y)
            Anzeige.druckeMittig(endlosVerschlossenText, Werte.ENDLOS_VERSCHLOSSEN_Y, Grafik.WEISS)
            Anzeige.druckeMittig(zurueckText, Werte.ENDLOS_ZURUECK_Y, Grafik.MATT)
        }
    }

    export const sektoren: Ablauf.Seite = {
        beginn: () => {
            wahl = Math.max(1, Math.min(Werte.SEKTOREN, Spielstand.offenBis())) - 1
            wiederholRichtung = 0
        },
        aktualisieren: (i: Eingabe.TastenZustand) => {
            const jetzt = Ablauf.alter()
            if (i.gedrueckt & Eingabe.HOCH) {
                bewege(-1); wiederholRichtung = -1; wiederholMs = jetzt + Werte.WAHL_WIEDERHOLEN_NACH_MS
            } else if (i.gedrueckt & Eingabe.RUNTER) {
                bewege(1); wiederholRichtung = 1; wiederholMs = jetzt + Werte.WAHL_WIEDERHOLEN_NACH_MS
            } else if (wiederholRichtung != 0
                && (i.gehalten & (wiederholRichtung < 0 ? Eingabe.HOCH : Eingabe.RUNTER))) {
                if (jetzt >= wiederholMs) { bewege(wiederholRichtung); wiederholMs = jetzt + Werte.WAHL_WIEDERHOLEN_MS }
            } else wiederholRichtung = 0
            if (i.gedrueckt & Eingabe.A) {
                if (istOffen(wahl)) { Ton.spiele(Ton.MENUE_OK); Ablauf.spiele(wahl + 1); return false }
                Ton.spiele(Klang.ABGELEHNT)
            } else if (i.gedrueckt & Eingabe.B) { Ton.spiele(Ton.MENUE_ZURUECK); return true }
            return false
        },
        zeichnen: () => {
            baueTexte()
            Anzeige.zeichneKasten(0, 0, 160, 120)
            Anzeige.druckeMittig(titelText, Werte.WAHL_TITEL_Y, Grafik.AKZENT)
            for (let i = 0; i < Werte.SEKTOREN; i++) {
                const y = Werte.WAHL_ZEILE_Y0 + Werte.WAHL_ZEILE_DY * i
                const ok = istOffen(i)
                if (Spielstand.sektorGeschafft(i + 1)) {
                    screen.drawTransparentImage(Grafik.bildVon(Grafik.SYMBOL_HAEKCHEN), Werte.WAHL_SYMBOL_X, y - 1)
                } else if (ok) {
                    screen.drawCircle(Werte.WAHL_SYMBOL_X + 3, y + 3, 2, Grafik.WEISS)
                } else {
                    screen.drawTransparentImage(Grafik.bildVon(Grafik.SYMBOL_SCHLOSS_GROSS),
                        Werte.WAHL_SYMBOL_X + 1, y - 1)
                }
                screen.print(SEKTOR_TEXTE[i], Werte.WAHL_NUMMER_X, y, Grafik.MATT, image.font8)
                screen.print(namen[i], Werte.WAHL_NAME_X, y, ok ? Grafik.WEISS : Grafik.RAHMEN, image.font8)
                const b = BESTE_WELLE_TEXTE[Math.min(Werte.BESTE_WELLE_FIREWALL, Spielstand.besteWelleImSektor(i + 1))]
                if (b.length > 0) {
                    screen.print(b, Werte.WAHL_RECHTS_X - b.length * Kern.ZEICHEN_BREITE,
                        y, Grafik.MATT, image.font8)
                }
                if (i == wahl) {
                    screen.drawRect(Werte.WAHL_RAHMEN_X0, y - 3, Werte.WAHL_RAHMEN_X1 - Werte.WAHL_RAHMEN_X0, 14,
                        Grafik.AKZENT)
                }
            }
            if (!istOffen(wahl)) Anzeige.druckeMittig(verschlossenText, Werte.WAHL_VERSCHLOSSEN_Y, Grafik.MATT)
            Anzeige.druckeMittig(tastenText, Werte.WAHL_TASTEN_Y, Grafik.MATT)
        }
    }
}
