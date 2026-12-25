// Vorlage: Toneffekte, Musik im Intro, kurze Erkennungsmelodien, Lautstärke.
// Regeln für den Piezo-Lautsprecher des Calliope mini: immer nur ein Ton zugleich; kurze, hohe Töne klingen am besten
// (etwa 0,9 bis 2,6 kHz; tiefere sind leise, höhere schrill); jeder Klang endet bei Lautstärke 0.
// Abgespielt wird nur mit music.playInstructions(0, puffer): Das hält das Spiel nie an. Nimm in einem Spiel nie
// music.playTone, playMelody oder etwas mit „UntilDone“.
// Ein Befehl für den Mischer hat 12 Bytes: Welle, 0, Start-Hz, ms, Start-Lautstärke, End-Lautstärke, End-Hz.
// Die Lautstärke geht von 0 bis 1023.
// playInstructions beachtet music.setVolume nicht. Darum wird jeder Puffer mit der eingestellten Lautstärke gebaut:
// Effekte mit 1023 * Lautstärke / 255 (Lautstärke von 0 bis 255), Musik mit 80 % davon. Die Effekt-Puffer entstehen in
// setzeRaste neu. Die Effekte der Vorlage haben feste Nummern (MENUE_SCHRITT bis SPIELENDE); ein Spiel legt eigene mit
// definiere() an (Nummern ab 5).
// Während des Spielens läuft keine Musik, nur Effekte. Musik gibt es im Intro, auf der Studiokarte und beim Spielende.
// Anhalten: Ton.stoppeAlles(). Ein Spiel ruft nie music.stopAllSounds() auf (das brächte viel ungenutzten Code ins
// Programm, rund 14 700 Bytes) und auch nie music.playMelody, playSong oder play.

namespace Ton {
    // Wellenformen des Mischers: 1 Dreieck, 2 Sägezahn, 3 Sinus, 15 Rechteck, 18 Rauschen.
    export const DREIECK = 1, SAEGEZAHN = 2, SINUS = 3, RECHTECK = 15, RAUSCHEN = 18
    // Nummern der Effekte der Vorlage (in dieser Reihenfolge angelegt von definiereGrundeffekte).
    export const MENUE_SCHRITT = 0, MENUE_OK = 1, MENUE_ZURUECK = 2, GESCHAFFT = 3, SPIELENDE = 4
    // Tonhöhen, die auf dem Piezo gut klingen
    export const A5 = 880, C6 = 1046, D6 = 1175, E6 = 1319, F6 = 1397, G6 = 1568, A6 = 1760, B6 = 1976,
        C7 = 2093, D7 = 2349, E7 = 2637, F7 = 2794
    const AUSKLANG_MS = 15                      // Ausklang jedes Effekts: letzte Lautstärke -> 0

    let rastenNummer = Kern.LAUTSTAERKE_START_RASTE
    const effektPuffer: Buffer[] = []           // [nummer], gebaut für die eingestellte Lautstärke
    const effektDauer: number[] = []            // Gesamtdauer je Effekt
    // Vorrang: ein neuer Effekt braucht mindestens den Vorrang des laufenden
    const effektVorrang: number[] = []
    const effektWelle: number[] = []
    const effektSchritte: number[][] = []       // Bauplan: hz0, hz1, ms je Schritt
    let belegtBis = 0                           // control.millis(), wenn der laufende Klang zu Ende ist
    let belegtVorrang = 0

    // Hält jeden laufenden Klang des Mischers an. Das ist der Befehl, den music.stopAllSounds() im Inneren benutzt.
    // Die Vorlage spielt keine Melodien oder Lieder ab, darum reicht er. stopAllSounds selbst brächte den ganzen
    // Liedspieler ins Programm (gemessen: 14 736 Bytes).
    // Auf dem Calliope mini darf ihn nur die Notbremse in anMischer benutzen: Gleich nach dem Anhalten hat der Mischer
    // nichts zu spielen und gibt der Tonausgabe einen leeren Block. Dann kann sie bis zum nächsten Neustart stehen
    // bleiben. Jeder weitere Klang bliebe im Speicher, bis er voll ist und das Spiel abstürzt.
    //% shim=music::stopPlaying
    function stoppeMischer(): void { }

    // Bericht über den Speicher: wie oft aufgeräumt wurde (Byte 0), Größe (Byte 8), freie Bytes (Byte 12).
    // Im Simulator gibt es keinen Bericht (null).
    //% shim=pxt::getGCStats
    function speicherBericht(): Buffer { return null }

    const laufendeKlaenge: Buffer[] = []        // Klänge beim Mischer, die vielleicht noch laufen
    const klangEnde: number[] = []              // Zeitpunkt, an dem jeder davon vorbei ist
    let letzteBremse = 0                        // Aufräum-Zähler bei der letzten Notbremse (0: noch keine)

    // Gibt dem Mischer einen Puffer. Der Mischer liest ihn, während der Klang läuft, und schneideAb() schreibt hinein:
    // Übergib nie einen Puffer, der noch einmal gebraucht wird. Notbremse: Ist weniger als ein Achtel des Speichers
    // frei, hält sie den Mischer an (höchstens einmal je Aufräumen).
    function anMischer(b: Buffer): void {
        const jetzt = control.millis()
        for (let i = laufendeKlaenge.length - 1; i >= 0; i--)
            if (klangEnde[i] <= jetzt) { laufendeKlaenge.removeAt(i); klangEnde.removeAt(i) }
        const m = speicherBericht()
        if (m && m.getNumber(NumberFormat.UInt32LE, 12) * 8 < m.getNumber(NumberFormat.UInt32LE, 8)) {
            const lauf = m.getNumber(NumberFormat.UInt32LE, 0)
            if (lauf != letzteBremse) { letzteBremse = lauf; stoppeMischer() }
        }
        let ms = 50
        for (let o = 0; o < b.length; o += 12) ms += b.getNumber(NumberFormat.UInt16LE, o + 4)
        laufendeKlaenge.push(b)
        klangEnde.push(jetzt + ms)
        music.playInstructions(0, b)
    }

    // Macht jeden laufenden Klang stumm, ohne den Mischer anzuhalten: Welle 0 ist Stille, mit 1 ms sind die späteren
    // Schritte gleich vorbei. Der Simulator spielt aus einer Kopie des Puffers. Dort (kein Speicherbericht) wird
    // der Mischer deshalb angehalten.
    function schneideAb(): void {
        if (!speicherBericht()) stoppeMischer()
        while (laufendeKlaenge.length) {
            const b = laufendeKlaenge.pop()
            klangEnde.pop()
            for (let o = 0; o < b.length; o += 12) {
                b.setNumber(NumberFormat.UInt8LE, o, 0)
                b.setNumber(NumberFormat.UInt16LE, o + 4, 1)
            }
        }
    }

    // ---- Lautstärke ----
    // Eine Raste ist eine Einstellung des Lautstärkereglers im Pausenmenü (0 bis 4).
    // Liest „#volume“ (fehlt der Wert: Raste 3 = 192; andere Werte werden auf die Raste gerundet, die am nächsten
    // liegt), stellt die Lautstärke ein und baut die Effekt-Puffer. Der Ablauf ruft das einmal beim Start auf.
    export function richteEin(): void {
        if (effektPuffer.length == 0) definiereGrundeffekte()
        const v = Speicher.liesLautstaerke()
        rastenNummer = v < 0 ? Kern.LAUTSTAERKE_START_RASTE : passendeRaste(v)
        music.setVolume(Kern.LAUTSTAERKE_RASTEN[rastenNummer])
        baueNeu()
    }

    function passendeRaste(v: number): number {
        let beste = 0
        for (let i = 1; i < Kern.LAUTSTAERKE_RASTEN.length; i++)
            if (Math.abs(Kern.LAUTSTAERKE_RASTEN[i] - v) < Math.abs(Kern.LAUTSTAERKE_RASTEN[beste] - v)) beste = i
        return beste
    }

    export function raste(): number { return rastenNummer }               // 0 bis 4
    export function rastenAnzahl(): number { return Kern.LAUTSTAERKE_RASTEN.length }

    // Setzt die Raste und baut alle Effekt-Puffer neu. „#volume“ schreibt der Ablauf, wenn das Pausenmenü zugeht
    // (nur bei einer Änderung).
    export function setzeRaste(l: number): void {
        rastenNummer = Math.max(0, Math.min(Kern.LAUTSTAERKE_RASTEN.length - 1, l))
        music.setVolume(Kern.LAUTSTAERKE_RASTEN[rastenNummer])
        baueNeu()
    }

    // 0 bis 255 für „#volume“
    export function lautstaerkeWert(): number { return Kern.LAUTSTAERKE_RASTEN[rastenNummer] }

    function effektSpitze(): number { return Math.idiv(1023 * Kern.LAUTSTAERKE_RASTEN[rastenNummer], 255) }
    function melodieSpitze(): number { return Math.idiv(effektSpitze() * 4, 5) }

    function schreibe(b: Buffer, i: number, welle: number, hz0: number, ms: number,
        v0: number, v1: number, hz1: number): void {
        const o = i * 12
        b.setNumber(NumberFormat.UInt8LE, o, welle)
        b.setNumber(NumberFormat.UInt8LE, o + 1, 0)
        b.setNumber(NumberFormat.UInt16LE, o + 2, hz0)
        b.setNumber(NumberFormat.UInt16LE, o + 4, Math.max(1, ms))
        b.setNumber(NumberFormat.UInt16LE, o + 6, v0)
        b.setNumber(NumberFormat.UInt16LE, o + 8, v1)
        b.setNumber(NumberFormat.UInt16LE, o + 10, hz1)
    }

    // ---- Effekte ----
    // Ein Effekt hat bis zu 4 Schritte (hz0, hz1, ms je Schritt). Jeder Schritt wird leiser, von voll auf 70 %;
    // der letzte klingt zusätzlich in AUSKLANG_MS auf 0 aus (das gehört zur angegebenen Dauer).
    function baue(nummer: number): void {
        const schritte = effektSchritte[nummer]
        const welle = effektWelle[nummer]
        const n = Math.idiv(schritte.length, 3)
        const spitze = effektSpitze()
        const halten = Math.idiv(spitze * 7, 10)
        const b = control.createBuffer((n + 1) * 12)
        let gesamt = 0
        for (let s = 0; s < n; s++) {
            const hz0 = schritte[s * 3], hz1 = schritte[s * 3 + 1], ms = schritte[s * 3 + 2]
            gesamt += ms
            if (s < n - 1) {
                schreibe(b, s, welle, hz0, ms, spitze, halten, hz1)
            } else {
                const ausklang = Math.min(AUSKLANG_MS, ms >> 1)
                const rumpf = ms - ausklang
                const hzMitte = hz0 + Math.idiv((hz1 - hz0) * rumpf, ms)
                schreibe(b, s, welle, hz0, rumpf, spitze, halten, hzMitte)
                schreibe(b, s + 1, welle, hzMitte, ausklang, halten, 0, hz1)
            }
        }
        effektPuffer[nummer] = b
        effektDauer[nummer] = gesamt
    }

    function baueNeu(): void {
        for (let nummer = 0; nummer < effektSchritte.length; nummer++) baue(nummer)
    }

    // Legt einen Effekt an und gibt seine Nummer zurück. vorrang: 1 (Menüschritt) bis 6 (Spielende);
    // welle: DREIECK, SAEGEZAHN, SINUS, RECHTECK oder RAUSCHEN; schritte: [hz0, hz1, ms, ...], bis zu 4 Schritte.
    // Ein Spiel ruft das oben in seinem eigenen Ton-Namensraum auf, zum Beispiel
    //     export const SPRUNG = Ton.definiere(2, Ton.RECHTECK, [880, 1320, 60])
    export function definiere(vorrang: number, welle: number, schritte: number[]): number {
        if (effektSchritte.length == 0) definiereGrundeffekte()
        return fuegeHinzu(vorrang, welle, schritte)
    }

    function fuegeHinzu(vorrang: number, welle: number, schritte: number[]): number {
        const nummer = effektSchritte.length
        effektSchritte.push(schritte); effektWelle.push(welle); effektVorrang.push(vorrang)
        effektPuffer.push(null); effektDauer.push(0)
        baue(nummer)
        return nummer
    }

    // Effekte der Vorlage: Menüschritt, OK, zurück, geschafft (Tutorial-Schritt) und Spielende.
    function definiereGrundeffekte(): void {
        fuegeHinzu(1, RECHTECK, [1318, 1318, 25])                                     // MENUE_SCHRITT
        fuegeHinzu(2, RECHTECK, [1568, 1568, 40, 2093, 2093, 60])                     // MENUE_OK
        fuegeHinzu(2, RECHTECK, [1318, 988, 60])                                      // MENUE_ZURUECK
        fuegeHinzu(4, RECHTECK, [1568, 1568, 50, 1976, 1976, 50, 2637, 2637, 50])     // GESCHAFFT
        fuegeHinzu(6, DREIECK, [1568, 1568, 180, 1319, 1319, 180, 1046, 1046, 180, 784, 784, 180]) // SPIELENDE
    }

    // Spielt einen Effekt, wenn sein Vorrang mindestens so groß ist wie der des laufenden oder der laufende vorbei ist.
    // Nur ein Ton zugleich: Ein laufender Effekt wird vorher stumm gemacht (schneideAb). Während der Intro-Musik werden
    // Effekte nur dazugemischt, damit die Musik nicht abbricht.
    export function spiele(nummer: number): void {
        if (rastenNummer == 0 || nummer < 0 || nummer >= effektPuffer.length || !effektPuffer[nummer]) return
        const jetzt = control.millis()
        const belegt = jetzt < belegtBis
        if (belegt && effektVorrang[nummer] < belegtVorrang) return
        if (belegt && !musikLaeuft) schneideAb()
        anMischer(effektPuffer[nummer].slice(0))
        belegtBis = jetzt + effektDauer[nummer]
        belegtVorrang = effektVorrang[nummer]
    }

    // ---- Musik des Intros ----
    // Das Spiel schreibt seine Musik mit note(...) in einer Bauanleitung, die es dem Ablauf gibt. Der Puffer
    // lebt nur, solange das Intro läuft (etwa 2,4 KB für 200 Noten), und wird in stoppeAlles freigegeben.
    // Eine Note hat 12 Bytes: Zeit in ms, Welle, Hülle, Hz, Dauer in ms, Lautstärke 0 bis 1000, End-Hz.
    // Hülle 0 = gezupft (wird bis zum Ende leiser), 1 = gebunden (sanft an, gehalten, sanft aus); Noten unter 120 ms
    // sind immer gezupft.
    const NOTE_BYTES = 12
    export const MAX_NOTEN = 200
    let musik: Buffer = null
    let notenAnzahl = 0
    let naechsteNote = 0
    let musikLaeuft = false

    // Fügt der Musik eine Note hinzu (nur innerhalb der Bauanleitung).
    export function note(t: number, welle: number, huelle: number, hz: number,
        ms: number, lautstaerke: number, hzEnde: number): void {
        if (!musik || notenAnzahl >= MAX_NOTEN) return
        const o = notenAnzahl * NOTE_BYTES
        musik.setNumber(NumberFormat.UInt16LE, o, Math.max(0, Math.min(65535, t)))
        musik.setNumber(NumberFormat.UInt8LE, o + 2, welle)
        musik.setNumber(NumberFormat.UInt8LE, o + 3, huelle)
        musik.setNumber(NumberFormat.UInt16LE, o + 4, hz)
        musik.setNumber(NumberFormat.UInt16LE, o + 6, ms)
        musik.setNumber(NumberFormat.UInt16LE, o + 8, lautstaerke)
        musik.setNumber(NumberFormat.UInt16LE, o + 10, hzEnde)
        notenAnzahl++
    }

    // Sortiert die Noten nach ihrer Zeit (sie dürfen durcheinander geschrieben sein); einmal pro Intro.
    function sortiereMusik(): void {
        const zwischen = control.createBuffer(NOTE_BYTES)
        for (let i = 1; i < notenAnzahl; i++) {
            let j = i
            while (j > 0 && musik.getNumber(NumberFormat.UInt16LE, (j - 1) * NOTE_BYTES)
                > musik.getNumber(NumberFormat.UInt16LE, j * NOTE_BYTES)) {
                zwischen.write(0, musik.slice(j * NOTE_BYTES, NOTE_BYTES))
                musik.write(j * NOTE_BYTES, musik.slice((j - 1) * NOTE_BYTES, NOTE_BYTES))
                musik.write((j - 1) * NOTE_BYTES, zwischen)
                j--
            }
        }
    }

    // Baut die Befehle für den Mischer zu einer Note, mit der eingestellten Lautstärke.
    function notenPuffer(o: number, spitze: number): Buffer {
        const welle = musik.getNumber(NumberFormat.UInt8LE, o + 2)
        const huelle = musik.getNumber(NumberFormat.UInt8LE, o + 3)
        const hz = musik.getNumber(NumberFormat.UInt16LE, o + 4)
        const ms = musik.getNumber(NumberFormat.UInt16LE, o + 6)
        const v = Math.idiv(musik.getNumber(NumberFormat.UInt16LE, o + 8) * spitze, 1000)
        const hzEnde = musik.getNumber(NumberFormat.UInt16LE, o + 10)
        if (huelle == 1 && ms >= 120) {
            const b = control.createBuffer(36)
            const halten = Math.idiv(v * 3, 5)
            schreibe(b, 0, welle, hz, 15, 0, v, hz)
            schreibe(b, 1, welle, hz, ms - 55, v, halten, hzEnde)
            schreibe(b, 2, welle, hzEnde, 40, halten, 0, hzEnde)
            return b
        }
        const b = control.createBuffer(12)
        schreibe(b, 0, welle, hz, ms, v, 0, hzEnde)
        return b
    }

    // Baut die Musik mit der Bauanleitung des Spiels und startet sie bei t = 0.
    // Der Ablauf ruft dann in jedem Bild aktualisiereMusik(t) mit der Zeit des Intros auf.
    export function starteMusik(bauanleitung: () => void): void {
        stoppeAlles()
        if (!bauanleitung) return
        musik = control.createBuffer(MAX_NOTEN * NOTE_BYTES)
        notenAnzahl = 0
        bauanleitung()
        sortiereMusik()
        naechsteNote = 0
        musikLaeuft = true
        belegtBis = 0
    }

    // Spielt fällige Noten. Noten, die mehr als Kern.MUSIK_ZU_SPAET_MS zu spät sind, fallen weg
    // (kein Nachholen nach einem Sprung oder einem langsamen Bild).
    export function aktualisiereMusik(t: number): void {
        if (!musikLaeuft || !musik) return
        if (rastenNummer == 0) {
            while (naechsteNote < notenAnzahl
                && musik.getNumber(NumberFormat.UInt16LE, naechsteNote * NOTE_BYTES) <= t) naechsteNote++
            return
        }
        const spitze = melodieSpitze()
        while (naechsteNote < notenAnzahl) {
            const o = naechsteNote * NOTE_BYTES
            const zeitpunkt = musik.getNumber(NumberFormat.UInt16LE, o)
            if (zeitpunkt > t) break
            if (t - zeitpunkt <= Kern.MUSIK_ZU_SPAET_MS) anMischer(notenPuffer(o, spitze))
            naechsteNote++
        }
    }

    export function musikNoten(): number { return notenAnzahl }

    // Macht alle Klänge stumm und beendet die Musik (gibt ihren Puffer frei).
    export function stoppeAlles(): void {
        musikLaeuft = false
        musik = null
        notenAnzahl = 0
        naechsteNote = 0
        belegtBis = 0
        schneideAb()
    }

    // ---- Erkennungsmelodien (je ein Puffer; jeder Effekt schneidet sie ab) ----
    // Studiokarte: C6 E6 G6 C7 (je 58 ms, Rechteck), dann C7 600 ms gehalten (Sinus, gebunden),
    // 60 ms Pause, zur Bestätigung G6 120 ms, zusammen mit der Linie unter dem Studionamen.
    export function studioMelodie(): void {
        stoppeAlles()
        if (rastenNummer == 0) return
        const spitze = melodieSpitze()
        const b = control.createBuffer(14 * 12)
        let n = 0
        const melodie = [C6, E6, G6, C7]
        const laut85 = Math.idiv(spitze * 85, 100)
        for (let i = 0; i < 4; i++) {
            schreibe(b, n++, RECHTECK, melodie[i], 58, laut85, 0, melodie[i])
            schreibe(b, n++, RECHTECK, melodie[i], 2, 0, 0, melodie[i])
        }
        const halten = Math.idiv(spitze * 3, 5)
        schreibe(b, n++, SINUS, C7, 15, 0, spitze, C7)
        schreibe(b, n++, SINUS, C7, 545, spitze, halten, C7)
        schreibe(b, n++, SINUS, C7, 40, halten, 0, C7)
        schreibe(b, n++, RECHTECK, G6, 60, 0, 0, G6)
        schreibe(b, n++, RECHTECK, G6, 120, Math.idiv(spitze * 4, 5), 0, G6)
        anMischer(b.slice(0, n * 12))
        belegtBis = control.millis() + 1020
        belegtVorrang = 0
    }

    // Titelmelodie: die Tonhöhen einmal als Viertel (je taktMs Millisekunden, 0 = Pause), Sinus, dann Stille.
    // Ohne Angabe: eine neutrale aufsteigende Figur. Jedes Spiel gibt besser sein eigenes Motiv mit.
    export function titelMotiv(tonhoehen?: number[], taktMs?: number): void {
        if (musikLaeuft) { musikLaeuft = false; musik = null }
        schneideAb()
        if (rastenNummer == 0) return
        if (!tonhoehen || tonhoehen.length == 0) tonhoehen = [C6, E6, G6, 0, E6, G6, C7]
        const takt = taktMs && taktMs >= 120 ? taktMs : 600
        const spitze = melodieSpitze()
        const b = control.createBuffer(tonhoehen.length * 3 * 12)
        let n = 0
        for (let i = 0; i < tonhoehen.length; i++) {
            const hz = tonhoehen[i]
            const v = hz ? spitze : 0
            const halten = Math.idiv(v * 3, 5)
            const letzte = i == tonhoehen.length - 1
            schreibe(b, n++, SINUS, hz || E6, 15, 0, v, hz || E6)
            schreibe(b, n++, SINUS, hz || E6, (letzte ? takt + 200 : takt) - 55, v, halten, hz || E6)
            schreibe(b, n++, SINUS, hz || E6, 40, halten, 0, hz || E6)
        }
        anMischer(b)
        belegtBis = control.millis() + takt * tonhoehen.length + 200
        belegtVorrang = 0
    }
}
