// Vorlage: Texte zeichnen, Kästen, große Schrift, Banner, kurze Einblendungen und die Testzeile.
// Regeln: die Schrift immer angeben (ohne Angabe nimmt print bei manchen Zeichen font12, und alles verrutscht);
// Texte aus dem Katalog in font5 nur über druckeKlug (font5 hat keine Umlaute und Akzente);
// Farben nur über die Rollen aus den Spielwerten (FARBE_GRUND Kasten, FARBE_RAHMEN Rahmen, FARBE_TEXT Text,
// FARBE_AKZENT Hervorhebung, FARBE_MATT Nebentext); Texte nicht in jedem Bild neu bauen, sondern aufheben.

namespace Anzeige {
    // Das Bild des Geräts (`screen`), auf das alles gezeichnet wird. Die Kerndateien zeichnen über diese Funktion.
    export function flaeche(): Image { return screen }

    // ---- Merkmale für Banner ----
    export const BANNER_VORRANG = 1  // kommt vor normale Banner; ist die Schlange voll, fliegt das letzte normale raus
    export const BANNER_UNTERBRECHEN = 2 // ersetzt das sichtbare Banner sofort (das kommt danach noch einmal)
    export const BANNER_WIEDERHOLEN = 4 // darf zweimal hintereinander in der Schlange stehen

    // ---- Text ----
    export function istAscii(s: string): boolean {
        for (let i = 0; i < s.length; i++) {
            const c = s.charCodeAt(i)
            if (c < 32 || c > 126) return false
        }
        return true
    }

    // font5 nur, wenn jedes Zeichen ASCII ist, sonst font8 (gleich breit, 3 Pixel höher).
    export function druckeKlug(s: string, x: number, y: number, farbe: number): void {
        screen.print(s, x, y, farbe, istAscii(s) ? image.font5 : image.font8)
    }

    export function mitteX(s: string): number { return (Kern.BILD_BREITE - s.length * Kern.ZEICHEN_BREITE) >> 1 }

    // Text in der Mitte, in font8; klein = über druckeKlug (font5, wenn nur ASCII).
    export function druckeMittig(s: string, y: number, farbe: number, klein?: boolean): void {
        const x = mitteX(s)
        if (klein) druckeKlug(s, x, y, farbe)
        else screen.print(s, x, y, farbe, image.font8)
    }

    // Text mit 1 Pixel Schatten in FARBE_GRUND (gut lesbar über einem bewegten Hintergrund).
    export function druckeMitSchatten(s: string, x: number, y: number, farbe: number): void {
        screen.print(s, x + 1, y + 1, SpielWerte.FARBE_GRUND, image.font8)
        screen.print(s, x, y, farbe, image.font8)
    }

    export function druckeKlugMitSchatten(s: string, x: number, y: number, farbe: number): void {
        druckeKlug(s, x + 1, y + 1, SpielWerte.FARBE_GRUND)
        druckeKlug(s, x, y, farbe)
    }

    // Kasten in FARBE_GRUND mit 1 Pixel Rahmen in FARBE_RAHMEN. (x1, y1) ist die Ecke unten rechts, schon außerhalb.
    export function zeichneKasten(x0: number, y0: number, x1: number, y1: number): void {
        screen.fillRect(x0, y0, x1 - x0, y1 - y0, SpielWerte.FARBE_GRUND)
        screen.drawRect(x0, y0, x1 - x0, y1 - y0, SpielWerte.FARBE_RAHMEN)
    }

    // Beschriftung links, Wert rechtsbündig (Zeilen beim Spielende).
    export function druckeZeile(beschriftung: string, wert: string, y: number, x0: number, x1: number): void {
        screen.print(beschriftung, x0, y, SpielWerte.FARBE_TEXT, image.font8)
        screen.print(wert, x1 - wert.length * Kern.ZEICHEN_BREITE, y, SpielWerte.FARBE_TEXT, image.font8)
    }

    // ---- Große Schrift: Zeichen aus 5 x 7 Punkten, A bis Z und 0 bis 9, beliebig vergrößert ----
    // Dazu die Großbuchstaben mit Akzent oder Umlaut À Á È É Ê Í Ó Ú Ç Ñ Ä Ö Ü für die Namen der Spiele in anderen
    // Sprachen: Der Buchstabe ist niedriger, damit der Akzent oder die Punkte darüber Platz haben (beim Ç steht das
    // Häkchen darunter). Jedes Zeichen ist 6 * groesse breit; andere Zeichen kommen vergrößert aus font8.
    // Zeilen der Zeichen: 7 Bytes je Zeichen, Bit 4 = linke Spalte, Reihenfolge wie GROSSE_ZEICHEN,
    // danach wie AKZENT_ZEICHEN.
    const GROSSE_ZEICHEN = "ACEHIKLNOPRSUBDFGJMQTVWXYZ0123456789"
    // Nummern der Buchstaben mit Akzent (ein Byte je Buchstabe). Als Zahlen und nicht als Text, damit ihre kleinen
    // Buchstaben aus font8 nicht mit ins Programm kommen.
    const AKZENT_ZEICHEN = hex`c0c1c8c9cacdd3dac7d1c4d6dc`
    const GROSSE_MUSTER = hex`0e11111f1111110f10101010100f1f10101e10101f1111111f1111111f04040404041f111214181412111010101010101f111915131111110e11111111110e1e11111e1010101e11111e1412110f10100e01011e1111111111110e1e11111e11111e1e11111111111e1f10101e1010100f10101711110f0101010101110e111b15151111110e11111115120d1f04040404040411111111110a041111111515150a11110a040a111111110a040404041f01020408101f0e11131519110e040c040404040e0e11010204081f1f02040201110e02060a121f02021f101e0101110e0608101e11110e1f0102040808080e11110e11110e0e11110f01020c08040e111f111102040e111f111108041f101e101f02041f101e101f040a1f101e101f02041f0404041f02040e1111110e0204111111110e0f1010100f040c0d1211191513110a000e111f11110a000e1111110e0a00111111110e`
    let grossSchrift2: image.Font = null
    let grossSchrift3: image.Font = null

    export function druckeGross(s: string, x: number, y: number, groesse: number,
        farbe: number, schatten: number): void {
        if (!s) return
        if (schatten >= 0) {
            const d = Math.max(1, groesse >> 1)
            druckeGrossZeile(s, x + d, y + d, groesse, schatten)
        }
        druckeGrossZeile(s, x, y, groesse, farbe)
    }

    // Genaue Breite ohne den Abstand am Ende: (6 * n - 1) * groesse.
    export function grossBreite(s: string, groesse: number): number {
        if (!s || s.length == 0) return 0
        return (s.length * 6 - 1) * groesse
    }

    function druckeGrossZeile(s: string, x: number, y: number, groesse: number, farbe: number): void {
        for (let i = 0; i < s.length; i++) {
            const zeichen = s.charCodeAt(i)            // kein neuer Text aus einem Zeichen pro Zeichen und Bild
            const cx = x + i * 6 * groesse
            if (zeichen == 32) continue
            let g = -1
            for (let j = 0; j < GROSSE_ZEICHEN.length && g < 0; j++)
                if (GROSSE_ZEICHEN.charCodeAt(j) == zeichen) g = j
            for (let j = 0; j < AKZENT_ZEICHEN.length && g < 0; j++)
                if (AKZENT_ZEICHEN[j] == zeichen) g = GROSSE_ZEICHEN.length + j
            if (g < 0) {
                screen.print(s.charAt(i), cx, y, farbe, grossSchrift(groesse))
                continue
            }
            for (let zeile = 0; zeile < 7; zeile++) {
                const bits = GROSSE_MUSTER[g * 7 + zeile]
                let spalte0 = -1
                for (let c = 0; c <= 5; c++) {
                    const gesetzt = c < 5 && (bits & (0x10 >> c)) != 0
                    if (gesetzt && spalte0 < 0) spalte0 = c
                    else if (!gesetzt && spalte0 >= 0) {
                        screen.fillRect(cx + spalte0 * groesse, y + zeile * groesse,
                            (c - spalte0) * groesse, groesse, farbe)
                        spalte0 = -1
                    }
                }
            }
        }
    }

    function grossSchrift(groesse: number): image.Font {
        if (groesse >= 3) {
            if (!grossSchrift3) grossSchrift3 = image.scaledFont(image.font8, 3)
            return grossSchrift3
        }
        if (!grossSchrift2) grossSchrift2 = image.scaledFont(image.font8, 2)
        return grossSchrift2
    }

    // ---- Banner-Schlange: eins ist sichtbar, insgesamt höchstens Kern.BANNER_SCHLANGE ----
    const bannerSchluessel: string[] = []
    const bannerFarben: number[] = []
    const bannerMerkmale: number[] = []
    let bannerMs = 0
    // ---- kurze Einblendung ----
    let einblendungText = ""
    let einblendungX = 0, einblendungY = 0, einblendungMs = 0

    function istVorrang(k: number): boolean {
        return (bannerMerkmale[k] & (BANNER_VORRANG | BANNER_UNTERBRECHEN)) != 0
    }

    // Stellt ein Banner (Schlüssel aus dem Katalog) in die Schlange. Derselbe Schlüssel kommt nie zweimal
    // hintereinander, außer mit BANNER_WIEDERHOLEN. BANNER_VORRANG-Banner kommen direkt hinter das sichtbare und andere
    // Vorrang-Banner; ist die Schlange voll, fliegt das letzte normale raus. BANNER_UNTERBRECHEN ersetzt das sichtbare
    // Banner sofort. false, wenn das Banner wegfiel (dann auch keinen Ton dazu spielen).
    export function zeigeBanner(schluessel: string, merkmale?: number, farbe?: number): boolean {
        const f = merkmale === undefined ? 0 : merkmale
        const c = farbe === undefined ? SpielWerte.FARBE_TEXT : farbe
        const n = bannerSchluessel.length
        if (n > 0 && bannerSchluessel[n - 1] == schluessel && !(f & BANNER_WIEDERHOLEN)) return false
        if (n > 0 && (f & BANNER_UNTERBRECHEN)) {
            if (n >= Kern.BANNER_SCHLANGE) {
                let d = n - 1                              // das letzte normale Banner fliegt raus, sonst das letzte
                while (d > 0 && istVorrang(d)) d--
                if (d == 0) d = n - 1
                bannerSchluessel.removeAt(d); bannerFarben.removeAt(d); bannerMerkmale.removeAt(d)
            }
            bannerSchluessel.insertAt(0, schluessel); bannerFarben.insertAt(0, c); bannerMerkmale.insertAt(0, f)
            bannerMs = 0
            return true
        }
        if (!(f & (BANNER_VORRANG | BANNER_UNTERBRECHEN)) || n == 0) {
            if (n >= Kern.BANNER_SCHLANGE) return false
            bannerSchluessel.push(schluessel); bannerFarben.push(c); bannerMerkmale.push(f)
            if (n == 0) bannerMs = 0
            return true
        }
        let stelle = 1
        while (stelle < n && istVorrang(stelle)) stelle++
        if (n >= Kern.BANNER_SCHLANGE) {
            if (stelle >= n) return false              // in der Schlange stehen nur Vorrang-Banner
            // der letzte Eintrag ist ein normales Banner
            bannerSchluessel.pop(); bannerFarben.pop(); bannerMerkmale.pop()
        }
        bannerSchluessel.insertAt(stelle, schluessel); bannerFarben.insertAt(stelle, c)
        bannerMerkmale.insertAt(stelle, f)
        return true
    }

    // Kurzer Text, der aufsteigt (zum Beispiel PERFEKT): Kern.EINBLENDUNG_HOEHE Pixel in Kern.EINBLENDUNG_MS.
    // Text, kein Schlüssel.
    export function blendeEin(text: string, x: number, y: number): void {
        einblendungText = text; einblendungX = x; einblendungY = y; einblendungMs = 0
    }

    // Der Ablauf ruft das in jedem Bild auf, nur nicht während der Pause.
    export function aktualisiere(dt: number): void {
        if (bannerSchluessel.length > 0) {
            bannerMs += dt
            if (bannerMs >= Kern.BANNER_MS) {
                bannerSchluessel.shift(); bannerFarben.shift(); bannerMerkmale.shift(); bannerMs = 0
            }
        }
        if (einblendungText.length > 0) {
            einblendungMs += dt
            if (einblendungMs >= Kern.EINBLENDUNG_MS) einblendungText = ""
        }
    }

    // Wirft alle Banner und Einblendungen weg (neuer Lauf, Lauf verlassen, Titel).
    export function leere(): void {
        while (bannerSchluessel.length > 0) { bannerSchluessel.pop(); bannerFarben.pop(); bannerMerkmale.pop() }
        bannerMs = 0
        einblendungText = ""
    }

    export function bannerAnzahl(): number { return bannerSchluessel.length }

    // Einblendung und aktuelles Banner; ein Spiel ruft das am Ende seiner Zeichnung im Spiel und im Tutorial auf.
    export function zeichneObenauf(): void {
        if (einblendungText.length > 0) {
            const aufstieg = Math.idiv(Kern.EINBLENDUNG_HOEHE * einblendungMs, Kern.EINBLENDUNG_MS)
            // 1 Pixel Schatten in FARBE_GRUND
            druckeKlugMitSchatten(einblendungText, einblendungX, einblendungY - aufstieg, SpielWerte.FARBE_TEXT)
        }
        if (bannerSchluessel.length > 0) zeichneBanner(Texte.text(bannerSchluessel[0]), bannerFarben[0], bannerMs)
    }

    // Banner-Kasten (FARBE_GRUND, Rahmen FARBE_RAHMEN, in der Mitte, y 44 bis 60, font8). Er öffnet sich von der
    // Mittellinie aus in Kern.BANNER_AUF_MS; der Text erscheint, wenn der Kasten offen ist.
    export function zeichneBanner(t: string, farbe: number, alterMs: number): void {
        const w = t.length * Kern.ZEICHEN_BREITE + 14
        const x0 = (Kern.BILD_BREITE - w) >> 1
        if (alterMs < Kern.BANNER_AUF_MS) {
            const h = 2 + Math.idiv(14 * alterMs, Kern.BANNER_AUF_MS)
            const y0 = 52 - (h >> 1)
            zeichneKasten(x0, y0, x0 + w, y0 + h)
            return
        }
        zeichneKasten(x0, 44, x0 + w, 60)
        druckeMittig(t, 48, farbe)
    }

    // Testzeile (nur mit Kern.DIAGNOSE): Bilder pro Sekunde, Zeit pro Bild, Zustand, Objekte, Sprites (sollten 0 sein).
    export function zeichneTestzeile(bilderProSekunde: number, dt: number, zustand: number, objekte: number): void {
        screen.fillRect(0, 113, 130, 7, SpielWerte.FARBE_GRUND)
        screen.print("F" + bilderProSekunde + " D" + dt + " M" + zustand + " O" + objekte
            + " S" + game.currentScene().allSprites.length, 1, 114, SpielWerte.FARBE_TEXT, image.font5)
    }
}
