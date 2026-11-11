// Daten der Wellen und Firewalls. Nur Daten ohne Befehle von MakeCode (außer hex) und nur ganze Zahlen; so können auch
// die Prüfprogramme der Entwickler diese Datei laden.
//
// Tabelle der Kampagne: eine hex-Folge, 16 Bytes je Welle, die Wellen 1.1 bis 5.6 der Reihe nach:
//   anzahl, Tempo (px/s), Abstand / 50 ms, wertMin, wertMax, Anteile N4 N8 H M D X S (%),
//   Sonderpaket 1 (Art, Stelle), Sonderpaket 2 (Art, Stelle).
// Art des Sonderpakets: Paket.Emp 7, Paket.Zeitlupe 8 oder Paket.Autobit 9, 0 = keins; Stelle 1 bis anzahl. Jeder
// Abstand ist ein Vielfaches von 50 ms, deshalb passt Abstand / 50 in ein Byte.
//
// Tabelle der Firewalls: 10 Bytes je Sektor:
//   k (Zahl der Steine), Schichten, tempo10 der Schicht 1, tempo10 der Schicht 2, Sonden (0 oder 1),
//   Anteile N4 N8 H M X (%).

namespace Wellen {
    export class WellenDaten {
        anzahl: number; v: number; abstand: number
        wertMin: number; wertMax: number    // Wertebereich der normalen Pakete
        anteile: number[]                   // N4, N8, H, M, D, X, S in %
        sonderpakete: number[]              // [Art, Stelle, Art, Stelle], 0 = keins
        constructor() {
            this.anzahl = 0; this.v = 0; this.abstand = 0; this.wertMin = 0; this.wertMax = 0
            this.anteile = [0, 0, 0, 0, 0, 0, 0]; this.sonderpakete = [0, 0, 0, 0]
        }
    }
    export class FirewallDaten {
        k: number; schichten: number
        tempo10: number     // Pixel pro Sekunde mal 10 (Schicht 1)
        tempo10S2: number   // Pixel pro Sekunde mal 10 für Schicht 2 (Sektor 5: 3,5)
        sonden: boolean
        artAnteile: number[] // N4, N8, H, M, X in %
        constructor() {
            this.k = 0; this.schichten = 1; this.tempo10 = 0; this.tempo10S2 = 0
            this.sonden = false; this.artAnteile = [0, 0, 0, 0, 0]
        }
    }

    const KAMPAGNE_TABELLE = hex`
        06093401076400000000000000000000 080a30010f6400000000000000000000 0a0b2c010f6400000000000000000000
        0a0c28000f6400000000000007050000 0c0d26000f6400000000000000000000 0c0e24000f6400000000000007080000
        080c28000f3c00280000000000000000 0a0d26000f3c00280000000000000000 0a0d26000f32001e1400000008060000
        0c0e24000f2d001e1900000000000000 0c0f22000f28001e1e00000007070000 0e1020000f28001e1e000000080a0000
        0a0f24000f2d000f0f19000000000000 0c1022000f28000f1419000007060000 0c1022000f23000f0f0f140000000000
        0e1120000f1e000f0f14140009070000 0e121f000f1e000a1414140008090000 10121e000f1e000a14141400070b0000
        0a0c34003f3c28000000000000000000 0c0d30007f3232000000000008060000 0c0e2e00ff282d000000000f00000000
        0e0f2c00ff1e2d000000001909080000 0e102a00ff1e2d000000001908090000 10112800ff19320000000019070b0000
        0e102800ff141e0a0a0a0a0a08070000 0e112600ff141e0a0a0a0a0a07080000 10112400ff0f1e0a0a0a0f0a09090000
        10132200ff0f1e0a0a0a0f0a070a0000 12142000ff0f1e0a0a0a0f0a080c0000 14151e00ff0f1e0a0a0a0f0a070e0907`
    const FIREWALL_TABELLE = hex`
        04011e1e006400000000 05012323013200320000 06012828012800001e1e 06011919011e46000000 06021e23010f280f0f0f`
    // Anteile im Endlos-Modus: bis Welle 20 wie Welle 5.3 (ENDLOS_A), von Welle 20 bis 40 wandern sie zum Ziel
    // (ENDLOS_B); N8 ist immer 100 minus der Rest
    const ENDLOS_A = hex`0f1e0a0a0a0f0a`
    const ENDLOS_B = hex`0032050f051405`
    // erster Auftritt jeder Paketart als Paar [Sektor, Welle], Stelle = Wert in Paket; Welle 7 = Firewall
    const ERSTER_AUFTRITT = hex`0000 0101 0201 0203 0301 0303 0403 0104 0203 0304 0107 0207`

    // Werte der Splitter: mindestens zwei Bits gesetzt; die Stelle in der Liste zieht der Zufall mit zwischen(0, 10)
    export const SPLITTER_WERTE = hex`03050607090a0b0c0d0e0f`

    const wd = new WellenDaten()
    const bd = new FirewallDaten()

    function fuelleWelle(o: number): WellenDaten {
        wd.anzahl = KAMPAGNE_TABELLE[o]; wd.v = KAMPAGNE_TABELLE[o + 1]; wd.abstand = KAMPAGNE_TABELLE[o + 2] * 50
        wd.wertMin = KAMPAGNE_TABELLE[o + 3]; wd.wertMax = KAMPAGNE_TABELLE[o + 4]
        for (let k = 0; k < 7; k++) wd.anteile[k] = KAMPAGNE_TABELLE[o + 5 + k]
        for (let k = 0; k < 4; k++) wd.sonderpakete[k] = KAMPAGNE_TABELLE[o + 12 + k]
        return wd
    }

    // sektor 1 bis 5, welle 1 bis 6; füllt immer dasselbe Objekt und gibt es zurück (legt bei keinem Aufruf
    // etwas Neues an)
    export function kampagnenWelle(sektor: number, welle: number): WellenDaten {
        const s = Math.max(1, Math.min(Werte.SEKTOREN, sektor))
        const w = Math.max(1, Math.min(Werte.WELLEN_PRO_SEKTOR, welle))
        return fuelleWelle(((s - 1) * Werte.WELLEN_PRO_SEKTOR + w - 1) * 16)
    }

    // sektor 1 bis 5
    export function kampagnenFirewall(sektor: number): FirewallDaten {
        const o = (Math.max(1, Math.min(Werte.SEKTOREN, sektor)) - 1) * 10
        bd.k = FIREWALL_TABELLE[o]; bd.schichten = FIREWALL_TABELLE[o + 1]; bd.tempo10 = FIREWALL_TABELLE[o + 2]
        bd.tempo10S2 = FIREWALL_TABELLE[o + 3]; bd.sonden = FIREWALL_TABELLE[o + 4] != 0
        for (let k = 0; k < 5; k++) bd.artAnteile[k] = FIREWALL_TABELLE[o + 5 + k]
        return bd
    }

    // Endlos-Welle w ab 1 (die Formeln stehen in werte.ts)
    export function endlosWelle(w: number): WellenDaten {
        wd.anzahl = Math.min(Werte.ENDLOS_ANZAHL_GRUND + ((w / Werte.ENDLOS_ANZAHL_TEILER) | 0),
            Werte.ANZAHL_MAX)
        wd.v = Math.min(Werte.ENDLOS_TEMPO_GRUND + ((w / Werte.ENDLOS_TEMPO_TEILER) | 0), Werte.TEMPO_MAX_8BIT)
        wd.abstand = Math.max(Werte.ENDLOS_ABSTAND_GRUND_MS - Werte.ENDLOS_ABSTAND_MINUS_MS * w,
            Werte.ABSTAND_MIN_MS)
        wd.wertMin = 0; wd.wertMax = Werte.N8_MAX
        const f = Math.min(Math.max(w - Werte.ENDLOS_MISCHUNG_START, 0),
            Werte.ENDLOS_MISCHUNG_ZIEL - Werte.ENDLOS_MISCHUNG_START)
        let summe = 0
        for (let k = 0; k < 7; k++) {
            if (k == 1) continue
            const a = ENDLOS_A[k], b = ENDLOS_B[k]
            wd.anteile[k] = a + (((b - a) * f / (Werte.ENDLOS_MISCHUNG_ZIEL - Werte.ENDLOS_MISCHUNG_START)) | 0)
            summe += wd.anteile[k]
        }
        wd.anteile[1] = 100 - summe
        const m = w % 3
        // kein EMP in Welle 1 (1 geteilt durch 3 lässt den Rest 1)
        wd.sonderpakete[0] = m == 1 ? Paket.Zeitlupe : m == 2 ? Paket.Autobit : Paket.Emp
        wd.sonderpakete[1] = wd.anzahl >> 1
        wd.sonderpakete[2] = 0; wd.sonderpakete[3] = 0
        return wd
    }

    // Endlos-Firewall j = Welle / 5. tempo10 kann 2,75 Pixel pro Sekunde (j = 1) nicht genau halten: Es
    // wird auf 28 gerundet.
    export function endlosFirewall(j: number): FirewallDaten {
        bd.k = Math.min(Werte.ENDLOS_STEINE_START + j, Werte.STEINE_MAX)
        bd.schichten = j >= 2 ? 2 : 1
        const tempo100 = j >= Werte.ENDLOS_FIREWALL_SCHNELL_J ? Werte.ENDLOS_FIREWALL_TEMPO100_SCHNELL
            : Math.min(Werte.ENDLOS_FIREWALL_TEMPO100_GRUND + Werte.ENDLOS_FIREWALL_TEMPO100_PRO * j,
                Werte.ENDLOS_FIREWALL_TEMPO100_SCHNELL)
        bd.tempo10 = ((tempo100 + 5) / 10) | 0
        bd.tempo10S2 = bd.tempo10
        bd.sonden = j >= 2
        const o = 4 * 10                                                    // Anteile wie in Sektor 5
        for (let k = 0; k < 5; k++) bd.artAnteile[k] = FIREWALL_TABELLE[o + 5 + k]
        return bd
    }

    // ab Sektor 4 oder im Endlos-Modus
    export function achtBit(modus: Spielart, sektor: number): boolean {
        return modus == Spielart.Endlos || ((modus == Spielart.Kampagne) && sektor >= 4)
    }

    export function wellenStartwert(sektor: number, welle: number): number {
        return Werte.STARTWERT_WELLE_GRUND + Werte.STARTWERT_WELLE_SEKTOR * sektor
            + Werte.STARTWERT_WELLE_WELLE * welle
    }
    export function firewallStartwert(sektor: number, schicht: number): number {
        return Werte.STARTWERT_FIREWALL_GRUND + Werte.STARTWERT_FIREWALL_SEKTOR * sektor + schicht
    }
    export function endlosStartwert(laufStartwert: number, w: number): number {
        const s = (laufStartwert ^ (Werte.STARTWERT_ENDLOS_MISCHUNG * w)) | 0
        return s == 0 ? 1 : s
    }

    // Endlos-Firewall j (bei Welle 5 * j), Schicht 1 oder 2: aus dem Startwert des Laufs abgeleitet wie
    // die Wellen, nie 0
    export function endlosFirewallStartwert(laufStartwert: number, j: number, schicht: number): number {
        const s = endlosStartwert(laufStartwert, Werte.ENDLOS_FIREWALL_ALLE * j) ^ firewallStartwert(0, schicht)
        return s == 0 ? 1 : s
    }

    // "N" → Paket.Normal … (Kürzel der Paketarten: N H M D X S E O A B), unbekannt → Paket.Keins
    export function artVonBuchstabe(ch: string): number {
        const i = "NHMDXSEOAB".indexOf(ch)
        return i < 0 ? Paket.Keins : i + 1
    }

    // [Sektor, Welle] des ersten Auftritts einer Art (für eine Prüfung der Entwickler); Welle 7 = Firewall
    export function ersterAuftritt(art: number): number[] {
        const t = art >= 0 && art <= Paket.Sonde ? art : 0
        return [ERSTER_AUFTRITT[2 * t], ERSTER_AUFTRITT[2 * t + 1]]
    }
}
