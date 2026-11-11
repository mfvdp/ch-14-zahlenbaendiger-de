// Vorlage: Rahmen für das Tutorial. Das Spiel gibt einen Plan mit: seine Schritte (Titel, Hinweis, Ziel, eine
// Taste, die blinkt, und wann der Schritt geschafft ist) und Funktionen, die seine Tutorial-Welt laufen lassen und
// zeichnen. Den Rest macht der Rahmen: Schritte „n/N“ mit Punkten für den Fortschritt, die blinkende Taste bis zum
// ersten Erfolg, Lob und Ton, eine Pause vor dem nächsten Schritt, „Nochmal!“, höchstens 40 s je Schritt (niemand
// bleibt stecken), das Ende (A: spielen, B: Titel) und das Verlassen durch langes Halten einer Taste (RUNTER, 1,5 s).
// Die Menütaste (Pause, „Tutorial beenden“) erledigt der Ablauf. Alle Uhren zählen die Zeit pro Bild zusammen und
// stehen deshalb in der Pause. Das Tutorial speichert nie etwas.
// Das Spiel meldet Erfolge aus seiner eigenen Welt: Tutorial.weiter() (+1 zum Ziel), Tutorial.nochmal()
// (Fortschritt auf 0, „Nochmal!“), Tutorial.melde(schluessel), Tutorial.blinkeHinweis() oder über eine
// Bedingung fertig() im Schritt, die in jedem Bild gefragt wird.

namespace Tutorial {
    export enum Ereignis { Nichts, Geschafft, Abgebrochen }

    export interface Schritt {
        titel: string                  // Schlüssel im Katalog, Akzentfarbe (höchstens 20 Zeichen)
        hinweis: string                // Schlüssel im Katalog, Textfarbe (höchstens 26 Zeichen)
        ziel: number                   // nötige Erfolge (Punkte); 0 = nur fertig() beendet den Schritt
        taste?: string                 // Tastensymbol („A“, „B“, ...), das bis zum ersten Erfolg blinkt
        fertig?: () => boolean         // wird in jedem Bild gefragt: true = Schritt geschafft
    }

    export interface Plan {
        schritte: Schritt[]
        // die Tutorial-Welt aufbauen (dann folgt Schritt 0)
        start: () => void
        // Welt weiterrechnen; schritt = 0 bis N-1, N = Ende
        aktualisieren: (dt: number, i: Eingabe.TastenZustand, schritt: number) => void
        // Welt und Anzeige zeichnen; der Rahmen zeichnet darüber
        zeichnen: (schritt: number) => void
        schrittBeginn?: (schritt: number) => void                      // ein Schritt beginnt (auch N für das Ende)
        // Tutorial verlassen (geschafft, abgebrochen, Pause -> beenden)
        stopp?: () => void
        streifenY?: number                                             // obere Kante des Textstreifens (sonst 13)
        tasteX?: number                                                // Kasten mit der blinkenden Taste (sonst 48, 70)
        tasteY?: number
        abbruchTaste?: number                                          // Taste zum Aufhören, 1,5 s halten;
                                                                       // sonst Eingabe.RUNTER; eine Taste, die das
                                                                       // Tutorial nie so lange braucht
        abbruchText?: string                                           // Schlüssel des Hinweises (sonst „TUT_ABORT“;
                                                                       // „TUT_ABORT_B“ für Eingabe.B, höchstens 24)
    }

    const PHASE_SPIEL = 0, PHASE_LOB = 1
    const KEINE_EINGABE: Eingabe.TastenZustand = { gehalten: 0, gedrueckt: 0, losgelassen: 0 }

    let plan: Plan = null
    let aktiv = false
    let schrittNummer = 0              // 0 bis N-1, N = Ende
    let phase = PHASE_SPIEL
    let phaseMs = 0
    let schrittMs = 0
    let uhr = 0
    let fortschrittN = 0
    let ersterErfolg = false
    let gehaltenMs = 0
    let meldungSchluessel = ""
    let meldungFarbe = 1
    let meldungMs = 0
    let hinweisBlinkt = 0
    const nummern: string[] = []       // „1/N“ ... einmal gebaut (kein neuer Text in jedem Bild)
    // Texte, neu geholt nur, wenn sich der Schlüssel von Titel oder Hinweis ändert (Texte.text baut bei jedem Aufruf
    // einen neuen Text). Gemerkt wird der Schlüssel selbst, nicht die Nummer des Schritts: Ein Spiel darf Titel und
    // Hinweis innerhalb eines Schritts wechseln.
    let gemerkterTitel = "", gemerkterHinweis = ""
    let titelText = "", hinweisText = "", abbruchHinweis = "", meldungText = ""

    function anzahl(): number { return plan ? plan.schritte.length : 0 }

    export function starte(s: Plan): void {
        plan = s
        aktiv = true
        uhr = 0
        gehaltenMs = 0
        meldungSchluessel = ""
        gemerkterTitel = ""
        gemerkterHinweis = ""
        while (nummern.length > 0) nummern.pop()
        for (let k = 0; k < s.schritte.length; k++) nummern.push((k + 1) + "/" + s.schritte.length)
        s.start()
        beginneSchritt(0)
    }

    // Verlässt das Tutorial und ruft einmal die Stopp-Funktion des Spiels. Der Ablauf ruft das bei Ende, Abbruch
    // und Pause -> beenden.
    export function stoppe(): void {
        if (!aktiv) return
        aktiv = false
        if (plan && plan.stopp) plan.stopp()
    }

    export function istAktiv(): boolean { return aktiv }
    function abbruchBit(): number { return plan && plan.abbruchTaste ? plan.abbruchTaste : Eingabe.RUNTER }
    export function schritt(): number { return schrittNummer }
    export function spieltGerade(): boolean { return aktiv && phase == PHASE_SPIEL && schrittNummer < anzahl() }
    export function fortschrittAnzahl(): number { return fortschrittN }
    export function uhrMs(): number { return uhr }

    function beginneSchritt(n: number): void {
        schrittNummer = n
        phase = PHASE_SPIEL
        phaseMs = 0
        schrittMs = 0
        fortschrittN = 0
        ersterErfolg = false
        hinweisBlinkt = 0
        if (plan.schrittBeginn) plan.schrittBeginn(n)
    }

    // ---- vom Spiel aufgerufen ----
    // Zeigt eine kurze Meldung (Schlüssel aus dem Katalog) als Banner über dem Tutorial.
    export function melde(schluessel: string, farbe?: number): void {
        meldungSchluessel = schluessel
        meldungText = Texte.text(schluessel)
        meldungFarbe = farbe === undefined ? SpielWerte.FARBE_TEXT : farbe
        meldungMs = 0
    }

    // Das Ziel des Schritts ist erreicht (auch nach 40 s): „Super!“ und Ton, Pause, nächster Schritt.
    export function geschafft(): void {
        if (!spieltGerade()) return
        phase = PHASE_LOB
        phaseMs = 0
        melde("TUT_GOOD", SpielWerte.FARBE_AKZENT)
        Ton.spiele(Ton.GESCHAFFT)
    }

    // Ein Erfolg auf dem Weg zum Ziel (n > 1 für mehrere auf einmal).
    export function weiter(n?: number): void {
        if (!spieltGerade()) return
        const k = n === undefined ? 1 : n
        for (let j = 0; j < k && spieltGerade(); j++) {
            fortschrittN++
            ersterErfolg = true
            const t = plan.schritte[schrittNummer].ziel
            if (t > 0 && fortschrittN >= t) geschafft()
        }
    }

    // Ein Versuch ging schief: Fortschritt auf 0 und „Nochmal!“ (oder der angegebene Schlüssel).
    export function nochmal(schluessel?: string): void {
        if (!spieltGerade()) return
        fortschrittN = 0
        melde(schluessel ? schluessel : "TUT_RETRY", SpielWerte.FARBE_TEXT)
    }

    // Lässt die Hinweiszeile in der Akzentfarbe aufblinken (zum Beispiel nach einem falschen Zug).
    export function blinkeHinweis(): void { hinweisBlinkt = Kern.TUT_HINWEIS_BLINKEN_MS }

    // ---- weiterrechnen ----
    export function aktualisiere(dt: number, i: Eingabe.TastenZustand): Ereignis {
        if (!aktiv) return Ereignis.Nichts
        uhr += dt
        if (meldungSchluessel.length > 0) {
            meldungMs += dt
            if (meldungMs >= Kern.TUT_MELDUNG_MS) meldungSchluessel = ""
        }
        if (hinweisBlinkt > 0) hinweisBlinkt = Math.max(0, hinweisBlinkt - dt)
        // Abbrechen: die Abbruchtaste (sonst RUNTER) Kern.TUT_ABBRUCH_HALTEN_MS lang halten
        if (i.gehalten & abbruchBit()) {
            gehaltenMs += dt
            if (gehaltenMs >= Kern.TUT_ABBRUCH_HALTEN_MS) { stoppe(); return Ereignis.Abgebrochen }
        } else gehaltenMs = 0

        const n = anzahl()
        if (schrittNummer >= n) {
            // Ende: A spielt, B geht zum Titel; die Welt läuft ohne Eingabe weiter
            plan.aktualisieren(dt, KEINE_EINGABE, schrittNummer)
            if (i.gedrueckt & Eingabe.A) { stoppe(); Ton.spiele(Ton.MENUE_OK); return Ereignis.Geschafft }
            if (i.gedrueckt & Eingabe.B) { stoppe(); Ton.spiele(Ton.MENUE_ZURUECK); return Ereignis.Abgebrochen }
            return Ereignis.Nichts
        }

        plan.aktualisieren(dt, i, schrittNummer)
        if (!aktiv) return Ereignis.Nichts
        if (phase == PHASE_LOB) {
            phaseMs += dt
            if (phaseMs >= Kern.TUT_SCHRITT_PAUSE_MS) beginneSchritt(schrittNummer + 1)
            return Ereignis.Nichts
        }
        const schrittPlan = plan.schritte[schrittNummer]
        if (schrittPlan.fertig && schrittPlan.fertig()) { ersterErfolg = true; geschafft(); return Ereignis.Nichts }
        schrittMs += dt
        if (schrittMs >= Kern.TUT_SCHRITT_MAX_MS) geschafft()    // niemand bleibt stecken
        return Ereignis.Nichts
    }

    // ---- zeichnen ----
    export function zeichne(): void {
        if (!plan) return
        const n = anzahl()
        plan.zeichnen(schrittNummer)
        const aktuell = schrittNummer < n ? plan.schritte[schrittNummer] : null
        const titelSchluessel = aktuell ? aktuell.titel : "TUT_DONE",
            hinweisSchluessel = aktuell ? aktuell.hinweis : "TUT_DONE_H"
        if (titelSchluessel != gemerkterTitel || hinweisSchluessel != gemerkterHinweis) {
            gemerkterTitel = titelSchluessel
            gemerkterHinweis = hinweisSchluessel
            titelText = Texte.text(titelSchluessel)
            hinweisText = Texte.text(hinweisSchluessel)
            abbruchHinweis = Texte.text(plan.abbruchText || "TUT_ABORT")
            meldungText = Texte.text(meldungSchluessel)
        }
        const streifenOben = plan.streifenY === undefined ? 13 : plan.streifenY
        // Textstreifen: Titel des Schritts (Akzent) bei sy + 3, Hinweis (Text) bei sy + 13
        screen.fillRect(0, streifenOben, Kern.BILD_BREITE, 23, SpielWerte.FARBE_GRUND)
        Anzeige.druckeMittig(titelText, streifenOben + 3, SpielWerte.FARBE_AKZENT)
        const blinkt = hinweisBlinkt > 0 && Math.idiv(hinweisBlinkt, 150) % 2 == 0
        Anzeige.druckeMittig(hinweisText, streifenOben + 13,
            blinkt ? SpielWerte.FARBE_AKZENT : SpielWerte.FARBE_TEXT)
        if (schrittNummer < n) {
            const schrittPlan = plan.schritte[schrittNummer]
            // Nummer des Schritts oben links (auf einem eigenen dunklen Fleck über dem Streifen), Punkte
            // rechts im Streifen
            if (streifenOben >= 12) {
                screen.fillRect(0, streifenOben - 12, 22, 11, SpielWerte.FARBE_GRUND)
                screen.print(nummern[schrittNummer], 2, streifenOben - 10, SpielWerte.FARBE_MATT, image.font5)
            }
            const ziel = schrittPlan.ziel
            const fertig = phase == PHASE_LOB ? ziel : Math.min(fortschrittN, ziel)
            for (let k = 0; k < ziel; k++) {
                const x = 158 - (ziel - k) * 5 + 2
                if (k < fertig) screen.fillRect(x, streifenOben + 3, 3, 3, SpielWerte.FARBE_AKZENT)
                else screen.drawRect(x, streifenOben + 3, 3, 3, SpielWerte.FARBE_RAHMEN)
            }
            // die gefragte Taste blinkt bis zum ersten Erfolg des Schritts
            if (schrittPlan.taste && phase == PHASE_SPIEL && !ersterErfolg
                && (uhr % Kern.TUT_TASTE_BLINKEN_MS) < (Kern.TUT_TASTE_BLINKEN_MS >> 1)) {
                const kastenX = plan.tasteX === undefined ? 48 : plan.tasteX
                const kastenY = plan.tasteY === undefined ? 70 : plan.tasteY
                screen.fillRect(kastenX, kastenY, 10, 11, SpielWerte.FARBE_AKZENT)
                screen.drawRect(kastenX, kastenY, 10, 11, SpielWerte.FARBE_GRUND)
                screen.print(schrittPlan.taste, kastenX + 2, kastenY + 2, SpielWerte.FARBE_AKZENT_TEXT, image.font8)
            }
        }
        if (meldungSchluessel.length > 0) Anzeige.zeichneBanner(meldungText, meldungFarbe, meldungMs)
        // Hinweis zum Abbrechen immer unten rechts auf einem dunklen Streifen, darüber der Balken beim Halten
        screen.fillRect(0, 111, Kern.BILD_BREITE, 9, SpielWerte.FARBE_GRUND)
        Anzeige.druckeKlug(abbruchHinweis,
            Kern.BILD_BREITE - 2 - abbruchHinweis.length * Kern.ZEICHEN_BREITE, 112, SpielWerte.FARBE_MATT)
        if (gehaltenMs > 0) {
            screen.fillRect(60, 106, 40, 3, SpielWerte.FARBE_RAHMEN)
            screen.fillRect(60, 106, Math.idiv(40 * Math.min(gehaltenMs, Kern.TUT_ABBRUCH_HALTEN_MS),
                Kern.TUT_ABBRUCH_HALTEN_MS), 3, SpielWerte.FARBE_TEXT)
        }
    }
}
