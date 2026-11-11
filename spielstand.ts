// Felder des Spiels im Spielstand, zusätzlich zum Spielstand der Vorlage (kern-speicher.ts, Speicher).
//
// Das Spiel hat 32 Bytes nach den 56 Bytes der Vorlage (SpielWerte.STAND_GROESSE 88). Die Stellen zählen ab
// Speicher.SPIEL_ANFANG (die Konstanten AB_… sagen, ab welcher Stelle ein Feld steht); Zahlen mit mehreren Bytes stehen
// mit dem niedrigsten Byte zuerst.
//
// Die setze-Befehle ändern nur den Arbeitspuffer. Die Vorlage schreibt ihn in Ablauf.spielende, beim Verlassen über die
// Pause und nach den drei Buchstaben für die Bestenliste. Das Spiel selbst schreibt nur in
// speichereSektor (Sektor sicher).
//
// Während eines Laufs dürfen nur Felder geändert werden, die auch ein abgebrochener Lauf speichern darf: Hinweis-Bits,
// beste Welle je Sektor, beste Kombo, Zahl der Pakete, Titelpalette.
//
//  Stelle Bytes Feld
//    0  1   höchster freigeschalteter Sektor 1 bis 5 (0 in einem leeren Spielstand = 1)
//    1  1   geschaffte Sektoren: Bit k-1 für Sektor k, Bit 5 = Kampagne geschafft (Sektor 5 geschafft)
//    2  2   Hinweis-Bits 0 bis 11 (Werte.HB_*), U16
//    4  4   Rekord der Kampagne (I32)
//    8  4   Rekord im Endlos-Modus (I32)
//   12  2   beste Endlos-Welle (U16)
//   14  1   beste Kombo in alten Spielständen (U8, höchstens 255; nur für sie gelesen)
//   15  1   Farbschema (nicht gebaut; 0 = Paletten der Sektoren)
//   16  4   getroffene Pakete insgesamt (I32)
//   20  5   beste Welle je Sektor 1 bis 5 (U8: 0 keine, 1 bis 6 Wellen, 7 = Firewall erreicht)
//   25  1   Titelpalette (Sektor 1 bis 5 des letzten Laufs; 0 = 1)
//   26  2   Rekord mit dem Tagescode (nicht gebaut, U16)
//   28  2   letzter Tagescode (nicht gebaut, U16)
//   30  2   beste Kombo (U16). Die Kombo läuft über Wellen und Firewalls hinweg,
//           eine Kampagne ohne Fehler bringt etwa 480. Die Bytes waren frei und 0, darum blieb STAND_VERSION gleich.

namespace Spielstand {
    const AB_OFFEN = 0, AB_GESCHAFFT = 1, AB_HINWEISE = 2, AB_REKORD_KAMPAGNE = 4, AB_REKORD_ENDLOS = 8
    const AB_BESTE_WELLE = 12, AB_BESTE_KOMBO_U8 = 14, AB_PAKETE = 16
    const AB_SEKTOR_WELLE = 20, AB_TITEL_PALETTE = 25, AB_BESTE_KOMBO = 30
    const BIT_KAMPAGNE_GESCHAFFT = 5

    // 1 bis 5 (0 im Puffer → 1)
    export function offenBis(): number {
        return Math.max(1, Math.min(Werte.SEKTOREN, Speicher.holeU8(AB_OFFEN)))
    }
    // Bit (sektor - 1) an der Stelle AB_GESCHAFFT
    export function sektorGeschafft(sektor: number): boolean {
        return (Speicher.holeU8(AB_GESCHAFFT) & (1 << (sektor - 1))) != 0
    }
    // Bit 5 (wird zusammen mit Sektor 5 gesetzt)
    export function kampagneGeschafft(): boolean {
        return (Speicher.holeU8(AB_GESCHAFFT) & (1 << BIT_KAMPAGNE_GESCHAFFT)) != 0
    }
    // setzt das Bit für den geschafften Sektor und schaltet den nächsten frei (höchstens 5); Sektor 5 setzt auch
    // „Kampagne geschafft“; speichert noch nicht
    export function merkeGeschafft(sektor: number): void {
        if (sektor < 1 || sektor > Werte.SEKTOREN) return
        let c = Speicher.holeU8(AB_GESCHAFFT) | (1 << (sektor - 1))
        if (sektor == Werte.SEKTOREN) c |= 1 << BIT_KAMPAGNE_GESCHAFFT
        Speicher.setzeU8(AB_GESCHAFFT, c)
        const u = Math.min(Werte.SEKTOREN, sektor + 1)
        if (u > offenBis()) Speicher.setzeU8(AB_OFFEN, u)
    }

    export function hinweisGesehen(bit: number): boolean { return (Speicher.holeU16(AB_HINWEISE) & (1 << bit)) != 0 }
    // nur im Arbeitspuffer; gespeichert wird beim nächsten Speichern (Ende des Laufs, Verlassen, Sektor sicher)
    export function merkeHinweis(bit: number): void {
        Speicher.setzeU16(AB_HINWEISE, Speicher.holeU16(AB_HINWEISE) | (1 << bit))
    }

    // Einfache Befehle zum Lesen und Setzen: Wer sie aufruft, vergleicht selbst (nur dort wird ein Rekord erhöht).
    export function rekordKampagne(): number { return Speicher.holeI32(AB_REKORD_KAMPAGNE) }
    export function setzeRekordKampagne(v: number): void { Speicher.setzeI32(AB_REKORD_KAMPAGNE, v) }
    export function rekordEndlos(): number { return Speicher.holeI32(AB_REKORD_ENDLOS) }
    export function setzeRekordEndlos(v: number): void { Speicher.setzeI32(AB_REKORD_ENDLOS, v) }
    export function besteWelle(): number { return Speicher.holeU16(AB_BESTE_WELLE) }
    export function setzeBesteWelle(v: number): void { Speicher.setzeU16(AB_BESTE_WELLE, v) }
    // U16 in den Bytes 30 und 31; ein älterer Spielstand hat seinen Rekord noch im U8 an der Stelle 14
    export function besteKombo(): number {
        return Math.max(Speicher.holeU16(AB_BESTE_KOMBO), Speicher.holeU8(AB_BESTE_KOMBO_U8))
    }
    export function setzeBesteKombo(v: number): void { Speicher.setzeU16(AB_BESTE_KOMBO, Math.min(0xffff, v)) }
    export function pakete(): number { return Speicher.holeI32(AB_PAKETE) }
    export function zaehlePakete(n: number): void {
        Speicher.setzeI32(AB_PAKETE, Math.min(0x7fffffff, pakete() + n))
    }

    // 0 bis 7 (0 keine, 1 bis 6 Wellen, 7 = Firewall erreicht), sektor 1 bis 5
    export function besteWelleImSektor(sektor: number): number {
        return sektor >= 1 && sektor <= Werte.SEKTOREN ? Speicher.holeU8(AB_SEKTOR_WELLE + sektor - 1) : 0
    }
    export function setzeBesteWelleImSektor(sektor: number, w: number): void {
        if (sektor >= 1 && sektor <= Werte.SEKTOREN) {
            Speicher.setzeU8(AB_SEKTOR_WELLE + sektor - 1, Math.max(0, Math.min(Werte.BESTE_WELLE_FIREWALL, w)))
        }
    }

    // Sektor 1 bis 5, dessen Palette der Titel zeigt (0 im Puffer → 1)
    export function titelPalette(): number {
        return Math.max(1, Math.min(Werte.SEKTOREN, Speicher.holeU8(AB_TITEL_PALETTE)))
    }
    export function setzeTitelPalette(sektor: number): void {
        Speicher.setzeU8(AB_TITEL_PALETTE, Math.max(1, Math.min(Werte.SEKTOREN, sektor)))
    }

    // Sektor sicher: merkeGeschafft, Titelpalette des nächsten Sektors und genau einmal Speicher.speichere() (schreibt
    // nur, wenn sich Bytes geändert haben). Hinweis-Bits, beste Wellen und Ähnliches aus dem Lauf
    // werden dabei mitgeschrieben.
    export function speichereSektor(sektor: number): void {
        merkeGeschafft(sektor)
        setzeTitelPalette(Math.min(Werte.SEKTOREN, sektor + 1))
        Speicher.speichere()
    }
}
