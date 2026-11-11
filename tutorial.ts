// Plan des Tutorials für den Rahmen der Vorlage: SpielTutorial.plan (ein Tutorial.Plan).
//
// Der Rahmen der Vorlage macht den Textstreifen (y 0 bis 22), die Punkte für den Fortschritt, das blinkende
// Tastensymbol bei (149, 97), „Super!“ mit der Pause danach, die Meldungen bei einer Wiederholung, höchstens 40 s je
// Schritt, den Schlussbildschirm (A → Ablauf.spiele(0) = Kampagne ab Sektor 1, B → Titel), den Abbruch (B 1,5 s halten)
// und die Pause.
//
// Dieser Plan liefert nur die Welt und die Bedingungen für den Erfolg: Spiel baut die Welt jedes Schritts
// (Spiel.ladeTutorial, Konsole 8 Pixel höher, gehaltene Pakete) und meldet die Ereignisse der Regeln über seine Haken
// (beiTreffer, beiFehlversuch, beiKerntreffer, beiBitWechsel). Der Plan macht daraus Tutorial.weiter, Tutorial.nochmal
// oder Tutorial.melde und zeichnet die Pfeile in den Schritten 1 und 3.
//
// Die Schritte:
//   1 Bit 8 setzen.
//   2 Die 8 treffen (falsches Muster → TUT_WRONG, das Paket wartet).
//   3 Die 5 treffen (Pfeile über den Zellen 4 und 1).
//   4 Die 7 mit genau einmal Kippen treffen (mehr → Wiederholung mit TUT_MOREBITS; B zählt wie viermal Kippen).
//   5 Die 12 vor der 3 treffen (die 3 zuerst → Wiederholung mit TUT_LOWEST).
//   6 Sechs Pakete; ein Kerntreffer ist erlaubt, beim zweiten beginnt die Welle neu.
// Eine Wiederholung baut die Welt erst neu, wenn Spiel.aktualisiere fertig ist (nie mitten in der Schleife über die
// Ereignisse). In den Schritten 1 bis 5 blinkt der Hinweis nach 15 s ohne Erfolg. Nichts wird gespeichert (das
// Tutorial zählt nie).

namespace SpielTutorial {
    // Nummern der Schritte (S_ = Schritt; auf dem Bildschirm 1 bis 6)
    const S_BIT = 0, S_STRAHL = 1, S_BAUEN = 2, S_EINS = 3, S_UNTEN = 4, S_WELLE = 5
    const WELLE_PAKETE = 6                       // Schritt 6: Werte 9 11 3 7 5 13 (Spiel.ladeTutorial)
    const UNTERES_ZUERST = 12                    // Schritt 5: das untere Paket
    const PFEIL_WIPPEN_MS = 600                  // Schritt 3: die Pfeile wippen 1 Pixel auf und ab

    let gebauterSchritt = 0                      // Schritt, für den die Welt gebaut ist
    let schrittMs = 0                            // Zeit im Schritt seit dem (neuen) Aufbau der Welt
    let naechstesBlinkenMs = 0                   // nächstes blinkeHinweis (Schritte 1 bis 5)
    let weltVeraltet = false                     // Welt nach Spiel.aktualisiere neu bauen (Wiederholung)
    let richtungGedrueckt = false                // Schritt 1: eine Pfeiltaste wurde gedrückt (die Pfeilhilfe endet)
    let treffer = 0, kerntreffer = 0             // Schritt 6

    function schrittLaeuft(schritt: number): boolean { return Tutorial.spieltGerade() && Tutorial.schritt() == schritt }

    function beiTreffer(i: number, gekippt: number): void {
        const schritt = Tutorial.schritt()
        if (!Tutorial.spieltGerade()) return
        if (schritt == S_STRAHL || schritt == S_BAUEN) Tutorial.weiter()
        else if (schritt == S_EINS) {
            if (gekippt == 1) Tutorial.weiter()
            else { Tutorial.nochmal("TUT_MOREBITS"); weltVeraltet = true }  // Muster zurück auf 0101, eine neue 7
        } else if (schritt == S_UNTEN) {
            // Das Muster nach dem Strahl ist der Wert des Pakets, das gerade getroffen wurde (bei normalen
            // Paketen: verlangt = Wert).
            if (Spiel.ansicht().muster == UNTERES_ZUERST) Tutorial.weiter()
            else { Tutorial.nochmal("TUT_LOWEST"); weltVeraltet = true }    // beide Pakete wieder da, Muster 0111
        } else if (schritt == S_WELLE) { treffer++; Tutorial.weiter() }
    }

    function beiFehlversuch(): void {
        const schritt = Tutorial.schritt()
        // Sperre wie im Spiel
        if (Tutorial.spieltGerade() && schritt >= S_STRAHL && schritt <= S_UNTEN) Tutorial.melde("TUT_WRONG")
    }

    function beiKerntreffer(): void {
        if (!schrittLaeuft(S_WELLE)) return
        kerntreffer++
        if (kerntreffer >= 2) { Tutorial.nochmal(); weltVeraltet = true } // 3 Ringe, Welle von vorn, das Muster bleibt
    }

    function beiBitWechsel(muster: number): void { richtungGedrueckt = true }

    function baueWelt(schritt: number): void {
        gebauterSchritt = schritt
        schrittMs = 0
        naechstesBlinkenMs = Werte.TUT_BLINKEN_NACH_MS
        weltVeraltet = false
        richtungGedrueckt = false
        treffer = 0; kerntreffer = 0
        Spiel.ladeTutorial(schritt)
    }

    // Schritt 1: Die vier Pfeile leuchten nacheinander auf (< ^ v >, je 300 ms), bis die erste Taste gedrückt wird.
    function zeichnePfeilRunde(): void {
        const k = Math.idiv(schrittMs, Werte.TUT_PFEIL_MS) % 4
        const x = Werte.ZELLE4_X0 + Werte.ZELLE4_DX * k + Werte.PFEIL4_DX,
            y = Werte.KONSOLE_Y - Werte.TUT_VERSATZ + 15
        screen.drawRect(x - 2, y - 2, 11, 9, Grafik.GELB)
    }

    // Schritt 3: kleine Pfeile über den Zellen 4 und 1 (die Bits, die noch fehlen), über der Kernlinie, bis zum Treffer
    function zeichneZellPfeile(): void {
        const muster = Spiel.ansicht().muster
        const y = Werte.KERNLINIE_Y - Werte.TUT_VERSATZ - 6 - (Math.idiv(schrittMs, PFEIL_WIPPEN_MS) & 1)
        for (let k = 1; k < 4; k += 2) {
            if (muster & (8 >> k)) continue
            const cx = Werte.ZELLE4_X0 + Werte.ZELLE4_DX * k + (Werte.ZELLE4_B >> 1)
            for (let r = 0; r < 4; r++) screen.fillRect(cx - 3 + r, y + r, 7 - 2 * r, 1, Grafik.GELB)
        }
    }

    export const plan: Tutorial.Plan = {
        schritte: [
            { titel: "TUT_1", hinweis: "TUT_1H", ziel: 1, taste: "<",
                fertig: () => (Spiel.ansicht().muster & 8) != 0 },
            { titel: "TUT_2", hinweis: "TUT_2H", ziel: 1, taste: "A" },
            { titel: "TUT_3", hinweis: "TUT_3H", ziel: 1, taste: "A" },
            { titel: "TUT_4", hinweis: "TUT_4H", ziel: 1, taste: "v" },
            { titel: "TUT_5", hinweis: "TUT_5H", ziel: 1, taste: "A" },
            { titel: "TUT_6", hinweis: "TUT_6H", ziel: WELLE_PAKETE, taste: "A",
                fertig: () => treffer + kerntreffer >= WELLE_PAKETE },
        ],
        start: () => {
            Spiel.beiTreffer = beiTreffer; Spiel.beiFehlversuch = beiFehlversuch
            Spiel.beiKerntreffer = beiKerntreffer; Spiel.beiBitWechsel = beiBitWechsel
            Spiel.starte(Spielart.Tutorial, 1, Werte.TUT_STARTWERT)
            Spiel.setzeGesteuert(true)
        },
        schrittBeginn: (schritt: number) => { baueWelt(schritt) },
        aktualisieren: (dt: number, i: Eingabe.TastenZustand, schritt: number) => {
            schrittMs += dt
            Spiel.aktualisiere(dt, i)
            if (weltVeraltet && Tutorial.spieltGerade()) baueWelt(gebauterSchritt)
            weltVeraltet = false
            if (schritt < S_WELLE && Tutorial.spieltGerade() && schrittMs >= naechstesBlinkenMs) {
                Tutorial.blinkeHinweis()
                naechstesBlinkenMs += Werte.TUT_BLINKEN_NACH_MS
            }
        },
        zeichnen: (schritt: number) => {
            Spiel.zeichne()
            Leiste.zeichne(Spiel.ansicht(), true)
            if (schritt == S_BIT && !richtungGedrueckt && Tutorial.spieltGerade()) zeichnePfeilRunde()
            else if (schritt == S_BAUEN && Tutorial.spieltGerade()) zeichneZellPfeile()
            Anzeige.zeichneObenauf()
        },
        stopp: () => {
            Spiel.stoppe()
            Spiel.beiTreffer = undefined; Spiel.beiFehlversuch = undefined
            Spiel.beiKerntreffer = undefined; Spiel.beiBitWechsel = undefined
        },
        streifenY: 0,
        tasteX: Werte.TUT_TASTE_X,
        tasteY: Werte.TUT_TASTE_Y,
        abbruchTaste: Eingabe.B,
        abbruchText: "TUT_ABORT_B",
    }
}
