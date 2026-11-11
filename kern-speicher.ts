// Vorlage: Spielstand mit Versionsnummer und Prüfsumme, Bestenliste mit Kürzeln, Lautstärke.
// Der Spielstand ist ein Puffer mit SpielWerte.STAND_GROESSE Bytes. Dazu kommt der Rekord als eigene Zahl.
// Geschrieben wird nur über speichere(), und nur, wenn sich etwas geändert hat. Nie in jedem Bild und nie in
// einer Schleife: Der Speicher im Gerät verträgt nur wenige Schreibvorgänge pro Sekunde.
// Die Lautstärke („#volume“) schreibt der Ablauf, wenn das Pausenmenü zugeht.
//
// Aufbau des Puffers (niedriges Byte zuerst), Teil der Vorlage (KERN_GROESSE = 56 Bytes):
//   0  1  Version = SpielWerte.STAND_VERSION
//   1  1  Prüfsumme: Summe der Bytes 2 bis zum Ende, modulo 256
//   2  4  Rekord
//   6  2  Zahl der beendeten Läufe
//   8 45  Bestenliste: 5 x (3 Bytes Kürzel, 4 Bytes Punkte, 2 Bytes Zusatzwert des Spiels)
//  53  3  zuletzt eingegebenes Kürzel, A bis Z (0 = noch keins; steht dann schon im Eingabefeld)
//  56 ..  Felder des Spiels: Abstand ab SPIEL_ANFANG (holeU8(0) = Byte 56)
// Fehlt der Spielstand oder passen Länge, Version oder Prüfsumme nicht, beginnt alles bei null.
// Ändert sich der Aufbau der Spielfelder, braucht es eine neue STAND_VERSION.

namespace Speicher {
    export const KERN_GROESSE = 56
    export const SPIEL_ANFANG = 56
    const AB_REKORD = 2, AB_LAEUFE = 6, AB_LISTE = 8, EINTRAG_GROESSE = 9, AB_LETZTES_KUERZEL = 53
    export const LAUTSTAERKE_SCHLUESSEL = "#volume" // Systemschlüssel, gilt für alle Programme auf dem Gerät

    export interface Eintrag { kuerzel: string; punkte: number; zusatz: number }
    export interface Ausgang {
        neuerRekord: boolean           // Punkte > bisheriger Rekord
        platz: number                  // 0 bis 4 in der Bestenliste, sonst -1 (auch unter der Mindestpunktzahl)
        punkte: number
        zusatz: number
    }

    export let rekord = 0
    export let laeufe = 0
    export let liste: Eintrag[] = []   // nach Punkten sortiert, höchstens Kern.BESTENLISTE_PLAETZE
    export let letztesKuerzel = ""     // "" = noch keins

    // Arbeitskopie mit den Feldern des Spiels; speichere() packt die der Vorlage dazu
    let puffer: Buffer = null
    let gespeichert: Buffer = null     // Bytes, wie sie im Gerät gespeichert sind (null = nichts gespeichert)
    let gespeicherterRekord = -1       // gespeicherter Rekord, -1 = keiner
    let gespeicherteLautstaerke = -2   // gespeicherte Lautstärke, -1 = keine, -2 = noch nicht gelesen

    export function standSchluessel(): string { return SpielWerte.ID + "-save-v" + SpielWerte.STAND_VERSION }
    export function rekordSchluessel(): string { return SpielWerte.ID + "-best-v1" }
    function groesse(): number { return Math.max(KERN_GROESSE, SpielWerte.STAND_GROESSE) }

    function pruefsumme(b: Buffer): number {
        let summe = 0
        for (let i = 2; i < b.length; i++) summe = (summe + b[i]) & 0xff
        return summe
    }

    function begrenze(v: number, max: number): number {
        if (!(v > 0)) return 0
        v = Math.floor(v)
        return v > max ? max : v
    }

    function setzeZurueck(): void {
        rekord = 0; laeufe = 0; liste = []; letztesKuerzel = ""
        puffer = control.createBuffer(groesse())
    }

    // Liest Spielstand und Rekord. true, wenn ein gültiger Spielstand da war.
    export function lade(): boolean {
        setzeZurueck()
        gespeichert = null
        const b = settings.readBuffer(standSchluessel())
        const rekordWert = settings.readNumber(rekordSchluessel())
        gespeicherterRekord = (rekordWert === undefined || rekordWert === null) ? -1 : Math.floor(rekordWert)
        let gueltig = false
        if (b && b.length == groesse() && b[0] == (SpielWerte.STAND_VERSION & 0xff) && b[1] == pruefsumme(b)) {
            gueltig = true
            puffer.write(0, b)
            gespeichert = b
            rekord = b.getNumber(NumberFormat.Int32LE, AB_REKORD)
            laeufe = b.getNumber(NumberFormat.UInt16LE, AB_LAEUFE)
            for (let i = 0; i < Kern.BESTENLISTE_PLAETZE; i++) {
                const o = AB_LISTE + i * EINTRAG_GROESSE
                const punkte = b.getNumber(NumberFormat.Int32LE, o + 3)
                if (punkte <= 0) break
                let kuerzel = ""
                for (let k = 0; k < 3; k++) {
                    let c = b[o + k]
                    if (c < 65 || c > 90) c = 65
                    kuerzel += String.fromCharCode(c)
                }
                liste.push({ kuerzel: kuerzel, punkte: punkte, zusatz: b.getNumber(NumberFormat.UInt16LE, o + 7) })
            }
            let kuerzelText = ""
            for (let k = 0; k < 3; k++) {
                const c = b[AB_LETZTES_KUERZEL + k]
                if (c >= 65 && c <= 90) kuerzelText += String.fromCharCode(c)
            }
            letztesKuerzel = kuerzelText.length == 3 ? kuerzelText : ""
        }
        if (gespeicherterRekord > rekord) rekord = gespeicherterRekord
        return gueltig
    }

    // Packt die Werte der Vorlage in den Puffer und schreibt ihn, aber nur, wenn sich Bytes geändert haben.
    // true, wenn geschrieben wurde.
    export function speichere(): boolean {
        if (!puffer) setzeZurueck()
        puffer[0] = SpielWerte.STAND_VERSION & 0xff
        puffer.setNumber(NumberFormat.Int32LE, AB_REKORD, begrenze(rekord, 0x7fffffff))
        puffer.setNumber(NumberFormat.UInt16LE, AB_LAEUFE, begrenze(laeufe, 65535))
        for (let i = 0; i < Kern.BESTENLISTE_PLAETZE; i++) {
            const o = AB_LISTE + i * EINTRAG_GROESSE
            if (i < liste.length) {
                const e = liste[i]
                for (let k = 0; k < 3; k++) puffer[o + k] = k < e.kuerzel.length ? e.kuerzel.charCodeAt(k) : 65
                puffer.setNumber(NumberFormat.Int32LE, o + 3, begrenze(e.punkte, 0x7fffffff))
                puffer.setNumber(NumberFormat.UInt16LE, o + 7, begrenze(e.zusatz, 65535))
            } else {
                for (let k = 0; k < EINTRAG_GROESSE; k++) puffer[o + k] = 0
            }
        }
        for (let k = 0; k < 3; k++)
            puffer[AB_LETZTES_KUERZEL + k] = letztesKuerzel.length == 3 ? letztesKuerzel.charCodeAt(k) : 0
        puffer[1] = pruefsumme(puffer)
        let geschrieben = false
        if (!gleicheBytes(puffer, gespeichert)) {
            settings.writeBuffer(standSchluessel(), puffer)
            gespeichert = puffer.slice(0, puffer.length)
            geschrieben = true
        }
        if (rekord > 0 && rekord != gespeicherterRekord) {
            settings.writeNumber(rekordSchluessel(), rekord) // nur bei einem neuen Rekord
            gespeicherterRekord = rekord
            geschrieben = true
        }
        return geschrieben
    }

    function gleicheBytes(a: Buffer, b: Buffer): boolean {
        if (!a || !b || a.length != b.length) return false
        for (let i = 0; i < a.length; i++) if (a[i] != b[i]) return false
        return true
    }

    // Zählt einen beendeten Lauf, prüft Rekord und Bestenliste und speichert einmal.
    // Eigene Felder des Spiels VORHER setzen, dann landen sie im selben Schreibvorgang.
    // Ein Platz in der Bestenliste bekommt zuerst das letzte Kürzel (oder „AAA“); setzeKuerzel überschreibt es.
    // Läufe im Tutorial kommen hier nie an.
    export function trageErgebnisEin(punkte: number, zusatz: number): Ausgang {
        punkte = Math.max(0, Math.floor(punkte))
        zusatz = begrenze(zusatz, 65535)
        const o: Ausgang = { neuerRekord: false, platz: -1, punkte: punkte, zusatz: zusatz }
        laeufe = begrenze(laeufe + 1, 65535)
        if (punkte > rekord) { rekord = punkte; o.neuerRekord = true }
        if (punkte >= SpielWerte.BESTENLISTE_MIN_PUNKTE && punkte > 0) {
            let platz = 0
            while (platz < liste.length && liste[platz].punkte >= punkte) platz++
            if (platz < Kern.BESTENLISTE_PLAETZE) {
                liste.insertAt(platz, {
                    kuerzel: letztesKuerzel.length == 3 ? letztesKuerzel : "AAA",
                    punkte: punkte, zusatz: zusatz
                })
                while (liste.length > Kern.BESTENLISTE_PLAETZE) liste.pop()
                o.platz = platz
            }
        }
        speichere()
        return o
    }

    // Überschreibt das vorläufige Kürzel eines Platzes in der Bestenliste, merkt es sich und speichert.
    export function setzeKuerzel(platz: number, kuerzel: string): void {
        if (platz < 0 || platz >= liste.length) return
        liste[platz].kuerzel = kuerzel
        letztesKuerzel = kuerzel
        speichere()
    }

    // ---- Felder des Spiels (Abstand ab SPIEL_ANFANG; außerhalb liefert Lesen 0, Schreiben passiert nicht) ----
    function passt(versatz: number, n: number): boolean {
        return !!puffer && versatz >= 0 && SPIEL_ANFANG + versatz + n <= puffer.length
    }
    export function holeU8(versatz: number): number {
        return passt(versatz, 1) ? puffer[SPIEL_ANFANG + versatz] : 0
    }
    export function setzeU8(versatz: number, v: number): void {
        if (passt(versatz, 1)) puffer[SPIEL_ANFANG + versatz] = begrenze(v, 255)
    }
    export function holeU16(versatz: number): number {
        return passt(versatz, 2) ? puffer.getNumber(NumberFormat.UInt16LE, SPIEL_ANFANG + versatz) : 0
    }
    export function setzeU16(versatz: number, v: number): void {
        if (passt(versatz, 2)) puffer.setNumber(NumberFormat.UInt16LE, SPIEL_ANFANG + versatz, begrenze(v, 65535))
    }
    export function holeI32(versatz: number): number {
        return passt(versatz, 4) ? puffer.getNumber(NumberFormat.Int32LE, SPIEL_ANFANG + versatz) : 0
    }
    export function setzeI32(versatz: number, v: number): void {
        if (passt(versatz, 4)) puffer.setNumber(NumberFormat.Int32LE, SPIEL_ANFANG + versatz, Math.floor(v) | 0)
    }
    export function spielBytes(): number { return puffer ? puffer.length - SPIEL_ANFANG : 0 }

    // ---- Lautstärke („#volume“, 0 bis 255, gilt für alle Programme) ----
    // Gibt den gespeicherten Wert zurück, oder -1, wenn keiner da ist.
    export function liesLautstaerke(): number {
        const v = settings.readNumber(LAUTSTAERKE_SCHLUESSEL)
        gespeicherteLautstaerke = (v === undefined || v === null) ? -1 : Math.floor(v)
        return gespeicherteLautstaerke
    }

    // Schreibt „#volume“ nur, wenn sich der Wert geändert hat.
    export function schreibeLautstaerke(v: number): void {
        if (gespeicherteLautstaerke == -2) liesLautstaerke()
        if (v == gespeicherteLautstaerke) return
        settings.writeNumber(LAUTSTAERKE_SCHLUESSEL, v)
        gespeicherteLautstaerke = v
    }
}
