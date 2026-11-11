// Vorlage: der Ablauf des Spiels vom Einschalten bis zum Spielende, die Menüs und die Hauptschleife.
// Alles ist ein einziger Zustandsautomat: Es gibt immer genau einen Zustand (Intro, Titel, Spiel, Pause ...).
// Es gibt nur eine Szene und keine Sprites des Geräts: Alles wird in game.onPaint direkt auf `screen` gezeichnet,
// und game.runtime() ist die einzige Uhr.
//
// Der Weg durch das Spiel: Start -> Intro (Szenen des Spiels nacheinander; A oder B springt ab 500 ms zur Studiokarte)
// -> Studiokarte „Calliope Hacker präsentiert“ (A oder B ab 1,5 s) -> Titel (Schriftzug vom Spiel, kurze Melodie)
// -> Frage nach dem Tutorial (A: Tutorial, B: weiter; nur beim ersten Titel nach dem Einschalten) -> Titelmenü.
// Vom Titelmenü: Spielen, Tutorial, Bestenliste, Intro oder eine eigene Seite des Spiels.
// Im Spiel oder Tutorial öffnet die Menütaste die Pause: Weiter, Neu starten oder Tutorial beenden,
// Lautstärke, Zum Titel.
// Spielende: Das Spiel ruft Ablauf.spielende auf -> Kürzel eingeben (bei Platz 1 bis 5) -> Spielende-Kasten
// -> A: nochmal, B: Titel. Wer in der Pause neu startet oder zum Titel geht, behält sein Ergebnis wie nach einem
// richtigen Spielende (das Spiel liefert es über verlassen), mit Kürzel, wenn es für die Bestenliste reicht.
// Nur die Hauptdatei des Spiels führt sofort einen Befehl aus: Sie ruft einmal Ablauf.starte(spiel) auf.

namespace Animation {
    // Fortschritt von x zwischen a und b in Promille, begrenzt auf 0 bis 1000
    export function fortschritt(x: number, a: number, b: number): number {
        if (x <= a) return 0
        if (x >= b) return 1000
        return Math.idiv((x - a) * 1000, b - a)
    }
    export function sanftAus(p: number): number {
        const q = 1000 - p; return 1000 - Math.idiv(Math.idiv(q * q, 1000) * q, 1000)
    }
    export function sanftEin(p: number): number { return Math.idiv(p * p, 1000) }
    export function sanftEinAus(p: number): number {
        if (p < 500) return Math.idiv(2 * p * p, 1000)
        const q = 1000 - p
        return 1000 - Math.idiv(2 * q * q, 1000)
    }
    export function mische(a: number, b: number, p: number): number { return a + Math.idiv((b - a) * p, 1000) }
    // Dreieck 0 .. 1000 .. 0 mit der angegebenen Dauer
    export function dreieck(x: number, dauer: number): number {
        const h = dauer >> 1
        const phase = x % dauer
        return Math.idiv((phase < h ? phase : dauer - phase) * 1000, h)
    }
    // abgerundete Wurzel aus n, nur mit ganzen Zahlen (schneller auf dem Gerät)
    export function wurzel(n: number): number {
        if (n <= 0) return 0
        let x = n, y = (n + 1) >> 1
        while (y < x) { x = y; y = (x + Math.idiv(n, x)) >> 1 }
        return x
    }
    // färbt alles außerhalb eines Kreises (cx, cy, r) im Bildbereich y 12 bis 107, in Streifen von 2 Pixeln
    export function zeichneKreisblende(cx: number, cy: number, r: number, farbe: number): void {
        for (let y = 12; y < 108; y += 2) {
            const dy = y + 1 - cy
            if (dy >= r || -dy >= r) { Anzeige.flaeche().fillRect(0, y, 160, 2, farbe); continue }
            const halbeBreite = wurzel(r * r - dy * dy)
            if (cx - halbeBreite > 0) Anzeige.flaeche().fillRect(0, y, cx - halbeBreite, 2, farbe)
            if (cx + halbeBreite < 160)
                Anzeige.flaeche().fillRect(cx + halbeBreite, y, 160 - cx - halbeBreite, 2, farbe)
        }
    }
}

namespace Ablauf {
    export enum Zustand {
        Start, Intro, Studio, Titel, TutorialFrage, Tutorial,
        Spielen, Pause, Kuerzel, Spielende, Bestenliste, Seite
    }

    // Was ein Eintrag im Titelmenü tut
    export const AKTION_SPIELEN = 0, AKTION_TUTORIAL = 1, AKTION_BESTENLISTE = 2, AKTION_INTRO = 4, AKTION_SEITE = 5
    export interface MenueEintrag {
        schluessel: string             // Schlüssel im Katalog (höchstens 11 Zeichen)
        aktion: number                 // eine der Aktionen AKTION_*
        // AKTION_SPIELEN: Wert für spielStart (zum Beispiel die Stufe); AKTION_SEITE: Nummer in spiel.seiten
        wert?: number
    }

    export interface Szene {
        ms: number                                         // Länge der Szene in ms
        zeichnen: (t: number, lokal: number) => void       // t = Zeit im Intro, lokal = ms seit dem Beginn der Szene
        // Untertitel, Zeile 1 (Schlüssel, bis 26 Zeichen), wird getippt
        zeile?: string
        zeileMs?: number                                   // ms nach dem Beginn der Szene
        zeile2?: string                                    // Zeile 2, wenn nötig (zwei Zeilen: Streifen y 86 bis 107)
        zeile2Ms?: number
    }

    // Eine eigene Seite des Spiels, die man vom Titelmenü aus öffnet (über dem Titelbild, zum Beispiel eine Auswahl).
    export interface Seite {
        beginn?: () => void
        // true = zurück zum Titelmenü (oder selbst Ablauf.spiele aufrufen)
        aktualisieren: (i: Eingabe.TastenZustand) => boolean
        zeichnen: () => void
    }

    export interface Ergebnis { punkte: number; zusatz: number; gewertet?: boolean }

    export interface SpielBeschreibung {
        katalog?: { [schluessel: string]: string }         // Textkatalog des Spiels (ein Text je Schlüssel)
        // nach dem Start der Vorlage: Bilder, Paletten, Felder des Spielstands
        start?: () => void
        // Palette und Hintergrund für den Zustand m (ohne Aufblitzen)
        aussehen?: (m: number) => void
        introSzenen?: Szene[]                              // Szenen des Intros; keine = gleich die Studiokarte
        // Bauanleitung der Intro-Musik: ruft Ton.note(...) auf, Zeiten = Zeit im Intro
        introMusik?: () => void
        introStart?: () => void                            // das Intro beginnt (Palette und so weiter)
        introStopp?: () => void
        // der Titel beginnt mit dem Schriftzug (vor der Titelmelodie)
        titelBeginn?: () => void
        // Hintergrund und Schriftzug (Ablauf.zeichneSchriftzug hilft)
        titelZeichnen: (titelZeit: number, menueSichtbar: boolean) => void
        titelMotiv?: number[]                              // Tonhöhen der Titelmelodie, 0 = Pause
        titelTaktMs?: number
        titelZeile?: () => string                          // Zeile unter dem Schriftzug, sonst „REKORD n KÜRZEL“
        // 1 bis 8 Einträge (6 bis 8: zwei Spalten), höchstens 11 Zeichen
        menue: MenueEintrag[]
        seiten?: Seite[]
        spielStart: (wert: number) => void
        // darf Ablauf.spielende(...) aufrufen, wenn der Lauf vorbei ist
        spielAktualisieren: (dt: number, i: Eingabe.TastenZustand) => void
        spielZeichnen: () => void
        // die Pause geht auf (Blitz-Paletten weg, Schleifen anhalten)
        spielPause?: () => void
        // die Pause schließt sich mit „Weiter“, zurück ins Spiel oder Tutorial
        spielWeiter?: () => void
        verlassen?: () => Ergebnis                         // Pause -> neu starten oder zum Titel: eigene Felder
                                                           // im Spielstand setzen, Ergebnis zum Eintragen
                                                           // zurückgeben oder null
        tutorial?: Tutorial.Plan
        // Paare aus Beschriftung und Wert über der Punktezeile (höchstens 2 Paare)
        spielendeZeilen?: (o: Speicher.Ausgang) => string[]
        spielendeRekord?: (punkte: number) => number       // Rekord der eigenen Spielart VOR diesem Lauf (>= 0) für die
                                                           // Zeile „Rekord“ und Blinken bei NEUER REKORD;
                                                           // -1 = keine Zeile; einmal aufgerufen in Ablauf.spielende
                                                           // vor Speicher.trageErgebnisEin (fehlt sie: Speicher.rekord)
        zusatzText?: (v: number) => string                 // Text zum Zusatzwert in der Bestenliste ("" = keiner)
        testObjekte?: () => number                         // Zahl der Objekte des Spiels für die Testzeile
    }

    let g: SpielBeschreibung = null
    let zustand = Zustand.Start
    let zustandVorPause = Zustand.Spielen
    let zustandAlter = 0
    let letztesBild = 0
    let tutorialAngeboten = false
    let spielWert = 0
    let ausgang: Speicher.Ausgang = null
    let spielendeRekordWert = -2          // Rekord vor dem Lauf aus spiel.spielendeRekord; -1 = keine Zeile, -2 = fehlt
                                          // (nur in spielende gesetzt: Zustand.Spielende kommt nur nach spielende)
    const DANACH_SPIELENDE = 0, DANACH_NEUSTART = 1, DANACH_TITEL = 2
    let nachKuerzel = DANACH_SPIELENDE
    let titelUhr = 0
    let titelAuftrittLaeuft = false
    let pauseLautstaerke = 0
    let seitenNummer = 0
    let bilderProSekunde = 0, bilder = 0, bilderUhr = 0, letzteBildzeit = 0

    function istGedrueckt(i: Eingabe.TastenZustand, bit: number): boolean { return (i.gedrueckt & bit) != 0 }

    // ================================================================================== für das Spiel

    // Startet die Vorlage mit den Funktionen des Spiels. Einmal aus der Hauptdatei des Spiels aufrufen.
    export function starte(spiel: SpielBeschreibung): void {
        g = spiel
        if (g.katalog) Texte.setzeSpielkatalog(g.katalog)
        Speicher.lade()
        Ton.richteEin()
        scene.setBackgroundColor(SpielWerte.FARBE_GRUND)
        image.setPalette(SpielWerte.PALETTE)
        if (g.start) g.start()
        Eingabe.richteEin()
        letztesBild = game.runtime()
        game.onUpdate(bild)
        game.onPaint(zeichne)
        if (Kern.TEST_START_ZUSTAND >= 0) testSprung(Kern.TEST_START_ZUSTAND)
        else nachStart()
    }

    export function aktuellerZustand(): number { return zustand }
    export function alter(): number { return zustandAlter }
    export function titelZeit(): number { return titelUhr }
    export function letzterAusgang(): Speicher.Ausgang { return ausgang }
    export function aktuellerSpielWert(): number { return spielWert }

    // Startet das Spiel mit einem Wert (Stufe, Auftrag ...). Geht auch von einer eigenen Seite aus.
    export function spiele(wert: number): void {
        spielWert = wert
        ausgang = null
        Anzeige.leere()
        if (g.aussehen) g.aussehen(Zustand.Spielen)
        g.spielStart(wert)
        beginne(Zustand.Spielen)
    }

    // Das Spiel beendet einen Lauf (nach seiner eigenen Animation): trägt Punkte und Zusatzwert ein (Bestenliste,
    // außer mit gewertet = false), spielt die Spielende-Melodie und zeigt das Kürzel (Platz 1 bis 5) oder den
    // Spielende-Kasten. Eigene Felder im Spielstand vorher setzen. spiel.spielendeRekord wird hier genau einmal
    // aufgerufen, bevor etwas eingetragen wird.
    export function spielende(punkte: number, zusatz: number, gewertet?: boolean): void {
        spielendeRekordWert = g.spielendeRekord ? g.spielendeRekord(Math.max(0, Math.floor(punkte))) : -2
        if (gewertet === false) {
            Speicher.speichere()
            ausgang = { neuerRekord: false, platz: -1, punkte: Math.max(0, Math.floor(punkte)), zusatz: zusatz }
        } else ausgang = Speicher.trageErgebnisEin(punkte, zusatz)
        nachKuerzel = DANACH_SPIELENDE
        Ton.spiele(Ton.SPIELENDE)
        beginne(ausgang.platz >= 0 ? Zustand.Kuerzel : Zustand.Spielende)
    }

    // Öffnet spiel.seiten[i] aus jedem Zustand (meist aus dem Spiel oder einer anderen Seite).
    // Die Seite gibt in aktualisieren() true zurück, um zum Titel zu gehen, oder ruft selbst Ablauf.seite(j) oder
    // Ablauf.spiele(wert) auf. Nummern außerhalb werden übergangen. Palette wie beim Titel.
    export function seite(i: number): void {
        if (!g.seiten || i < 0 || i >= g.seiten.length) return
        seitenNummer = i
        Anzeige.leere()
        stelleAussehenEin(Zustand.Titel)
        beginne(Zustand.Seite)
    }

    // Zurück zum Titel (mit Schriftzug und Melodie).
    export function zumTitel(): void { zeigeTitel(true) }

    // ================================================================================== Zustandsautomat

    function beginne(m: Zustand): void {
        const vorher = zustand
        if (m == Zustand.Pause && (vorher == Zustand.Spielen || vorher == Zustand.Tutorial)) {
            zustandVorPause = vorher
            pauseLautstaerke = Ton.raste()
        }
        if (Kern.ZUSTAND_PROTOKOLL) console.log("MODE " + m + " from=" + vorher + " ms=" + control.millis())
        zustand = m
        zustandAlter = 0
        Eingabe.vergiss()
        switch (m) {
            case Zustand.Pause:
                // Blitz-Paletten des Spiels zurücknehmen
                if (vorher == Zustand.Spielen || vorher == Zustand.Tutorial) {
                    if (g.spielPause) g.spielPause()
                }
                stelleAussehenEin(zustandVorPause)
                beginnePause(zustandVorPause == Zustand.Tutorial)
                break
            case Zustand.Kuerzel:
                beginneKuerzel(ausgang ? ausgang.platz : 0, ausgang ? ausgang.punkte : 0)
                break
            case Zustand.Seite:
                if (g.seiten && g.seiten[seitenNummer].beginn) g.seiten[seitenNummer].beginn()
                break
            default:
                break
        }
    }

    function stelleAussehenEin(m: Zustand): void {
        if (g.aussehen) g.aussehen(m)
        else {
            image.setPalette(SpielWerte.PALETTE)
            scene.setBackgroundColor(SpielWerte.FARBE_GRUND)
        }
    }

    function nachStart(): void {
        if (Kern.INTRO) starteIntro()
        else zeigeTitel(true)
    }

    function hatIntro(): boolean { return !!g.introSzenen && g.introSzenen.length > 0 }

    function starteIntro(): void {
        introMs = 0
        if (hatIntro()) for (const s of g.introSzenen) introMs += s.ms
        kinoZeit = hatIntro() ? Math.min(Kern.INTRO_START_MS, introMs) : 0
        kinoZuletzt = game.runtime()
        for (let i = 0; i < 2; i++) { zeilenSchluessel[i] = ""; zeilenLaenge[i] = 0 }
        bereiteStudioVor()
        if (hatIntro()) {
            if (g.introStart) g.introStart()
            Ton.starteMusik(g.introMusik)
            beginne(Zustand.Intro)
        } else starteStudio()
    }

    function starteStudio(): void {
        kinoZeit = introMs
        if (g.introStopp) g.introStopp()
        stelleAussehenEin(Zustand.Studio)         // das Aussehen des Spiels wird noch eingestellt ...
        // ... dann die feste Palette der Karte (zeigeTitel holt die des Titels zurück)
        image.setPalette(STUDIO_PALETTE)
        scene.setBackgroundColor(S_TINTE)
        Ton.studioMelodie()
        beginne(Zustand.Studio)
    }

    // Titel. mitSchriftzug = Schriftzug fällt herein, Melodie, Menü nach Kern.TITEL_AUFTRITT_MS.
    function zeigeTitel(mitSchriftzug: boolean): void {
        stelleAussehenEin(Zustand.Titel)
        Anzeige.leere()
        if (mitSchriftzug) {
            titelWahl = 0
            titelVeraltet = true
            titelUhr = 0
            titelAuftrittLaeuft = true
            if (g.titelBeginn) g.titelBeginn()
            Ton.titelMotiv(g.titelMotiv, g.titelTaktMs)
        } else titelAuftrittLaeuft = false
        beginne(Zustand.Titel)
    }

    function starteTutorial(): void {
        if (!g.tutorial) { zeigeTitel(false); return }
        Anzeige.leere()
        if (g.aussehen) g.aussehen(Zustand.Tutorial)
        Tutorial.starte(g.tutorial)
        beginne(Zustand.Tutorial)
    }

    // Schreibt „#volume“, wenn das Pausenmenü zugeht, aber nur bei einer Änderung.
    function schliessePause(): void {
        if (Ton.raste() != pauseLautstaerke) {
            Speicher.schreibeLautstaerke(Ton.lautstaerkeWert())
            pauseLautstaerke = Ton.raste()
        }
    }

    // Pause -> neu starten oder zum Titel während des Spiels: das Erreichte behalten, nach dem Kürzel fragen,
    // wenn es für die Bestenliste reicht, dann weitermachen.
    function verlasseSpiel(danach: number): void {
        const r = g.verlassen ? g.verlassen() : null
        // eigene Felder des Spiels, nur bei einer Änderung geschrieben
        if (!r || !(r.punkte > 0)) { if (g.verlassen) Speicher.speichere() }
        else {
            if (r.gewertet === false) {
                Speicher.speichere()
                ausgang = null
            } else {
                ausgang = Speicher.trageErgebnisEin(r.punkte, r.zusatz)
                if (ausgang.platz >= 0) {
                    nachKuerzel = danach
                    beginne(Zustand.Kuerzel)
                    return
                }
            }
        }
        nachVerlassen(danach)
    }

    function nachVerlassen(danach: number): void {
        if (danach == DANACH_NEUSTART) spiele(spielWert)
        else if (danach == DANACH_TITEL) zeigeTitel(true)
        else beginne(Zustand.Spielende)
    }

    function bild(): void {
        const jetzt = game.runtime()
        const dt = Math.min(Kern.MAX_BILDZEIT_MS, Math.max(0, jetzt - letztesBild)); letztesBild = jetzt
        aktualisiere(dt, Eingabe.lies())
    }

    function aktualisiere(dt: number, i: Eingabe.TastenZustand): void {
        zustandAlter += dt
        letzteBildzeit = dt
        bilder++
        bilderUhr += dt
        if (bilderUhr >= 1000) { bilderProSekunde = bilder; bilder = 0; bilderUhr -= 1000 }
        // während des Pausenmenüs stehen die Banner still
        if (zustand != Zustand.Pause) Anzeige.aktualisiere(dt)
        if (zustand == Zustand.Titel || zustand == Zustand.TutorialFrage
            || zustand == Zustand.Bestenliste || zustand == Zustand.Seite) titelUhr += dt

        switch (zustand) {
            case Zustand.Start:
                break
            case Zustand.Intro:
                if (aktualisiereKino(i.gedrueckt)) {
                    Ton.stoppeAlles()
                    starteStudio()
                }
                break
            case Zustand.Studio:
                if (aktualisiereKino(i.gedrueckt)) {
                    Ton.stoppeAlles()
                    zeigeTitel(true)
                }
                break
            case Zustand.Titel: {
                if (titelAuftrittLaeuft) {
                    if (titelUhr < Kern.TITEL_AUFTRITT_MS) break
                    titelAuftrittLaeuft = false
                    if (!tutorialAngeboten && g.tutorial) {
                        tutorialAngeboten = true
                        beginne(Zustand.TutorialFrage)
                        break
                    }
                }
                const k = aktualisiereTitelMenue(i)
                if (k >= 0) {
                    const eintrag = g.menue[k]
                    if (eintrag.aktion == AKTION_SPIELEN) spiele(eintrag.wert === undefined ? 0 : eintrag.wert)
                    else if (eintrag.aktion == AKTION_TUTORIAL) starteTutorial()
                    else if (eintrag.aktion == AKTION_BESTENLISTE) beginne(Zustand.Bestenliste)
                    else if (eintrag.aktion == AKTION_INTRO) { if (Kern.INTRO) starteIntro() }
                    else if (eintrag.aktion == AKTION_SEITE && g.seiten
                        && eintrag.wert !== undefined && eintrag.wert < g.seiten.length) {
                        seite(eintrag.wert)
                    }
                }
                break
            }
            case Zustand.TutorialFrage:
                if (istGedrueckt(i, Eingabe.A)) { Ton.spiele(Ton.MENUE_OK); starteTutorial() }
                else if (istGedrueckt(i, Eingabe.B)) { Ton.spiele(Ton.MENUE_ZURUECK); zeigeTitel(false) }
                break
            case Zustand.Tutorial: {
                if (istGedrueckt(i, Eingabe.MENUE)) { beginne(Zustand.Pause); break }
                const e = Tutorial.aktualisiere(dt, i)
                if (e == Tutorial.Ereignis.Geschafft) spiele(0)
                else if (e == Tutorial.Ereignis.Abgebrochen) zeigeTitel(true)
                break
            }
            case Zustand.Spielen:
                if (istGedrueckt(i, Eingabe.MENUE)) { beginne(Zustand.Pause); break }
                g.spielAktualisieren(dt, i)
                break
            case Zustand.Pause: {
                const a = aktualisierePause(i)
                if (a == PAUSE_WEITER) {
                    schliessePause()
                    const zurueck = zustandVorPause
                    beginne(zurueck)
                    // zurück geht es ins Spiel oder ins Tutorial (Gegenstück zu spielPause)
                    if (g.spielWeiter) g.spielWeiter()
                    letztesBild = game.runtime()
                } else if (a == PAUSE_NEUSTART) {
                    schliessePause()
                    verlasseSpiel(DANACH_NEUSTART)                 // Neu starten gibt es nur im Spiel
                } else if (a == PAUSE_TITEL) {
                    schliessePause()
                    if (zustandVorPause == Zustand.Tutorial) {
                        Tutorial.stoppe()
                        zeigeTitel(true)
                    } else verlasseSpiel(DANACH_TITEL)
                }
                break
            }
            case Zustand.Kuerzel: {
                if (zustandAlter <= Kern.SPIELENDE_SPERRE_MS) break
                const s = aktualisiereKuerzel(i)
                if (s) {
                    if (ausgang) Speicher.setzeKuerzel(ausgang.platz, s)
                    nachVerlassen(nachKuerzel)
                }
                break
            }
            case Zustand.Spielende:
                if (zustandAlter > Kern.SPIELENDE_SPERRE_MS && istGedrueckt(i, Eingabe.A)) spiele(spielWert)
                else if (zustandAlter > Kern.SPIELENDE_SPERRE_MS && istGedrueckt(i, Eingabe.B)) zeigeTitel(true)
                break
            case Zustand.Bestenliste:
                if (istGedrueckt(i, Eingabe.A) || istGedrueckt(i, Eingabe.B)) {
                    Ton.spiele(Ton.MENUE_ZURUECK); zeigeTitel(false)
                }
                break
            case Zustand.Seite:
                if (g.seiten[seitenNummer].aktualisieren(i) && zustand == Zustand.Seite) zeigeTitel(false)
                break
        }
    }

    function zeichne(): void {
        switch (zustand) {
            case Zustand.Intro:
            case Zustand.Studio:
                zeichneKino()
                break
            case Zustand.Titel:
                g.titelZeichnen(titelUhr, !titelAuftrittLaeuft)
                if (!titelAuftrittLaeuft) zeichneTitelMenue()
                break
            case Zustand.TutorialFrage:
                g.titelZeichnen(titelUhr, false)
                // unter einem zweizeiligen Schriftzug (der endet spätestens bei y 44)
                Anzeige.zeichneKasten(8, 46, 152, 106)
                Anzeige.druckeMittig(Texte.text("TUT_Q"), 56, SpielWerte.FARBE_AKZENT)
                Anzeige.flaeche().fillRect(20, 67, 120, 1, SpielWerte.FARBE_RAHMEN)
                Anzeige.druckeMittig(Texte.text("TUT_YES"), 74, SpielWerte.FARBE_TEXT)
                Anzeige.druckeMittig(Texte.text("TUT_NO"), 88, SpielWerte.FARBE_MATT)
                break
            case Zustand.Bestenliste:
                g.titelZeichnen(titelUhr, false)
                zeichneBestenliste()
                break
            case Zustand.Seite:
                g.titelZeichnen(titelUhr, false)
                g.seiten[seitenNummer].zeichnen()
                break
            case Zustand.Tutorial:
                Tutorial.zeichne()
                break
            case Zustand.Spielen:
                g.spielZeichnen()
                break
            case Zustand.Pause:
                if (zustandVorPause == Zustand.Tutorial) Tutorial.zeichne()
                else g.spielZeichnen()
                zeichnePause()
                break
            case Zustand.Kuerzel:
                g.spielZeichnen()
                zeichneKuerzel()
                break
            case Zustand.Spielende:
                g.spielZeichnen()
                zeichneSpielende(Math.idiv(zustandAlter, 500) % 2 == 0)
                break
            default:
                break
        }
        if (Kern.DIAGNOSE) Anzeige.zeichneTestzeile(bilderProSekunde, letzteBildzeit, zustand,
            g.testObjekte ? g.testObjekte() : 0)
    }

    // Kern.TEST_START_ZUSTAND: zum Testen sofort in einen Zustand springen.
    function testSprung(m: number): void {
        tutorialAngeboten = true
        switch (m) {
            case Zustand.Intro: case Zustand.Studio: starteIntro(); if (m == Zustand.Studio) starteStudio(); break
            case Zustand.Titel: zeigeTitel(false); break
            case Zustand.TutorialFrage: zeigeTitel(false); beginne(Zustand.TutorialFrage); break
            case Zustand.Tutorial: starteTutorial(); break
            case Zustand.Spielen: spiele(0); break
            case Zustand.Pause: spiele(0); beginne(Zustand.Pause); break
            case Zustand.Kuerzel:
                spiele(0)
                ausgang = { neuerRekord: true, platz: 0, punkte: 123, zusatz: 0 }
                beginne(Zustand.Kuerzel)
                break
            case Zustand.Spielende:
                spiele(0)
                ausgang = { neuerRekord: false, platz: -1, punkte: 42, zusatz: 0 }
                beginne(Zustand.Spielende)
                break
            case Zustand.Bestenliste: zeigeTitel(false); beginne(Zustand.Bestenliste); break
            default: nachStart(); break
        }
    }

    // ================================================================================== Intro und Studiokarte

    let introMs = 0
    let kinoZeit = 0                    // Zeit von Intro und Studiokarte in ms (die Studiokarte beginnt bei introMs)
    let kinoZuletzt = 0
    const zeilenSchluessel = ["", ""]
    const zeilenLaenge = [0, 0]
    const zeilenText = ["", ""]
    // Buchstaben der Studiokarte, einmal ausgerechnet
    let studioFertig = false
    const buchstaben1: string[] = []
    const buchstaben2: string[] = []
    const buchstabeX1: number[] = []
    const buchstabeX2: number[] = []
    let studioX1 = 0, studioX2 = 0

    function bereiteStudioVor(): void {
        if (studioFertig) return
        studioFertig = true
        const name1 = Texte.STUDIO_NAME_1, name2 = Texte.STUDIO_NAME_2
        for (let i = 0; i < name1.length; i++) {
            buchstaben1.push(name1.charAt(i))
            buchstabeX1.push(Anzeige.grossBreite(name1.substr(0, i + 1), 2) - Anzeige.grossBreite(buchstaben1[i], 2))
        }
        for (let i = 0; i < name2.length; i++) {
            buchstaben2.push(name2.charAt(i))
            buchstabeX2.push(Anzeige.grossBreite(name2.substr(0, i + 1), 2) - Anzeige.grossBreite(buchstaben2[i], 2))
        }
        studioX1 = (160 - Anzeige.grossBreite(name1, 2)) >> 1
        studioX2 = (160 - Anzeige.grossBreite(name2, 2)) >> 1
    }

    // Zeit im Intro in ms (für Szenen des Spiels, die sie auch außerhalb des Zeichnens brauchen).
    export function introZeit(): number { return kinoZeit }

    // true = dieser Teil ist vorbei (Intro -> Studiokarte, Studiokarte -> Titel). Die Zeit folgt der echten Uhr
    // game.runtime() (Sprünge begrenzt auf Kern.INTRO_GROESSTER_ZEITSCHRITT_MS) und nicht der auf 50 ms begrenzten Zeit
    // pro Bild. So bleibt das Intro gleich lang und passt zur Musik, auch wenn das Gerät einmal Bilder auslässt.
    function aktualisiereKino(gedrueckteBits: number): boolean {
        const jetzt = game.runtime()
        let zeitschritt = jetzt - kinoZuletzt
        kinoZuletzt = jetzt
        if (zeitschritt < 0) zeitschritt = 0
        if (zeitschritt > Kern.INTRO_GROESSTER_ZEITSCHRITT_MS) zeitschritt = Kern.INTRO_GROESSTER_ZEITSCHRITT_MS
        kinoZeit += zeitschritt
        const ueberspringen = (gedrueckteBits & (Eingabe.A | Eingabe.B)) != 0
        if (zustand == Zustand.Intro) {
            if (ueberspringen && kinoZeit >= Kern.UEBERSPRINGEN_AB_MS) return true
            Ton.aktualisiereMusik(kinoZeit)
            return kinoZeit >= introMs
        }
        const studioZeit = kinoZeit - introMs
        if (ueberspringen && studioZeit >= Kern.STUDIO_UEBERSPRINGEN_MS) return true
        return studioZeit >= Kern.STUDIO_MS
    }

    function zeichneKino(): void {
        if (zustand == Zustand.Intro) {
            let szenenStart = 0
            for (let k = 0; k < g.introSzenen.length; k++) {
                const szene = g.introSzenen[k]
                if (kinoZeit < szenenStart + szene.ms || k == g.introSzenen.length - 1) {
                    szene.zeichnen(kinoZeit, kinoZeit - szenenStart)
                    zeichneUntertitel(szene, szenenStart)
                    break
                }
                szenenStart += szene.ms
            }
        } else zeichneStudio(kinoZeit - introMs)
        zeichneBalken()
    }

    // Schreibmaschinen-Text (ein Zeichen pro Kern.TIPPEN_MS_PRO_ZEICHEN), je Platz aufgehoben (kein neuer Text
    // in jedem Bild)
    function getippt(platz: number, schluessel: string, startMs: number): string {
        const ganz = Texte.text(schluessel)
        const n = Math.idiv(kinoZeit - startMs, Kern.TIPPEN_MS_PRO_ZEICHEN) + 1
        if (n >= ganz.length) return ganz
        if (n <= 0) return ""
        if (zeilenSchluessel[platz] != schluessel || zeilenLaenge[platz] != n) {
            zeilenSchluessel[platz] = schluessel
            zeilenLaenge[platz] = n
            zeilenText[platz] = ganz.substr(0, n)
        }
        return zeilenText[platz]
    }

    // der ganze Text bestimmt die Mitte, damit die Schreibmaschine von links nach rechts schreibt
    function druckeGetippt(platz: number, schluessel: string, startMs: number, y: number, farbe: number): void {
        const ganz = Texte.text(schluessel)
        const s = getippt(platz, schluessel, startMs)
        if (s.length == 0) return
        Anzeige.flaeche().print(s, (160 - ganz.length * 6) >> 1, y, farbe, image.font8)
    }

    // Untertitel-Streifen einer Szene: gleitet von y 108 hoch (eine Zeile: oben 92, zwei Zeilen: oben 86),
    // dann wird getippt.
    function zeichneUntertitel(szene: Szene, szenenStart: number): void {
        if (!szene.zeile) return
        const beginn = szenenStart + (szene.zeileMs === undefined ? 0 : szene.zeileMs)
        if (kinoZeit < beginn) return
        const zwei = !!szene.zeile2
        const oben = zwei ? 86 : 92
        const y0 = Animation.mische(108, oben,
            Animation.sanftAus(Animation.fortschritt(kinoZeit, beginn, beginn + Kern.UNTERTITEL_GLEITEN_MS)))
        Anzeige.flaeche().fillRect(0, y0, 160, 108 - y0, SpielWerte.FARBE_GRUND)
        const anfang = beginn + Kern.UNTERTITEL_GLEITEN_MS
        if (kinoZeit < anfang) return
        druckeGetippt(0, szene.zeile, anfang, zwei ? 87 : 96, SpielWerte.FARBE_TEXT)
        const ab2 = szenenStart + (szene.zeile2Ms === undefined ? 1000 : szene.zeile2Ms)
        if (zwei && kinoZeit >= ab2) druckeGetippt(1, szene.zeile2, ab2, 97, SpielWerte.FARBE_TEXT)
    }

    // Schwarze Balken oben und unten, Hinweis zum Überspringen (nur solange A/B wirklich überspringt),
    // Fortschrittsbalken über Intro und Studiokarte. Im Intro die Farben des Spiels, auf der Karte die festen Farben.
    function zeichneBalken(): void {
        const studio = zustand == Zustand.Studio
        const tinte = studio ? S_TINTE : SpielWerte.FARBE_GRUND
        const text = studio ? S_WEISS : SpielWerte.FARBE_TEXT
        Anzeige.flaeche().fillRect(0, 0, 160, 12, tinte)
        Anzeige.flaeche().fillRect(0, 108, 160, 12, tinte)
        const studioZeit = kinoZeit - introMs
        if ((zustand == Zustand.Intro && kinoZeit >= Kern.UEBERSPRINGEN_AB_MS)
            || (studio && studioZeit >= Kern.STUDIO_UEBERSPRINGEN_MS)) {
            const ueberspringen = Texte.text("SKIP")
            Anzeige.druckeKlug(ueberspringen, (160 - ueberspringen.length * 6) >> 1, 109, text)
        }
        // Fortschrittsbalken bei y 118: ein Hinweis in font8 (DE „Ü“, y 109 bis 115) hält 2 Pixel Abstand
        const gesamt = introMs + Kern.STUDIO_MS
        Anzeige.flaeche().fillRect(12, 118, 136, 1, studio ? S_GRAU : SpielWerte.FARBE_RAHMEN)
        Anzeige.flaeche().fillRect(12, 118, Math.idiv(136 * Math.min(kinoZeit, gesamt), gesamt), 1, text)
    }

    // ================================================================================== die Figur Calliope Hacker
    // Der Calliope Hacker kommt in jedem Spiel vor, mindestens im Intro. Ein Pixelbild mit 64 x 40 Punkten: eine Person
    // mit Kapuze von hinten am Schreibtisch, Bildschirm mit Code, Calliope mini (Stern, Herz aus LEDs) und GameKit,
    // türkiser Stuhl und Turnschuhe, schlafende Katze, türkiser Rucksack. Gezeichnet mit den festen Farben aus
    // STUDIO_PALETTE; ein Spiel, das die Figur woanders zeigt, stellt diese Palette selbst ein.
    // Farbnummern: 0 durchsichtig, 1 weiß, 2 gelb, 3 türkis, 4 dunkeltürkis, 5 hellblau, 6 blau, 7 rot, 8 Holz,
    // 9 dunkles Holz, 10 hellgrau, 11 grau, 12 helle Wand, 13 Kapuzenpulli schwarz, 14 Haut, 15 Tinte der Karte.
    export const STUDIO_PALETTE = hex`000000ffffffffd23f2ee6d613998f7fd4ff2f6fe0ef3b45c58a4c7a4a26a7b0c6565d782b396607070be8a07a1a2038`
    export const HACKER = img`
        . . . . . . . . . . . . . . . . d d d d d . . . . . . . . . . . . . . . c . . . . . . . . . . . . . . . . . . . . . . . . . . .
        . . . . . . . . . . . . . . d d d d d d d 5 . . . . . c . c . b b b b b b b b b b b b b b b b b b b b b b . . . . . . . . . . .
        . . . . . . . . . . . . . d b b d d d d d d 5 . c . c . c . c d d d d d d d d d d d d d d d d d d d d d d . . . . . . . . . . .
        . . . . . . . . . . . . d b d d d d d d d d d 5 . c . c c c c d d f f f f f f f f f f f f f f f f f f d d . . . . . . . . . . .
        . . . . . . . . . . . . d b d d d d d d d d d 5 c c c c c c c d d f 5 5 5 5 5 5 f f f f f f f f f f f d d . c . . . . . . . . .
        . . . . . . . . . . . d b d d d d d d d d d d d 5 c c c c c c d d f f f f f f f f f f f f f f f f f f d d c . c . . . . . . . .
        . . . . . . . . . . . d d d d d d d d d d d d d 5 c c c c c c d d f f f 2 2 2 2 2 2 2 2 2 f f f f f f d d . c . c . . . . . . .
        . . . . . . . . . . . d d d d d d d d d d d d d 5 c c c c c c d d f f f f f f f f f f f f f f f f f f d d c c c . c . . . . . .
        . . . . . . . . . . . d d d d d d d d d d d d d 5 c c c c c c d d f f f 3 3 3 3 3 f f f f f f f f f f d d c c c c . c . . . . .
        . . . . . . . . . . . d d d d d d d d d d d d d 5 c c c c c c d d f f f f f f f f f f f f f f f f f f d d c c 2 2 c . c 2 2 . .
        . . . . . . . . . . . b d d d d d d d d d d d d 5 c c c c c c d d f f f f f 7 7 7 7 7 7 7 7 f f f f f d d c c 2 6 6 6 6 6 2 . .
        . . . . . . . . . . d d b d d d d d d d d d d d d 5 c c c c c d d f f f f f f f f f f f f f f f f f f d d c 6 6 6 6 6 6 6 6 6 .
        . . . . . . . . . d d d d b b d d d d d d d d d d d 5 c c c c d d f f f 5 5 5 5 5 5 5 5 5 5 5 f f f f d d 2 6 6 6 7 6 7 6 6 6 2
        . . . . . . d d d d d d d d d b b b b d d d d d d d d 5 c c c d d f f f f f f f f f f f f f f f f f f d d 2 6 6 6 7 7 7 6 6 6 2
        . . . . . d 3 3 3 3 3 3 d d d d d d d d d d d d d d d d 5 c c d d f 6 6 6 6 f f f f f f f f f f f f f d d c 6 6 6 6 7 6 6 6 6 .
        . . . . d 3 3 3 3 3 3 3 3 d d d d d d d d d d d d d d d d 5 c d d d d d d d d d d d d d d d d d d d d d d c c 2 6 6 6 6 6 2 . c
        . . . . d 3 3 3 3 3 3 3 4 d d d d d d d d d d d d b d d d d 5 d d d d d d d d d d d d d d d d d d d d d d c c 2 2 c d c 2 2 c .
        . . . . d 3 3 3 3 3 3 3 4 d d d d d d d d d d d d d b d d d d 5 c c c c c c c c c b b b c c c c c c c c c c c c c c c c . c . .
        . . . . d 4 3 3 3 3 3 3 4 d d d d d d d d d d d d d d b d d d d d e e c c c b b b b b b b b b c c c c c c c c c c c c . c . c .
        . . . . d 4 3 3 3 3 3 3 4 d d d d d d d d d d d d d d d b d d d d e e d d d 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9
        . . . . d 4 3 3 3 3 3 3 4 d d d d d d d d d d d d d d d d 6 b 5 b 3 b 7 b d 8 8 8 8 8 8 8 8 8 8 d d d d d d d d d d d d 8 8 8 8
        . . . . d 4 3 3 3 3 3 3 4 d d d d d d d d d d d d d d d 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 d d 1 d d a b a d 7 d 7 d d 8 8 8
        . . . . d 4 4 3 3 3 3 4 4 d d d d d d d d d d d d d d d 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 d 1 1 1 d d d d d 7 d 7 d d 8 8 8
        . . . . d 4 4 3 3 3 3 4 4 d d d d d d d d d d d d d d d d 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 d 1 d d d d d d d d d d 8 8 8 8
        . . . . . d 4 4 3 3 4 4 d d d d d d d d d d d d d d d d d d d d 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9
        . . . . . d 4 4 4 4 4 4 4 d d d d d d d d d d d d d d d d d d d d b 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9
        . . . . . . d 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 d d d d d d d d d d d d c c c c c c c c c c c b b c c . c . c . c . . b a a a a a a
        . . . . . . . d d d d d d d d d d d d d d d d d d d d d d d d d d d c c c c c c c c c c c b b c . c . c . . . . . b a a a a a a
        . . . . . . . . . . . . . . . . . d d . d d d d d . c d d d d d b . c . c . c . c . c . c b b . c . . . . . . . . b a a a a a a
        . . . . . . . . . . . . . . . . . d d . d d d d d . . c d d d d b c . c . c . c . c . c . b b . . 4 3 3 3 4 . . . b a b b b b a
        . . . . . . . . . . . . . . . . . d d . d d d d d . . . d d d d b . . . c . . . . . . . . b b . 4 3 3 3 3 3 4 . . b a a a a a a
        . . . . . . . . . . . . . . . . . d d 3 3 3 3 3 3 3 . . d d d d b . . . . . . . . . . . . b b . 4 3 d d d 3 4 . . b a a a a a a
        . . d . . . d . . . . . . . . . . d d 3 1 3 3 3 3 3 . . d d d d b . . . . . . . . . . . . b b . 4 3 3 3 3 3 4 . . b a a a a a a
        . . d d . d d . . . . . . . . . . d d 1 1 1 1 1 1 1 . . d d d d b . . . . . . . . . . . . b b . 4 3 3 3 3 3 4 . . b a b b b b a
        . d 1 1 1 1 1 d 1 1 . . . . . . . d d . . . . . . . . 3 3 3 3 3 3 3 3 . . . . . . . . . . b b . 4 3 b b b 3 4 . . b a a a a a a
        . 1 1 d 1 1 1 1 1 1 1 d d d d d d d d d d d d d d . 3 3 1 3 3 3 3 3 3 3 . . . . . . . . . b b . 4 3 3 3 3 3 4 . . b a a a a a a
        d 1 1 1 1 1 1 d d 1 1 . . . . d d . . . . . . d d . 1 1 1 1 1 1 1 1 1 1 . . . . . . . . . b b . 4 3 3 3 3 3 4 . . b a a a a a a
        4 3 3 3 3 3 3 3 3 3 4 . . . . b b . . . . . . b b . . . . . . . . . . . . . . . . . . . . b b . . 4 4 4 4 4 . . . b a b b b b a
        . 4 4 4 4 4 4 4 4 4 . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . b a a a a a a
        . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . b a a a a a a
    `
    // Zeichnet HACKER mit der Ecke oben links bei (x, y); die Palette stellt der Aufrufer ein.
    export function zeichneHacker(x: number, y: number): void {
        Anzeige.flaeche().drawTransparentImage(HACKER, x, y)
    }

    const S_WEISS = 1, S_GELB = 2, S_TUERKIS = 3, S_TUERKIS_DUNKEL = 4,
        S_BLAU = 6, S_GRAU = 11, S_SCHWARZ = 13, S_TINTE = 15
    const HX = 48, HY = 14                         // Figur auf der Karte (64 x 40, y 14 bis 53, Schriftzug ab y 56)

    // Studiokarte (Zeiten ab dem Beginn der Karte). Feste Palette der Studiokarte.
    // 0 bis 500 ms steigt die Figur von unten herein. Der Bildschirm ist bis 600 ms dunkel, blitzt weiß auf, und ab
    // 680 ms wird der Code immer wieder neu getippt. Die Herz-LEDs des Calliope mini gehen Reihe für Reihe aus.
    // Beides läuft bis zum Ende der Karte: Die Karte steht nie ganz still.
    function zeichneStudio(kartenZeit: number): void {
        const s = Anzeige.flaeche()
        s.fillRect(0, 12, 160, 96, S_TINTE)
        zeichneHacker(HX, HY)
        if (kartenZeit < 680) s.fillRect(HX + 33, HY + 3, 18, 12, kartenZeit < 600 ? S_SCHWARZ : S_WEISS)
        else {
            const p = Math.idiv(kartenZeit - 680, 30) % 120
            if (p < 108) {
                const linie = Math.idiv(p, 18), spalte = p % 18
                s.fillRect(HX + 33 + spalte, HY + 4 + 2 * linie, 18 - spalte, 1, S_TINTE)
                s.fillRect(HX + 33, HY + 5 + 2 * linie, 18, 10 - 2 * linie, S_TINTE)
            }
        }
        const b = (kartenZeit >> 7) & 3
        if (b > 0) s.fillRect(HX + 57, HY + 12, 3, b ^ (b >> 1), S_BLAU)
        const verdeckt = Animation.mische(40, 0, Animation.sanftAus(Animation.fortschritt(kartenZeit, 0, 500)))
        if (verdeckt > 0) s.fillRect(HX, HY, 64, verdeckt, S_TINTE)
        // CALLIOPE fliegt von oben herein, HACKER von unten, Buchstabe für Buchstabe (65 ms Abstand)
        for (let i = 0; i < buchstaben1.length; i++) {
            const t0 = 300 + i * 65
            if (kartenZeit < t0) break
            const y = Animation.mische(-16, 56, Animation.sanftAus(Animation.fortschritt(kartenZeit, t0, t0 + 380)))
            Anzeige.druckeGross(buchstaben1[i], studioX1 + buchstabeX1[i], y, 2, S_WEISS, S_TUERKIS_DUNKEL)
        }
        for (let i = 0; i < buchstaben2.length; i++) {
            const t0 = 650 + i * 65
            if (kartenZeit < t0) break
            const y = Animation.mische(124, 72, Animation.sanftAus(Animation.fortschritt(kartenZeit, t0, t0 + 380)))
            Anzeige.druckeGross(buchstaben2[i], studioX2 + buchstabeX2[i], y, 2, S_WEISS, S_TUERKIS_DUNKEL)
        }
        // zwei Funkenlinien huschen einmal über den Schriftzug
        zeichneGlanz(kartenZeit, 1600, 600, 24, 136, 53)
        zeichneGlanz(kartenZeit, 1900, 600, 136, 24, 69)
        // Linie und PRÄSENTIERT (ein Wort mit 11 Buchstaben ist nach 1,4 s fertig, bevor man die Karte
        // bei 1,5 s verlassen darf)
        if (kartenZeit >= 900) {
            const w = Animation.mische(0, 60, Animation.sanftAus(Animation.fortschritt(kartenZeit, 900, 1200)))
            s.fillRect(80 - (w >> 1), 88, w, 1, S_TUERKIS)
        }
        if (kartenZeit >= 1000) druckeGetippt(0, "PRESENTS", introMs + 1000, 92, S_GELB)
        // der Kreis schließt sich
        if (kartenZeit >= Kern.STUDIO_MS - 700)
            Animation.zeichneKreisblende(80, 60, Animation.mische(110, 0,
                Animation.sanftEin(Animation.fortschritt(kartenZeit, Kern.STUDIO_MS - 700, Kern.STUDIO_MS))), S_TINTE)
    }

    function zeichneGlanz(kartenZeit: number, t0: number, dauer: number, x0: number, x1: number, y: number): void {
        if (kartenZeit < t0 || kartenZeit >= t0 + dauer) return
        const x = Animation.mische(x0, x1, Animation.sanftEinAus(Animation.fortschritt(kartenZeit, t0, t0 + dauer)))
        Anzeige.flaeche().drawLine(x, y, x + 5, y + 18, S_WEISS)
        Anzeige.flaeche().drawLine(x + 1, y, x + 6, y + 18, S_GELB)
        Anzeige.flaeche().drawLine(x - 2, y - 1, x + 2, y - 1, S_WEISS)
        Anzeige.flaeche().drawLine(x, y - 3, x, y + 1, S_WEISS)
    }

    // ================================================================================== Schriftzug des Titels

    // Schriftzug für titelZeichnen: SpielWerte.TITEL in der großen Schrift, ein Wort pro Zeile
    // (höchstens 2 Zeilen; ein „|“ im Titel setzt den Zeilenumbruch von Hand). Der Schriftzug steht mittig
    // zwischen x0 und x1 (ohne Angabe die ganze Breite von 0 bis 160). Er ist doppelt groß, wenn eine Zeile
    // in x1 - x0 - 4 Pixel passt, sonst einfach. Er fällt in 600 ms von oben herein, federt ein wenig, und ein
    // Glanz huscht einmal darüber. y0 = obere Kante der ersten Zeile. Gibt die untere Kante zurück.
    let schriftZeilen: string[] = null
    export function zeichneSchriftzug(titelZeit: number, y0: number, farbe: number, schatten: number,
        glanzFarbe: number, x0: number = 0, x1: number = 160): number {
        if (!schriftZeilen) {
            schriftZeilen = []
            const woerter = SpielWerte.TITEL.split(SpielWerte.TITEL.indexOf("|") >= 0 ? "|" : " ")
            if (woerter.length <= 2) for (const w of woerter) schriftZeilen.push(w)
            else {
                const haelfte = Math.idiv(woerter.length + 1, 2)
                let a = "", b = ""
                for (let k = 0; k < woerter.length; k++) {
                    if (k < haelfte) a += (a.length ? " " : "") + woerter[k]
                    else b += (b.length ? " " : "") + woerter[k]
                }
                schriftZeilen.push(a); schriftZeilen.push(b)
            }
        }
        let versatz = 0
        if (titelZeit < 600)
            versatz = Animation.mische(-34, 0, Animation.sanftAus(Animation.fortschritt(titelZeit, 0, 600)))
        else if (titelZeit < 760) versatz = -Math.idiv(Animation.dreieck(titelZeit - 600, 160) * 2, 1000)
        let y = y0, abstand = 0
        for (const s of schriftZeilen) {
            const gr = Anzeige.grossBreite(s, 2) <= x1 - x0 - 4 ? 2 : 1
            // zwei Zeilen: mindestens 2 Pixel zwischen dem Schatten und der nächsten Zeile
            y += abstand
            Anzeige.druckeGross(s, (x0 + x1 - Anzeige.grossBreite(s, gr)) >> 1, y + versatz, gr, farbe, schatten)
            y += gr * 8
            // mit dem Rest der Zeile bleiben immer 2 Pixel unter dem Schatten frei
            abstand = 3 - gr
        }
        if (titelZeit >= 800 && titelZeit < 1300) {
            const glanzX = Animation.mische(x0 + Math.idiv(30 * (x1 - x0), 160), x1 - Math.idiv(34 * (x1 - x0), 160),
                Animation.sanftEinAus(Animation.fortschritt(titelZeit, 800, 1300)))
            Anzeige.flaeche().drawLine(glanzX, y0 - 1, glanzX + 6, y - 1, glanzFarbe)
            Anzeige.flaeche().drawLine(glanzX + 1, y0 - 1, glanzX + 7, y - 1, SpielWerte.FARBE_TEXT)
        }
        return y
    }

    // ================================================================================== Titelmenü

    let titelWahl = 0
    let titelMs = 0
    let letzteTitelZeit = 0
    let titelVeraltet = true
    let titelRekord = -1, titelKuerzel = "", titelText = ""
    let menueVermessen = false, menueX = 14
    // Zwei Spalten (6 bis 8 Einträge), je höchstens 11 Zeichen in font8 (66 Pixel). Jeder Eintrag liegt auf einem
    // kleinen Schild; der Pfeil „>“ steht vor dem gewählten Eintrag. Links ab x 10, rechts ab x 90: So bleibt
    // zwischen Pfeil und linkem Schild mindestens 5 Pixel Platz. Der ganze Block reicht von x 2 bis 156.
    const MENUE_X_LINKS = 10, MENUE_X_RECHTS = 90

    function zweiSpalten(): boolean { return g.menue.length > 5 }

    // Gibt die Nummer des gewählten Eintrags zurück, oder -1.
    function aktualisiereTitelMenue(i: Eingabe.TastenZustand): number {
        const n = g.menue.length
        if (n == 0) return -1
        let gewaehlt = titelWahl
        if (!zweiSpalten()) {
            if (istGedrueckt(i, Eingabe.HOCH)) gewaehlt = (gewaehlt + n - 1) % n
            if (istGedrueckt(i, Eingabe.RUNTER)) gewaehlt = (gewaehlt + 1) % n
        } else {
            let spalte = gewaehlt >> 2, zeile = gewaehlt & 3
            const zeilen = spalte == 0 ? Math.min(4, n) : n - 4
            if (istGedrueckt(i, Eingabe.HOCH)) zeile = (zeile + zeilen - 1) % zeilen
            if (istGedrueckt(i, Eingabe.RUNTER)) zeile = (zeile + 1) % zeilen
            if (istGedrueckt(i, Eingabe.LINKS) || istGedrueckt(i, Eingabe.RECHTS)) {
                spalte = 1 - spalte
                const zeilen2 = spalte == 0 ? Math.min(4, n) : n - 4
                if (zeile >= zeilen2) zeile = zeilen2 - 1
            }
            gewaehlt = spalte * 4 + zeile
        }
        if (gewaehlt != titelWahl) { titelWahl = gewaehlt; titelMs = 0; Ton.spiele(Ton.MENUE_SCHRITT) }
        if (istGedrueckt(i, Eingabe.A)) { Ton.spiele(Ton.MENUE_OK); return titelWahl }
        return -1
    }

    function erneuereTitelText(): void {
        if (g.titelZeile) {
            if (!titelVeraltet) return
            titelVeraltet = false
            titelText = g.titelZeile()
            return
        }
        const kuerzel = Speicher.liste.length > 0 ? Speicher.liste[0].kuerzel : ""
        if (!titelVeraltet && titelRekord == Speicher.rekord && titelKuerzel == kuerzel) return
        titelVeraltet = false
        titelRekord = Speicher.rekord
        titelKuerzel = kuerzel
        titelText = Speicher.rekord > 0
            ? Texte.text("BEST") + " " + Speicher.rekord + (kuerzel.length > 0 ? " " + kuerzel : "") : ""
    }

    function zeichneTitelMenue(): void {
        erneuereTitelText()
        const jetzt = game.runtime()
        titelMs += Math.max(0, Math.min(50, jetzt - letzteTitelZeit))
        letzteTitelZeit = jetzt
        if (titelText.length > 0)
            Anzeige.druckeKlugMitSchatten(titelText, Anzeige.mitteX(titelText), 45, SpielWerte.FARBE_TEXT)
        if (!menueVermessen) {
            // eine Spalte: linker Rand des breitesten Eintrags, in die Mitte gesetzt
            menueVermessen = true
            let w = 0
            for (const eintrag of g.menue) w = Math.max(w, Texte.text(eintrag.schluessel).length)
            menueX = (160 - w * Kern.ZEICHEN_BREITE) >> 1
        }
        const wackeln = Math.idiv(titelMs, 300) % 2     // der Pfeil wackelt alle 300 ms um 1 Pixel
        const zwei = zweiSpalten()
        for (let k = 0; k < g.menue.length; k++) {
            const x = zwei ? (k < 4 ? MENUE_X_LINKS : MENUE_X_RECHTS) : menueX
            const y = 56 + (zwei ? (k & 3) : k) * 12
            const s = Texte.text(g.menue[k].schluessel)
            // jeder Eintrag liegt auf einem kleinen Schild (lesbar über dem bewegten Titelbild), der gewählte
            // in der Akzentfarbe
            const gewaehlt = k == titelWahl
            Anzeige.flaeche().fillRect(x - 2, y - 2, s.length * Kern.ZEICHEN_BREITE + 3, 11,
                gewaehlt ? SpielWerte.FARBE_AKZENT : SpielWerte.FARBE_GRUND)
            if (gewaehlt) Anzeige.druckeMitSchatten(">", x - 8 + wackeln, y, SpielWerte.FARBE_AKZENT)
            Anzeige.flaeche().print(s, x, y,
                gewaehlt ? SpielWerte.FARBE_AKZENT_TEXT : SpielWerte.FARBE_TEXT, image.font8)
        }
    }

    // ================================================================================== Pause

    const PAUSE_NICHTS = 0, PAUSE_WEITER = 1, PAUSE_NEUSTART = 2, PAUSE_TITEL = 4
    const PAUSE_ZEILEN = 4, PAUSE_LAUTSTAERKE_ZEILE = 2
    const PAUSE_TEXTE_SPIEL = ["PA_RESUME", "PA_RESTART", "PA_VOLUME", "PA_QUIT"]
    const PAUSE_TEXTE_TUTORIAL = ["PA_RESUME", "PA_TUT_QUIT", "PA_VOLUME", "PA_QUIT"]
    let pauseWahl = 0
    let pauseImTutorial = false

    function beginnePause(imTutorial: boolean): void {
        pauseWahl = 0
        pauseImTutorial = imTutorial
    }

    function setzeLautstaerke(l: number): void {
        if (l < 0 || l >= Ton.rastenAnzahl() || l == Ton.raste()) return
        Ton.setzeRaste(l)
        Ton.spiele(Ton.MENUE_SCHRITT)      // Hörprobe in der neuen Lautstärke
    }

    function aktualisierePause(i: Eingabe.TastenZustand): number {
        if (istGedrueckt(i, Eingabe.HOCH)) {
            pauseWahl = (pauseWahl + PAUSE_ZEILEN - 1) % PAUSE_ZEILEN; Ton.spiele(Ton.MENUE_SCHRITT)
        }
        if (istGedrueckt(i, Eingabe.RUNTER)) {
            pauseWahl = (pauseWahl + 1) % PAUSE_ZEILEN; Ton.spiele(Ton.MENUE_SCHRITT)
        }
        if (pauseWahl == PAUSE_LAUTSTAERKE_ZEILE) {
            if (istGedrueckt(i, Eingabe.LINKS)) setzeLautstaerke(Ton.raste() - 1)
            if (istGedrueckt(i, Eingabe.RECHTS)) setzeLautstaerke(Ton.raste() + 1)
        }
        if (istGedrueckt(i, Eingabe.B) || istGedrueckt(i, Eingabe.MENUE)) {
            Ton.spiele(Ton.MENUE_ZURUECK); return PAUSE_WEITER
        }
        if (istGedrueckt(i, Eingabe.A)) {
            if (pauseWahl == PAUSE_LAUTSTAERKE_ZEILE) {
                // A schaltet 0 bis 4 durch
                Ton.setzeRaste((Ton.raste() + 1) % Ton.rastenAnzahl())
                Ton.spiele(Ton.MENUE_SCHRITT)
                return PAUSE_NICHTS
            }
            Ton.spiele(Ton.MENUE_OK)
            if (pauseWahl == 0) return PAUSE_WEITER
            if (pauseWahl == 1) return pauseImTutorial ? PAUSE_TITEL : PAUSE_NEUSTART
            return PAUSE_TITEL
        }
        return PAUSE_NICHTS
    }

    function zeichnePause(): void {
        Anzeige.zeichneKasten(16, 18, 144, 104)
        Anzeige.druckeMittig(Texte.text("PA_TITLE"), 24, SpielWerte.FARBE_AKZENT)
        const zeilenTexte = pauseImTutorial ? PAUSE_TEXTE_TUTORIAL : PAUSE_TEXTE_SPIEL
        for (let k = 0; k < PAUSE_ZEILEN; k++) {
            const y = 36 + k * 11
            const gewaehlt = k == pauseWahl
            if (gewaehlt) Anzeige.flaeche().print(">", 22, y, SpielWerte.FARBE_AKZENT, image.font8)
            Anzeige.flaeche().print(Texte.text(zeilenTexte[k]), 30, y,
                gewaehlt ? SpielWerte.FARBE_AKZENT : SpielWerte.FARBE_TEXT, image.font8)
        }
        // Lautstärke: 4 Balken mit 4 x 6 Pixeln (Textfarbe = an, Rahmenfarbe = aus), Raste 0 = alle aus
        const lautY = 36 + PAUSE_LAUTSTAERKE_ZEILE * 11
        for (let b = 0; b < Ton.rastenAnzahl() - 1; b++)
            Anzeige.flaeche().fillRect(112 + b * 6, lautY, 4, 6,
                b < Ton.raste() ? SpielWerte.FARBE_TEXT : SpielWerte.FARBE_RAHMEN)
        if (pauseWahl == PAUSE_LAUTSTAERKE_ZEILE) {
            Anzeige.flaeche().print("<", 104, lautY - 1, SpielWerte.FARBE_AKZENT, image.font5)
            Anzeige.flaeche().print(">", 136, lautY - 1, SpielWerte.FARBE_AKZENT, image.font5)
        }
        const tastenText = Texte.text("PA_KEYS")
        Anzeige.druckeKlug(tastenText, Anzeige.mitteX(tastenText), 93, SpielWerte.FARBE_MATT)
    }

    // ================================================================================== Kürzel

    // Hoch und runter ändern den Buchstaben (A bis Z im Kreis; gehalten wiederholt es sich nach 400 ms alle 150 ms),
    // A bestätigt und geht weiter, B geht einen Buchstaben zurück. Nach dem dritten A ist das Kürzel fertig.
    // Vorbelegt mit dem letzten Kürzel auf diesem Gerät, sonst „AAA“: Wer wieder spielt, drückt einfach A A A.
    let schrift2: image.Font = null
    const buchstaben = [0, 0, 0]
    const buchstabenText = ["A", "A", "A"]
    let kuerzelStelle = 0
    let halteRichtung = 0, halteNaechstes = 0
    let kuerzelBlinkZeit = 0
    let kuerzelInfo = ""

    function doppelteSchrift(): image.Font {
        if (!schrift2) schrift2 = image.scaledFont(image.font8, 2)
        return schrift2
    }

    function beginneKuerzel(platz: number, punkte: number): void {
        const letzte = Speicher.letztesKuerzel
        for (let k = 0; k < 3; k++) {
            const c = letzte.length == 3 ? letzte.charCodeAt(k) - 65 : 0
            buchstaben[k] = c >= 0 && c < 26 ? c : 0
            buchstabenText[k] = String.fromCharCode(65 + buchstaben[k])
        }
        kuerzelStelle = 0
        halteRichtung = 0
        kuerzelBlinkZeit = game.runtime()
        kuerzelInfo = "#" + (platz + 1) + "  " + punkte
    }

    function wechsleBuchstabe(richtung: number): void {
        buchstaben[kuerzelStelle] = (buchstaben[kuerzelStelle] + 26 + richtung) % 26
        buchstabenText[kuerzelStelle] = String.fromCharCode(65 + buchstaben[kuerzelStelle])
        kuerzelBlinkZeit = game.runtime()
        Ton.spiele(Ton.MENUE_SCHRITT)
    }

    function aktualisiereKuerzel(i: Eingabe.TastenZustand): string {
        const jetzt = game.runtime()
        let richtung = 0
        if (istGedrueckt(i, Eingabe.HOCH)) {
            richtung = 1; halteRichtung = 1; halteNaechstes = jetzt + Kern.KUERZEL_WIEDERHOLEN_NACH_MS
        } else if (istGedrueckt(i, Eingabe.RUNTER)) {
            richtung = -1; halteRichtung = -1; halteNaechstes = jetzt + Kern.KUERZEL_WIEDERHOLEN_NACH_MS
        } else if (halteRichtung != 0 && (i.gehalten & (halteRichtung > 0 ? Eingabe.HOCH : Eingabe.RUNTER))) {
            if (jetzt >= halteNaechstes) {
                richtung = halteRichtung; halteNaechstes = jetzt + Kern.KUERZEL_WIEDERHOLEN_MS
            }
        } else halteRichtung = 0
        if (richtung != 0) wechsleBuchstabe(richtung)
        if (istGedrueckt(i, Eingabe.A)) {
            Ton.spiele(Ton.MENUE_OK)
            halteRichtung = 0
            if (kuerzelStelle >= 2) return buchstabenText[0] + buchstabenText[1] + buchstabenText[2]
            kuerzelStelle++
            kuerzelBlinkZeit = jetzt
        } else if (istGedrueckt(i, Eingabe.B) && kuerzelStelle > 0) {
            kuerzelStelle--
            halteRichtung = 0
            kuerzelBlinkZeit = jetzt
            Ton.spiele(Ton.MENUE_ZURUECK)
        }
        return null
    }

    function zeichneKuerzel(): void {
        Anzeige.zeichneKasten(12, 28, 148, 96)
        Anzeige.druckeMittig(Texte.text("INI_TITLE"), 34, SpielWerte.FARBE_TEXT)
        const f = doppelteSchrift()
        const t = game.runtime() - kuerzelBlinkZeit
        for (let k = 0; k < 3; k++) {
            const x = 56 + k * 16
            const aktiv = k == kuerzelStelle
            Anzeige.flaeche().drawRect(x, 50, 16, 18, aktiv ? SpielWerte.FARBE_AKZENT : SpielWerte.FARBE_RAHMEN)
            const c = aktiv ? SpielWerte.FARBE_TEXT
                : (k < kuerzelStelle ? SpielWerte.FARBE_AKZENT : SpielWerte.FARBE_MATT)
            Anzeige.flaeche().print(buchstabenText[k], x + 2, 51, c, f)
            if (aktiv && Math.idiv(t, 400) % 2 == 0) {
                Anzeige.flaeche().fillRect(x + 7, 46, 2, 1, SpielWerte.FARBE_AKZENT)
                Anzeige.flaeche().fillRect(x + 6, 47, 4, 1, SpielWerte.FARBE_AKZENT)
                Anzeige.flaeche().fillRect(x + 6, 69, 4, 1, SpielWerte.FARBE_AKZENT)
                Anzeige.flaeche().fillRect(x + 7, 70, 2, 1, SpielWerte.FARBE_AKZENT)
            }
        }
        Anzeige.druckeMittig(kuerzelInfo, 74, SpielWerte.FARBE_AKZENT, true)
        Anzeige.druckeMittig(Texte.text("INI_KEYS"), 84, SpielWerte.FARBE_MATT, true)
    }

    // ================================================================================== Spielende

    let endeAusgang: Speicher.Ausgang = null
    let endeZeilen: string[] = []
    let endePunkte = "", endeRekord = "", endePlatz = ""
    let endeNeuerRekord = false

    function baueSpielende(): void {
        endeAusgang = ausgang
        endeZeilen = g.spielendeZeilen && ausgang ? g.spielendeZeilen(ausgang) : []
        endePunkte = ausgang ? "" + ausgang.punkte : "0"
        const rekordVorher = spielendeRekordWert
        endeRekord = rekordVorher < -1 ? (Speicher.rekord > 0 ? "" + Speicher.rekord : "-")
            : rekordVorher < 0 ? "" : "" + rekordVorher
        endeNeuerRekord = ausgang
            && (rekordVorher < -1 ? ausgang.neuerRekord : rekordVorher >= 0 && ausgang.punkte > rekordVorher)
        endePlatz = ausgang && ausgang.platz >= 0 ? "" + (ausgang.platz + 1) : ""
    }

    function zeichneSpielende(blinken: boolean): void {
        if (ausgang != endeAusgang || endePunkte.length == 0) baueSpielende()
        Anzeige.zeichneKasten(4, 18, 156, 108)
        Anzeige.druckeMittig(Texte.text("GO_TITLE"), 24, SpielWerte.FARBE_AKZENT)
        let y = 40
        for (let k = 0; k + 1 < endeZeilen.length && k < 4; k += 2) {
            Anzeige.druckeZeile(endeZeilen[k], endeZeilen[k + 1], y, 12, 148)
            y += 12
        }
        Anzeige.druckeZeile(Texte.text("GO_SCORE"), endePunkte, y, 12, 148)
        y += 12
        if (endeNeuerRekord) {
            if (blinken) Anzeige.druckeMittig(Texte.text("NEW_BEST"), y, SpielWerte.FARBE_AKZENT)
            y += 12
        } else if (endeRekord.length > 0) {
            Anzeige.druckeZeile(Texte.text("GO_BEST"), endeRekord, y, 12, 148)
            y += 12
        }
        if (endePlatz.length > 0) Anzeige.druckeZeile(Texte.text("GO_RANK"), endePlatz, y, 12, 148)
        const tastenText = Texte.text("GO_KEYS")
        // font5 (5 Pixel hoch) bei y 99; font8 (8 Pixel) eine Zeile höher, damit der Rahmen frei bleibt
        Anzeige.druckeKlug(tastenText, Anzeige.mitteX(tastenText),
            Anzeige.istAscii(tastenText) ? 99 : 97, SpielWerte.FARBE_TEXT)
    }

    // ================================================================================== Bestenliste

    const listePlatz: string[] = []
    const listePunkte: string[] = []
    const listeZusatz: string[] = []
    const listeKuerzel: string[] = []
    let listeLaeufe = -1, listeLeer = ""

    // Baut die Zeilen nur neu, wenn sich die Zahl der Läufe oder ein Kürzel geändert hat (kein neuer Text
    // in jedem Bild).
    function erneuereBestenliste(): void {
        let gleich = listeLaeufe == Speicher.laeufe && listePlatz.length == Speicher.liste.length
        for (let k = 0; gleich && k < Speicher.liste.length; k++)
            if (listeKuerzel[k] != Speicher.liste[k].kuerzel) gleich = false
        if (gleich) return
        listeLaeufe = Speicher.laeufe
        while (listePlatz.length > 0) { listePlatz.pop(); listePunkte.pop(); listeZusatz.pop(); listeKuerzel.pop() }
        for (let k = 0; k < Speicher.liste.length; k++) {
            const e = Speicher.liste[k]
            listeKuerzel.push(e.kuerzel)
            listePlatz.push((k + 1) + " " + e.kuerzel)
            listePunkte.push("" + e.punkte)
            listeZusatz.push(g.zusatzText ? g.zusatzText(e.zusatz) : "")
        }
        listeLeer = Texte.fuelle("SC_EMPTY", SpielWerte.BESTENLISTE_MIN_PUNKTE)
    }

    function zeichneBestenliste(): void {
        erneuereBestenliste()
        Anzeige.zeichneKasten(0, 0, 160, 120)
        Anzeige.druckeMittig(Texte.text("SC_TITLE"), 6, SpielWerte.FARBE_AKZENT)
        if (listePlatz.length == 0) Anzeige.druckeMittig(listeLeer, 44, SpielWerte.FARBE_MATT)
        for (let k = 0; k < listePlatz.length; k++) {
            const y = 22 + k * 14
            const c = k == 0 ? SpielWerte.FARBE_AKZENT : SpielWerte.FARBE_TEXT
            Anzeige.flaeche().print(listePlatz[k], 14, y, c, image.font8)
            Anzeige.flaeche().print(listePunkte[k], 104 - listePunkte[k].length * Kern.ZEICHEN_BREITE,
                y, c, image.font8)
            if (listeZusatz[k].length > 0)
                Anzeige.flaeche().print(listeZusatz[k], 148 - listeZusatz[k].length * Kern.ZEICHEN_BREITE,
                    y, SpielWerte.FARBE_MATT, image.font8)
        }
        Anzeige.druckeMittig(Texte.text("BACK"), 108, SpielWerte.FARBE_MATT, true)
    }
}
