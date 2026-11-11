// Toneffekte, Musik des Intros und Titelmelodie. Der Namensraum heißt Klang, weil Ton der Vorlage gehört.
//
// Effekte: Konstanten Klang.X = effekt(hex`…`) = Ton.definiere(vorrang, welle, [hz0, hz1, ms, …]): eine Wellenform, bis
// zu vier Abschnitte, 880 bis 2794 Hz. Die Vorlage hängt das Ausklingen bis 0 an und baut die Puffer
// für jede Lautstärke.
//
// Vorrang und Wellenform stehen in den ersten zwei Bytes des hex (so braucht jeder Effekt nur ein Argument, das spart
// Platz). Nur effekt und Ton.definiere laufen hier auf oberster Ebene.
//
// Abspielen mit Ton.spiele(Klang.X), Treffer mit Klang.spieleTreffer(stufe).
//
// So klingt das Spiel: Jedes Kippen klickt (an: G6 hoch, aus: D6 tief), der Strahl zieht nach unten (D7 → D6), der
// Treffer antwortet mit zwei Tönen, die mit der Kombo-Stufe steigen. FEHLVERSUCH ist der fallende Sägezahn mitten im
// Lauf; KERN_VERLOREN, der andere fallende Sägezahn, kommt nur am Ende eines Laufs.
//
// Über jedem Effekt steht lesbar, was im hex steckt: Vorrang, Wellenform und [Hz am Anfang, Hz am Ende, ms, …].
//
// Musik des Intros: hex-Tabelle MUSIK, 11 Bytes je Note.

namespace Klang {
    // Byte 0 Vorrang, Byte 1 Wellenform, danach die Abschnitte [hz0, hz1, ms, …] als U16, niedriges Byte zuerst
    // (bis zu 4 Abschnitte)
    function effekt(b: Buffer): number {
        const schritte: number[] = []
        for (let o = 2; o < b.length; o += 2) schritte.push(b.getNumber(NumberFormat.UInt16LE, o))
        return Ton.definiere(b[0], b[1], schritte)
    }
    // Vorrang 1, RECHTECK [1568, 1568, 25]
    export const BIT_AN = effekt(hex`010f200620061900`)
    // Vorrang 1, RECHTECK [1175, 1175, 25]
    export const BIT_AUS = effekt(hex`010f970497041900`)
    // Vorrang 1, RECHTECK [1319, 988, 50]
    export const LOESCHEN = effekt(hex`010f2705dc033200`)
    // Vorrang 1, RECHTECK [1046, 1046, 20, 1568, 1568, 30]
    export const NIBBLE = effekt(hex`010f160416041400200620061e00`)
    // Vorrang 3, RECHTECK [2349, 1175, 30, 1046, 1046, 40, 1319, 1319, 50]
    export const TREFFER_1 = effekt(hex`030f2d0997041e00160416042800270527053200`)
    // Vorrang 3, RECHTECK [2349, 1175, 30, 1319, 1319, 40, 1568, 1568, 50]
    export const TREFFER_2 = effekt(hex`030f2d0997041e00270527052800200620063200`)
    // Vorrang 3, RECHTECK [2349, 1175, 30, 1568, 1568, 40, 2093, 2093, 50]
    export const TREFFER_3 = effekt(hex`030f2d0997041e002006200628002d082d083200`)
    // Vorrang 3, RECHTECK [2349, 1175, 30, 2093, 2093, 40, 2637, 2637, 50]
    export const TREFFER_4 = effekt(hex`030f2d0997041e002d082d0828004d0a4d0a3200`)
    // Vorrang 3, RECHTECK [2349, 1175, 30, 2637, 2637, 40, 2794, 2794, 50]
    export const TREFFER_5 = effekt(hex`030f2d0997041e004d0a4d0a2800ea0aea0a3200`)
    // Vorrang 3, RECHTECK [2349, 1175, 30, 2093, 2093, 40, 2637, 2637, 40, 2093, 2093, 40]
    export const BONUS = effekt(hex`030f2d0997041e002d082d0828004d0a4d0a28002d082d082800`)
    // Vorrang 4, RECHTECK [1046, 1046, 50, 1319, 1319, 50, 1568, 1568, 50, 2093, 2093, 80]
    export const KOMBO_HOCH = effekt(hex`040f1604160432002705270532002006200632002d082d085000`)
    // Vorrang 4, SAEGEZAHN [1175, 880, 150]
    export const FEHLVERSUCH = effekt(hex`0402970470039600`)
    // Vorrang 2, RECHTECK [988, 988, 30, 1046, 1046, 30, 988, 988, 30]
    export const ABGELEHNT = effekt(hex`020fdc03dc031e00160416041e00dc03dc031e00`)
    // Vorrang 2, RECHTECK [2093, 2093, 30]
    export const WARNUNG = effekt(hex`020f2d082d081e00`)
    // Vorrang 5, RAUSCHEN [1046, 880, 200, 880, 880, 100]
    export const KERNTREFFER = effekt(hex`051216047003c800700370036400`)
    // Vorrang 6, SAEGEZAHN [1319, 880, 400, 880, 880, 200]
    export const KERN_VERLOREN = effekt(hex`060227057003900170037003c800`)
    // Vorrang 3, RECHTECK [1568, 1976, 60, 1976, 1568, 60]
    export const SPLITTER = effekt(hex`030f2006b8073c00b80720063c00`)
    // Vorrang 5, RAUSCHEN [2093, 1046, 250, 1046, 1046, 100]
    export const EMP = effekt(hex`05122d081604fa00160416046400`)
    // Vorrang 4, SINUS [1568, 1046, 300]
    export const ZEITLUPE = effekt(hex`0403200616042c01`)
    // Vorrang 4, RECHTECK [1319, 1319, 40, 1760, 1760, 40, 1319, 1319, 40]
    export const AUTOBIT = effekt(hex`040f270527052800e006e0062800270527052800`)
    // Vorrang 2, RECHTECK [1319, 988, 60]
    export const SONDER_ENDE = effekt(hex`020f2705dc033c00`)
    // Vorrang 5, RECHTECK [1319, 1319, 60, 1568, 1568, 60, 2093, 2093, 120]
    export const WELLE_SAUBER = effekt(hex`050f270527053c00200620063c002d082d087800`)
    // Vorrang 5, SINUS [1568, 1568, 60, 1976, 1976, 60, 2637, 2637, 60, 2637, 2637, 120]
    export const PERFEKT = effekt(hex`0503200620063c00b807b8073c004d0a4d0a3c004d0a4d0a7800`)
    // Vorrang 3, RECHTECK [1046, 1046, 60]
    export const VORLAUF = effekt(hex`030f160416043c00`)
    // Vorrang 5, SAEGEZAHN [880, 880, 200, 988, 988, 200, 1046, 1046, 300]
    export const FIREWALL_KOMMT = effekt(hex`050270037003c800dc03dc03c800160416042c01`)
    // Vorrang 4, RECHTECK [1976, 1976, 40, 2637, 2637, 60]
    export const STEIN = effekt(hex`040fb807b80728004d0a4d0a3c00`)
    // Vorrang 5, SAEGEZAHN [1046, 1319, 150]
    export const SCHICHT = effekt(hex`0502160427059600`)
    // Vorrang 6, SINUS [1046, 1046, 80, 1319, 1319, 80, 1568, 1568, 80, 2093, 2637, 300]
    export const GEKNACKT = effekt(hex`06031604160450002705270550002006200650002d084d0a2c01`)
    // Vorrang 6, RECHTECK [1568, 1568, 90, 1976, 1976, 90, 2349, 2349, 90, 2637, 2637, 180]
    export const SEKTOR_SICHER = effekt(hex`060f200620065a00b807b8075a002d092d095a004d0a4d0ab400`)
    // Vorrang 4, SINUS [2093, 2093, 60, 2637, 2637, 120]
    export const HINWEIS = effekt(hex`04032d082d083c004d0a4d0a7800`)
    // Vorrang 6, SINUS [1046, 1046, 120, 1319, 1319, 120, 1568, 1568, 120, 2093, 2093, 400]
    export const SCHLUSS = effekt(hex`06031604160478002705270578002006200678002d082d089001`)

    // Treffer-Ton der Kombo-Stufe 1 bis 5 (er beginnt mit dem 30 ms kurzen Ton des Strahls)
    export function spieleTreffer(stufe: number): void {
        Ton.spiele(stufe <= 1 ? TREFFER_1 : stufe == 2 ? TREFFER_2
            : stufe == 3 ? TREFFER_3 : stufe == 4 ? TREFFER_4 : TREFFER_5)
    }

    // Musik des Intros: 120 Noten, Zeiten = Zeit im Intro 0 bis 58 000 ms. Je Note: U16 Zeit, U8 Wellenform, U8
    // Hüllkurve (0 gezupft, 1 gebunden), U16 Hz, U16 ms, U8 Lautstärke / 10, U16 Hz am Ende.
    //
    // Anfang der Notentabelle (ein Programm der Entwickler hat sie aus einer lesbaren Liste erzeugt)
    const MUSIK = hex`
        58020f00b807140032b807 94020f00b807140032b807 d0020f00b807140032b807 d0070f00b807140032b807 0c080f00b807140032b807 48080f00b807140032b807 100e0f00b807140032b807 4c0e0f00b807140032b807
        880e0f00b807140032b807 88130f00b807140032b807 c4130f00b807140032b807 00140f00b807140032b807 70170f01e0062c01502705 00190f01e0062c01502705 401f0301160490011e1604 34210301270590011e2705
        28230301160490011e1604 1c250301270590011e2705 10270301160490011e1604 04290301270590011e2705 f82a0301160490011e1604 ec2c0301270590011e2705 e02e0301160490011e1604 d4300301270590011e2705
        c8320f00e00696005ae006 c832120020065000462006 c2330f00270596005a2705 bc340f00e00696005ae006 b6350f00270596005a2705 b0360f00e00696005ae006 aa370f00270596005a2705 803e03012006dc05327003
        50460f0097042800329704 e0470f0097042800329704 70490f0097042800329704 004b0f0097042800329704 904c0f0097042800329704 204e0f0097042800329704 b04f0f0097042800329704 40510f0097042800329704
        0852120020067800642006 62520200e0069001467003 e457120020067800642006 3e580200e0069001467003 c05d0f009704c800329704 505f0f007003c800357003 e0600f009704c800399704 70620f007003c8003c7003
        00640f009704c8003f9704 90650f007003c800437003 20670f009704c800469704 b0680f007003c800497003 406a0f009704c8004d9704 d06b0f007003c800507003 1c700200e0062c013c1604 f8750200e0062c013c1604
        d084120070032c015a7003 d084020027059001507003 ac8a120070032c015a7003 ac8a020027059001507003 a08c0200e0062c013c1604 f88e0200e0062c013c1604 50910200e0062c013c1604 a8930200e0062c013c1604
        00960200e0062c013c1604 58980200e0062c013c1604 989e0301160490013c2006 1ca20f0016043c00501604 3ca50f0027053c00502705 5ca80f0020063c00502006 18ab03002d093c00509704 7cab0f00160428005a1604
        a4ab0f00270532005a2705 38ae03002d093c00469704 74ae0f00160428005a1604 9cae0f00270532005a2705 f4b003002d093c00469704 30b10f00270528005a2705 58b10f00200632005a2006 8ab10f00160432005a1604
        bcb10f00270532005a2705 eeb10f00200632005a2006 20b20f002d0850005a2d08 b0b303002d093c00469704 ecb30f00270528005a2705 14b40f00200632005a2006 6cb603002d093c00469704 a8b60f00270528005a2705
        d0b60f00200632005a2006 28b903002d093c00469704 64b90f00200628005a2006 8cb90f002d0832005a2d08 beb90f00160432005a1604 f0b90f00270532005a2705 22ba0f00200632005a2006 54ba0f002d0850005a2d08
        48bc0f001604a0005a1604 10bd0f002705a0005a2705 d8bd0f002006a0005a2006 a0be0f002d08a0005a2d08 68bf0f00b807a0005ab807 30c00f002006a0005a2006 f8c00f002705a0005a2705 c0c10f001604a0005a1604
        50c312002d08fa00501604 38c703011604f4013c1604 2cc903012705f401382705 2cc90f0020062800322006 20cb03012006f401332006 14cd03012d08f4012f2d08 14cd0f0020062800322006 08cf0301b807f4012bb807
        fcd003012006f401272006 fcd00f0020062800322006 f0d203012705f401222705 e4d403011604f4011e1604 e4d40f0020062800322006 ccd80f0020062800322006 50dc0300e00628001ee006 70df0300e00628001ee006
    `
    // Ende der Notentabelle
    const NOTE_BYTES = 11

    // Baut die Musik für den Ablauf (Haken introMusik): ein Ton.note je Eintrag; die Vorlage sortiert die Noten und
    // spielt sie ab
    export function introMusik(): void {
        const s = MUSIK
        for (let o = 0; o + NOTE_BYTES <= s.length; o += NOTE_BYTES)
            Ton.note(s.getNumber(NumberFormat.UInt16LE, o), s[o + 2], s[o + 3],
                s.getNumber(NumberFormat.UInt16LE, o + 4), s.getNumber(NumberFormat.UInt16LE, o + 6),
                10 * s[o + 8], s.getNumber(NumberFormat.UInt16LE, o + 9))
    }

    // Titelmelodie, ein Bit-Motiv: C6 E6 G6 C7, Pause, B6 G6 E6 (B6 heißt im Deutschen H6)
    export const TITEL_MOTIV = [Ton.C6, Ton.E6, Ton.G6, Ton.C7, 0, Ton.B6, Ton.G6, Ton.E6]
    export const TITEL_TAKT_MS = 250
}
