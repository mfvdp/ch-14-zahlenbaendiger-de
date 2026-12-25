// Die Regeln des Spiels ohne Bild und Ton: Pakete, Muster, Strahl, Kombo, Punkte, Kern, Firewall, Sonderpakete, Folge
// der Wellen und Ereignisse. Hier steht nichts über Bildschirm, Musik, Tasten oder Spielstand; so können auch die
// Prüfprogramme der Entwickler diese Datei laden und genau wie das Spiel rechnen.
//
// Nur ganze Zahlen. Positionen in 1/10000 Pixel (Q): So geht jedes tempoProzent ohne Rest auf. In rechneZeitschritt
// wird nichts Neues angelegt. Die Trefferregel steht nur in verlangt() und unterstesPassendes().
//
// Uhren: Sperre, Zeitlupe und Autobit laufen in echten Millisekunden. Sinken, Erscheinen, Sonden und das Kombo-Fenster
// laufen mit tempoProzent (Spiel bremst bei einem ersten Hinweis und in der Zeitlupe); so bleibt der Abstand der Pakete
// in einer Spur auch in Zeitlupe gleich.
//
// Das Kombo-Fenster steht, solange kein Ziel im Spiel ist: vom Ende einer Welle (EV_WELLE_FERTIG) oder dem Fall einer
// Firewall (EV_GEKNACKT), bis das erste Paket der nächsten Welle zu sehen ist oder die Firewall zu sinken beginnt (ihr
// Hereingleiten läuft mit tempoProzent 0 und zählt nicht).
//
// Auch mitten in einer Welle steht das Fenster, solange kein Ziel zu sehen ist (zum Beispiel nachdem ein EMP das Feld
// geräumt hat). Sonst läuft es mit tempoProzent wie die Pakete (erster Hinweis 30 %, Zeitlupe 50 %); der Rest steht in
// fensterRest (ms mal tempoProzent), so bleiben es bei 100 % genau 10 ms je Zeitschritt.
//
// „Im Feld“ heißt: zu sehen (y ab dem sichtbaren y: 8 im Spiel, 21 im Tutorial unter dem Textstreifen). Die Wahl des
// Ziels, Autobit und die Ablehnung bei leerem Feld beachten Pakete nicht, die noch versteckt sind.
//
// Werte der Ereignisse (EV_ = Ereignis):
//   EV_NEU (Nummer, Art, Wert) - EV_TREFFER (Nummer, Punkte, gekippt) - EV_FEHLVERSUCH
//   EV_KERNTREFFER (Nummer oder -1 = Firewall, Ringe danach)
//   EV_SPLITTER (Nummer des Splitters, Nummer des linken Kinds oder -1, Nummer des rechten Kinds oder -1)
//   EV_SONDER (Art, Nummer, beim EMP: Maske der geräumten Plätze)
//   EV_WELLE_FERTIG (Kerntreffer, Fehlversuche, Bonus)
//   EV_STEIN (Stein, Punkte, gekippt) - EV_SCHICHT (neue Schicht)
//   EV_GEKNACKT (Bonus der Firewall, Schlussbonus 0 oder 1000, entfernte Sonden)
//   EV_FIREWALL_UNTEN - EV_KERN_VERLOREN
//   EV_KOMBO_STUFE (Stufe 1 bis 4) - EV_BIT (geänderte Bits, 1 = an, Muster) - EV_NIBBLE (Nibble) - EV_WARNUNG (Nummer)
//   EV_SONDER_ENDE (Art) - EV_SONDE (Nummer, Wert, Spur) - EV_ABGELEHNT (0 leeres Feld, 1 Bit von Autobit festgehalten)
//   EV_ERSTKONTAKT (Hinweis-Bit Werte.HB_*, Paketart oder 0, Nummer oder -1)
//   EV_SONDER_VERLOREN (Nummer, Art): Ein Sonderpaket hat den Kern erreicht und ist ohne Wirkung zerplatzt.
// Nummern von Paketen, die in einem Zeitschritt entfernt wurden, bleiben bis zum nächsten Zeitschritt lesbar (Spur, y):
// Freie Plätze werden im selben Zeitschritt nicht wieder belegt. Ist der Ringpuffer (16 Ereignisse) voll, fallen neue
// Ereignisse weg; ein Prüfprogramm der Entwickler stellt sicher, dass das nie passiert.

namespace Regeln {
    export const EV_NEU = 1, EV_TREFFER = 2, EV_FEHLVERSUCH = 3, EV_KERNTREFFER = 4, EV_SPLITTER = 5, EV_SONDER = 6
    export const EV_WELLE_FERTIG = 7, EV_STEIN = 8, EV_SCHICHT = 9, EV_GEKNACKT = 10, EV_FIREWALL_UNTEN = 11
    export const EV_KERN_VERLOREN = 12, EV_KOMBO_STUFE = 13, EV_BIT = 14, EV_NIBBLE = 15, EV_WARNUNG = 16
    export const EV_SONDER_ENDE = 17, EV_SONDE = 18,
        EV_ABGELEHNT = 19, EV_ERSTKONTAKT = 20, EV_SONDER_VERLOREN = 21
    // Nummer, die unterstesPassendes() für den aktiven Stein der Firewall liefert (Pakete haben 0
    // bis PAKET_PLAETZE - 1)
    export const ZIEL_FIREWALL = Werte.PAKET_PLAETZE

    const N = Werte.PAKET_PLAETZE
    const EV_MAX = 16
    const Q = 10000                                                     // Einheit für Positionen: 1/10000 Pixel
    const M_SICHTBAR = 1, M_WARNZONE = 2, M_KIND = 4, M_TRAEGER = 8, M_SONDE = 16
    const KEIN_HALT = -1000
    // Hinweis-Bit je Paketart (Stelle = Wert in Paket), 255 = keins
    const HINWEIS_VON = hex`ffff000102030506070809ff`

    // Speicher für die Pakete als Listen nebeneinander: Platz i jeder Liste gehört zu Paket i (p = Paket). In pMerker
    // stehen die Merker-Bits M_SICHTBAR, M_WARNZONE, M_KIND, M_TRAEGER und M_SONDE (M = Merker).
    let pArt: number[] = [], pWert: number[] = []
    let pWert2: number[] = [], pSpur: number[] = [], pYq: number[] = []
    let pTempo: number[] = [], pTreffer: number[] = [], pMerker: number[] = [], pHalt: number[] = []
    // Folge der Welle (w), gebaut beim Start der Welle: Art, Wert, Wert2, Spur; wPaar 1 = erscheint zusammen mit dem
    // Eintrag davor (Paar)
    let wArt: number[] = [], wWert: number[] = [], wWert2: number[] = []
    let wSpur: number[] = [], wPaar: number[] = []
    // Steine der Firewall (s = Stein)
    let sArt: number[] = [], sWert: number[] = [], sWert2: number[] = [], sSteht: number[] = []
    let evPuffer: number[] = []
    let evKopf = 0, evAnzahl = 0, evVerloren = 0

    let laufModus = 0, laufStartwert = 1, aktSektor = 1, aktWelle = 1
    let bitMuster = 0, aktivesNibble = 0, istAchtBit = false, sperre = 0, komboN = 0
    let stufeN = 0, fensterN = 0, gekippt = 0, punkteN = 0, ringeN = 3
    let kerntreffer = 0, fehlversuche = 0, trefferN = 0, besteKomboN = 0
    let kerntrefferY = Werte.KERNTREFFER_Y, warnzoneY = Werte.WARNZONE_Y
    let gesteuert = false, erstkontaktMaske = 0, traegerOffen = false, befreit = 0
    // fensterHalt: 0 läuft, 1 steht, 2 steht, bis ein Paket zu sehen ist
    let sichtbarY = Werte.SICHTBAR_Y, fensterHalt = 0, fensterRest = 0
    let wuerfel: Zufall.Generator = null, wuerfel1: Zufall.Generator = null,
        wuerfel2: Zufall.Generator = null
    let wellenPakete = 0, erschienen = 0, erscheinUhr = 0, erscheinSchwelle = 0
    let wellenAbstand = 0, wellenTempo = 0, welleLaeuft = false, welleFertigGemeldet = true
    let firewallAn = false, firewallYq = 0, steinN = 0, schichtN = 0
    let schichten = 1, firewallTempo10 = 0, firewallTempo10S2 = 0
    let aktiverSteinN = 0, firewallWert = 1
    let sondenAn = false, sondenMax = 0, sondenTempo = 0, sondenUhr = 0, sondenSpur = 0
    let firewallAnteile: number[] = []                                 // Anteile N4 N8 H M X der laufenden Firewall
    let zeitlupeRestMs = 0, autobitRestMs = 0
    // Zwischenspeicher für den Bau einer Welle (g, so wird nichts neu angelegt): gT, gV, gA = Art, Wert und Wert2 des
    // gerade gezogenen Pakets; gI = Stelle in der Liste der Splitterwerte
    let gT = 0, gV = 0, gA = 0, gI = 0, gVorher = -1, gNullen = 0, gNormale = 0, gSerie = 0
    let gMax8 = Werte.N8_MAX // höchster N8-Wert der Welle (4.1: 63, 4.2: 127)
    let ablage: number[] = []
    // Wertklassen 0 N4, 1 N8, 2 H, 3 M, 4 D, 5 X, 6 S (Reihenfolge der Anteile), 7 Sonderpaket: Art, kleinster und
    // größter Wert. N4 nimmt den Bereich der Welle, N8 16 bis wertMax der Welle (gMax8); bei S ist der Wert eine Stelle
    // in Wellen.SPLITTER_WERTE; bei D und X wird wert2 nach dem Wert gezogen.
    const KLASSE_ART = hex`0101020304050600`
    const KLASSE_MIN = hex`00100a0000000001`
    const KLASSE_MAX = hex`0fff0f0f09090a0f`

    // Einmal beim Start: Der Speicher für die Pakete wird hier angelegt (jede Abfrage hat für jeden Platz eine
    // Antwort). Die Listen für Welle, Steine und Ereignisse werden beschrieben, bevor jemand sie liest (baueWelle,
    // baueSchicht, starteFirewall, melde), und haben nach dem ersten Mal ihre feste Größe.
    export function richteEin(): void {
        for (let i = 0; i < N; i++) {
            pWert[i] = 0; pWert2[i] = 0; pSpur[i] = 0; pYq[i] = 0; pTempo[i] = 0; pTreffer[i] = 0; pMerker[i] = 0
        }
        leereFeld()
        wuerfel = new Zufall.Generator(1)
    }

    function melde(evNr: number, a: number, b: number, c: number): void {
        if (evAnzahl >= EV_MAX) { evVerloren++; return }
        const o = ((evKopf + evAnzahl) % EV_MAX) * 4
        evPuffer[o] = evNr; evPuffer[o + 1] = a; evPuffer[o + 2] = b; evPuffer[o + 3] = c
        evAnzahl++
    }

    // erster Kontakt im Lauf: einmal je Hinweis-Bit, nie in gesteuerten Läufen; ob das Bit schon im Spielstand
    // steht, prüft Spiel
    function meldeErstkontakt(bit: number, art: number, i: number): void {
        if (gesteuert || ((erstkontaktMaske >> bit) & 1) != 0) return
        erstkontaktMaske |= 1 << bit
        melde(EV_ERSTKONTAKT, bit, art, i)
    }

    export function starteLauf(modus: Spielart, sektor: number, startwert: number): void {
        laufModus = modus; aktSektor = sektor; aktWelle = 1; laufStartwert = startwert == 0 ? 1 : startwert
        leereFeld()
        bitMuster = 0; aktivesNibble = 0; istAchtBit = Wellen.achtBit(modus, sektor)
        sperre = 0; komboN = 0; stufeN = 0; fensterN = 0; gekippt = 0
        punkteN = 0; ringeN = Werte.KERN_MAX; kerntreffer = 0; fehlversuche = 0; trefferN = 0; besteKomboN = 0
        kerntrefferY = Werte.KERNTREFFER_Y; warnzoneY = Werte.WARNZONE_Y; sichtbarY = Werte.SICHTBAR_Y
        fensterHalt = 0; fensterRest = 0; gesteuert = false; zeitlupeRestMs = 0; autobitRestMs = 0
        erstkontaktMaske = 0; traegerOffen = false; befreit = 0
        welleLaeuft = false; welleFertigGemeldet = true; wellenPakete = 0
        erschienen = 0; firewallAn = false; sondenAn = false
        evKopf = 0; evAnzahl = 0; evVerloren = 0
    }

    // ly = Linie der Kerntreffer, wy = Beginn der Warnzone. Tutorial: 72 und 50; Spiel: 80 und 58 (starteLauf stellt
    // die Werte des Spiels wieder ein)
    export function setzeGrenzen(ly: number, wy: number): void { kerntrefferY = ly; warnzoneY = wy }
    // y, ab dem ein Paket als sichtbar zählt (Spiel 8 = Werte.SICHTBAR_Y, Tutorial 21 unter dem Textstreifen;
    // starteLauf stellt es zurück)
    export function setzeSichtbarY(y: number): void { sichtbarY = y }

    // ---- Wellen bauen ----

    function verlangtVon(t: number, v: number, a: number, treffer: number): number {
        if (t == Paket.Spiegel) return Werte.SPIEGEL_MAX - v              // 15 - n, immer 4 Bit
        if (t == Paket.Xor) return v ^ a
        // erst der Wert, nach dem ersten Treffer wert2
        if (t == Paket.Doppelt && treffer > 0) return a
        return v
    }

    function bitAbstand(a: number, b: number): number {
        let x = a ^ b, n = 0
        while (x) { n += x & 1; x >>= 1 }
        return n
    }

    // Zufallswert einer Klasse (immer erst der Wert, dann wert2); bei N4 gilt der Bereich kleinste bis
    // groesste der Welle
    function ziehe(klasse: number, kleinste: number, groesste: number): void {
        gT = KLASSE_ART[klasse]; gA = 0
        gV = wuerfel.zwischen(klasse == 0 ? kleinste : KLASSE_MIN[klasse],
            klasse == 0 ? groesste : klasse == 1 ? gMax8 : KLASSE_MAX[klasse])
        if (klasse == 4) {                                              // zwei verschiedene Werte
            gA = wuerfel.zwischen(0, Werte.DOPPELT_MAX - 1)
            if (gA >= gV) gA++
        } else if (klasse == 5) {                                       // wert ^ wert2 ist nie 0
            gA = wuerfel.zwischen(1, Werte.XOR_MAX)
            if (gA == gV) gA = gA % Werte.XOR_MAX + 1
        } else if (klasse == 6) { gI = gV; gV = Wellen.SPLITTER_WERTE[gI] }
    }

    // „+1“ im Wertebereich der Klasse, ohne den Zufall zu fragen (berichtigt Verstöße gegen die harten Regeln)
    function plusEins(klasse: number, kleinste: number, groesste: number): void {
        const a = klasse == 0 ? kleinste : KLASSE_MIN[klasse],
            b = klasse == 0 ? groesste : klasse == 1 ? gMax8 : KLASSE_MAX[klasse]
        if (klasse == 6) { gI = gI >= b ? a : gI + 1; gV = Wellen.SPLITTER_WERTE[gI]; return }
        gV = gV >= b ? a : gV + 1
        if (gV == gA && (klasse == 4 || klasse == 5)) gV = gV >= b ? a : gV + 1
    }

    function waehleKlasse(r: number, anteile: number[], n: number): number {
        let klasse = 0, summe = anteile[0]
        while (klasse < n - 1 && r >= summe) { klasse++; summe += anteile[klasse] }
        return klasse
    }

    // Harte Regeln: höchstens eine Null je angefangene zehn normale Pakete, und nie zweimal hintereinander dasselbe
    // verlangte Muster. Weiche Regel: nie drei große Sprünge hintereinander (bitAbstand 4, bei 8 Bit mindestens 7);
    // dann wird einmal neu gezogen und das Ergebnis genommen.
    function brichtRegel(normal: boolean, weich: boolean): boolean {
        if (normal && gV == 0 && gNullen + 1 > ((gNormale + 10) / 10 | 0)) return true
        const r = verlangtVon(gT, gV, gA, 0)
        return r == gVorher
            || (weich && gVorher >= 0 && gSerie >= 2 && bitAbstand(r, gVorher) >= (istAchtBit ? 7 : 4))
    }

    function sonderAn(d: Wellen.WellenDaten, stelle: number): number {
        return d.sonderpakete[1] == stelle ? d.sonderpakete[0] : d.sonderpakete[3] == stelle ? d.sonderpakete[2] : 0
    }

    // Die ganze Welle beim Start der Welle: (1) Art, (2) Wert, (3) bei einem Regelbruch einmal neu ziehen und danach
    // mit plusEins berichtigen, (4) Spur, (5) Wert der Sonderpakete.
    //
    // Wie oft der Zufall gefragt wird, hängt nur vom Startwert ab (nie vom Spieler oder von den Hinweis-Bits); so ist
    // dieselbe Welle immer gleich.
    //
    // Paare: Jedes Werte.PAAR_ALLE-te Paket nimmt den nächsten Eintrag als zweites Paket mit. Es ist immer normal (N4
    // oder N8 je nach Modus, die Art wird nicht gezogen), seine Spur ist mindestens PAAR_SPUR_ABSTAND von der ersten
    // entfernt, und es steht nie an der Stelle eines Sonderpakets.
    //
    // rund16 größer als 0 (erste 8-Bit-Welle): Die ersten rund16 Pakete mit 8 Bit sind Vielfache von 16.
    function baueWelle(d: Wellen.WellenDaten, startwert: number, paare: boolean, rund16: number): void {
        wuerfel = new Zufall.Generator(startwert)
        const kleinste = d.wertMin, groesste = Math.min(d.wertMax, Werte.SPIEGEL_MAX)
        gMax8 = Math.min(d.wertMax, Werte.N8_MAX)
        let letzteSpur = (startwert & 0xffff) % Werte.SPUREN, gruppen = 0, zweites = false, n8 = 0
        gVorher = -1; gSerie = 0; gNullen = 0; gNormale = 0
        wellenPakete = Math.min(d.anzahl, Werte.ANZAHL_MAX)
        for (let j = 0; j < wellenPakete; j++) {
            const sonder = zweites ? 0 : sonderAn(d, j + 1)
            const klasse = zweites ? (istAchtBit ? 1 : 0) : waehleKlasse(wuerfel.zwischen(0, 99), d.anteile, 7)
            ziehe(klasse, kleinste, groesste)
            if (sonder == 0) {
                const normal = klasse <= 1
                if (brichtRegel(normal, true)) ziehe(klasse, kleinste, groesste)
                for (let g = 0; g < 300 && brichtRegel(normal, false); g++) plusEins(klasse, kleinste, groesste)
                if (klasse == 1 && n8++ < rund16) {
                    gV &= 0xf0   // 16, 32, 48 … (Klasse 1 beginnt bei 16)
                    if (gV == gVorher) gV = gV + 16 > gMax8 ? 16 : gV + 16 // auch so nie zweimal dasselbe Muster
                }
                if (normal) { gNormale++; if (gV == 0) gNullen++ }
            }
            wPaar[j] = zweites ? 1 : 0
            if (zweites) {  // eine Spur mindestens PAAR_SPUR_ABSTAND von der ersten entfernt
                let n = 0
                for (let l = 0; l < Werte.SPUREN; l++) {
                    if (Math.abs(l - letzteSpur) >= Werte.PAAR_SPUR_ABSTAND) n++
                }
                let k = wuerfel.zwischen(0, n - 1)
                for (let l = 0; l < Werte.SPUREN; l++) {
                    if (Math.abs(l - letzteSpur) >= Werte.PAAR_SPUR_ABSTAND) {
                        if (k == 0) { letzteSpur = l; break }
                        k--
                    }
                }
                zweites = false
            } else {
                letzteSpur = (letzteSpur + 1 + wuerfel.zwischen(0, Werte.SPUREN - 2)) % Werte.SPUREN
                gruppen++
                zweites = paare && gruppen % Werte.PAAR_ALLE == 0
                    && j + 1 < wellenPakete && sonderAn(d, j + 2) == 0
            }
            if (sonder != 0) {
                gT = sonder; gA = 0; gV = wuerfel.zwischen(Werte.SONDER_MIN, Werte.SONDER_MAX)
                for (let g = 0; g < 20 && gV == gVorher; g++) plusEins(7, 0, 0)
            }
            const r = verlangtVon(gT, gV, gA, 0)
            if (gVorher >= 0) gSerie = bitAbstand(r, gVorher) >= (istAchtBit ? 7 : 4) ? gSerie + 1 : 0
            gVorher = r
            wArt[j] = gT; wWert[j] = gV; wWert2[j] = gA; wSpur[j] = letzteSpur
        }
    }

    function beginneWelle(d: Wellen.WellenDaten, startwert: number, paare: boolean, rund16: number): void {
        baueWelle(d, startwert, paare, rund16)
        erschienen = 0; erscheinUhr = 0; erscheinSchwelle = Werte.ERSTES_PAKET_MS * 100
        wellenAbstand = d.abstand; wellenTempo = d.v
        kerntreffer = 0; fehlversuche = 0; welleLaeuft = !gesteuert
        welleFertigGemeldet = false; firewallAn = false; sondenAn = false
        fensterHalt = 2 // das Kombo-Fenster wartet auf das erste sichtbare Paket
        traegerOffen = istAchtBit && ((erstkontaktMaske >> Werte.HB_8BIT) & 1) == 0
    }

    // Welle der Kampagne (Startwert aus Wellen). Wechselt der Modus auf 8 Bit, beginnen Muster und Nibble wieder bei 0.
    export function starteWelle(sektor: number, welle: number): void {
        aktSektor = sektor; aktWelle = welle
        const e = Wellen.achtBit(laufModus, sektor)
        if (e != istAchtBit) { istAchtBit = e; bitMuster = 0; aktivesNibble = 0 }
        // Paare in den Wellen 1.4 bis 3.6; die erste 8-Bit-Welle (4.1) beginnt ihre N8-Pakete mit Vielfachen von 16
        const erstesAchtBit = e && welle == 1 && !Wellen.achtBit(laufModus, sektor - 1)
        const nummer = (sektor - 1) * Werte.WELLEN_PRO_SEKTOR + welle
        beginneWelle(Wellen.kampagnenWelle(sektor, welle), Wellen.wellenStartwert(sektor, welle),
            nummer >= Werte.PAAR_AB_WELLE && nummer <= Werte.PAAR_BIS_WELLE,
            erstesAchtBit ? Werte.N8_RUND_ERSTE : 0)
    }

    export function starteEndlosWelle(w: number): void {
        aktWelle = w
        if (!istAchtBit) { istAchtBit = true; bitMuster = 0; aktivesNibble = 0 }
        beginneWelle(Wellen.endlosWelle(w), Wellen.endlosStartwert(laufStartwert, w),
            w >= Werte.PAAR_AB_ENDLOS, 0)
    }

    // ---- Firewall ----

    // Kampagne: sektor 1 bis 5; Endlos: sektor = Nummer j der Firewall (Welle / 5); schicht 1 oder 2
    export function starteFirewall(sektor: number, schicht: number): void {
        const endlos = laufModus == Spielart.Endlos
        const d = endlos ? Wellen.endlosFirewall(sektor) : Wellen.kampagnenFirewall(sektor)
        firewallWert = sektor
        if (!endlos) aktSektor = sektor
        wuerfel1 = new Zufall.Generator(endlos ? Wellen.endlosFirewallStartwert(laufStartwert, sektor, 1)
            : Wellen.firewallStartwert(sektor, 1))
        wuerfel2 = new Zufall.Generator(endlos ? Wellen.endlosFirewallStartwert(laufStartwert, sektor, 2)
            : Wellen.firewallStartwert(sektor, 2))
        steinN = Math.min(d.k, Werte.STEINE_MAX); schichten = d.schichten; firewallTempo10S2 = d.tempo10S2
        firewallTempo10 = schicht >= 2 ? d.tempo10S2 : d.tempo10
        sondenAn = d.sonden
        sondenMax = endlos && sektor >= Werte.ENDLOS_FIREWALL_SCHNELL_J ? Werte.SONDEN_MAX_ENDLOS : Werte.SONDEN_MAX
        sondenTempo = endlos ? Wellen.endlosWelle(Werte.ENDLOS_FIREWALL_ALLE * sektor).v
            : Wellen.kampagnenWelle(sektor, Werte.WELLEN_PRO_SEKTOR).v
        sondenUhr = 0; sondenSpur = 0
        for (let k = 0; k < 5; k++) firewallAnteile[k] = d.artAnteile[k]
        kerntreffer = 0; fehlversuche = 0
        welleLaeuft = false
        firewallAn = true
        baueSchicht(schicht)
    }

    // Steine einer Schicht: Arten nach den Anteilen (N4 N8 H M X), N4-Werte 1 bis 15, nie zweimal hintereinander
    // dasselbe verlangte Muster
    function baueSchicht(schicht: number): void {
        schichtN = schicht
        wuerfel = schicht >= 2 ? wuerfel2 : wuerfel1
        gMax8 = Werte.N8_MAX // N8-Steine der Firewall: 16 bis 255
        let vorher = -1
        for (let s = 0; s < Werte.STEINE_MAX; s++) {
            sSteht[s] = 0
            if (s >= steinN) continue
            const k = waehleKlasse(wuerfel.zwischen(0, 99), firewallAnteile, 5)
            const klasse = k == 4 ? 5 : k                                  // X ist in ziehe() die Klasse 5
            ziehe(klasse, 1, Werte.SPIEGEL_MAX)
            for (let g = 0; g < 300 && verlangtVon(gT, gV, gA, 0) == vorher; g++) {
                plusEins(klasse, 1, Werte.SPIEGEL_MAX)
            }
            vorher = verlangtVon(gT, gV, gA, 0)
            sArt[s] = gT; sWert[s] = gV; sWert2[s] = gA; sSteht[s] = 1
        }
        aktiverSteinN = 0
        firewallYq = Werte.FIREWALL_Y0 * Q
    }

    function waehleNaechstenStein(): void {
        aktiverSteinN = 0
        while (aktiverSteinN < steinN && !sSteht[aktiverSteinN]) aktiverSteinN++
    }

    // Die Firewall erreicht den Kern: Die übrigen Steine werden gemischt (mit dem Zufall der Firewall, also immer
    // gleich), die Mauer geht zurück auf y 10, aktiv ist der linke Stein.
    function mischeSteine(): void {
        let n = 0
        for (let s = 0; s < steinN; s++) if (sSteht[s]) ablage[n++] = s
        for (let k = n - 1; k > 0; k--) {
            const s = ablage[k], q = ablage[wuerfel.zwischen(0, k)]
            const t = sArt[s], v = sWert[s], a = sWert2[s]
            sArt[s] = sArt[q]; sWert[s] = sWert[q]; sWert2[s] = sWert2[q]
            sArt[q] = t; sWert[q] = v; sWert2[q] = a
        }
        firewallYq = Werte.FIREWALL_Y0 * Q
        waehleNaechstenStein()
    }

    function knackeFirewall(): void {
        firewallAn = false; sondenAn = false
        const endlos = laufModus == Spielart.Endlos
        const bonus = endlos
            ? Werte.ENDLOS_FIREWALL_GRUND + Werte.ENDLOS_FIREWALL_PRO * Werte.ENDLOS_FIREWALL_ALLE * firewallWert
            : Werte.FIREWALL_PRO_SEKTOR * aktSektor
        const schlussBonus = !endlos && aktSektor >= Werte.SEKTOREN ? Werte.SCHLUSS_BONUS : 0
        gibPunkte(bonus + schlussBonus)
        ringeN = Werte.KERN_MAX
        fensterHalt = 1 // das Kombo-Fenster steht bis zur nächsten Welle
        let entfernt = 0                                                    // Sonden verschwinden mit der Firewall
        for (let i = 0; i < N; i++) if (pArt[i] != Paket.Keins) { entfernePaket(i); entfernt++ }
        melde(EV_GEKNACKT, bonus, schlussBonus, entfernt)
    }

    function schickeSonde(): void {
        let n = 0
        for (let i = 0; i < N; i++) if (pArt[i] != Paket.Keins && (pMerker[i] & M_SONDE)) n++
        const v = wuerfel.zwischen(Werte.SONDER_MIN, Werte.SONDER_MAX)      // Werte der Sonden: 1 bis 15
        let ln = (sondenSpur + 1 + wuerfel.zwischen(0, Werte.SPUREN - 2)) % Werte.SPUREN
        if (n >= sondenMax) return
        for (let k = 0; k < Werte.SPUREN && spurBelegt(ln, Werte.START_Y * Q, -1); k++) {
            ln = (ln + 1) % Werte.SPUREN
        }
        if (spurBelegt(ln, Werte.START_Y * Q, -1)) return
        const i = legePaket(Paket.Normal, v, 0, ln, sondenTempo, KEIN_HALT, M_SONDE)
        if (i < 0) return
        sondenSpur = ln
        melde(EV_SONDE, i, v, ln)
    }

    // ---- Speicher für die Pakete ----

    function entfernePaket(i: number): void { pArt[i] = Paket.Keins; befreit |= 1 << i }

    // freier Platz, möglichst keiner, der in diesem Zeitschritt frei wurde (seine Spur und sein y sind für die
    // Ereignisse noch lesbar); -1, wenn keiner frei ist
    function freierPlatz(): number {
        let ersatz = -1
        for (let i = 0; i < N; i++) {
            if (pArt[i] == Paket.Keins) {
                if (((befreit >> i) & 1) == 0) return i
                if (ersatz < 0) ersatz = i
            }
        }
        return ersatz
    }

    // liegt in dieser Spur ein anderes Paket näher als SPUR_ABSTAND_MIN_PX?
    function spurBelegt(ln: number, yq: number, ausser: number): boolean {
        for (let i = 0; i < N; i++) {
            if (i == ausser || pArt[i] == Paket.Keins || pSpur[i] != ln) continue
            const dy = pYq[i] - yq
            if (dy < Werte.SPUR_ABSTAND_MIN_PX * Q && dy > -Werte.SPUR_ABSTAND_MIN_PX * Q) return true
        }
        return false
    }

    function legePaket(art: number, wert: number, wert2: number, ln: number, v: number, haltY: number,
        merker: number): number {
        const i = freierPlatz()
        if (i < 0) return -1
        pArt[i] = art; pWert[i] = wert; pWert2[i] = wert2
        pSpur[i] = ln; pYq[i] = Werte.START_Y * Q; pTempo[i] = v
        pTreffer[i] = 0; pMerker[i] = merker; pHalt[i] = haltY
        return i
    }

    // Tutorial und Intro: legt ein Paket bei y -2 an. haltY: bis zu diesem y sinkt es und bleibt dann stehen (-1000 =
    // kein Halt). Liefert die Nummer des Pakets oder -1.
    export function bringePaket(art: number, wert: number, wert2: number, ln: number, v: number,
        haltY: number): number {
        const i = legePaket(art, wert, wert2, ln, v, haltY, gesteuert ? M_SICHTBAR : 0)
        if (i >= 0) melde(EV_NEU, i, art, wert)
        return i
    }
    export function haltePaket(i: number, y: number): void { if (i >= 0 && i < N) pHalt[i] = y }
    // Tutorial: setzt Paket i auf y Pixel; über dem sichtbaren y gilt es als versteckt (kein Ziel), bis
    // es dorthin sinkt
    export function setzePaketY(i: number, y: number): void {
        if (i < 0 || i >= N) return
        pYq[i] = y * Q
        if (y >= sichtbarY) pMerker[i] |= M_SICHTBAR; else pMerker[i] &= ~M_SICHTBAR
    }
    // Tutorial: Kombo zurück auf 0, wenn ein Schritt (neu) aufgebaut wird (in den ersten fünf Schritten
    // keine Einblendung „x2“)
    export function loescheKombo(): void { komboN = 0; stufeN = 0; fensterN = 0 }
    export function setzeMuster(p: number): void { bitMuster = p & (istAchtBit ? 255 : 15) }
    export function setzeRinge(n: number): void { ringeN = Math.max(0, Math.min(Werte.KERN_MAX, n)) }
    export function leereFeld(): void {
        for (let i = 0; i < N; i++) { pArt[i] = Paket.Keins; pHalt[i] = KEIN_HALT }
    }
    // gesteuert: keine Wellen und kein EV_ERSTKONTAKT (Tutorial)
    export function setzeGesteuert(aktiv: boolean): void { gesteuert = aktiv; if (aktiv) welleLaeuft = false }

    // ---- Regeln ----

    // verlangtes Muster: die einzige Stelle, an der die Trefferregel steht
    export function verlangt(i: number): number {
        if (i == ZIEL_FIREWALL) return verlangtVon(sArt[aktiverSteinN], sWert[aktiverSteinN], sWert2[aktiverSteinN], 0)
        return verlangtVon(pArt[i], pWert[i], pWert2[i], pTreffer[i])
    }

    // unterstes sichtbares Ding (größtes y; bei gleichem y die kleinere Spur, ein Paket vor der Firewall). passend:
    // nur, wenn verlangt() gleich dem Muster ist
    function unterstes(passend: boolean): number {
        let bester = -1, besterY = -100000, bl = 99
        for (let i = 0; i < N; i++) {
            if (pArt[i] == Paket.Keins || (pMerker[i] & M_SICHTBAR) == 0
                || (passend && verlangt(i) != bitMuster)) continue
            const y = pYq[i]
            if (y > besterY || (y == besterY && pSpur[i] < bl)) {
                bester = i; besterY = y; bl = pSpur[i]
            }
        }
        if (firewallAn && aktiverSteinN < steinN
            && (!passend || verlangt(ZIEL_FIREWALL) == bitMuster) && firewallYq > besterY) {
            bester = ZIEL_FIREWALL
        }
        return bester
    }
    // Nummer des Ziels oder -1 (unterstes = größtes y, bei Gleichstand die kleinere Spur); ZIEL_FIREWALL = aktiver
    // Stein der Firewall
    export function unterstesPassendes(): number { return unterstes(true) }

    // Grundpunkte je Paketart (wie Werte.PUNKTE_N/H/M/D/X/S, dreimal PUNKTE_SONDER und PUNKTE_STEIN; ein Prüfprogramm
    // der Entwickler vergleicht jeden Eintrag mit Werte): Keins 0, N 10, H 15, M 20, D 15, X 25, S 20, EMP, Zeitlupe
    // und Autobit 10, Stein 50, Sonde 10
    const PUNKTE_VON = hex`000a0f140f19140a0a0a320a`

    function stufeVon(c: number): number {
        let t = 0
        for (let k = 0; k < Werte.KOMBO_STUFEN.length; k++) if (c >= Werte.KOMBO_STUFEN[k]) t = k + 1
        return t
    }

    function gibPunkte(p: number): void { punkteN = Math.min(Werte.PUNKTE_MAX, punkteN + p) }

    // Taste A (auch direkt für Tests): Treffer, Fehlversuch (Port 500 ms gesperrt) oder abgelehnt (kein Paket zu sehen)
    export function sendeStrahl(): void {
        if (!firewallAn && sichtbarAnzahl() == 0) { melde(EV_ABGELEHNT, 0, 0, 0); return }
        const t = unterstesPassendes()
        if (t < 0) {
            sperre = Werte.SPERRE_MS; komboN = 0; stufeN = 0; fensterN = 0; fehlversuche++ // gekippt zählt weiter
            if (firewallAn) firewallYq += Werte.FIREWALL_FALL_PX * Q
            melde(EV_FEHLVERSUCH, 0, 0, 0)
            meldeErstkontakt(Werte.HB_SPERRE, 0, -1)
            return
        }
        const bonus = gekippt == 1 ? Werte.BIT_BONUS : 0                   // genau einmal gekippt
        const fl = gekippt
        gekippt = 0
        komboN++; trefferN++
        if (komboN > besteKomboN) besteKomboN = komboN
        const nt = stufeVon(komboN)
        if (nt > stufeN) melde(EV_KOMBO_STUFE, nt, 0, 0)
        stufeN = nt
        fensterN = Werte.KOMBO_FENSTER_MS; fensterRest = 0
        const ty = t == ZIEL_FIREWALL ? Paket.Stein : pArt[t]
        const gewinn = (PUNKTE_VON[ty] + bonus) * (stufeN + 1)
        gibPunkte(gewinn)
        if (t == ZIEL_FIREWALL) {
            sSteht[aktiverSteinN] = 0
            firewallYq = Math.max(Werte.FIREWALL_Y0 * Q, firewallYq - Werte.FIREWALL_SCHUB_PX * Q) // nie höher als y 10
            melde(EV_STEIN, aktiverSteinN, gewinn, fl)
            waehleNaechstenStein()
            if (aktiverSteinN >= steinN) {
                if (schichtN < schichten) {
                    firewallTempo10 = firewallTempo10S2
                    baueSchicht(schichtN + 1)
                    melde(EV_SCHICHT, schichtN, 0, 0)
                } else knackeFirewall()
            }
            return
        }
        melde(EV_TREFFER, t, gewinn, fl)
        if (ty == Paket.Doppelt && pTreffer[t] == 0) { pTreffer[t] = 1; return } // bleibt und verlangt jetzt wert2
        pTreffer[t]++
        entfernePaket(t)
        if (ty == Paket.Splitter) teileSplitter(t)
        else if (ty == Paket.Emp) {
            let maske = 0  // alle Pakete verschwinden, je +10 Punkte, ohne Kombo
            for (let i = 0; i < N; i++) {
                if (pArt[i] != Paket.Keins) {
                    entfernePaket(i); maske |= 1 << i; gibPunkte(Werte.PUNKTE_EMP_JE)
                }
            }
            melde(EV_SONDER, ty, t, maske)
        } else if (ty == Paket.Zeitlupe) {
            zeitlupeRestMs = Werte.ZEITLUPE_MS; melde(EV_SONDER, ty, t, 0)
        } else if (ty == Paket.Autobit) {
            autobitRestMs = Werte.AUTOBIT_MS; melde(EV_SONDER, ty, t, 0)
        }
    }

    // Kinder des Splitters: Das höchste Bit geht nach links, der Rest nach rechts. Ist die Spur belegt, nimmt das Kind
    // die nächste freie Spur in derselben Richtung; gibt es keine, entsteht kein Kind. Nur ein freier Platz im
    // Speicher: nur der Rest; keiner: kein Kind.
    function teileSplitter(t: number): void {
        const v = pWert[t], ln = pSpur[t], y = pYq[t]
        let hoechstesBit = 8
        while ((v & hoechstesBit) == 0) hoechstesBit >>= 1
        let frei = 0
        for (let i = 0; i < N; i++) if (pArt[i] == Paket.Keins && ((befreit >> i) & 1) == 0) frei++
        let iHoch = -1, iRest = -1
        if (frei >= 2) iHoch = legeKind(hoechstesBit, ln == 0 ? 0 : ln - 1, -1, t)
        if (frei >= 1) iRest = legeKind(v - hoechstesBit, ln == Werte.SPUREN - 1 ? ln : ln + 1, 1, t)
        melde(EV_SPLITTER, t, iHoch, iRest)
    }

    function legeKind(wert: number, ln: number, richtung: number, eltern: number): number {
        while (ln >= 0 && ln < Werte.SPUREN && spurBelegt(ln, pYq[eltern], eltern)) ln += richtung
        if (ln < 0 || ln >= Werte.SPUREN) return -1
        const i = legePaket(Paket.Normal, wert, 0, ln, pTempo[eltern], KEIN_HALT, M_SICHTBAR | M_KIND)
        if (i >= 0) pYq[i] = pYq[eltern]
        return i
    }

    // Bits, die Autobit festhält: Zelle 8 (4 Bit) oder das ganze obere Nibble (8 Bit)
    function festeBits(): number { return autobitRestMs > 0 ? (istAchtBit ? 0xf0 : 8) : 0 }

    // kippt ein Bit des aktiven Nibbles (bit = 8, 4, 2 oder 1); hält Autobit das Bit fest, wird es
    // abgelehnt (kein Kippen)
    export function kippe(bit: number): void {
        const b = istAchtBit && aktivesNibble == 1 ? bit << 4 : bit
        if (b & festeBits()) { melde(EV_ABGELEHNT, 1, b, 0); return }
        bitMuster ^= b; gekippt++
        melde(EV_BIT, b, (bitMuster & b) != 0 ? 1 : 0, bitMuster)
    }
    // B im 4-Bit-Modus: alles aus, zählt wie viermal Kippen; ist nichts an, passiert nichts
    export function loescheBits(): void {
        const fest = festeBits()
        if ((bitMuster & ~fest) == 0) return
        const ch = bitMuster & ~fest
        bitMuster &= fest; gekippt += Werte.KIPPEN_LOESCHEN_4BIT
        melde(EV_BIT, ch, 0, bitMuster)
    }
    // B im 8-Bit-Modus: das andere Nibble, zählt nicht als Kippen
    export function wechsleNibble(): void {
        aktivesNibble = 1 - aktivesNibble; gekippt += Werte.KIPPEN_NIBBLE; melde(EV_NIBBLE, aktivesNibble, 0, 0)
    }

    // ein fester Zeitschritt: ms = 10; gedrueckt = Tastenbits von Eingabe (nur im ersten Zeitschritt eines
    // Bildes); tempoProzent 100 = normal
    export function rechneZeitschritt(ms: number, gedrueckt: number, tempoProzent: number): void {
        befreit = 0
        // Uhren in echter Zeit zuerst: Nach einem Fehlversuch gilt A erst 50 Zeitschritte später wieder (500 ms)
        if (sperre > 0) sperre = Math.max(0, sperre - ms)
        // die Firewall sinkt: das Fenster läuft wieder
        if (fensterHalt != 0 && firewallAn && ms > 0 && tempoProzent > 0) fensterHalt = 0
        // nur, wenn ein Ziel zu sehen ist
        if (fensterN > 0 && fensterHalt == 0 && (firewallAn || sichtbarAnzahl() > 0)) {
            fensterRest += ms * tempoProzent
            const d = Math.idiv(fensterRest, 100)
            fensterRest -= d * 100; fensterN -= d
            if (fensterN <= 0) { fensterN = 0; komboN = 0; stufeN = 0 } // ohne Ton
        }
        if (zeitlupeRestMs > 0) {
            zeitlupeRestMs = Math.max(0, zeitlupeRestMs - ms)
            if (zeitlupeRestMs == 0) melde(EV_SONDER_ENDE, Paket.Zeitlupe, 0, 0)
        }
        if (autobitRestMs > 0) {
            autobitRestMs = Math.max(0, autobitRestMs - ms)
            if (autobitRestMs == 0) melde(EV_SONDER_ENDE, Paket.Autobit, 0, 0)
        }
        if (gedrueckt) {
            if (gedrueckt & Eingabe.LINKS) kippe(8)
            if (gedrueckt & Eingabe.HOCH) kippe(4)
            if (gedrueckt & Eingabe.RUNTER) kippe(2)
            if (gedrueckt & Eingabe.RECHTS) kippe(1)
            if (gedrueckt & Eingabe.B) { if (istAchtBit) wechsleNibble(); else loescheBits() }
            if ((gedrueckt & Eingabe.A) && sperre == 0) sendeStrahl()    // A während der Sperre geht verloren
        }
        // Pakete sinken (gehaltene bleiben bei ihrem Halt-y stehen und blinken in der Warnzone weiter)
        const sichtbarQ = sichtbarY * Q, warnzoneQ = warnzoneY * Q,
            kerntrefferQ = kerntrefferY * Q, weg10 = Math.idiv(ms * tempoProzent, 10)
        for (let i = 0; i < N; i++) {
            const t = pArt[i]
            if (t == Paket.Keins) continue
            const oy = pYq[i], halt = pHalt[i] * Q
            let ny = oy + pTempo[i] * weg10
            if (halt > KEIN_HALT * Q && ny >= halt) ny = Math.max(oy, halt)
            pYq[i] = ny
            const f = pMerker[i]
            if ((f & M_SICHTBAR) == 0 && ny >= sichtbarQ) {
                pMerker[i] |= M_SICHTBAR
                if (fensterHalt == 2) fensterHalt = 0 // erstes sichtbares Paket: Kombo-Fenster läuft
                const hb = HINWEIS_VON[t]
                if (hb != 255) meldeErstkontakt(hb, t, i)
                if (f & M_TRAEGER) meldeErstkontakt(Werte.HB_8BIT, t, i)
            }
            if ((f & M_WARNZONE) == 0 && ny >= warnzoneQ) { pMerker[i] |= M_WARNZONE; melde(EV_WARNUNG, i, 0, 0) }
            if (ny >= kerntrefferQ) {
                entfernePaket(i)
                // Sonderpakete kosten keinen Ring
                if (t >= Paket.Emp && t <= Paket.Autobit) melde(EV_SONDER_VERLOREN, i, t, 0)
                else zaehleKerntreffer(i)
            }
        }
        // die Firewall sinkt; alle 4 s eine Sonde (die Uhr läuft mit demselben Tempo wie das Sinken)
        if (firewallAn) {
            firewallYq += Math.idiv(firewallTempo10 * weg10, 10)
            if (firewallYq >= kerntrefferQ) {
                melde(EV_FIREWALL_UNTEN, 0, 0, 0)
                mischeSteine()
                zaehleKerntreffer(-1)
            }
            if (sondenAn) {
                sondenUhr += ms * tempoProzent
                if (sondenUhr >= Werte.SONDE_ALLE_MS * 100) { sondenUhr -= Werte.SONDE_ALLE_MS * 100; schickeSonde() }
            }
        }
        // Pakete der Welle erscheinen lassen (das erste nach 600 ms, dann im Abstand der Welle); ist die Spur belegt
        // oder der Speicher voll, wartet das Paket
        if (welleLaeuft && erschienen < wellenPakete) {
            erscheinUhr += ms * tempoProzent
            if (erscheinUhr >= erscheinSchwelle
                && !spurBelegt(wSpur[erschienen], Werte.START_Y * Q, -1)) {
                const j = erschienen
                const i = legePaket(wArt[j], wWert[j], wWert2[j], wSpur[j], wellenTempo, KEIN_HALT,
                    traegerOffen && j == 0 ? M_TRAEGER : 0)
                if (i >= 0) {
                    erschienen++
                    erscheinUhr -= erscheinSchwelle; erscheinSchwelle = wellenAbstand * 100
                    melde(EV_NEU, i, wArt[j], wWert[j])
                    if (erschienen < wellenPakete && wPaar[erschienen]) bringeZweites(j)
                }
            }
        }
        if (welleLaeuft && !welleFertigGemeldet && erschienen >= wellenPakete && paketAnzahl() == 0) {
            welleFertigGemeldet = true
            fensterHalt = 1 // das Kombo-Fenster steht bis zum nächsten Ziel
            // Bonus der Welle und ein Ring zurück: Regeln bucht jeden Punkt, Spiel zeigt sie nur an
            let bonus = 0
            if (kerntreffer == 0) {
                const endlos = laufModus == Spielart.Endlos
                bonus = endlos ? Werte.ENDLOS_WELLE_GRUND + Werte.ENDLOS_WELLE_PRO * aktWelle
                    : Werte.SAUBER_PRO_SEKTOR * aktSektor
                if (fehlversuche == 0) bonus += endlos ? Werte.ENDLOS_PERFEKT : Werte.PERFEKT_PRO_SEKTOR * aktSektor
                ringeN = Math.min(Werte.KERN_MAX, ringeN + 1)
                gibPunkte(bonus)
            }
            melde(EV_WELLE_FERTIG, kerntreffer, fehlversuche, bonus)
        }
        // Autobit: Die festgehaltenen Bits folgen dem verlangten Muster des untersten Pakets oder aktiven Steins (zählt
        // nicht als Kippen)
        const lm = festeBits()
        if (lm) {
            const bester = unterstes(false)
            if (bester >= 0) {
                const np = (bitMuster & ~lm) | (verlangt(bester) & lm)
                if (np != bitMuster) {
                    const ch = np ^ bitMuster; bitMuster = np
                    melde(EV_BIT, ch, (bitMuster & ch) != 0 ? 1 : 0, bitMuster)
                }
            }
        }
    }

    // zweites Paket eines Paares: gleiche Höhe wie Eintrag j, in seiner Spur oder der nächsten freien, die mindestens
    // PAAR_SPUR_ABSTAND von j entfernt ist. Ist keine Spur frei oder der Speicher voll, fällt es weg; die Welle geht
    // ohne es weiter.
    function bringeZweites(j: number): void {
        const k = erschienen
        erschienen++
        for (let n = 0; n < Werte.SPUREN; n++) {
            const ln = (wSpur[k] + n) % Werte.SPUREN
            if (Math.abs(ln - wSpur[j]) < Werte.PAAR_SPUR_ABSTAND
                || spurBelegt(ln, Werte.START_Y * Q, -1)) continue
            const i = legePaket(wArt[k], wWert[k], wWert2[k], ln, wellenTempo, KEIN_HALT, 0)
            if (i >= 0) melde(EV_NEU, i, wArt[k], wWert[k])
            return
        }
    }

    function zaehleKerntreffer(i: number): void {
        komboN = 0; stufeN = 0; fensterN = 0; kerntreffer++
        const vorher = ringeN
        if (!Werte.OHNE_RINGVERLUST && ringeN > 0) ringeN--
        melde(EV_KERNTREFFER, i, ringeN, 0)
        meldeErstkontakt(Werte.HB_KERNTREFFER, 0, i)
        if (ringeN == 0 && vorher > 0) melde(EV_KERN_VERLOREN, 0, 0, 0)
    }

    export function muster(): number { return bitMuster }
    export function nibble(): number { return aktivesNibble }
    export function achtBit(): boolean { return istAchtBit }
    export function sperreMs(): number { return sperre }
    export function kombo(): number { return komboN }
    export function stufe(): number { return stufeN }                   // 0 bis 4 (Faktor = Stufe + 1)
    export function fensterMs(): number { return fensterN }
    export function gekipptSeitTreffer(): number { return gekippt }
    export function punkte(): number { return punkteN }
    export function ringe(): number { return ringeN }
    export function kerntrefferDieseWelle(): number { return kerntreffer }
    export function fehlversucheDieseWelle(): number { return fehlversuche }
    export function trefferGesamt(): number { return trefferN }
    export function besteKombo(): number { return besteKomboN }
    // Zahl der Pakete im Speicher, auch der versteckten (den Speicher 0 bis Werte.PAKET_PLAETZE - 1
    // mit paketDa durchgehen)
    export function paketAnzahl(): number {
        let n = 0
        for (let i = 0; i < N; i++) if (pArt[i] != Paket.Keins) n++
        return n
    }
    // Zahl der sichtbaren Pakete (y ab dem sichtbaren y)
    export function sichtbarAnzahl(): number {
        let n = 0
        for (let i = 0; i < N; i++) if (pArt[i] != Paket.Keins && (pMerker[i] & M_SICHTBAR) != 0) n++
        return n
    }
    // das Kombo-Fenster steht (zwischen den Wellen, bevor die Firewall sinkt, wenn kein Ziel zu sehen ist)
    export function fensterSteht(): boolean { return fensterHalt != 0 || !(firewallAn || sichtbarAnzahl() > 0) }
    export function paketArt(i: number): number { return pArt[i] }
    export function paketWert(i: number): number { return pWert[i] }
    export function paketWert2(i: number): number { return pWert2[i] }
    export function paketSpur(i: number): number { return pSpur[i] }
    // Pixel, abgerundet (auch über dem Bild, wo y negativ ist). Math.idiv bleibt eine ganze Zahl; a / b würde für jedes
    // Paket in jedem Bild eine neue Zahl in den Speicher legen
    function inPx(q: number): number { return Math.idiv(q + 100 * Q, Q) - 100 }
    export function paketY(i: number): number { return inPx(pYq[i]) }
    export function paketTreffer(i: number): number { return pTreffer[i] }
    export function paketWarnt(i: number): boolean { return (pMerker[i] & M_WARNZONE) != 0 }
    export function paketDa(i: number): boolean { return pArt[i] != Paket.Keins }
    // Sonde der Firewall
    export function istSonde(i: number): boolean { return (pMerker[i] & M_SONDE) != 0 }
    export function firewallAktiv(): boolean { return firewallAn }
    export function firewallY(): number { return inPx(firewallYq) }
    export function steinAnzahl(): number { return steinN }
    export function aktuelleSchicht(): number { return schichtN }
    export function steinSteht(i: number): boolean { return sSteht[i] != 0 }
    export function steinWert(i: number): number { return sWert[i] }
    export function steinArt(i: number): number { return sArt[i] }
    export function steinWert2(i: number): number { return sWert2[i] }
    export function aktiverStein(): number { return aktiverSteinN }
    export function welleFertig(): boolean { return welleLaeuft && welleFertigGemeldet }
    export function erschienenAnzahl(): number { return erschienen }
    export function wellenGroesse(): number { return wellenPakete }
    // gebaute Folge der Welle (für Prüfungen): feld 0 Art, 1 Wert, 2 Wert2, 3 Spur, 4 Paar (1 = zweites Paket eines
    // Paares) von Eintrag j
    export function wellenEintrag(j: number, feld: number): number {
        return feld == 0 ? wArt[j] : feld == 1 ? wWert[j] : feld == 2 ? wWert2[j]
            : feld == 3 ? wSpur[j] : wPaar[j]
    }
    export function zeitlupeMs(): number { return zeitlupeRestMs }
    export function autobitMs(): number { return autobitRestMs }
    export function ereignisAnzahl(): number { return evAnzahl }
    // feld 0 Nummer des Ereignisses, 1 a, 2 b, 3 c von Ereignis i (0 = das älteste)
    export function ereignis(i: number, feld: number): number {
        return evPuffer[((evKopf + i) % EV_MAX) * 4 + feld]
    }
    export function leereEreignisse(): void { evKopf = 0; evAnzahl = 0 }
    export function verloreneEreignisse(): number { return evVerloren }
}
