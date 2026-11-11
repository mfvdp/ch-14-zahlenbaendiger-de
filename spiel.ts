// Ein Lauf des Spiels, gebaut auf den Regeln. Dazu gehören: Phasen mit ihren Zeiten, der feste Zeitschritt von 10 ms,
// aus den Ereignissen der Regeln werden Töne (Klang), Banner und Einblendungen (Anzeige), Funken, Strahl, Standbild,
// Wackeln und EMP-Ringe; erster Kontakt mit einer Paketart (Hinweis-Bit und 1,5 s langsamer); Zeichnen von Feld,
// Firewall, Paketen und Konsole mit Grafik; die Welten des Tutorials; die Konsole hinter dem Titel.
//
// Vertrag mit main.ts: starte, aktualisiere, zeichne, ansicht, ergebnis, stoppe, objektAnzahl. aktualisiere liefert
// Ereignis.Ende, solange die Phase Ende ist (Kernbruch oder Schlusskarte vorbei); dann ruft
// main.ts Ablauf.spielende auf.
//
// Regeln, die hier gelten: Jede Uhr ist eine Summe von Zeitschritten zu 10 ms (nie Bilder). Die Tasten, die in einem
// Bild gedrückt wurden, gehen in den ersten Zeitschritt dieses Bildes (offeneTasten). A schickt nur in den Phasen Welle
// und Firewall und außerhalb eines Standbilds einen Strahl; sonst und während der Sperre geht A verloren, es
// wird nicht aufgehoben.
//
// Die Pfeiltasten und B erreichen die Regeln immer (Bits lassen sich auch während Sperre, Standbild, Kernbruch und
// Karten kippen). Normale Treffer haben kein Standbild. Im Standbild und im Kernbruch steht das Spiel
// (Regeln.rechneZeitschritt mit 0 ms: nur die Bits ändern sich).
//
// Wackeln bewegt nur das Feld (nie Leiste oder Konsole). Kein Blitz über den ganzen Bildschirm. Texte nur neu bauen,
// wenn sich ein Wert ändert. Gespeichert wird nur in Spielstand.speichereSektor; was ein Lauf sonst ändert, darf auch
// ein abgebrochener Lauf speichern.

namespace Spiel {
    export enum Ereignis { Nichts, Ende }

    // für Leiste (immer dasselbe Objekt, es wird nichts neu angelegt). laufMs = Uhr des Laufs (steht in der Pause),
    // anFirewall = der Lauf endete an einer Firewall, sektorPunkte = Punkte in diesem Sektor
    export class Ansicht {
        phase: number; sektor: number; welle: number
        endlosWelle: number; punkte: number; kombo: number; stufe: number
        fensterProzent: number; muster: number; nibble: number
        achtBit: boolean; ringe: number; steinAnzahl: number; steineUebrig: number
        zeitlupeMs: number; autobitMs: number; portZu: boolean; zusatz: number; modus: number
        laufMs: number; anFirewall: boolean; sektorPunkte: number
        constructor() {
            this.phase = 0; this.sektor = 1; this.welle = 1
            this.endlosWelle = 0; this.punkte = 0; this.kombo = 0; this.stufe = 0
            this.fensterProzent = 0; this.muster = 0; this.nibble = 0
            this.achtBit = false; this.ringe = 3; this.steinAnzahl = 0; this.steineUebrig = 0
            this.zeitlupeMs = 0; this.autobitMs = 0; this.portZu = false; this.zusatz = 1; this.modus = 0
            this.laufMs = 0; this.anFirewall = false; this.sektorPunkte = 0
        }
    }

    // Haken für das Tutorial: SpielTutorial setzt sie, Spiel ruft sie bei Ereignissen eines Tutorial-Laufs auf.
    // beiTreffer bekommt, wie oft seit dem (neuen) Aufbau des Schritts gekippt wurde (Kippen während der Pause nach
    // „Super!“ zählt nicht).
    export let beiTreffer: (i: number, gekippt: number) => void = undefined
    export let beiFehlversuch: () => void = undefined
    export let beiKerntreffer: () => void = undefined
    export let beiBitWechsel: (muster: number) => void = undefined

    const ZEITSCHRITT_MS = Kern.ZEITSCHRITT_MS
    const RICHTUNGEN = Eingabe.LINKS | Eingabe.RECHTS | Eingabe.HOCH | Eingabe.RUNTER
    const FAKTOR_TEXTE = ["x1", "x2", "x3", "x4", "x5"]
    const HINWEISE = ["HINT_HEX", "HINT_MIRROR", "HINT_DOUBLE", "HINT_XOR", "HINT_8BIT", "HINT_SPLIT",
        "HINT_EMP", "HINT_OVER", "HINT_AUTO", "HINT_BOSS", "HINT_JAM", "HINT_LEAK"]
    // 16 Richtungen, Kosinus mal 100 als Int8 (Sinus = Stelle + 12, modulo 16)
    const RICHTUNG_KOS = hex`645c472600dab9a49ca4b9da0026475c`
    // Tutorial, Schritt 6: Werte und Spuren der sechs Pakete
    const TUT_WERTE = hex`090b0307050d`
    const TUT_SPUREN = hex`020401030500`
    // Tutorial: Einblendungen bleiben unter dem Textstreifen der Vorlage (y 0 bis 22)
    const TUT_EINBLENDUNG_Y = 24
    // „PERFEKT!“ über dem Banner „SAUBER!“ (y 44 bis 60), das y 50 verdecken würde
    const PERFEKT_Y = 34
    // so lange kann ein Banner, das das Spiel selbst gezeigt hat, noch zu sehen sein
    const AUSBLENDEN_MS = Kern.BANNER_MS + 100

    const v = new Ansicht()
    let modus = Spielart.Titelbild
    let laeuft = false
    let sektor = 1, welle = 1, endlosWelle = 0, zusatz = 1, sektorStartPunkte = 0, anFirewall = false
    // alarmKasten: Kernbruch, ein Kasten mit dem Calliope Hacker liegt über dem Feld
    let phase = Phase.Vorlauf, phaseMs = 0, alarmKasten = false
    let zeitVorrat = 0, offeneTasten = 0, tasteGedrueckt = false, zeitschrittN = 0, laufMs = 0
    // Effekte (alle in ms, gezählt in Zeitschritten zu 10 ms)
    let standbild = 0, hinweisBremse = 0, strahlMs = 0, strahlX = 0
    let strahlY = 0, blitzMs = 0, empMs = 0, versinkenMs = 0, versinkenX = 0
    // Text der letzten Punkte-Einblendung; rechter Rand des Steins oder Pakets, das in diesem
    // Zeitschritt getroffen wurde
    let letzteEinblendung = "", steinEinblendungX = -1, trefferX = -1, trefferY = 0
    let wackelnMs = 0, wackelnDauerMs = 1, wackelnWeite = 0,
        einblendungMs = 0, ausblendenMs = 0, perfektMs = 0, firewallY = 0
    let tutUebrig = 0, tutMs = 0, tutKippBasis = 0
    // Funken (f = Funke): Position in 1/1000 Pixel, Tempo in 1/1000 Pixel je Zeitschritt, Leben in ms, Farbe, vorne =
    // vor der Konsole
    const fX: number[] = [], fY: number[] = [], fVX: number[] = []
    const fVY: number[] = [], fLeben: number[] = [], fFarbe: number[] = []
    const fVorne: boolean[] = []
    // Texte der Einblendungen "+20" oder "+25 BIT": für jeden Wert nur einmal gebaut, 24 Plätze, die
    // reihum überschrieben werden
    const textNummern: number[] = [], textSpeicher: string[] = []
    let naechsterPlatz = 0

    function setzePhase(p: number): void {
        phase = p; phaseMs = 0
        if (Werte.REGELN_PROTOKOLL) console.log("S" + zeitschrittN + " P" + p)
    }

    function spurX(l: number): number { return Werte.PAKET_X0 + Werte.SPUR_B * l }
    function istTutorial(): boolean { return modus == Spielart.Tutorial }
    function versatz(): number { return istTutorial() ? Werte.TUT_VERSATZ : 0 }

    // Kampagne: sektor 1 bis 5; Endlos: sektor = 0; Tutorial; Titelbild: Hintergrund des Titels (kein
    // Lauf, kein aktualisiere)
    export function starte(m: Spielart, s: number, startwert: number): void {
        modus = m; zeitVorrat = 0; offeneTasten = 0; tasteGedrueckt = false
        zeitschrittN = 0; laufMs = 0; anFirewall = false; alarmKasten = false
        sektor = Math.max(1, Math.min(Werte.SEKTOREN, s)); welle = 1; endlosWelle = 0; sektorStartPunkte = 0
        loescheEffekte()
        Regeln.starteLauf(m, m == Spielart.Endlos ? 0 : sektor, startwert)
        Regeln.leereEreignisse()
        laeuft = m != Spielart.Titelbild
        if (m == Spielart.Tutorial) {
            Regeln.setzeGrenzen(Werte.TUT_KERNTREFFER_Y, Werte.TUT_WARNZONE_Y)
            Regeln.setzeSichtbarY(Werte.TUT_SICHTBAR_Y) // versteckt unter dem Textstreifen = kein Ziel
            Regeln.setzeGesteuert(true)
            Grafik.stelleSektorEin(1)
            setzePhase(Phase.Welle)
            return
        }
        // die Palette des Laufs wird hier gesetzt: Der Ablauf ruft aussehen(Spielen) schon vor spielStart auf
        if (m == Spielart.Endlos) {
            sektor = 0; endlosWelle = 1; zusatz = Werte.ZUSATZ_ENDLOS_GRUND + 1
            Grafik.stelleSektorEin(Werte.SEKTOREN)
        } else if (m == Spielart.Kampagne) {
            zusatz = sektor
            if (Werte.TEST_WELLE > 0) welle = Math.min(Werte.WELLEN_PRO_SEKTOR, Werte.TEST_WELLE)
            Grafik.stelleSektorEin(sektor)
            Spielstand.setzeTitelPalette(sektor)
        }
        if (laeuft) starteVorlauf()
    }

    function loescheEffekte(): void {
        standbild = 0; hinweisBremse = 0; strahlMs = 0; blitzMs = 0
        empMs = 0; versinkenMs = 0; wackelnMs = 0; einblendungMs = 0; ausblendenMs = 0
        perfektMs = 0; tutUebrig = 0; tutKippBasis = 0
        for (let k = 0; k < Werte.MAX_FUNKEN; k++) {
            fX[k] = 0; fY[k] = 0; fVX[k] = 0; fVY[k] = 0; fLeben[k] = 0; fFarbe[k] = 0; fVorne[k] = false
        }
    }

    function starteVorlauf(): void {
        setzePhase(Phase.Vorlauf)
        sektorStartPunkte = Regeln.punkte()
        Anzeige.zeigeBanner(modus == Spielart.Endlos ? "ENDLESS_IN" : bannerZeile("#S", "SECTOR_N", sektor),
            Anzeige.BANNER_VORRANG)
        Ton.spiele(Klang.VORLAUF)
    }

    // Banner mit eingesetzter Zahl (SECTOR_N, WAVE_CLEAN) als eigene Zeile im Katalog, unter dem Schlüssel id (gleiches
    // Zeilenformat wie der Katalog). Die Vorlage sucht den Text eines Banners nämlich erst beim Zeichnen
    // über seinen Schlüssel.
    function bannerZeile(id: string, schluessel: string, wert: number): string {
        const zeile = SpielTexte.katalog[schluessel], a = "" + wert
        let text = "", suchAb = 0
        while (true) {
            const p = zeile.indexOf("{0}", suchAb)
            if (p < 0) break
            text += zeile.substr(suchAb, p - suchAb) + a
            suchAb = p + 3
        }
        SpielTexte.katalog[id] = text + zeile.substr(suchAb, zeile.length - suchAb)
        return id
    }

    export function stoppe(): void {
        laeuft = false; Regeln.leereFeld(); Regeln.setzeGesteuert(false); loescheEffekte()
    }

    // fester Zeitschritt von 10 ms: Die Tasten des Bildes gehen in den ersten Zeitschritt; gibt es in diesem Bild
    // keinen, warten sie
    export function aktualisiere(dt: number, i: Eingabe.TastenZustand): Ereignis {
        if (!laeuft) return Ereignis.Nichts
        if (i.gedrueckt) tasteGedrueckt = true
        offeneTasten |= i.gedrueckt
        zeitVorrat += dt
        let n = 0
        while (zeitVorrat >= ZEITSCHRITT_MS && n < Kern.MAX_ZEITSCHRITTE_PRO_BILD) {
            rechneZeitschritt(); zeitVorrat -= ZEITSCHRITT_MS; n++
        }
        // der Rest fällt weg (höchstens so viele Zeitschritte je Bild)
        if (zeitVorrat >= ZEITSCHRITT_MS) zeitVorrat = 0
        return phase == Phase.Ende ? Ereignis.Ende : Ereignis.Nichts
    }

    function rechneZeitschritt(): void {
        const roh = offeneTasten
        offeneTasten = 0
        zeitschrittN++; laufMs += ZEITSCHRITT_MS; phaseMs += ZEITSCHRITT_MS
        rechneEffekteWeiter()
        if (phase == Phase.Ende) return
        const imSpiel = phase == Phase.Welle || phase == Phase.Firewall
        // Standbild und Kernbruch: Das Spiel steht (0 ms: Uhren, Sinken, Erscheinen), nur die Bits reagieren.
        //
        // Sonst Tempo in Prozent: Hereingleiten der Firewall 0; erster Hinweis 30 %, Zeitlupe 50 % (beides zusammen
        // wird multipliziert). Die Uhr des Hinweises läuft mit seinem Banner (1500 ms) und steht nur im Standbild, so
        // reicht sie nie in die nächste Welle.
        const steht = standbild > 0 || phase == Phase.Kernbruch
        let tempo = 100
        if (steht || phase == Phase.FirewallKommt) tempo = 0
        else {
            if (hinweisBremse > 0) tempo = Werte.HINWEIS_TEMPO_PROZENT
            if (Regeln.zeitlupeMs() > 0) tempo = Math.idiv(tempo * Werte.ZEITLUPE_TEMPO_PROZENT, 100)
        }
        if (!steht && hinweisBremse > 0) {
            hinweisBremse -= ZEITSCHRITT_MS
            if (Werte.REGELN_PROTOKOLL && hinweisBremse <= 0) console.log("S" + zeitschrittN + " H-")
        }
        const aGilt = imSpiel && standbild == 0
        if (standbild > 0) standbild -= ZEITSCHRITT_MS
        if (Regeln.firewallAktiv()) firewallY = Regeln.firewallY()
        Regeln.rechneZeitschritt(steht ? 0 : ZEITSCHRITT_MS, aGilt ? roh : roh & ~Eingabe.A, tempo)
        liesEreignisse(roh)
        if (tutUebrig > 0) schickeTutorialPaket()
        switch (phase) {
            case Phase.Vorlauf:
                if (phaseMs >= Werte.VORLAUF_MS) {
                    if (modus == Spielart.Kampagne && Werte.TEST_WELLE >= 7) rufeFirewall()
                    else starteWelle()
                }
                break
            case Phase.WelleGeschafft:
                if (phaseMs >= Werte.WELLE_GESCHAFFT_MS) {
                    if (modus == Spielart.Endlos) {
                        if ((endlosWelle % Werte.ENDLOS_FIREWALL_ALLE) == 0) rufeFirewall()
                        else { endlosWelle++; zusatz = Werte.ZUSATZ_ENDLOS_GRUND + endlosWelle; starteWelle() }
                    } else if (welle >= Werte.WELLEN_PRO_SEKTOR) rufeFirewall()
                    else { welle++; starteWelle() }
                }
                break
            case Phase.FirewallKommt:
                if (phaseMs >= Werte.FIREWALL_KOMMT_MS) {
                    setzePhase(Phase.Firewall)
                    // erste Firewall: Banner zusammen mit dem langsameren Spiel an der Mauer
                    zeigeHinweis(Werte.HB_FIREWALL)
                }
                break
            case Phase.FirewallGeknackt:
                if (phaseMs >= Werte.FIREWALL_GEKNACKT_MS) {
                    if (modus == Spielart.Endlos) {
                        endlosWelle++; zusatz = Werte.ZUSATZ_ENDLOS_GRUND + endlosWelle; starteVorlauf()
                    } else if (sektor >= Werte.SEKTOREN) {
                        Spielstand.speichereSektor(sektor)                    // einmal Speichern je Sektor
                        zusatz = Werte.ZUSATZ_KAMPAGNE_GESCHAFFT
                        Anzeige.leere() // kein Banner auf der Karte
                        setzePhase(Phase.Schluss)
                        Grafik.stelleKarteEin(sektor) // Farben der Figur in der Karte
                        Ton.spiele(Klang.SCHLUSS)
                    } else {
                        Spielstand.speichereSektor(sektor)
                        Anzeige.leere() // kein Banner auf der Karte
                        setzePhase(Phase.SektorSicher)
                        Grafik.stelleKarteEin(sektor + 1) // Palette des nächsten Sektors auf der Karte
                                                    // mit den Farben der Figur
                        Ton.spiele(Klang.SEKTOR_SICHER)
                    }
                }
                break
            case Phase.SektorSicher:
                if (phaseMs >= Werte.SEKTOR_SICHER_MS
                    || (phaseMs >= Werte.KARTE_MIN_MS && (roh & Eingabe.A))) {
                    sektor++; welle = 1; zusatz = sektor
                    Grafik.stelleSektorEin(sektor) // einmal je Sektor, auch nach einer Pause auf der Karte
                    starteVorlauf()
                }
                break
            case Phase.Schluss:
                if (phaseMs >= Werte.SCHLUSS_MS
                    || (phaseMs >= Werte.SCHLUSS_MIN_MS && (roh & (Eingabe.A | Eingabe.B)))) {
                    setzePhase(Phase.Ende)
                }
                break
            case Phase.Kernbruch:
                // Kasten über dem Feld: Jetzt darf die Palette wechseln
                if (!alarmKasten && phaseMs >= Werte.KERNBRUCH_FIGUR_MS) {
                    alarmKasten = true
                    Grafik.stelleKarteEin(sektor > 0 ? sektor : Werte.SEKTOREN)
                }
                if (phaseMs >= Werte.KERNBRUCH_MS) setzePhase(Phase.Ende)
                break
        }
    }

    function starteWelle(): void {
        if (modus == Spielart.Endlos) Regeln.starteEndlosWelle(endlosWelle)
        else {
            Regeln.starteWelle(sektor, welle)
            if (welle > Spielstand.besteWelleImSektor(sektor)) Spielstand.setzeBesteWelleImSektor(sektor, welle)
        }
        setzePhase(Phase.Welle)
    }

    // Die Firewall gleitet von y -14 herein (Phase FirewallKommt), während die Mauer der Regeln bei y 10 mit tempo 0
    // wartet. HINT_BOSS kommt in der Phase Firewall.
    function rufeFirewall(): void {
        setzePhase(Phase.FirewallKommt)
        if (modus == Spielart.Kampagne) Spielstand.setzeBesteWelleImSektor(sektor, Werte.BESTE_WELLE_FIREWALL)
        Regeln.starteFirewall(modus == Spielart.Endlos
            ? Math.idiv(endlosWelle, Werte.ENDLOS_FIREWALL_ALLE) : sektor, 1)
        firewallY = Regeln.firewallY()
        if (Anzeige.zeigeBanner("BOSS_IN", Anzeige.BANNER_VORRANG)) ausblendenMs = AUSBLENDEN_MS
        Ton.spiele(Klang.FIREWALL_KOMMT)
    }

    function gleitY(): number {
        return Animation.mische(Werte.FIREWALL_START_Y, Werte.FIREWALL_Y0,
            Animation.sanftAus(Animation.fortschritt(phaseMs, 0, Werte.FIREWALL_KOMMT_MS)))
    }

    // erster Kontakt: einmal je Bit im Spielstand, Banner und 1,5 s langsamer; nie im Tutorial. Ein eigenes Banner, das
    // gerade ausläuft (WAVE_CLEAN, BOSS_IN an seinem Ende), darf nach dem Hinweis nicht noch einmal erscheinen.
    function zeigeHinweis(bit: number): void {
        if (istTutorial() || Spielstand.hinweisGesehen(bit)) return
        Spielstand.merkeHinweis(bit)
        if (ausblendenMs > 0 && Anzeige.bannerAnzahl() <= 1) Anzeige.leere()
        ausblendenMs = 0
        Anzeige.zeigeBanner(HINWEISE[bit], Anzeige.BANNER_UNTERBRECHEN)
        // FEHLVERSUCH und KERNTREFFER bleiben zu hören
        if (bit != Werte.HB_SPERRE && bit != Werte.HB_KERNTREFFER) Ton.spiele(Klang.HINWEIS)
        hinweisBremse = Werte.HINWEIS_BREMSE_MS
        if (Werte.REGELN_PROTOKOLL) console.log("S" + zeitschrittN + " H" + bit)
    }

    // ---- Effekte ----

    function wackle(d: number[]): void {
        if (wackelnMs > 0 && d[1] < wackelnWeite) return
        wackelnMs = d[0]; wackelnDauerMs = d[0]; wackelnWeite = d[1]
    }

    function zeigeStrahl(x: number, y: number): void { strahlMs = Werte.STRAHL_MS; strahlX = x; strahlY = y }

    // Punkte-Einblendung an einem Paket: x bleibt im Feld; y so tief, dass der Aufstieg um 10 Pixel bei y 12 endet (im
    // Tutorial unter dem Textstreifen der Vorlage). Eine Einblendung darf nie in die Leiste oder
    // den Textstreifen steigen.
    function blendeEin(s: string, cx: number, y: number): void {
        const w = s.length * Kern.ZEICHEN_BREITE
        Anzeige.blendeEin(s,
            Math.max(Werte.EINBLENDUNG_X_MIN, Math.min(Werte.EINBLENDUNG_X_MAX - w, cx - (w >> 1))),
            Math.max((istTutorial() ? TUT_EINBLENDUNG_Y : Werte.EINBLENDUNG_Y_MIN) + Kern.EINBLENDUNG_HOEHE, y))
        einblendungMs = Kern.EINBLENDUNG_MS
    }

    function punkteText(punkte: number, bit: boolean): string {
        const nummer = bit ? -punkte : punkte
        for (let k = 0; k < textNummern.length; k++) if (textNummern[k] == nummer) return textSpeicher[k]
        const s = bit ? "+" + punkte + " BIT" : "+" + punkte
        if (textNummern.length < 24) {
            textNummern.push(nummer); textSpeicher.push(s)
        } else {
            textNummern[naechsterPlatz] = nummer; textSpeicher[naechsterPlatz] = s
            naechsterPlatz = (naechsterPlatz + 1) % 24
        }
        return s
    }

    // n Funken bei (x, y) Pixel; streuung = zufällig 0 bis streuung Pixel nach rechts; nachOben = nur
    // Richtungen nach oben
    function spruehe(x: number, y: number, n: number, ms: number, c1: number, c2: number, streuung: number,
        nachOben: boolean, vorne: boolean): void {
        const grenze = Werte.SPARMODUS >= 1 ? 12 : Werte.MAX_FUNKEN             // im SPARMODUS nur 12
        for (let j = 0; j < n; j++) {
            let k = 0
            // ein freier Platz oder der älteste Funke
            for (let q = 1; q < grenze; q++) if (fLeben[q] < fLeben[k]) k = q
            const d = nachOben ? randint(9, 15) : randint(0, 15)
            const sp = randint(Werte.FUNKEN_TEMPO_MIN, Werte.FUNKEN_TEMPO_MAX)
            fX[k] = (x + (streuung > 0 ? randint(0, streuung) : 0)) * 1000; fY[k] = y * 1000
            fVX[k] = Math.idiv(sp * RICHTUNG_KOS.getNumber(NumberFormat.Int8LE, d), 10)
            fVY[k] = Math.idiv(sp * RICHTUNG_KOS.getNumber(NumberFormat.Int8LE, (d + 12) & 15), 10)
            fLeben[k] = ms; fFarbe[k] = (j & 1) ? c2 : c1; fVorne[k] = vorne
        }
    }

    // ein Zeitschritt von 10 ms für jede Uhr der Effekte (Effekte laufen auch im Standbild)
    function rechneEffekteWeiter(): void {
        for (let k = 0; k < Werte.MAX_FUNKEN; k++) {
            if (fLeben[k] <= 0) continue
            fLeben[k] -= ZEITSCHRITT_MS
            fX[k] += fVX[k]; fY[k] += fVY[k]
            // 120 px/s² = 12/1000 Pixel je Zeitschritt und Zeitschritt
            fVY[k] += Math.idiv(Werte.FUNKEN_SCHWERKRAFT, 10)
        }
        if (strahlMs > 0) strahlMs -= ZEITSCHRITT_MS
        if (blitzMs > 0) blitzMs -= ZEITSCHRITT_MS
        if (empMs > 0) empMs -= ZEITSCHRITT_MS
        if (versinkenMs > 0) versinkenMs -= ZEITSCHRITT_MS
        if (wackelnMs > 0) wackelnMs -= ZEITSCHRITT_MS
        if (einblendungMs > 0) einblendungMs -= ZEITSCHRITT_MS
        if (ausblendenMs > 0) ausblendenMs -= ZEITSCHRITT_MS
        if (perfektMs > 0) {
            perfektMs -= ZEITSCHRITT_MS
            if (perfektMs <= 0) {
                const s = Texte.text("PERFECT")
                Anzeige.blendeEin(s, Anzeige.mitteX(s), PERFEKT_Y)
                einblendungMs = Kern.EINBLENDUNG_MS
                Ton.spiele(Klang.PERFEKT)
            }
        }
    }

    // Ereignisse der Regeln → Töne, Banner, Einblendungen, Funken, Haken des Tutorials; roh = in diesem
    // Zeitschritt gedrückte Tasten
    function liesEreignisse(roh: number): void {
        const n = Regeln.ereignisAnzahl()
        let stufeHoch = 0
        const t = istTutorial(), linieY = Werte.KERNLINIE_Y - versatz()
        for (let k = 0; k < n; k++) {
            const evNr = Regeln.ereignis(k, 0), a = Regeln.ereignis(k, 1),
                b = Regeln.ereignis(k, 2), c = Regeln.ereignis(k, 3)
            if (Werte.REGELN_PROTOKOLL) console.log("S" + zeitschrittN + " E" + evNr + " " + a + " " + b + " " + c)
            if (evNr == Regeln.EV_TREFFER) {
                const x = spurX(Regeln.paketSpur(a)) + 11, y = Regeln.paketY(a)
                zeigeStrahl(x, y + 6)
                spruehe(x, y + 6, Werte.FUNKEN_TREFFER, Werte.FUNKEN_TREFFER_MS,
                    Grafik.PAKET_RAND, Grafik.WEISS, 0, false, false)
                // Tutorial: gekippt seit dem Aufbau des Schritts, Einblendung ohne Faktor ("+25 BIT")
                const fl = t ? Math.max(0, c - tutKippBasis) : c
                if (t) tutKippBasis = 0
                if (fl == 1) Ton.spiele(Klang.BONUS)
                else Klang.spieleTreffer(Regeln.stufe() + 1)
                letzteEinblendung = punkteText(t ? Werte.PUNKTE_N + (fl == 1 ? Werte.BIT_BONUS : 0) : b, fl == 1)
                // eine Sonde an der Firewall getroffen: Die Einblendung beginnt unter der Mauer und steigt nie über die
                // Ziffer eines Steins
                const py = Regeln.firewallAktiv()
                    ? Math.max(y, firewallY + Werte.STEIN_H + Kern.EINBLENDUNG_HOEHE) : y
                blendeEin(letzteEinblendung, x, py)
                trefferX = x; trefferY = py
                if (!t) Spielstand.zaehlePakete(1)
                if (beiTreffer) beiTreffer(a, fl)
            } else if (evNr == Regeln.EV_FEHLVERSUCH) {
                Ton.spiele(Klang.FEHLVERSUCH)
                if (beiFehlversuch) beiFehlversuch()
            } else if (evNr == Regeln.EV_KERNTREFFER) {
                Ton.spiele(Klang.KERNTREFFER)
                blitzMs = Werte.KERNTREFFER_ROT_MS
                if (a >= 0) {
                    versinkenX = spurX(Regeln.paketSpur(a)); versinkenMs = Werte.VERSINKEN_MS
                    spruehe(versinkenX + 2, linieY - 1, Werte.FUNKEN_KERNTREFFER,
                        Werte.FUNKEN_KERNTREFFER_MS, Grafik.GEFAHR, Grafik.GEFAHR, 18, true, false)
                    wackle(Werte.WACKELN_KERNTREFFER)
                }
                if (beiKerntreffer) beiKerntreffer()
            } else if (evNr == Regeln.EV_BIT) {
                if ((roh & Eingabe.B) && !Regeln.achtBit()) Ton.spiele(Klang.LOESCHEN)
                // was Autobit umschaltet, ist still
                else if (roh & RICHTUNGEN) Ton.spiele(b ? Klang.BIT_AN : Klang.BIT_AUS)
                if (beiBitWechsel) beiBitWechsel(c)
            } else if (evNr == Regeln.EV_NIBBLE) Ton.spiele(Klang.NIBBLE)
            else if (evNr == Regeln.EV_WARNUNG) Ton.spiele(Klang.WARNUNG)
            else if (evNr == Regeln.EV_ABGELEHNT) Ton.spiele(Klang.ABGELEHNT)
            else if (evNr == Regeln.EV_SONDER_ENDE) Ton.spiele(Klang.SONDER_ENDE)
            else if (evNr == Regeln.EV_KOMBO_STUFE) stufeHoch = a
            else if (evNr == Regeln.EV_SPLITTER) {
                Ton.spiele(Klang.SPLITTER)
                const sx = spurX(Regeln.paketSpur(a)) + 11, sy = Regeln.paketY(a)
                spruehe(sx, sy + 6, Werte.FUNKEN_SPLITTER, Werte.FUNKEN_TREFFER_MS,
                    Grafik.GELB, Grafik.GELB, 0, false, false)
                // Die Kinder erscheinen neben dem Splitter in seiner Höhe: Die Punkte stehen 12 Pixel darüber, oder
                // unter den Kindern, wenn die Einblendung sonst in die Leiste käme und wieder auf sie geschoben würde.
                blendeEin(letzteEinblendung, sx,
                    sy - Werte.EINBLENDUNG_SPLITTER_DY >= Werte.EINBLENDUNG_Y_MIN + Kern.EINBLENDUNG_HOEHE
                        ? sy - Werte.EINBLENDUNG_SPLITTER_DY : sy + Werte.PAKET_H + Kern.EINBLENDUNG_HOEHE)
            } else if (evNr == Regeln.EV_SONDER) {
                if (a == Paket.Emp) {
                    Ton.spiele(Klang.EMP)
                    empMs = Werte.EMP_RING_MS
                    wackle(Werte.WACKELN_EMP)
                    for (let i = 0; i < Werte.PAKET_PLAETZE; i++) {
                        if ((c >> i) & 1) {
                            spruehe(spurX(Regeln.paketSpur(i)) + 11,
                                Regeln.paketY(i) + 6, 2, Werte.FUNKEN_TREFFER_MS,
                                Grafik.PAKET_RAND, Grafik.WEISS, 0, false, false)
                        }
                    }
                } else Ton.spiele(a == Paket.Zeitlupe ? Klang.ZEITLUPE : Klang.AUTOBIT)
            } else if (evNr == Regeln.EV_SONDER_VERLOREN) {
                spruehe(spurX(Regeln.paketSpur(a)) + 2, linieY - 1, 4,
                    Werte.FUNKEN_TREFFER_MS, Grafik.BIT_AN, Grafik.BIT_AN, 18, true, false)
            } else if (evNr == Regeln.EV_STEIN) {
                const x = steinX(a) + 12
                zeigeStrahl(x, firewallY + 6)
                spruehe(x, firewallY + 6, Werte.FUNKEN_STEIN, Werte.FUNKEN_STEIN_MS, Grafik.AKZENT, Grafik.AKZENT,
                    0, false, false)
                // über der Mauer und rechtsbündig zum getroffenen Stein: Der Text deckt nur Steine, die schon weg sind
                // (sie fallen von links nach rechts), nie eine Ziffer, die noch steht
                steinEinblendungX = steinX(a) + Werte.STEIN_B
                blendeAmSteinEin(punkteText(b, c == 1))
                standbild = Werte.STANDBILD_STEIN_MS
                Ton.spiele(Klang.STEIN)
            } else if (evNr == Regeln.EV_SCHICHT) {
                Anzeige.zeigeBanner("BOSS_LAYER", Anzeige.BANNER_VORRANG)
                Ton.spiele(Klang.SCHICHT)
            } else if (evNr == Regeln.EV_FIREWALL_UNTEN) {
                wackle(Werte.WACKELN_FIREWALL_UNTEN)
                spruehe(steinX(0), linieY - 1, Werte.FUNKEN_KERNTREFFER,
                    Werte.FUNKEN_KERNTREFFER_MS, Grafik.GEFAHR, Grafik.GEFAHR,
                    26 * Regeln.steinAnzahl() - 2, true, false)
            } else if (evNr == Regeln.EV_GEKNACKT && !t) {
                setzePhase(Phase.FirewallGeknackt)
                Anzeige.leere() // wartende Banner kommen nie auf die Karte
                ausblendenMs = 0
                Anzeige.zeigeBanner("BOSS_DOWN", Anzeige.BANNER_VORRANG)
                Ton.spiele(Klang.GEKNACKT)
                wackle(Werte.WACKELN_GEKNACKT)
                spruehe(steinX(0), firewallY + 6, Werte.FUNKEN_GEKNACKT,
                    Werte.FUNKEN_GEKNACKT_MS, Grafik.AKZENT, Grafik.GELB,
                    26 * Regeln.steinAnzahl() - 2, false, false)
                blendeEin(punkteText(a + b, false), 80, firewallY)
            } else if (evNr == Regeln.EV_WELLE_FERTIG && !t && phase == Phase.Welle) {
                setzePhase(Phase.WelleGeschafft)
                if (a == 0) {   // kein Kerntreffer: „SAUBER! +n“ (bei 0 Fehlversuchen 300 ms später „PERFEKT!“)
                    const pb = b == 0
                        ? (modus == Spielart.Endlos ? Werte.ENDLOS_PERFEKT : Werte.PERFEKT_PRO_SEKTOR * sektor)
                        : 0
                    if (Anzeige.zeigeBanner(bannerZeile("#W", "WAVE_CLEAN", c - pb))) ausblendenMs = AUSBLENDEN_MS
                    Ton.spiele(Klang.WELLE_SAUBER)
                    if (b == 0) perfektMs = Werte.PERFEKT_VERZOEGERUNG_MS
                }
            } else if (evNr == Regeln.EV_KERN_VERLOREN && !t) {
                anFirewall = phase == Phase.FirewallKommt || phase == Phase.Firewall
                setzePhase(Phase.Kernbruch)
                Anzeige.leere()
                Anzeige.zeigeBanner("GO_CORE", Anzeige.BANNER_UNTERBRECHEN)
                Ton.spiele(Klang.KERN_VERLOREN)
                standbild = Werte.STANDBILD_KERNBRUCH_MS
                wackle(Werte.WACKELN_KERNBRUCH)
                spruehe(Werte.KERN_X, Werte.KERN_Y - versatz(),
                    Werte.FUNKEN_KERN, Werte.FUNKEN_KERN_MS, Grafik.GEFAHR, Grafik.GEFAHR, 0, false, true)
            } else if (evNr == Regeln.EV_ERSTKONTAKT) zeigeHinweis(a)
        }
        Regeln.leereEreignisse()
        if (stufeHoch > 0) { // „x2“ bis „x5“ geht vor der Punkte-Einblendung
            // Firewall: an der Stelle der Punkte-Einblendung des Treffers (Stein oder Sonde), nie über der Ziffer eines
            // Steins, der noch steht
            if (steinEinblendungX >= 0) blendeAmSteinEin(FAKTOR_TEXTE[stufeHoch])
            else if (trefferX >= 0 && Regeln.firewallAktiv()) blendeEin(FAKTOR_TEXTE[stufeHoch], trefferX, trefferY)
            else Anzeige.blendeEin(FAKTOR_TEXTE[stufeHoch], Werte.EINBLENDUNG_KOMBO_X,
                Werte.EINBLENDUNG_KOMBO_Y + (t ? 14 : 0)) // y 22 → 12, nie in der Leiste
            einblendungMs = Kern.EINBLENDUNG_MS
            Ton.spiele(Klang.KOMBO_HOCH)
        }
        steinEinblendungX = -1; trefferX = -1
    }

    // Einblendung rechtsbündig zu steinEinblendungX; ihre 6 Pixel (font5 und Schatten) stehen knapp über der
    // Flammenkante der Mauer (nie über y 22)
    function blendeAmSteinEin(s: string): void {
        Anzeige.blendeEin(s, Math.max(Werte.EINBLENDUNG_X_MIN, steinEinblendungX - s.length * Kern.ZEICHEN_BREITE),
            Math.max(Werte.EINBLENDUNG_Y_MIN + Kern.EINBLENDUNG_HOEHE, firewallY - Werte.FLAMMEN_DY - 6))
        einblendungMs = Kern.EINBLENDUNG_MS
    }

    function steinX(s: number): number { return 80 - ((26 * Regeln.steinAnzahl() - 2) >> 1) + 26 * s }

    // ---- Zeichnen ----

    // Reihenfolge: Linien im Feld, Firewall, Pakete (Sonden vor der Mauer), Strahl, Funken, EMP-Ringe, versinkendes
    // Paket, Fläche der Leiste, Konsole, vordere Funken, Karten. Die Texte der Leiste zeichnet Leiste.zeichne.
    export function zeichne(): void {
        const t = istTutorial(), sh = versatz()
        let dx = 0, dy = 0
        if (wackelnMs > 0) {
            // Versatz aus der Nummer des Zeitschritts: Er ändert sich mit dem Spiel und steht in der Pause still (kein
            // Zittern unter dem Kasten)
            const a = Math.idiv(wackelnWeite * wackelnMs + wackelnDauerMs - 1, wackelnDauerMs), w = 2 * a + 1
            dx = ((zeitschrittN * 7) % w) - a; dy = ((zeitschrittN * 13 + 5) % w) - a
        }
        screen.fillRect(0, Werte.DATENLINIE_Y1 + dy, 160, 1, Grafik.LINIEN)
        screen.fillRect(0, Werte.DATENLINIE_Y2 + dy, 160, 1, Grafik.LINIEN)
        const wy = Werte.WARNLINIE_Y - sh + dy
        // im SPARMODUS eine durchgezogene Linie
        if (Werte.SPARMODUS >= 1) screen.fillRect(0, wy, 160, 1, Grafik.AKZENT_DUNKEL)
        else {
            for (let k = 0; k < Werte.WARN_STRICHE; k++) {
                screen.fillRect(dx + 2 * Werte.WARN_STRICH * k, wy, Werte.WARN_STRICH, 1, Grafik.AKZENT_DUNKEL)
            }
        }
        const blinkt = (laufMs % (2 * Werte.WARN_BLINKEN_MS)) < Werte.WARN_BLINKEN_MS
        if (Regeln.firewallAktiv()) {
            const k = Regeln.steinAnzahl(), x0 = steinX(0) + dx
            const y = (phase == Phase.FirewallKommt ? gleitY() : Regeln.firewallY()) + dy
            Grafik.zeichneFlammenkante(x0, 26 * k - 2, y - Werte.FLAMMEN_DY)
            const aktiverStein = Regeln.aktiverStein()
            for (let s = 0; s < k; s++) if (Regeln.steinSteht(s))
                Grafik.zeichneStein(x0 + 26 * s, y, Regeln.steinArt(s),
                    Regeln.steinWert(s), Regeln.steinWert2(s), s == aktiverStein, blinkt)
        }
        const zeitlupe = Regeln.zeitlupeMs() > 0
        for (let i = 0; i < Werte.PAKET_PLAETZE; i++) {
            if (!Regeln.paketDa(i)) continue
            Grafik.zeichnePaket(spurX(Regeln.paketSpur(i)) + dx, Regeln.paketY(i) + dy,
                Regeln.paketArt(i), Regeln.paketWert(i), Regeln.paketWert2(i),
                Regeln.paketTreffer(i), Regeln.paketWarnt(i) && blinkt, zeitlupe)
        }
        const linieY = Werte.KERNLINIE_Y - sh
        if (versinkenMs > 0) { // das Paket versinkt in der Kernlinie
            const h = Math.idiv(Werte.PAKET_H * versinkenMs + Werte.VERSINKEN_MS - 1,
                Werte.VERSINKEN_MS)
            screen.fillRect(versinkenX + dx, linieY - h, Werte.PAKET_B, h, Grafik.PAKET_INNEN)
            screen.fillRect(versinkenX + dx, linieY - h, Werte.PAKET_B, 1, Grafik.GEFAHR)
        }
        if (strahlMs > 0) Grafik.zeichneStrahl(strahlX + dx, strahlY + dy)
        zeichneFunken(false, dx, dy)
        if (empMs > 0) {
            const g = Math.idiv(Werte.EMP_RING_WACHSEN * (Werte.EMP_RING_MS - empMs), Werte.EMP_RING_MS)
            screen.drawCircle(80, linieY, Werte.EMP_RING_R0 + g, Grafik.WEISS)
            screen.drawCircle(80, linieY, Werte.EMP_RING_R0 + Werte.EMP_RING_DR + g, Grafik.KERN_LEUCHTEN)
            screen.drawCircle(80, linieY, Werte.EMP_RING_R0 + 2 * Werte.EMP_RING_DR + g, Grafik.AKZENT)
        }
        if (Werte.SPUREN_ZEIGEN) zeigeSpuren()
        if (!t) {
            screen.fillRect(0, 0, 160, Werte.LEISTE_H - 1, Grafik.TINTE)
            screen.fillRect(0, Werte.LEISTE_H - 1, 160, 1, Grafik.RAHMEN)
        }
        zeichneKonsole(Werte.KONSOLE_Y - sh)
        zeichneFunken(true, 0, 0)
        // Kernbruch und Spielende: Der Calliope Hacker sieht den Alarm (das Banner „KERN VERLOREN!“ liegt darüber);
        // nach den vorderen Funken, nur über dem Feld y 10 bis 91
        if (alarmKasten) {
            Anzeige.zeichneKasten(0, Werte.FELD_Y0, 160, Werte.KERNLINIE_Y)
            Grafik.zeichneHackerKarte(Werte.KERNBRUCH_FIGUR_X, Werte.KERNBRUCH_FIGUR_Y, false, true, phaseMs)
        }
        if (phase == Phase.SektorSicher) Leiste.zeichneKarte(ansicht(), 0, phaseMs)
        else if (phase == Phase.Schluss) Leiste.zeichneKarte(ansicht(), 1, phaseMs)
    }

    function zeichneFunken(vorne: boolean, dx: number, dy: number): void {
        for (let k = 0; k < Werte.MAX_FUNKEN; k++)
            if (fLeben[k] > 0 && fVorne[k] == vorne) {
                screen.setPixel(Math.idiv(fX[k], 1000) + dx, Math.idiv(fY[k], 1000) + dy, fFarbe[k])
            }
    }

    // Stand des Pulses von Kernlinie und Kernscheibe: Promille des Pulses von 1000 ms (im SPARMODUS steht er still)
    function puls(t: number): number {
        return Werte.SPARMODUS >= 1 ? 500 : Math.idiv((t % Werte.KERN_PULS_MS) * 1000, Werte.KERN_PULS_MS)
    }

    // Konsole ab Oberkante y (94; im Tutorial 86): darüber die Kernlinie, dann Kern, Zellen mit Pfeilen
    // und Klammer, Statusfeld
    function zeichneKonsole(y: number): void {
        const portZu = Regeln.sperreMs() > 0, p = puls(laufMs)
        screen.fillRect(0, y, 160, 120 - y, Grafik.TINTE)
        if (blitzMs > 0) screen.fillRect(0, y - 2, 160, 2, Grafik.GEFAHR)     // Kerntreffer: 300 ms rot
        else Grafik.zeichneKernlinie(y - 2, portZu, p)
        Grafik.zeichneKern(Werte.KERN_X,
            y + Werte.KERN_Y - Werte.KONSOLE_Y, Regeln.ringe(), p, blitzMs > 0)
        Grafik.zeichneZellen(Regeln.muster(), Regeln.achtBit(), Regeln.nibble(), Regeln.autobitMs() > 0,
            portZu ? (((laufMs >> 5) & 1) ? 1 : -1) : 0, y)
        Grafik.zeichneStatus(Werte.STATUS_X,
            y + Werte.STATUS_Y - Werte.KONSOLE_Y, Regeln.zeitlupeMs(), Regeln.autobitMs())
    }

    // Werte.SPUREN_ZEIGEN: Grenzen der Spuren und das verlangte Muster jedes Pakets als Bits
    function zeigeSpuren(): void {
        for (let l = 0; l <= Werte.SPUREN; l++) {
            screen.fillRect(Werte.SPUR_X0 + Werte.SPUR_B * l - 1,
                Werte.FELD_Y0, 1, Werte.FELD_Y1 - Werte.FELD_Y0, Grafik.LINIEN)
        }
        for (let i = 0; i < Werte.PAKET_PLAETZE; i++) {
            if (!Regeln.paketDa(i)) continue
            const r = Regeln.verlangt(i)
            let s = ""
            for (let b = Regeln.achtBit() ? 7 : 3; b >= 0; b--) s += (r >> b) & 1
            screen.print(s, spurX(Regeln.paketSpur(i)), Regeln.paketY(i) - 6, Grafik.GELB, image.font5)
        }
    }

    export function ansicht(): Ansicht {
        v.phase = phase; v.sektor = sektor; v.welle = welle
        v.endlosWelle = endlosWelle; v.punkte = Regeln.punkte(); v.kombo = Regeln.kombo()
        v.stufe = Regeln.stufe(); v.fensterProzent = Math.idiv(Regeln.fensterMs() * 100, Werte.KOMBO_FENSTER_MS)
        v.muster = Regeln.muster()
        v.nibble = Regeln.nibble(); v.achtBit = Regeln.achtBit()
        v.ringe = Regeln.ringe(); v.steinAnzahl = Regeln.steinAnzahl()
        let uebrig = 0
        if (Regeln.firewallAktiv()) {
            for (let s = 0; s < Regeln.steinAnzahl(); s++) if (Regeln.steinSteht(s)) uebrig++
        }
        v.steineUebrig = uebrig
        v.zeitlupeMs = Regeln.zeitlupeMs(); v.autobitMs = Regeln.autobitMs()
        v.portZu = Regeln.sperreMs() > 0; v.zusatz = zusatz; v.modus = modus
        v.laufMs = laufMs; v.anFirewall = anFirewall; v.sektorPunkte = Regeln.punkte() - sektorStartPunkte
        return v
    }

    // Liefert punkte, zusatz und gewertet für verlassen und spielende (zusatz: Kampagne 1 bis 6, Endlos 100 + Welle;
    // gewertet ist false, wenn keine Taste gedrückt wurde). Bucht dabei die Statistik (beste Kombo, beste
    // Endlos-Welle); zweimal aufrufen schadet nicht.
    export function ergebnis(): Ablauf.Ergebnis {
        if (modus != Spielart.Tutorial) {
            // beste Kombo als U16 (höchstens 65 535)
            if (Regeln.besteKombo() > Spielstand.besteKombo()) Spielstand.setzeBesteKombo(Regeln.besteKombo())
            if (modus == Spielart.Endlos && endlosWelle > Spielstand.besteWelle()) {
                Spielstand.setzeBesteWelle(endlosWelle)
            }
        }
        return { punkte: Regeln.punkte(), zusatz: zusatz, gewertet: tasteGedrueckt }
    }

    // eine Karte ist zu sehen (dann zeichnet die Leiste keine Werte)
    export function verdeckt(): boolean { return phase == Phase.SektorSicher || phase == Phase.Schluss }

    // jetzt gilt die Kartenpalette mit den Farben der Figur (für Grafik.aussehen nach einer Pause): Sektorkarte,
    // Schlusskarte, Kernbruch mit Alarmkasten
    export function karteSichtbar(): boolean {
        return phase == Phase.SektorSicher || phase == Phase.Schluss || alarmKasten
    }

    // Pakete + Steine der Firewall + Funken + 1, solange eine Einblendung steigt
    export function objektAnzahl(): number {
        let n = Regeln.paketAnzahl() + (einblendungMs > 0 ? 1 : 0)
        if (Regeln.firewallAktiv()) for (let s = 0; s < Regeln.steinAnzahl(); s++) if (Regeln.steinSteht(s)) n++
        for (let k = 0; k < Werte.MAX_FUNKEN; k++) if (fLeben[k] > 0) n++
        return n
    }

    // ---- Tutorial ----

    // Welt von Schritt 0 bis 5 des Tutorials (TUT_1 bis TUT_6); auch für die Wiederholung eines Schritts (dieselbe
    // Welt noch einmal).
    //
    // In jedem Schritt 3 Ringe; gehaltene Pakete sinken mit TUT_TEMPO_HALT und bleiben bei ihrem Halt-y stehen (in der
    // Warnzone blinken sie weiter).
    export function ladeTutorial(schritt: number): void {
        Regeln.leereFeld()
        Regeln.setzeRinge(Werte.KERN_MAX)
        tutUebrig = 0
        tutKippBasis = Regeln.gekipptSeitTreffer() // was vor dem Schritt gekippt wurde, zählt nicht
        Regeln.loescheKombo()                           // kein „x2“ in den Schritten 1 bis 5: „+25 BIT“ bleibt zu sehen
        if (schritt == 0 || schritt == 2) Regeln.setzeMuster(0) // Schritte 1 und 3 beginnen mit 0000
        else if (schritt == 3) Regeln.setzeMuster(5)    // Schritt 4: 0101 (auch bei einer Wiederholung)
        else if (schritt == 4) Regeln.setzeMuster(7)    // Schritt 5: 0111
        // gehaltene Pakete beginnen bei TUT_START_Y und gleiten unter dem Textstreifen hervor: nach 1 s sind
        // sie ein Ziel
        if (schritt == 1) bringeGehaltenesPaket(8, 2, Werte.TUT_TEMPO_HALT, Werte.TUT_HALT_Y)
        else if (schritt == 2) bringeGehaltenesPaket(5, 3, Werte.TUT_TEMPO_HALT, Werte.TUT_HALT_Y)
        else if (schritt == 3) bringeGehaltenesPaket(7, 2, Werte.TUT_TEMPO_HALT, Werte.TUT_HALT_Y)
        else if (schritt == 4) {
            bringeGehaltenesPaket(3, 1, Werte.TUT_TEMPO_HALT, 30)
            // die 12 sinkt schneller, so ist sie die untere, sobald beide zu sehen sind (sie hält bei y 56
            // in der Warnzone)
            bringeGehaltenesPaket(12, 4, Werte.TUT_WELLE_TEMPO, Werte.TUT_WARNZONE_Y + 6)
        } else if (schritt == 5) {
            // das erste Paket gleich im nächsten Zeitschritt
            tutUebrig = TUT_WERTE.length; tutMs = Werte.TUT_WELLE_ABSTAND_MS
        }
        Regeln.leereEreignisse()
    }

    function bringeGehaltenesPaket(wert: number, spur: number, v: number, haltY: number): void {
        Regeln.setzePaketY(Regeln.bringePaket(Paket.Normal, wert, 0, spur, v, haltY), Werte.TUT_START_Y)
    }

    // Schritt 6: sechs Pakete im Abstand von 2500 ms mit 10 Pixeln pro Sekunde, ohne Halt (ab y -2; ein Ziel, sobald
    // sie unter dem Streifen zu sehen sind)
    function schickeTutorialPaket(): void {
        tutMs += ZEITSCHRITT_MS
        if (tutMs < Werte.TUT_WELLE_ABSTAND_MS) return
        tutMs = 0
        const j = TUT_WERTE.length - tutUebrig
        Regeln.setzePaketY(Regeln.bringePaket(Paket.Normal,
            TUT_WERTE[j], 0, TUT_SPUREN[j], Werte.TUT_WELLE_TEMPO, -1000),
            Werte.START_Y)
        tutUebrig--
    }

    export function setzeGesteuert(aktiv: boolean): void { Regeln.setzeGesteuert(aktiv) }

    // ---- Titel ----
    // Konsole und Kern für zeichneTitel: vier dunkle Zellen, drei Ringe, pulsierende Kernlinie und
    // Scheibe; keine Pakete
    export function zeichneTitelKonsole(titelZeit: number): void {
        const y = Werte.KONSOLE_Y, p = puls(titelZeit)
        screen.fillRect(0, y, 160, 120 - y, Grafik.TINTE)
        Grafik.zeichneKernlinie(y - 2, false, p)
        Grafik.zeichneKern(Werte.KERN_X, Werte.KERN_Y, Werte.KERN_MAX, p, false)
        Grafik.zeichneZellen(0, false, 0, false, 0, y)
    }
}
