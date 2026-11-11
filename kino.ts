// Szenen des Intros und Hintergrund des Titels.
//
// Den Rahmen macht die Vorlage: Zeitachse nach der Uhr, schwarze Balken, Überspringen mit A oder B, Fortschrittsbalken,
// getippte Untertitel, danach ihre Studiokarte mit der Figur des Calliope Hackers (6 s) und der Titel. Nichts davon
// wird hier noch einmal gebaut.
//
// Sechs Szenen, zusammen 58 000 ms (Schnitte bei 8, 18, 28, 40 und 51 s):
//   1 Terminal (getippte Zeilen, Alarm des Scanners, Lauflicht), 8 s
//   2 das Zimmer des Calliope Hackers (Studiopalette, die Figur mit Ablauf.zeichneHacker, Alarm auf dem Monitor,
//     Kreisblende in den Monitor), 10 s
//   3 in den Bildschirm hinein (Datenregen, Sechseck-Kern, zwei Pulse der Palette ALARM), 10 s
//   4 Pakete fallen auf den Kern (zwei Kerntreffer), 12 s
//   5 vier Bits (die Konsole fährt hoch, sechs Strahlen auf das unterste passende Paket, Kombo, Lauflicht, EMP), 11 s
//   6 fünf Sektoren (Datenautobahn, Firewall), schwarz mit Cursor, 7 s
// Bildfläche y 12 bis 85 (ab y 86 zwei Zeilen Untertitel); Kernlinie y 84 bis 85, in Szene 5 die Konsole y 60 bis 85.
//
// Die Palette wechselt nur an einer Marke (wechslePalette, nie in jedem Bild): in Szene 1 Intro, in Szene 2 Studio,
// danach wieder Intro mit den zwei kurzen ALARM-Pulsen bei 21,0 und 22,5 s.
//
// Alles wird mit Befehlen gezeichnet; Bilder gibt es nur in grafik.ts und in der Vorlage (die Figur). Die Tabellen der
// Pakete und Strahlen der Szenen 4 und 5 stehen als hex hier.

namespace Kino {
    // Beginn der Szenen in der Zeit des Intros (ms): 0, 8000, 18000, 28000,
    // 40000, 51000 (Werte.INTRO_SZENEN_MS = 58000)
    const T4 = 28000, T5 = 40000

    export const introSzenen: Ablauf.Szene[] = [
        { ms: 8000, zeichnen: szene1, zeile: "I1A", zeileMs: 1500, zeile2: "I1B", zeile2Ms: 4500 },
        { ms: 10000, zeichnen: szene2, zeile: "I2A", zeileMs: 1500, zeile2: "I2B", zeile2Ms: 5500 },
        { ms: 10000, zeichnen: szene3, zeile: "I3A", zeileMs: 800, zeile2: "I3B", zeile2Ms: 3200 },
        { ms: 12000, zeichnen: szene4, zeile: "I4A", zeileMs: 1000, zeile2: "I4B", zeile2Ms: 7000 },
        { ms: 11000, zeichnen: szene5, zeile: "I5A", zeileMs: 500, zeile2: "I5B", zeile2Ms: 5000 },
        { ms: 7000, zeichnen: szene6, zeile: "I6A", zeileMs: 800, zeile2: "I6B", zeile2Ms: 3500 },
    ]

    // ------------------------------------------------------------------ Marke für die Palette (nur bei einem Wechsel)
    let paletteNr = 0                                 // 0 INTRO, 1 Studiopalette (Zimmer), 2 ALARM
    function wechslePalette(k: number): void {
        if (k == paletteNr) return
        paletteNr = k
        if (k == 1) Grafik.stelleZimmerEin()
        else if (k == 2) Grafik.stelleAlarmEin()
        else Grafik.stelleIntroEin()
    }

    export function introStart(): void { paletteNr = 0; Grafik.stelleIntroEin() }
    // aussehen(Studio) stellt S1 wieder ein, danach setzt die Karte ihre eigene Palette
    export function introStopp(): void { }

    function maleFlaeche(c: number): void { screen.fillRect(0, 12, 160, 96, c) }

    // eigene Schreibmaschine für die Terminalzeilen (30 ms je Zeichen, nur ASCII, nicht aus dem Katalog): liefert die
    // Zahl der gezeigten Zeichen (-1 vor dem Start). Der angefangene Text wird gemerkt, so entsteht kein neuer Text in
    // jedem Bild, solange er gleich bleibt.
    let tippText = "", tippAnzahl = -1, tippTeil = ""
    function tippeZeile(s: string, x: number, y: number, startMs: number, jetzt: number, farbe: number): number {
        if (jetzt < startMs) return -1
        let n = Math.idiv(jetzt - startMs, 30) + 1
        if (n >= s.length) { screen.print(s, x, y, farbe, image.font8); return s.length }
        if (s != tippText || n != tippAnzahl) { tippText = s; tippAnzahl = n; tippTeil = s.substr(0, n) }
        screen.print(tippTeil, x, y, farbe, image.font8)
        return n
    }

    // ------------------------------------------------------------------ Szene 1: Terminal (0 bis 8 s)
    const TERMINAL_ZEILEN = ["> NETZ.VERBINDEN ... OK", "> KERN.SCANNEN",
        "> 0x00 0x00 0x00 0x00", "> 0x1F 0x4A 0x0B 0x0E"]
    const TERMINAL_MS = [600, 2000, 3600, 5000]
    const ALARM_ZEILE = "!! 0xFF 0xFF 0xFF 0xFF"

    function szene1(t: number, lokal: number): void {
        wechslePalette(0)
        maleFlaeche(Grafik.FELD)
        if (lokal >= 600) Grafik.zeichneRegen(6, 25, lokal, Grafik.LINIEN, Grafik.LINIEN, 7, 12, 86)
        let cx = 8, cy = 20
        for (let k = 0; k < 4; k++) {
            const n = tippeZeile(TERMINAL_ZEILEN[k], 8, 20 + 10 * k, TERMINAL_MS[k], lokal, Grafik.AKZENT)
            if (n < 0) break
            cy = 20 + 10 * k
            cx = 8 + 6 * n
            // Zeile fertig: der Cursor springt in die nächste Zeile
            if (n == TERMINAL_ZEILEN[k].length && (k == 3 || lokal < TERMINAL_MS[k + 1])) { cx = 8; cy += 10 }
        }
        let cursorFarbe = Grafik.AKZENT
        if (lokal >= 6000) {                                  // der Scanner schlägt an: Zeile 5 sofort ganz, Cursor rot
            screen.print(ALARM_ZEILE, 8, 60, Grafik.GEFAHR, image.font8)
            // Lauflicht mit 120 Pixeln pro Sekunde über die Zeile
            const bx = 8 + Math.idiv((lokal - 6000) * 120, 1000) % 132
            screen.fillRect(bx, 59, 12, 10, Grafik.GEFAHR)
            screen.fillRect(bx + 11, 59, 1, 10, Grafik.WEISS)
            cx = 8 + 6 * ALARM_ZEILE.length; cy = 60; cursorFarbe = Grafik.GEFAHR
        }
        if ((lokal % 500) < 250) screen.fillRect(cx, cy, 6, 8, cursorFarbe)
        if (lokal < 600) Animation.zeichneKreisblende(80, 60,
            Animation.mische(0, 100, Animation.sanftAus(Animation.fortschritt(lokal, 0, 600))), Grafik.TINTE)
    }

    // ------------------------------------------------------------------ Szene 2: das Zimmer (8 bis 18 s)
    // Die Zahlen sind Nummern der Studiopalette:
    //   15 Tinte, 12 helle Wand, 8 und 9 Holz, 1 Weiß, 7 Rot, 3 Türkis, 6 Blau, 13 Schwarz
    function szene2(t: number, lokal: number): void {
        wechslePalette(1)
        const s = screen
        const alarm = lokal >= 5000 && lokal < 6500
        const kamera = Animation.fortschritt(lokal, 0, 10000) // Kamerafahrt
        maleFlaeche(15)
        // Licht des Monitors an der Wand: eine Ellipse aus Linien um (90, 40), 34 x 18 Pixel. Die Linien kriechen
        // langsam nach unten, die Ellipse atmet um 3 Pixel, im Alarm ist sie rot.
        const atmen = Math.idiv(Animation.dreieck(lokal, 1300) * 6, 1000) - 3, kriechen = Math.idiv(lokal, 350) & 3
        for (let k = 0; k < 9; k++) {
            const dy = -17 + 4 * k + kriechen, hw = Math.idiv(34 * Animation.wurzel(324 - dy * dy), 18) + atmen
            s.fillRect(90 - hw, 40 + dy, 2 * hw, 2, alarm ? 7 : 12)
        }
        // Fenster mit Nachthimmel, Mond, Sternen und Regen (wandert +8 und -4 Pixel), Regal mit drei
        // Büchern (wandert -6 Pixel)
        const fensterX = 104 + Math.idiv(8 * kamera, 1000), fensterY = 16 - Math.idiv(4 * kamera, 1000)
        s.fillRect(fensterX, fensterY, 40, 28, 13)
        s.fillRect(fensterX + 2, fensterY + 2, 36, 24, 12)
        s.fillCircle(fensterX + 30, fensterY + 8, 4, 1)
        const funkeln = Math.idiv(lokal, 700)
        if (funkeln % 3 != 0) s.setPixel(fensterX + 7, fensterY + 6, 1)
        if (funkeln % 4 != 1) s.setPixel(fensterX + 13, fensterY + 21, 1)
        if (funkeln % 5 != 2) s.setPixel(fensterX + 27, fensterY + 19, 1)
        // Regen hinter der Scheibe, 100 Pixel pro Sekunde
        const regenWeg = Math.idiv(lokal * 100, 1000)
        for (let i = 0; i < 12; i++) {
            const y = (i * 37 + regenWeg) % 24
            if (y < 21) s.fillRect(fensterX + 3 + (i * 11) % 34, fensterY + 2 + y, 1, 3, 5)
        }
        s.fillRect(fensterX + 19, fensterY + 2, 2, 24, 13)
        s.fillRect(fensterX + 2, fensterY + 13, 36, 2, 13)
        // Serverschrank rechts vom Schreibtisch: vier Einschübe, Lämpchen blinken (im Alarm alle rot und schnell)
        s.fillRect(124, 47, 22, 33, 11)
        s.fillRect(126, 49, 18, 29, 13)
        const q = Math.idiv(lokal, alarm ? 100 : 230)
        for (let u = 0; u < 4; u++) {
            s.fillRect(127, 50 + 7 * u, 16, 1, 11)
            for (let l = 0; l < 3; l++) {
                const h = (q * 7 + u * 5 + l * 3 + ((q * (u + 2)) >> 2)) % 5
                if (h < 3) s.fillRect(137 + 2 * l, 53 + 7 * u, 1, 1, alarm ? 7 : l == 2 ? 2 : 3)
            }
        }
        const regalX = 10 - Math.idiv(6 * kamera, 1000)
        s.fillRect(regalX, 22, 40, 3, 8)
        s.fillRect(regalX + 4, 13, 4, 9, 3)
        s.fillRect(regalX + 9, 15, 3, 7, 6)
        s.fillRect(regalX + 13, 14, 4, 8, 7)
        // Boden mit Dielen, die jede Sekunde 1 Pixel breiter werden
        s.fillRect(0, 80, 160, 28, 9)
        s.fillRect(0, 80, 160, 1, 13)
        const sp = 12 + Math.idiv(lokal, 1000)
        for (let y = 80 + (sp >> 1); y < 108; y += sp) s.fillRect(0, y, 160, 1, 8)
        // der Calliope Hacker: beugt sich bei 13,0 s vor (x + 1, für 400 ms einen Pixel tiefer) und
        // bleibt am Bildschirm
        const vorX = lokal >= 5000 ? 1 : 0, vorY = lokal >= 5000 && lokal < 5400 ? 1 : 0
        Ablauf.zeichneHacker(48 + vorX, 40 + vorY)
        const monitorX = 81 + vorX, monitorY = 43 + vorY
        const rot = alarm && (lokal - 5000) % 500 < 150   // Monitor dreimal rot, 150 ms an, 350 ms aus
        if (rot) s.fillRect(monitorX, monitorY, 18, 12, 7)
        else {   // Code, der immer wieder getippt wird (30 ms je Spalte)
            const p = Math.idiv(lokal, 30) % 120
            if (p < 108) {
                const zeile = Math.idiv(p, 18), spalte = p % 18
                s.fillRect(monitorX + spalte, monitorY + 1 + 2 * zeile, 18 - spalte, 1, 15)
                s.fillRect(monitorX, monitorY + 2 + 2 * zeile, 18, 10 - 2 * zeile, 15)
            }
        }
        const periode = alarm ? 200 : 1000 // Herz-Lämpchen: 500 ms (im Alarm 100 ms) an und aus
        if (lokal % periode >= (periode >> 1)) s.fillRect(monitorX + 24, monitorY + 9, 3, 3, 6)
        if (lokal >= 5200 && lokal < 5600) s.fillRect(52 + vorX, 71 + vorY, 2, 1, 1) // das Ohr der Katze zuckt
        if (lokal >= 8000) {
            Animation.zeichneKreisblende(90, 49,
                Animation.mische(100, 6, Animation.sanftEin(Animation.fortschritt(lokal, 8000, 10000))), 15)
        }
    }

    // ------------------------------------------------------------------ Szene 3: in den Bildschirm (18 bis 28 s)
    function szene3(t: number, lokal: number): void {
        const alarm = (lokal >= 3000 && lokal < 3150) || (lokal >= 4500 && lokal < 4650)
        wechslePalette(alarm ? 2 : 0)
        maleFlaeche(Grafik.FELD)
        // Regen 60 Pixel pro Sekunde, ab 24,0 s 90 Pixel pro Sekunde ohne Sprung: die Zeit wird auf die Skala von 90
        // Pixeln pro Sekunde umgerechnet
        const d = lokal < 6000 ? Math.idiv(lokal * 60, 1000) : 360 + Math.idiv((lokal - 6000) * 90, 1000)
        const heiss = lokal >= 3000
        // ab 21,0 s rote Schwänze: SPEZIAL ist in den Paletten INTRO und ALARM dunkelrot („Dann wird alles rot.“)
        Grafik.zeichneRegen(12, 90, Math.idiv(d * 1000, 90), heiss ? Grafik.GEFAHR : Grafik.AKZENT,
            heiss ? Grafik.SPEZIAL : Grafik.LINIEN, 3, 12, 84, heiss ? 2 : 0)
        Grafik.zeichneSechseckKern(80, 72, 12, 3, lokal < 6000 ? t % 1000 : (lokal % 250) * 4)
        Grafik.zeichneKernlinie(84, false, t % 1000)
        if (lokal < 600) Animation.zeichneKreisblende(80, 60,
            Animation.mische(6, 100, Animation.sanftAus(Animation.fortschritt(lokal, 0, 600))), Grafik.TINTE)
    }

    // ------------------------------------------------------------------ Szenen 4 und 5: Pakete, vier Bits
    // INTRO_PAKETE: je Paket Art (Paket), Wert, Wert2, Spur, Start in 100 ms nach 28 000 (Beginn von Szene 4), Tempo in
    // Pixeln pro Sekunde.
    //
    // Position: y = -2 + Tempo * (t - Start) bis 40 000 ms, danach halbes Tempo (Zeitlupe im Intro, wie
    // Regeln mit tempoProzent 50).
    //
    // Linie der Kerntreffer: Oberkante y 72 in Szene 4 (Kernlinie 84), y 46 in Szene 5 (Kernlinie der Konsole 58); die
    // Warnzone beginnt bei y 50 bzw. y 24.
    export const INTRO_PAKETE = hex`
        01090002070e 01060004160e 020a00005006 010d00035606 030700055c06
        010300016206 010b00026806 050705046e06 010500017d06 020c00059106`
    // INTRO_STRAHLEN: je Strahl Zeit in 100 ms nach 40 000 (Beginn von Szene 5), Muster, Nummer des Pakets (Zeile
    // in INTRO_PAKETE), Punkte.
    //   Muster: 11 (1011) → 3 (einmal gekippt, BIT) → ~7 = 8 → 13 → 7^5 = 2 → A = 10 (einmal gekippt, BIT, x3)
    //   Punkte: +10 +25 +40 +20 +50 +90
    export const INTRO_STRAHLEN = hex`260b060a 2e030519 35080428 3c0d0314 43020732 4a0a025a`
    const N_PAKETE = 10, N_STRAHLEN = 6, EMP_MS = 50000, BITS_MS = [41500, 42300, 43100]

    function paketStartMs(k: number): number { return T4 + 100 * INTRO_PAKETE[6 * k + 4] }
    function strahlStartMs(j: number): number { return T5 + 100 * INTRO_STRAHLEN[4 * j] }
    function paketX(k: number): number { return Werte.PAKET_X0 + Werte.SPUR_B * INTRO_PAKETE[6 * k + 3] }
    function paketY(k: number, t: number): number {
        const t0 = paketStartMs(k), v = INTRO_PAKETE[6 * k + 5]
        return -2 + Math.idiv(v * Math.max(0, Math.min(t, T5) - t0), 1000)
            + Math.idiv(v * Math.max(0, t - Math.max(t0, T5)), 2000)
    }
    // Kernkontakt in Szene 4 (Oberkante y 72 = 74 Pixel nach dem Start); später als 40 s = keiner
    function kerntrefferMs(k: number): number {
        const v = INTRO_PAKETE[6 * k + 5], l = paketStartMs(k) + Math.idiv(74000 + v - 1, v)
        return l < T5 ? l : 999999
    }
    // ab dieser Zeit ist das Paket weg: Kerntreffer, Strahl oder EMP
    function paketEndeMs(k: number): number {
        let e = Math.min(kerntrefferMs(k), EMP_MS)
        for (let j = 0; j < N_STRAHLEN; j++) if (INTRO_STRAHLEN[4 * j + 2] == k) e = Math.min(e, strahlStartMs(j))
        return e
    }
    function ringeBei(t: number): number {
        let r = Werte.KERN_MAX
        for (let k = 0; k < N_PAKETE; k++) if (kerntrefferMs(k) <= t) r--
        return r
    }
    // nach einem Kerntreffer 300 ms rote Kernlinie und 300 ms Wackeln um 3 Pixel, beim EMP 150 ms Wackeln um 1 Pixel
    function seitKerntreffer(t: number): number {
        let a = 999999
        for (let k = 0; k < N_PAKETE; k++) { const l = kerntrefferMs(k); if (t >= l && t - l < a) a = t - l }
        return a
    }
    let wackelX = 0, wackelY = 0
    function wackle(t: number): void {
        wackelX = 0; wackelY = 0
        const a = seitKerntreffer(t), e = t - EMP_MS
        let weite = 0
        if (a < 300) weite = Math.idiv(3 * (300 - a) + 299, 300)
        else if (e >= 0 && e < 150) weite = 1
        if (weite == 0) return
        const w = 2 * weite + 1, q = t >> 5
        wackelX = (q * 7) % w - weite; wackelY = (q * 13 + 5) % w - weite
    }

    // Funken, die immer gleich fliegen: n Pixel ab (x, y), 40 bis 80 Pixel pro Sekunde nach außen und dazu die
    // Schwerkraft (120 px/s²); nachOben = nur nach oben
    const KOSINUS12 = hex`c8bb9664320d000d326496bb` // 100 + 100 cos(30 k Grad), k 0 bis 11; sin = cos(k + 9)
    function spruehe(t: number, t0: number, x: number, y: number, n: number, leben: number,
        c1: number, c2: number, nachOben: boolean): void {
        const dt = t - t0
        if (dt < 0 || dt >= leben) return
        for (let k = 0; k < n; k++) {
            const a = Math.idiv(k * 12, n) + (t0 & 3)
            const dx = KOSINUS12[a % 12] - 100, sp = 40 + (k * 17) % 41
            let dy = KOSINUS12[(a + 9) % 12] - 100
            if (nachOben && dy > 0) dy = -dy
            screen.setPixel(x + Math.idiv(dx * sp * dt, 100000),
                y + Math.idiv(dy * sp * dt, 100000) + Math.idiv(60 * dt * dt, 1000000), k & 1 ? c1 : c2)
        }
    }

    // dünner Datenregen, Pakete (wackeln mit), Funken der Kerntreffer, der Treffer und des EMP
    function zeichnePakete(t: number, kerntrefferY: number, warnzoneY: number): void {
        const blinkt = (t % (2 * Werte.WARN_BLINKEN_MS)) < Werte.WARN_BLINKEN_MS
        for (let k = 0; k < N_PAKETE; k++) {
            if (t < paketStartMs(k) || t >= paketEndeMs(k)) continue
            const y = paketY(k, t), r = 6 * k
            Grafik.zeichnePaket(paketX(k) + wackelX, y + wackelY,
                INTRO_PAKETE[r], INTRO_PAKETE[r + 1], INTRO_PAKETE[r + 2], 0, y >= warnzoneY && blinkt, false)
        }
    }
    function zeichneAlleFunken(t: number): void {
        for (let k = 0; k < N_PAKETE; k++) {
            const cx = paketX(k) + 11, e = paketEndeMs(k)
            if (e == kerntrefferMs(k)) {
                spruehe(t, e, cx, Werte.INTRO_KERNLINIE_Y, Werte.FUNKEN_KERNTREFFER, Werte.FUNKEN_KERNTREFFER_MS,
                    Grafik.GEFAHR, Grafik.GEFAHR, true)
            } else if (e <= EMP_MS) {
                spruehe(t, e, cx, paketY(k, e) + 6, Werte.FUNKEN_TREFFER,
                    e == EMP_MS ? 300 : Werte.FUNKEN_TREFFER_MS, Grafik.PAKET_RAND, Grafik.WEISS, false)
            }
        }
    }

    function szene4(t: number, lokal: number): void {
        wechslePalette(0)
        wackle(t)
        maleFlaeche(Grafik.FELD)
        Grafik.zeichneRegen(6, 40, t, Grafik.LINIEN, Grafik.LINIEN, 5, 12, 84)
        const getroffen = seitKerntreffer(t) < Werte.KERNTREFFER_ROT_MS
        Grafik.zeichneSechseckKern(80, 72, 12, ringeBei(t), t % 1000, getroffen)
        zeichnePakete(t, Werte.INTRO_KERNTREFFER_Y4, Werte.INTRO_WARNZONE_Y4)
        if (getroffen) screen.fillRect(0, Werte.INTRO_KERNLINIE_Y, 160, 2, Grafik.GEFAHR)
        else Grafik.zeichneKernlinie(Werte.INTRO_KERNLINIE_Y, false, t % 1000)
        zeichneAlleFunken(t)
    }

    // Muster der Konsole zur Zeit t: Bits 8, 2 und 1 gehen bei 41,5, 42,3 und 43,1 s an. Dann wird vor jedem Strahl
    // gekippt (40 ms Abstand, das letzte Mal 150 ms vor dem Strahl). Von 48,2 bis 50,0 s läuft ein Lauflicht:
    //   1000 0100 0010 0001 0010 0100 …
    function musterBei(t: number): number {
        if (t >= EMP_MS) return 0
        if (t >= 48200) { const s = Math.idiv(t - 48200, 200) % 6; return 8 >> (s < 4 ? s : 6 - s) }
        let p = 0
        if (t >= BITS_MS[0]) p |= 8
        if (t >= BITS_MS[1]) p |= 2
        if (t >= BITS_MS[2]) p |= 1
        for (let j = 1; j < N_STRAHLEN; j++) {
            const unterschied = INTRO_STRAHLEN[4 * j - 3] ^ INTRO_STRAHLEN[4 * j + 1]
            let nb = 0
            for (let b = 8; b > 0; b >>= 1) if (unterschied & b) nb++
            let n = 0
            for (let b = 8; b > 0; b >>= 1) {
                if (unterschied & b) {
                    if (t >= strahlStartMs(j) - 150 - 40 * (nb - 1 - n)) p ^= b
                    n++
                }
            }
        }
        return p
    }
    function kippAnzahl(j: number): number {
        let d = INTRO_STRAHLEN[4 * j + 1] ^ (j > 0 ? INTRO_STRAHLEN[4 * j - 3] : 0), n = 0
        while (d) { n += d & 1; d >>= 1 }
        return n
    }
    let punkteTexte: string[] = []
    let summenTexte: string[] = []
    const FAKTOR_TEXTE_INTRO = ["x1", "x2", "x3"]

    function szene5(t: number, lokal: number): void {
        wechslePalette(0)
        wackle(t)
        maleFlaeche(Grafik.FELD)
        Grafik.zeichneRegen(6, 40, t, Grafik.LINIEN, Grafik.LINIEN, 5, 12, 60)
        const oben = Animation.mische(86, Werte.INTRO_KONSOLE_Y,
            Animation.sanftAus(Animation.fortschritt(lokal, 0, 600)))
        if (oben > Werte.INTRO_KONSOLE_Y) Grafik.zeichneSechseckKern(80, 72, 12, 1, t % 1000)
        zeichnePakete(t, Werte.INTRO_KERNTREFFER_Y5, Werte.INTRO_WARNZONE_Y5)
        // Strahlen (120 ms) vom Port über der Konsole zur Mitte des Ziels
        for (let j = 0; j < N_STRAHLEN; j++) {
            const st = strahlStartMs(j), k = INTRO_STRAHLEN[4 * j + 2]
            if (t >= st && t < st + 120) Grafik.zeichneStrahlVon(80, oben - 3, paketX(k) + 11, paketY(k, st) + 6)
        }
        // EMP-Ringe um den Port, die Konsole deckt die untere Hälfte ab
        if (t >= EMP_MS && t < EMP_MS + Werte.EMP_RING_MS) {
            const g = Math.idiv(Werte.EMP_RING_WACHSEN * (t - EMP_MS), Werte.EMP_RING_MS)
            screen.drawCircle(80, oben - 2, Werte.EMP_RING_R0 + g, Grafik.WEISS)
            screen.drawCircle(80, oben - 2, Werte.EMP_RING_R0 + Werte.EMP_RING_DR + g, Grafik.KERN_LEUCHTEN)
            screen.drawCircle(80, oben - 2, Werte.EMP_RING_R0 + 2 * Werte.EMP_RING_DR + g, Grafik.AKZENT)
        }
        // Konsole (Aufteilung von 4 Bit wie im Spiel, 26 Pixel hoch: y 60 bis 85, wenn sie oben ist): Kernlinie, Kern
        // mit einem Ring, Zellen, Summe, Kombo
        screen.fillRect(0, oben, 160, 108 - oben, Grafik.TINTE)
        Grafik.zeichneKernlinie(oben - 2, false, t % 1000)
        Grafik.zeichneKern(Werte.KERN_X, oben + Werte.KERN_Y - Werte.KONSOLE_Y, 1, t % 1000, false)
        const muster = musterBei(t)
        Grafik.zeichneZellen(muster, false, 0, false, 0, oben)
        if (!summenTexte[muster]) summenTexte[muster] = "=" + muster
        screen.print(summenTexte[muster], Werte.TUT_SUMME_X, oben + 1, Grafik.WEISS, image.font8)
        let fertig = 0
        for (let j = 0; j < N_STRAHLEN; j++) if (t >= strahlStartMs(j)) fertig++
        if (fertig > 0) {
            const stufe = fertig >= 6 ? 2 : fertig >= 3 ? 1 : 0
            screen.print(FAKTOR_TEXTE_INTRO[stufe], Werte.TUT_SUMME_X, oben + 12,
                stufe > 0 ? Grafik.GELB : Grafik.MATT, image.font8)
        }
        zeichneAlleFunken(t)
        // Einblendungen: Punkte am Ziel (steigen in 400 ms um 10 Pixel, 700 ms lang), Kombo-Stufen x2 und x3
        // über der Kombo-Anzeige
        for (let j = 0; j < N_STRAHLEN; j++) {
            const a = t - strahlStartMs(j)
            if (a < 0 || a >= 700) continue
            const aufstieg = Math.idiv(10 * Math.min(a, 400), 400), k = INTRO_STRAHLEN[4 * j + 2]
            if (!punkteTexte[j]) {
                punkteTexte[j] = "+" + INTRO_STRAHLEN[4 * j + 3]
                    + (kippAnzahl(j) == 1 ? " BIT" : "")
            }
            const s = punkteTexte[j]
            const x = Math.max(Werte.EINBLENDUNG_X_MIN,
                Math.min(paketX(k) + 11 - 3 * s.length, Werte.EINBLENDUNG_X_MAX - 6 * s.length))
            Anzeige.druckeKlugMitSchatten(s, x,
                Math.max(Werte.EINBLENDUNG_Y_MIN, paketY(k, strahlStartMs(j)) - 4 - aufstieg), Grafik.WEISS)
            if (j == 2 || j == 5) {
                Anzeige.druckeKlugMitSchatten(FAKTOR_TEXTE_INTRO[j == 2 ? 1 : 2],
                    Werte.TUT_SUMME_X + 18, oben - 10 - aufstieg, Grafik.GELB)
            }
        }
    }

    // ------------------------------------------------------------------ Szene 6: fünf Sektoren (51 bis 58 s)
    const SEKTOR_TEXTE = ["S1", "S2", "S3", "S4", "S5"]

    function szene6(t: number, lokal: number): void {
        wechslePalette(0)
        maleFlaeche(Grafik.FELD)
        if (lokal >= 5000) {   // schwarz, der Cursor blinkt zweimal genau zu den zwei kurzen hohen Tönen der Musik
            if ((lokal >= 5400 && lokal < 5600) || (lokal >= 6200 && lokal < 6400)) {
                screen.print("> _", 8, 56, Grafik.AKZENT, image.font8)
            }
            return
        }
        // Umriss der Firewall ab 2,0 s: gleitet herein, dann sinkt sie 2 Pixel pro Sekunde
        if (lokal >= 2000) {
            const y = lokal < 2600
                ? Animation.mische(-2, 20, Animation.sanftAus(Animation.fortschritt(lokal, 2000, 2600)))
                : 20 + Math.idiv(2 * (lokal - 2600), 1000)
            Grafik.zeichneFlammenkante(3, 154, y - Werte.FLAMMEN_DY)
            for (let i = 0; i < 6; i++) Grafik.zeichneStein(3 + 26 * i, y, Paket.Keins, 0, 0, false, false)
        }
        // Datenautobahn: eine Linie, auf der ein Lichtpunkt mit 30 Pixeln pro Sekunde läuft (vor den Kacheln
        // gezeichnet: Er ist nur in den Lücken zu sehen und läuft nie durch die Schrift); fünf Kacheln
        // leuchten nacheinander auf
        screen.fillRect(8, 56, 144, 2, Grafik.LINIEN)
        screen.fillRect(8 + Math.idiv(30 * lokal, 1000), 56, 6, 2, Grafik.WEISS)
        for (let i = 0; i < 5; i++) {
            const x = 8 + 30 * i, leuchtet = lokal >= 500 + 1000 * i
            screen.fillRect(x, 50, 24, 14, leuchtet ? Grafik.AKZENT : Grafik.AKZENT_DUNKEL)
            screen.drawRect(x, 50, 24, 14,
                leuchtet ? (lokal < 800 + 1000 * i ? Grafik.GELB : Grafik.KERN_LEUCHTEN) : Grafik.RAHMEN)
            screen.print(SEKTOR_TEXTE[i], x + 6, 53, leuchtet ? Grafik.TINTE : Grafik.WEISS, image.font8)
        }
        Grafik.zeichneKernlinie(Werte.INTRO_KERNLINIE_Y, false, t % 1000)
    }

    // ------------------------------------------------------------------ Titel
    // Die Titelkarte beginnt (vor der Titelmelodie): ein Lauf als Titelbild für die Konsole
    export function titelBeginn(): void { Spiel.starte(Spielart.Titelbild, 0, Werte.TITEL_STARTWERT) }

    let zeilenNummer = -1, zeilenText = ""

    // Regen (12 Spalten, 30 Pixel pro Sekunde, Startwert 42), Konsole und Kern (Spiel.zeichneTitelKonsole), Kasten für
    // den Schriftzug von x 24 bis 136 und y 6 bis 42, Schriftzug bei y 8, Tinte hinter dem Menü, die Zeile mit Sektor
    // und Welle (zum Beispiel „S3 . W17“) bei y 108 (ihr Text wird gemerkt).
    export function zeichneTitel(titelZeit: number, menueSichtbar: boolean): void {
        // im SPARMODUS ab 2 halb so viele Spalten
        Grafik.zeichneRegen(
            Werte.SPARMODUS >= 2 ? Werte.TITEL_REGEN_SPALTEN >> 1 : Werte.TITEL_REGEN_SPALTEN,
            Werte.TITEL_REGEN_TEMPO, titelZeit, Grafik.AKZENT, Grafik.LINIEN,
            Werte.TITEL_STARTWERT, 0, Werte.KERNLINIE_Y)
        Spiel.zeichneTitelKonsole(titelZeit)
        Anzeige.zeichneKasten(Werte.TITELKASTEN_X0, Werte.TITELKASTEN_Y0,
            Werte.TITELKASTEN_X1, Werte.TITELKASTEN_Y1)
        Ablauf.zeichneSchriftzug(titelZeit, Werte.TITEL_SCHRIFT_Y, Grafik.WEISS, Grafik.TINTE, Grafik.GELB,
            Werte.TITELKASTEN_X0, Werte.TITELKASTEN_X1) // mittig im Kasten, höchstens 9 Zeichen je Zeile
        if (!menueSichtbar) return
        // Band y 52 bis 104 und Streifen y 105 bis 116 als EIN Rechteck in Tinte: Getrennt schien in Zeile 104 die
        // Konsole durch, und ohne die Zeilen bis y 116 sah man die unterste Pixelreihe des äußeren Kernrings
        // als grünen Strich.
        //
        // Ab y 42 (TITEL_REKORD_Y0): kein Regen hinter der Rekordzeile der Vorlage bei y 45.
        screen.fillRect(0, Werte.TITEL_REKORD_Y0, 160,
            Werte.TITELSTREIFEN_Y1 + 1 - Werte.TITEL_REKORD_Y0, Grafik.TINTE)
        const nummer = Spielstand.offenBis() * 100000 + Spielstand.besteWelle()
        if (nummer != zeilenNummer) { zeilenNummer = nummer; zeilenText = Leiste.titelZeile() }
        // rechtsbündig
        Anzeige.druckeKlug(zeilenText, Werte.TITEL_ZEILE_RECHTS - zeilenText.length * Kern.ZEICHEN_BREITE,
            Werte.TITEL_ZEILE_Y, Grafik.MATT)
    }
}
