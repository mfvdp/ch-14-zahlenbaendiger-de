// Farbrollen, sieben Paletten und alles, was das Spiel selbst zeichnet. Dazu gehören der Haken aussehen und die Bilder
// in Feld und Konsole: Pakete, Steine der Firewall, Flammenkante, Kern, Kernlinie, Bit-Zellen, Statusfeld, Strahl,
// Datenregen und der Sechseck-Kern im Intro, dazu der Calliope Hacker auf den Karten.
//
// Wichtig: Nur hier stehen die Bilder des Spiels (img); sie werden nie verändert oder kopiert. richteEin legt nichts
// an. Paletten werden nur umgeschaltet (je 48 Bytes, nie in jedem Bild neu). Jede Farbe ist eine der Farbrollen unten.
//
// Texte für Zahlen werden für jeden Wert nur einmal gebaut und gemerkt, so entsteht beim Zeichnen kein neuer Text
// in jedem Bild.

namespace Grafik {
    // Farbrollen: in jeder Palette dieselbe Nummer
    export const SCHWARZ = 0, WEISS = 1, AKZENT = 2, AKZENT_DUNKEL = 3, GELB = 4, PAKET_INNEN = 5
    export const PAKET_RAND = 6, GEFAHR = 7, MATT = 8, RAHMEN = 9, FELD = 10, LINIEN = 11
    export const KERN_LEUCHTEN = 12, BIT_AN = 13, SPEZIAL = 14, TINTE = 15

    // Sieben Paletten zu je 48 Bytes. PAL_S1 ist dieselbe Palette wie SpielWerte.PALETTE und "palette" in pxt.json.
    export const PAL_S1 = hex`
        000000 ffffff 35e07a 148a46 f5e04b 0f2a1c 7df0a8 ff3b4a
        9aa3b5 4a5570 06160e 0d3321 9dffc8 b8ff5c 2a1440 06080f`
    export const PAL_S2 = hex`
        000000 ffffff ffb02e a56a0e fff06a 2a1c06 ffd27a ff3b4a
        9aa3b5 4a5570 170f03 332208 ffe3a0 ffcc33 3a1230 06080f`
    export const PAL_S3 = hex`
        000000 ffffff 35d6ff 0f6f8f ffe04b 06202e 8de8ff ff3b4a
        9aa3b5 4a5570 030f1a 0a2a40 c0f4ff 5ef0ff 2a1440 06080f`
    export const PAL_S4 = hex`
        000000 ffffff c56bff 6a2aa0 ffd84b 1c0a2e e0b0ff ff3b4a
        9aa3b5 4a5570 0c0416 24103a f0d8ff d98cff 0a2a2a 06080f`
    export const PAL_S5 = hex`
        000000 ffffff ff5a3c a0281a ffe04b 2a0a06 ffb09a ff3b4a
        9aa3b5 4a5570 150303 3a0c08 ffd0c0 ff8c5a 1a1a3a 06080f`
    export const PAL_INTRO = hex`
        000000 ffffff 35e07a 148a46 f5e04b 0f2a1c 7df0a8 ff3b4a
        9aa3b5 4a5570 020804 0d3321 9dffc8 b8ff5c 7a1020 06080f`
    export const PAL_ALARM = hex`
        000000 ffffff ff3b4a a0281a ffe04b 2a0a06 ff9a9a ff3b4a
        9aa3b5 4a5570 200408 4a0c10 ffc0c0 ff6a5a 7a1020 06080f`

    // Nummern der Symbole für bildVon(id). Die Symbole für die Sonderpakete sind tintenschwarz (15) auf dem hellen
    // Paket, die mit _GELB sind gelb (4) für die Konsole (Statusfeld, Schloss auf einer Zelle, die aus ist).
    export const SYMBOL_EMP = 0, SYMBOL_UHR = 1, SYMBOL_SCHLOSS = 2, SYMBOL_SCHLOSS_GELB = 3
    export const SYMBOL_HAEKCHEN = 4, SYMBOL_SCHLOSS_GROSS = 5, SYMBOL_FLAMME = 6, SYMBOL_UHR_GELB = 7

    // ---------------------------------------------------------------- Bilder: Pfeile < ^ v > (hell und matt)
    const PFEIL_L = img`
        . . 1 . . . .
        . 1 1 . . . .
        1 1 1 1 1 1 1
        . 1 1 . . . .
        . . 1 . . . .
    `
    const PFEIL_O = img`
        . . . 1 . . .
        . . 1 1 1 . .
        . 1 1 1 1 1 .
        . . 1 1 1 . .
        . . 1 1 1 . .
    `
    const PFEIL_U = img`
        . . 1 1 1 . .
        . . 1 1 1 . .
        . 1 1 1 1 1 .
        . . 1 1 1 . .
        . . . 1 . . .
    `
    const PFEIL_R = img`
        . . . . 1 . .
        . . . . 1 1 .
        1 1 1 1 1 1 1
        . . . . 1 1 .
        . . . . 1 . .
    `
    const PFEIL_MATT_L = img`
        . . 8 . . . .
        . 8 8 . . . .
        8 8 8 8 8 8 8
        . 8 8 . . . .
        . . 8 . . . .
    `
    const PFEIL_MATT_O = img`
        . . . 8 . . .
        . . 8 8 8 . .
        . 8 8 8 8 8 .
        . . 8 8 8 . .
        . . 8 8 8 . .
    `
    const PFEIL_MATT_U = img`
        . . 8 8 8 . .
        . . 8 8 8 . .
        . 8 8 8 8 8 .
        . . 8 8 8 . .
        . . . 8 . . .
    `
    const PFEIL_MATT_R = img`
        . . . . 8 . .
        . . . . 8 8 .
        8 8 8 8 8 8 8
        . . . . 8 8 .
        . . . . 8 . .
    `
    // Symbole 5 x 5 Pixel: auf dem Sonderpaket (schwarz) und für die Konsole (gelb)
    const BILD_EMP = img`
        f . f . f
        . f f f .
        f f f f f
        . f f f .
        f . f . f
    `
    const BILD_UHR = img`
        . f f f .
        f . f . f
        f . f f f
        f . . . f
        . f f f .
    `
    const BILD_UHR_GELB = img`
        . 4 4 4 .
        4 . 4 . 4
        4 . 4 4 4
        4 . . . 4
        . 4 4 4 .
    `
    const BILD_SCHLOSS = img`
        . f f f .
        . f . f .
        f f f f f
        f f . f f
        f f f f f
    `
    const BILD_SCHLOSS_GELB = img`
        . 4 4 4 .
        . 4 . 4 .
        4 4 4 4 4
        4 4 . 4 4
        4 4 4 4 4
    `
    // Sektorwahl: Häkchen 7 x 7 (Akzent), großes Schloss 5 x 7 (Rahmen); Leiste: Flamme der Firewall 7 x 7
    // (Gefahr und Gelb)
    const BILD_HAEKCHEN = img`
        . . . . . . 2
        . . . . . 2 2
        . . . . 2 2 .
        2 . . 2 2 . .
        2 2 2 2 . . .
        . 2 2 . . . .
        . . 2 . . . .
    `
    const BILD_SCHLOSS_GROSS = img`
        . 9 9 9 .
        9 . . . 9
        9 . . . 9
        9 9 9 9 9
        9 9 . 9 9
        9 9 . 9 9
        9 9 9 9 9
    `
    const BILD_FLAMME = img`
        . . . 7 . . .
        . . 7 7 . . .
        . . 7 4 7 . .
        . 7 4 4 7 . 7
        7 7 4 4 4 7 7
        7 4 4 4 4 4 7
        . 7 7 7 7 7 .
    `

    export function pfeil(k: number, matt: boolean): Image {
        if (matt) return k == 0 ? PFEIL_MATT_L : k == 1 ? PFEIL_MATT_O : k == 2 ? PFEIL_MATT_U : PFEIL_MATT_R
        return k == 0 ? PFEIL_L : k == 1 ? PFEIL_O : k == 2 ? PFEIL_U : PFEIL_R
    }
    export function bildVon(id: number): Image {
        switch (id) {
            case SYMBOL_EMP: return BILD_EMP
            case SYMBOL_UHR: return BILD_UHR
            case SYMBOL_SCHLOSS: return BILD_SCHLOSS
            case SYMBOL_SCHLOSS_GELB: return BILD_SCHLOSS_GELB
            case SYMBOL_HAEKCHEN: return BILD_HAEKCHEN
            case SYMBOL_SCHLOSS_GROSS: return BILD_SCHLOSS_GROSS
            case SYMBOL_UHR_GELB: return BILD_UHR_GELB
            default: return BILD_FLAMME
        }
    }

    // ---------------------------------------------------------------- Texte (für jeden Wert nur einmal gebaut)
    let zahlTexte: string[] = []
    export function zahlText(v: number): string {
        if (v < 0 || v > 255) return "" + v
        if (!zahlTexte[v]) zahlTexte[v] = "" + v
        return zahlTexte[v]
    }
    let hexZiffern: string[] = []
    function hexZiffer(v: number): string {
        v &= 15
        if (!hexZiffern[v]) hexZiffern[v] = "0123456789ABCDEF".charAt(v)
        return hexZiffern[v]
    }

    // ---------------------------------------------------------------- Paletten
    // Haken start: Hier muss nichts angelegt werden (die Bilder liegen im Flash, die gemerkten Texte entstehen
    // erst bei Bedarf).
    export function richteEin(): void { }

    function setzePalette(b: Buffer): void { image.setPalette(Werte.PALETTEN_TAUSCH ? b : PAL_S1) }

    // Sektor 1 bis 5 (andere Werte: S1). Mit PALETTEN_TAUSCH = false immer S1. Die Vorlage setzt für ihre eigenen
    // Seiten (zum Beispiel die Studiokarte) eigene Paletten; deshalb muss aussehen() S1 auch dann wieder einstellen und
    // darf nicht einfach nichts tun.
    export function stelleSektorEin(sektor: number): void {
        setzePalette(sektor == 2 ? PAL_S2 : sektor == 3 ? PAL_S3
            : sektor == 4 ? PAL_S4 : sektor == 5 ? PAL_S5 : PAL_S1)
    }
    export function stelleIntroEin(): void { setzePalette(PAL_INTRO) }
    export function stelleAlarmEin(): void { setzePalette(PAL_ALARM) }
    export function stelleStudioEin(): void { setzePalette(PAL_S1) }
    // Intro, Szene 2: Das Zimmer des Calliope Hackers nutzt die feste Studiopalette der Vorlage. Mit PALETTEN_TAUSCH =
    // false bleibt S1 (die Figur hat dann falsche Farben, ist aber zu erkennen).
    export function stelleZimmerEin(): void { setzePalette(Ablauf.STUDIO_PALETTE) }

    // Haken aussehen(m): Titel → Palette aus Spielstand.titelPalette(). Spielen → Sektor des Laufs
    // (Spiel.ansicht().sektor; Endlos hat Sektor 0 → S5; auf der Karte „Sektor sicher“ schon der nächste Sektor).
    // Solange eine Karte mit dem Calliope Hacker das Feld abdeckt (Spiel.karteSichtbar), deren Kartenpalette. Tutorial
    // und Studio → S1. Hintergrundfarbe FELD.
    //
    // Der Ablauf ruft aussehen vor spielStart auf; deshalb stellt Spiel.starte die Palette des neuen Laufs selbst ein.
    export function aussehen(m: number): void {
        if (m == Ablauf.Zustand.Titel) stelleSektorEin(Spielstand.titelPalette())
        else if (m == Ablauf.Zustand.Spielen) {
            const g = Spiel.ansicht() // die Sektorkarte zeigt schon den nächsten Sektor
            const s = g.phase == Phase.SektorSicher ? g.sektor + 1 : g.sektor
            if (Spiel.karteSichtbar()) stelleKarteEin(s > 0 ? s : Werte.SEKTOREN)
            else stelleSektorEin(s > 0 ? s : Werte.SEKTOREN)
        }
        else stelleStudioEin()
        scene.setBackgroundColor(FELD)
    }

    // ----------------------------------------------------------- Der Calliope Hacker auf den Karten
    // Die Figur der Vorlage (Ablauf.HACKER, 64 x 40 Pixel, Studiopalette) passt nicht zwischen die Textzeilen der
    // Karten (136 x 76 Pixel). Deshalb steht hier eine halb so große Figur (32 x 20 Pixel), von Hand aus der großen
    // abgeleitet: von hinten mit Kapuze am Schreibtisch, hellblaues Licht am Rand, Monitor mit Code, Calliope mini,
    // GameKit, türkiser Stuhl und türkise Turnschuhe, schlafende Katze, Rucksack, Rollcontainer. HACKER_JUBELT hebt
    // beide Arme (Schlusskarte).
    //
    // Die Nummern im Bild sind Farbrollen der Kartenpalette (stelleKarteEin): feste Rollen WEISS 1, GELB 4, GEFAHR 7
    // (rot), MATT 8 (hellgrau), RAHMEN 9 (grau, auch das dunkle Holz und der türkise Schatten), TINTE 15 (Kapuzenpulli,
    // Monitor) und dazu drei Plätze, die eine Karte sonst nie zeigt: PAKET_INNEN 5 = Holz (Tisch, Hand), PAKET_RAND 6 =
    // Hellblau (Licht am Rand, Code, Platine des Calliope mini), SPEZIAL 14 = Türkis.
    //
    // Hintergrund ist eine Fläche in AKZENT_DUNKEL (das Zimmer im Licht des Sektors), gezeichnet von
    // zeichneHackerKarte. Auf LINIEN hob sich der schwarze Pulli zu wenig ab, die Figur sah nicht wie ein Mensch aus.
    export const HACKER_B = 32, HACKER_H = 20
    const HACKER_SITZT = img`
        . . . . . . . . f f f 6 . . . 9 9 9 9 9 9 9 9 9 9 9 9 . . . . .
        . . . . . . f f f f f 6 . . . f f f f f f f f f f f f . . . . .
        . . . . . f f f f f f f 6 . . f f 6 6 6 6 f f f f f f . . . . .
        . . . . . f f f f f f f 6 . . f f f 4 4 4 4 4 f f f f . . . . .
        . . . . . f f f f f f f 6 . . f f f e e e f f f f f f . 4 . 4 .
        . . . . . f f f f f f f 6 . . f f 7 7 7 7 f f f f f f 4 6 6 6 4
        . . . . f f f f f f f f f 6 . f f 6 6 6 6 6 6 f f f f 6 6 7 6 6
        . . e e e e f f f f f f f f 6 f f f f f f f f f f f f 4 6 6 6 4
        . . e e e e 9 f f f f f f f f 6 . . . . 9 9 . . . . . . 4 . 4 .
        . . 9 e e e 9 f f f f f f f f f 5 f 9 9 9 9 9 9 9 9 9 9 9 9 9 9
        . . 9 e e e 9 f f f f f f f 5 5 5 5 5 5 5 5 5 f f f f f f f 5 5
        . . 9 9 e e 9 f f f f f f f 5 5 5 5 5 5 5 5 5 f 1 f 8 f 7 7 5 5
        . . . 9 e 9 f f f f f f f f f 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9
        . . . e e e e e e e e f f f f f . . . . . . 9 . . . . 9 8 8 8 8
        . . . . . . . . f . f f f f f f 9 . . 9 e 9 . . . . . 9 9 9 9 9
        . f . f . . . . f . e e e f f f . . 9 e e e 9 . . . . 9 8 8 8 8
        . 1 1 1 1 . . . f . 1 1 1 f f f . . 9 e e e 9 . . . . 9 9 9 9 9
        1 1 f 1 1 1 . f f f f f f e e e e e . 9 e e 9 . . . . 9 8 8 8 8
        9 e e e e 9 . 9 . . . 9 . 1 1 1 1 1 . 9 9 9 . . . . . 9 9 9 9 9
        . 9 9 9 9 . . . . . . . . . . . . . . . . . . . . . . 9 8 8 8 8
    `
    const HACKER_JUBELT = img`
        . . 5 5 . . . . f f f 6 . 5 5 9 9 9 9 9 9 9 9 9 9 9 9 . . . . .
        . . f 6 . . f f f f f 6 . f 6 f f f f f f f f f f f f . . . . .
        . . . f 6 . f f f f f f 6 f 6 f f 6 6 6 6 f f f f f f . . . . .
        . . . . f f f f f f f f 6 f 6 f f f 4 4 4 4 4 f f f f . . . . .
        . . . . . f f f f f f f f 6 . f f f e e e f f f f f f . 4 . 4 .
        . . . . . f f f f f f f f 6 . f f 7 7 7 7 f f f f f f 4 6 6 6 4
        . . . . f f f f f f f f f 6 . f f 6 6 6 6 6 6 f f f f 6 6 7 6 6
        . . e e e e f f f f f f f f 6 . f f f f f f f f f f f 4 6 6 6 4
        . . e e e e 9 f f f f f f f 6 . . . . . 9 9 . . . . . . 4 . 4 .
        . . 9 e e e 9 f f f f f f f f 6 . . 9 9 9 9 9 9 9 9 9 9 9 9 9 9
        . . 9 e e e 9 f f f f f f f 5 5 5 5 5 5 5 5 5 f f f f f f f 5 5
        . . 9 9 e e 9 f f f f f f f 5 5 5 5 5 5 5 5 5 f 1 f 8 f 7 7 5 5
        . . . 9 e 9 f f f f f f f f f 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9
        . . . e e e e e e e e f f f f f . . . . . . 9 . . . . 9 8 8 8 8
        . . . . . . . . f . f f f f f f 9 . . 9 e 9 . . . . . 9 9 9 9 9
        . f . f . . . . f . e e e f f f . . 9 e e e 9 . . . . 9 8 8 8 8
        . 1 1 1 1 . . . f . 1 1 1 f f f . . 9 e e e 9 . . . . 9 9 9 9 9
        1 1 f 1 1 1 . f f f f f f e e e e e . 9 e e 9 . . . . 9 8 8 8 8
        9 e e e e 9 . 9 . . . 9 . 1 1 1 1 1 . 9 9 9 . . . . . 9 9 9 9 9
        . 9 9 9 9 . . . . . . . . . . . . . . . . . . . . . . 9 8 8 8 8
    `
    // die drei Farben der Kartenplätze aus der Studiopalette der Vorlage: Holz, Hellblau, Türkis
    const KARTEN_FARBEN = hex`c58a4c7fd4ff2ee6d6`
    let kartenPuffer: Buffer = null

    // Kartenpalette = Palette des Sektors, nur PAKET_INNEN 5, PAKET_RAND 6 und SPEZIAL 14 bekommen die Farben der
    // Figur. Das gilt nur, solange eine Karte das Feld abdeckt (Sektor sicher, Schluss, Kernbruch ab
    // Werte.KERNBRUCH_FIGUR_MS): Dann gibt es keine Pakete, und Leiste, Konsole, Ringe und Texte nutzen diese
    // drei Rollen nie.
    //
    // Ein Puffer mit 48 Bytes, gefüllt beim Umschalten, nie in jedem Bild. Mit PALETTEN_TAUSCH = false bleibt S1, die
    // Figur erscheint in den Farben von S1 (zu erkennen, aber falsche Farben).
    export function stelleKarteEin(sektor: number): void {
        if (!kartenPuffer) kartenPuffer = control.createBuffer(48)
        const b = sektor == 2 ? PAL_S2 : sektor == 3 ? PAL_S3
            : sektor == 4 ? PAL_S4 : sektor == 5 ? PAL_S5 : PAL_S1
        for (let i = 0; i < 48; i++) kartenPuffer[i] = b[i]
        for (let k = 0; k < 3; k++) {
            const stelle = 3 * (k == 0 ? PAKET_INNEN : k == 1 ? PAKET_RAND : SPEZIAL)
            kartenPuffer[stelle] = KARTEN_FARBEN[3 * k]; kartenPuffer[stelle + 1] = KARTEN_FARBEN[3 * k + 1]
            kartenPuffer[stelle + 2] = KARTEN_FARBEN[3 * k + 2]
        }
        setzePalette(kartenPuffer)
    }

    // Der Calliope Hacker am Schreibtisch auf einer Karte, links oben bei (x, y), 32 x 20 Pixel mit der Fläche in
    // AKZENT_DUNKEL. jubelt: Arme hoch (Schlusskarte).
    //
    // alarm: Der Code auf dem Monitor wird rot (Kernbruch, steht still). uhrMs: Der 2 Pixel breite Cursor hinter der
    // türkisen Codezeile wechselt einmal pro Sekunde (Werte.HACKER_CURSOR_MS, nicht schneller), im Alarm nie.
    export function zeichneHackerKarte(x: number, y: number,
        jubelt: boolean, alarm: boolean, uhrMs: number): void {
        const s = screen
        s.fillRect(x, y, HACKER_B, HACKER_H, AKZENT_DUNKEL)
        s.drawTransparentImage(jubelt ? HACKER_JUBELT : HACKER_SITZT, x, y)
        if (alarm) {
            s.fillRect(x + 17, y + 2, 4, 1, GEFAHR); s.fillRect(x + 18, y + 3, 5, 1, GEFAHR)
            s.fillRect(x + 18, y + 4, 3, 1, GEFAHR)
            s.fillRect(x + 17, y + 6, 6, 1, GEFAHR)
        } else if (Math.idiv(uhrMs, Werte.HACKER_CURSOR_MS) % 2 == 0) s.fillRect(x + 22, y + 4, 2, 1, WEISS)
    }

    // ---------------------------------------------------------------- Pakete und Steine der Firewall
    // Text eines Pakets oder Steins, mittig um cx (font8, 6 Pixel pro Zeichen, nie mehr als drei Zeichen): Normal,
    // Sonde, Splitter und 8-Bit-Zahlen weiß; Hex-Buchstabe gelb; Spiegel "~7"; Xor "7^5" mit gelbem "^"; Doppelt "9|3"
    // (die gültige Zahl weiß, Strich und zweite Zahl matt; nach dem ersten Treffer nur noch die zweite Zahl in Weiß).
    function beschrifte(cx: number, y: number, art: number,
        wert: number, wert2: number, treffer: number): void {
        const s = screen, f = image.font8
        if (art == Paket.Hex) { s.print(hexZiffer(wert), cx - 3, y, GELB, f); return }
        if (art == Paket.Spiegel) {
            const a = zahlText(wert), x = cx - 3 * (a.length + 1)
            s.print("~", x, y, WEISS, f)
            s.print(a, x + 6, y, WEISS, f)
            return
        }
        if (art == Paket.Xor || (art == Paket.Doppelt && treffer == 0)) {
            const a = zahlText(wert), b = zahlText(wert2),
                x = cx - 3 * (a.length + b.length + 1), xb = x + 6 * a.length
            const istXor = art == Paket.Xor
            s.print(a, x, y, WEISS, f)
            s.print(istXor ? "^" : "|", xb, y, istXor ? GELB : MATT, f)
            s.print(b, xb + 6, y, istXor ? WEISS : MATT, f)
            return
        }
        const a = zahlText(art == Paket.Doppelt ? wert2 : wert)
        s.print(a, cx - 3 * a.length, y, WEISS, f)
    }

    // Paket 22 x 12 Pixel bei (x, y). warnt = in der Warnzone und gerade in der hellen Hälfte des Blinkens; wer
    // zeichnet, lässt es so alle 250 ms wechseln. zeitlupe = die Zeitlupe läuft (gelber Rand).
    //
    // Ein Splitter hat einen gelben Rand mit zwei Kerben je Seite (eine Form, nicht nur eine Farbe). Ein Sonderpaket
    // ist hell (BIT_AN) und zeigt links sein Symbol und rechts daneben seine Zahl, beides in Schwarz.
    export function zeichnePaket(x: number, y: number, art: number, wert: number, wert2: number, treffer: number,
        warnt: boolean, zeitlupe: boolean): void {
        const s = screen
        const istSonder = art >= Paket.Emp && art <= Paket.Autobit
        const innen = art == Paket.Spiegel || art == Paket.Xor
            ? SPEZIAL : istSonder ? BIT_AN : PAKET_INNEN
        const istSplitter = art == Paket.Splitter
        s.fillRect(x, y, Werte.PAKET_B, Werte.PAKET_H, innen)
        s.drawRect(x, y, Werte.PAKET_B, Werte.PAKET_H,
            warnt ? GEFAHR : zeitlupe || istSplitter ? GELB : PAKET_RAND)
        if (istSplitter) {
            const r = x + Werte.PAKET_B - 1, b = y + Werte.PAKET_H - 1
            s.setPixel(x + 7, y, innen); s.setPixel(x + 14, y, innen)
            s.setPixel(x + 7, b, innen); s.setPixel(x + 14, b, innen)
            s.setPixel(x, y + 4, innen); s.setPixel(x, y + 7, innen)
            s.setPixel(r, y + 4, innen); s.setPixel(r, y + 7, innen)
        }
        if (istSonder) {
            s.drawTransparentImage(
                art == Paket.Emp ? BILD_EMP : art == Paket.Zeitlupe ? BILD_UHR : BILD_SCHLOSS, x + 2, y + 3)
            s.print(zahlText(wert), x + 9, y + 2, TINTE, image.font8)
            return
        }
        beschrifte(x + 11, y + 2, art, wert, wert2, treffer)
    }

    // Stein der Firewall, 24 x 12 Pixel: innen AKZENT_DUNKEL, Rand AKZENT; der aktive Stein blinkt gelb (blinkt =
    // gerade in der hellen Hälfte des Blinkens). Die Zahl folgt den Regeln der Pakete. art Paket.Keins = Umriss ohne
    // Zahl (Intro, Szene 6).
    export function zeichneStein(x: number, y: number, art: number, wert: number, wert2: number,
        aktiv: boolean, blinkt: boolean): void {
        screen.fillRect(x, y, Werte.STEIN_B, Werte.STEIN_H, AKZENT_DUNKEL)
        screen.drawRect(x, y, Werte.STEIN_B, Werte.STEIN_H, aktiv && blinkt ? GELB : AKZENT)
        if (art != Paket.Keins) beschrifte(x + 12, y + 2, art, wert, wert2, 0)
    }

    // Flammenkante über der Firewall: 1 Pixel GEFAHR-Linie bei y, alle 6 Pixel eine 2 Pixel hohe Zacke nach oben (mit
    // SPARMODUS ab 2 nur die Linie)
    export function zeichneFlammenkante(x0: number, w: number, y: number): void {
        screen.fillRect(x0, y, w, 1, GEFAHR)
        if (Werte.SPARMODUS >= 2) return
        for (let x = x0 + 2; x < x0 + w; x += Werte.FLAMMEN_ABSTAND) {
            screen.fillRect(x, y - Werte.FLAMMEN_ZACKE, 1, Werte.FLAMMEN_ZACKE, GEFAHR)
        }
    }

    // ---------------------------------------------------------------- Kern, Kernlinie, Zellen, Statusfeld
    // pulsP = Promille 0 bis 1000 des Pulses, der 1000 ms dauert. Die Scheibe in der Mitte wird mit Animation.dreieck
    // abwechselnd größer und kleiner.

    // Kern: drei Ringe mit Radius 10, 7 und 4; die äußeren gehen zuerst aus (RAHMEN). gefahr = Kerntreffer, dann sind
    // die Ringe kurz rot. Die Scheibe ist AKZENT, ohne Ringe rot.
    export function zeichneKern(cx: number, cy: number, ringe: number, pulsP: number, gefahr: boolean): void {
        for (let k = 0; k < Werte.KERN_MAX; k++)
            screen.drawCircle(cx, cy, Werte.KERN_RADIEN[k],
                gefahr ? GEFAHR : k >= Werte.KERN_MAX - ringe ? KERN_LEUCHTEN : RAHMEN)
        screen.fillCircle(cx, cy, Animation.dreieck(pulsP, 1000) >= 500 ? 3 : 2, ringe > 0 ? AKZENT : GEFAHR)
    }

    // Kernlinie: 2 Pixel AKZENT bei y und y + 1. Puls: Am Anfang jedes Pulses laufen zwei kurze Stücke in KERN_LEUCHTEN
    // vom Port (x 80) zu den Rändern. Gesperrter Port: GEFAHR gestrichelt, 4 Pixel an, 2 aus.
    export function zeichneKernlinie(y: number, portZu: boolean, pulsP: number): void {
        const s = screen
        if (portZu) {
            s.fillRect(0, y, 160, 2, TINTE)
            for (let x = 0; x < 160; x += Werte.SPERRE_STRICH + Werte.SPERRE_LUECKE) {
                s.fillRect(x, y, Werte.SPERRE_STRICH, 2, GEFAHR)
            }
            return
        }
        s.fillRect(0, y, 160, 2, AKZENT)
        const laufAnteil = Math.idiv(Werte.KERN_PULS_LAUF_MS * 1000, Werte.KERN_PULS_MS) // 300 Promille
        if (pulsP >= laufAnteil) return
        const d = Math.idiv(Werte.PORT_X * pulsP, laufAnteil)
        s.fillRect(Werte.PORT_X + d, y, Werte.KERN_PULS_STUECK, 2, KERN_LEUCHTEN)
        s.fillRect(Werte.PORT_X - d - Werte.KERN_PULS_STUECK, y, Werte.KERN_PULS_STUECK, 2, KERN_LEUCHTEN)
    }

    // Bit-Zellen. y = Oberkante der Konsole (94; im Tutorial 86; Intro, Szene 5: 60). Die Zellen stehen bei y + 1, die
    // Pfeile bei y + 15.
    //
    // Mit 4 Bit: Zelle k (0 = Bit 8) bei x 38 + 20 * k, 16 x 12 Pixel, Ziffer bei x + 5. Mit 8 Bit: x 36 + 13 * k (die
    // rechte Hälfte noch 4 Pixel weiter), 12 x 12 Pixel, Ziffer bei x + 3. Das obere Nibble ist gelb (gesetzt: gelbe
    // Zelle, schwarze Ziffer), eine AKZENT-Klammer steht über dem aktiven Nibble, die Pfeile des anderen
    // Nibbles sind matt.
    //
    // Autobit: ein Schloss auf der Zelle 8 (4 Bit, bei x + 10) oder statt der Ziffern des oberen Nibbles (8 Bit, weil
    // in der schmalen Zelle neben der Ziffer kein Platz ist). sperreWackeln (+1 oder -1) verschiebt die Zellen,
    // nicht die Pfeile.
    export function zeichneZellen(muster: number, achtBit: boolean, nibble: number, autobit: boolean,
        sperreWackeln: number, y: number): void {
        const s = screen, n = achtBit ? 8 : 4, cy = y + 1
        const w = achtBit ? Werte.ZELLE8_B : Werte.ZELLE4_B
        for (let k = 0; k < n; k++) {
            const bit = n - 1 - k, gesetzt = ((muster >> bit) & 1) != 0, oben = achtBit && k < 4
            const x = achtBit ? Werte.ZELLE8_X0 + Werte.ZELLE8_DX * k + (k >= 4 ? Werte.ZELLE8_LUECKE : 0)
                : Werte.ZELLE4_X0 + Werte.ZELLE4_DX * k
            const xs = x + sperreWackeln
            s.fillRect(xs, cy, w, Werte.ZELLE_H, gesetzt ? (oben ? GELB : BIT_AN) : TINTE)
            s.drawRect(xs, cy, w, Werte.ZELLE_H, gesetzt ? WEISS : RAHMEN)
            const fest = autobit && (achtBit ? oben : k == 0)
            if (fest && achtBit) {
                s.drawTransparentImage(gesetzt ? BILD_SCHLOSS : BILD_SCHLOSS_GELB, xs + 4, cy + 4)
            } else {
                s.print(zahlText(1 << (bit & 3)),
                    xs + (achtBit ? Werte.ZELLE8_ZIFFER_DX : Werte.ZELLE4_ZIFFER_DX),
                    cy + Werte.ZELLE_ZIFFER_DY, gesetzt ? TINTE : oben ? GELB : MATT, image.font8)
                if (fest) s.drawTransparentImage(gesetzt ? BILD_SCHLOSS : BILD_SCHLOSS_GELB, xs + 10, cy + 1)
            }
            const matt = achtBit && (oben ? nibble == 0 : nibble == 1)
            s.drawTransparentImage(pfeil(k & 3, matt),
                x + (achtBit ? Werte.PFEIL8_DX : Werte.PFEIL4_DX), y + 15)
        }
        if (achtBit) {
            s.fillRect(nibble == 1 ? Werte.ZELLE8_X0
                : Werte.ZELLE8_X0 + 4 * Werte.ZELLE8_DX + Werte.ZELLE8_LUECKE, y,
                3 * Werte.ZELLE8_DX + Werte.ZELLE8_B, 1, AKZENT)
        }
    }

    // Statusfeld (146, 96) bis (157, 118): Uhr der Zeitlupe bei (149, 97) mit Balken (146, 104, 12 x 2); Schloss von
    // Autobit bei (149, 110) mit Balken (146, 117, 12 x 2). Die Balken sind gelb auf RAHMEN, ihre Breite
    // zeigt die Restzeit.
    export function zeichneStatus(x: number, y: number, zeitlupeMs: number, autobitMs: number): void {
        if (zeitlupeMs > 0) zeichneStatusBalken(BILD_UHR_GELB, x, y, zeitlupeMs, Werte.ZEITLUPE_MS)
        if (autobitMs > 0) zeichneStatusBalken(BILD_SCHLOSS_GELB, x, y + 13, autobitMs, Werte.AUTOBIT_MS)
    }
    function zeichneStatusBalken(bild: Image, x: number, y: number, ms: number, voll: number): void {
        screen.drawTransparentImage(bild, x + 3, y + 1)
        screen.fillRect(x, y + 8, 12, 2, RAHMEN)
        screen.fillRect(x, y + 8, Math.idiv(12 * Math.min(ms, voll) + voll - 1, voll), 2, GELB)
    }

    // Strahl: vom Port (80, 91) zur Mitte des Pakets. Steht das Ziel genau über dem Port, ist es eine gerade
    // Säule, 2 Pixel breit; sonst eine schräge Linie, 1 Pixel WEISS und daneben 1 Pixel KERN_LEUCHTEN.
    // zeichneStrahlVon: dasselbe von einem beliebigen Start (Intro).
    export function zeichneStrahl(x1: number, y1: number): void {
        zeichneStrahlVon(Werte.PORT_X, Werte.PORT_Y, x1, y1)
    }
    export function zeichneStrahlVon(x0: number, y0: number, x1: number, y1: number): void {
        if (x1 >= x0 - 1 && x1 <= x0) { screen.fillRect(x0 - 1, y1, 2, y0 - y1 + 1, WEISS); return }
        screen.drawLine(x0, y0, x1, y1, WEISS)
        screen.drawLine(x0 + 1, y0, x1 + 1, y1, KERN_LEUCHTEN)
    }

    // ---------------------------------------------------------------- Datenregen und Sechseck-Kern
    // Datenregen: spalten Spalten (x = 6 + k * (156 / spalten); 12 Spalten stehen also bei x 6 + 13 * k), jede mit
    // einem Schwanz aus fünf Zeichen "0" oder "1" (font8), die mit tempo Pixeln pro Sekunde fallen. Das unterste
    // Zeichen hat die Farbe kopf, die anderen die Farbe schwanz.
    //
    // startwert verschiebt den Anfang jeder Spalte; die Zeichen wechseln alle 300 ms; gezeichnet wird nur zwischen y0
    // und y1 (nur ganze Zeichen). ausruf größer als 0: Jede ausruf-te Spalte hat ein "!" als unterstes Zeichen (Alarm
    // im Intro, Szene 3).
    export function zeichneRegen(spalten: number, tempo: number,
        t: number, kopf: number, schwanz: number, startwert: number,
        y0: number = 0, y1: number = 120, ausruf: number = 0): void {
        const s = screen, dx = Math.idiv(156, spalten), spanne = y1 - y0 + 8 * Werte.REGEN_SCHWANZ
        const ch = Math.idiv(t, Werte.REGEN_ZEICHEN_MS)
        for (let i = 0; i < spalten; i++) {
            const h = ((i + 1) * 97 + startwert * 31) & 255    // Zahl, die für jede Spalte anders ist
            const v = tempo + Math.idiv(tempo * (h & 7), 28)   // bis zu 25 % schneller, je nach Spalte
            const yh = y0 + (Math.idiv(t * v, 1000) + h * 3) % spanne
            const x = Werte.REGEN_X0 + dx * i
            for (let k = 0; k < Werte.REGEN_SCHWANZ; k++) {
                const y = yh - 8 * k
                if (y < y0 || y > y1 - 8) continue
                const c = k == 0 && ausruf > 0 && i % ausruf == 0 ? "!"
                    : ((h + ch * 3 + k * 5 + (ch >> 1) * k) & 2) ? "1" : "0"
                s.print(c, x, y, k == 0 ? kopf : schwanz, image.font8)
            }
        }
    }

    // Sechseck-Kern im Intro: Sechseck mit der Spitze nach oben, Radius r (6 Linien, AKZENT), Ringe 10, 7 und 4
    // (kleiner, wenn r kleiner als 12 ist) wie beim Kern im Spiel (heil KERN_LEUCHTEN, verloren RAHMEN, alle GEFAHR bei
    // einem Treffer). Die Scheibe ist AKZENT, Radius 2 bis 4 (pulsP).
    export function zeichneSechseckKern(cx: number, cy: number, r: number, ringe: number, pulsP: number,
        gefahr: boolean = false): void {
        const s = screen, h = Math.idiv(r * 866, 1000), q = r >> 1, c = gefahr ? GEFAHR : AKZENT
        s.drawLine(cx, cy - r, cx + h, cy - q, c); s.drawLine(cx + h, cy - q, cx + h, cy + q, c)
        s.drawLine(cx + h, cy + q, cx, cy + r, c); s.drawLine(cx, cy + r, cx - h, cy + q, c)
        s.drawLine(cx - h, cy + q, cx - h, cy - q, c); s.drawLine(cx - h, cy - q, cx, cy - r, c)
        const r0 = Math.min(r - 2, 10)
        for (let k = 0; k < Werte.KERN_MAX; k++)
            s.drawCircle(cx, cy, r0 - 3 * k,
                gefahr ? GEFAHR : k >= Werte.KERN_MAX - ringe ? KERN_LEUCHTEN : RAHMEN)
        s.fillCircle(cx, cy, 2 + Math.idiv(Animation.dreieck(pulsP, 1000) * 2, 1000), ringe > 0 ? AKZENT : GEFAHR)
    }
}
