// Vorlage: Tasten lesen. Jeder echte Tastendruck zählt genau einmal.
// So geht es: Eingabe.richteEin() einmal beim Start, Eingabe.lies() einmal pro Bild. lies() liefert den Zustand der
// Tasten. Eingabe.vergiss() wirft Drücke weg, die noch nicht abgeholt wurden (der Ablauf macht das bei jedem Wechsel
// des Zustands). Ein Spiel liest die Tasten NUR über den Zustand, den der Ablauf ihm gibt. Frag nie selbst
// controller.X.isPressed() ab und melde keine eigenen Tasten-Ereignisse an: sonst stimmen Zählung und Pause nicht mehr.
//
// Warum so umständlich? Das Gerät merkt einen Druck auf zwei Wegen: Die Taste ist unten (die „Kante“), und es
// kommt ein Ereignis „gedrückt“, oft ein oder zwei Bilder später. Ein Druck kann als Kante, als Ereignis oder als
// beides erscheinen. Damit er trotzdem nur einmal zählt, merken wir uns je Taste (Bit 1 << i):
//   ereignisse = Ereignisse seit dem letzten Bild,
//   schulden = Drücke, die schon über ihre Kante gezählt sind; ihr Ereignis kommt noch und wird geschluckt,
//   offen = Drücke, die wir nur vom Ereignis kennen und noch nicht weitergegeben haben.
// Eine sichtbare Kante zählt sofort. Pro Taste und Bild zählt höchstens ein Druck, weitere warten auf die nächsten
// Bilder. So zählt nichts doppelt, und am Ende zählt jeder Druck. Ein ganz kurzer Druck ohne sichtbare Kante zählt in
// dem Bild, in dem sein Ereignis ankommt. Im ersten Spiel gemessen: 60 Tipper ergeben 60 Schritte.
// Prellen: Wackelt der Kontakt einer Taste, gibt es zwei echte Ereignisse und zwei Drücke. Das prüfen wir am Gerät.
// losgelassen ist eine reine Kante und zählt nie doppelt.
// Ruhefenster: Nach vergiss() kann noch ein spätes Ereignis eines Drucks von vorher ankommen. Damit es im neuen
// Zustand nicht als Geisterdruck zählt, gibt es je Taste ein Fenster von RUHE_BILDER Bildern: Ein übriges Ereignis
// darf dort nur die sichtbare Kante desselben Bildes bezahlen, jedes andere übrige Ereignis fällt weg.
// Ergänzungen:
// - Bezahlt im Fenster ein übriges Ereignis die Kante, kommt das eigene Ereignis der Kante noch; das Fenster
//   dieser Taste wird deshalb neu gestartet, sonst zählte der Druck doppelt.
// - Stau: Pro Taste warten höchstens OFFEN_MAX (2) bekannte Drücke, ältere verfallen; schulden bleibt höchstens
//   SCHULDEN_MAX (3). Wer eine Taste wild hämmert, hört so spätestens 2 Bilder nach dem letzten Ereignis auf.
// - Gehalten beim Wechsel: Eine Taste, die bei vergiss() gehalten wird, gilt erst wieder als gehalten, wenn sie
//   einmal losgelassen wurde (Bit in `gesperrt`). Nach „Fortsetzen“ mit A gibt es also kein Dauer-A.

namespace Eingabe {
    export const LINKS = 1, RECHTS = 2, HOCH = 4, RUNTER = 8, A = 16, B = 32, MENUE = 64
    export const ANZAHL = 7
    export interface TastenZustand { gehalten: number; gedrueckt: number; losgelassen: number }

    const ereignisse = [0, 0, 0, 0, 0, 0, 0], schulden = [0, 0, 0, 0, 0, 0, 0], offen = [0, 0, 0, 0, 0, 0, 0]
    const ruhe = [0, 0, 0, 0, 0, 0, 0]                       // übrige Bilder im Ruhefenster nach vergiss()
    const RUHE_BILDER = 3                                    // Ereignisse kommen höchstens 2 Bilder nach ihrer Kante
    const OFFEN_MAX = 2, SCHULDEN_MAX = 3                    // Grenzen für den Stau je Taste (siehe oben)
    let zuletztGehalten = 0
    // bei vergiss() gehaltene Tasten: versteckt bis zum Loslassen
    let gesperrt = 0
    let bereit = false
    // ein einziges Objekt, jedes Bild neu gefüllt
    const bildEingabe: TastenZustand = { gehalten: 0, gedrueckt: 0, losgelassen: 0 }

    // Bits der gerade gehaltenen Tasten (LINKS 1, RECHTS 2, HOCH 4, RUNTER 8, A 16, B 32, MENUE 64).
    export function gehalteneTasten(): number {
        let b = 0
        if (controller.left.isPressed()) b |= LINKS
        if (controller.right.isPressed()) b |= RECHTS
        if (controller.up.isPressed()) b |= HOCH
        if (controller.down.isPressed()) b |= RUNTER
        if (controller.A.isPressed()) b |= A
        if (controller.B.isPressed()) b |= B
        if (controller.menu.isPressed()) b |= MENUE
        return b
    }

    // Meldet die sieben Tasten-Ereignisse an (die Menütaste öffnet dann nicht mehr das Systemmenü).
    // Eine Taste, die beim Einschalten schon gehalten wird, zählt nicht als Druck.
    export function richteEin(): void {
        if (bereit) return
        bereit = true
        controller.left.onEvent(ControllerButtonEvent.Pressed, () => { ereignisse[0]++ })
        controller.right.onEvent(ControllerButtonEvent.Pressed, () => { ereignisse[1]++ })
        controller.up.onEvent(ControllerButtonEvent.Pressed, () => { ereignisse[2]++ })
        controller.down.onEvent(ControllerButtonEvent.Pressed, () => { ereignisse[3]++ })
        controller.A.onEvent(ControllerButtonEvent.Pressed, () => { ereignisse[4]++ })
        controller.B.onEvent(ControllerButtonEvent.Pressed, () => { ereignisse[5]++ })
        controller.menu.onEvent(ControllerButtonEvent.Pressed, () => { ereignisse[6]++ })
        zuletztGehalten = gehalteneTasten() // erst nach dem Anmelden
    }

    // Einmal pro Bild (aus dem Ablauf). Gibt das gemeinsame Zustands-Objekt zurück (nicht aufheben, es ändert sich).
    export function lies(): TastenZustand {
        const gehalten = gehalteneTasten()
        const kante = gehalten & ~zuletztGehalten
        let gedrueckt = 0
        for (let i = 0; i < ANZAHL; i++) {
            const e = ereignisse[i], kanteHier = (kante >> i) & 1
            let o = schulden[i], d = offen[i], q = ruhe[i]
            // späte Ereignisse von Drücken, die schon über ihre Kante gezählt sind
            const bezahlt = Math.min(e, o)
            o -= bezahlt; d += e - bezahlt
            if (q > 0) {                                       // Ruhefenster: ein übriges Ereignis darf nur
                q--                                            // die Kante dieses Bildes bezahlen, der Rest fällt weg
                d = Math.min(d, kanteHier)
                if (d > 0) q = RUHE_BILDER - 1                 // das eigene Ereignis der Kante kommt noch
            }
            if (kanteHier || d > 0) {
                gedrueckt |= 1 << i
                if (d > 0) d--                                 // diese Kante ist schon durch ein Ereignis bezahlt
                else if (o < SCHULDEN_MAX) o++                 // erst die Kante, ihr Ereignis kommt noch
            }
            ereignisse[i] = 0; schulden[i] = o; ruhe[i] = q
            offen[i] = Math.min(d, OFFEN_MAX)                  // Stau begrenzen: ältere wartende Drücke verfallen
        }
        // reine Kante; VOR dem Überschreiben von zuletztGehalten berechnen
        const losgelassen = zuletztGehalten & ~gehalten & ~gesperrt
        // einmal losgelassen: ab dem nächsten Druck wieder sichtbar
        gesperrt &= gehalten
        zuletztGehalten = gehalten
        bildEingabe.gehalten = gehalten & ~gesperrt; bildEingabe.gedrueckt = gedrueckt; bildEingabe.losgelassen = losgelassen
        if (Kern.TASTEN_PROTOKOLL && gedrueckt) console.log("PR " + gedrueckt + " ms=" + control.millis())
        return bildEingabe
    }

    // Beim Wechsel des Zustands: Bekannte, noch nicht abgeholte Drücke fallen weg. So rutscht eine gehämmerte Taste
    // nicht in den nächsten Bildschirm. schulden bleibt absichtlich: Die späten Ereignisse schon gezählter Drücke
    // müssen weiter geschluckt werden. Das Ruhefenster (siehe oben) fängt die übrigen späten Ereignisse ab. Gerade
    // gehaltene Tasten bleiben versteckt, bis sie einmal losgelassen wurden.
    export function vergiss(): void {
        for (let i = 0; i < ANZAHL; i++) { offen[i] = 0; ruhe[i] = RUHE_BILDER }
        gesperrt = zuletztGehalten
    }

    // Kleine Hilfe für das Spiel: Wurde die Taste in diesem Bild gedrückt?
    export function istGedrueckt(i: TastenZustand, bit: number): boolean { return (i.gedrueckt & bit) != 0 }
}
