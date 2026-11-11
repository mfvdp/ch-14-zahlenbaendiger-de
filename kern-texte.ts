// Vorlage: Texte des Spiels. Alles, was auf dem Bildschirm steht, kommt aus einem Textkatalog.
// Es gibt zwei Kataloge: den Grundkatalog unten (Texte der Vorlage, zum Beispiel Pause und Bestenliste) und den
// Katalog des Spiels. Den gibt der Ablauf beim Start einmal mit Texte.setzeSpielkatalog(...) herein.
// Texte.text(schluessel) sucht zuerst im Grundkatalog, dann im Katalog des Spiels. Jeder Schlüssel darf nur einmal
// vorkommen. Fehlt ein Schlüssel, kommt der Schlüssel selbst zurück (so sieht man den Fehler sofort).
// Der Kommentar „// max N“ hinter jeder Zeile sagt, wie viele Zeichen der Text haben darf; ein Prüfprogramm liest ihn.
// Erlaubt sind nur Zeichen, die die Schrift font8 kennt: ASCII und Umlaute wie ä, ö, ü, ß. Keine typografischen
// Anführungszeichen oder Striche. font5 hat keine Umlaute: Texte deshalb in font8 zeigen oder über Anzeige.druckeKlug.

namespace Texte {
    // Name des Studios auf der Studiokarte (wird nicht übersetzt; „präsentiert“ steht im Katalog unter PRESENTS).
    export const STUDIO_NAME_1 = "CALLIOPE"
    export const STUDIO_NAME_2 = "HACKER"

    let spielKatalog: { [schluessel: string]: string } = null

    // Grundkatalog der Vorlage.
    const grundKatalog: { [schluessel: string]: string } = {
        "PRESENTS": "PRÄSENTIERT", // max 11
        "SKIP": "A/B: ÜBERSPRINGEN", // max 18
        "MENU_START": "Start", // max 11
        "MENU_TUTORIAL": "Tutorial", // max 11
        "MENU_SCORES": "Bestenliste", // max 11
        "MENU_INTRO": "Intro", // max 11
        "BEST": "REKORD", // max 7
        "TUT_Q": "Tutorial spielen?", // max 20
        "TUT_YES": "A: Ja, zeig's mir", // max 20
        "TUT_NO": "B: Überspringen", // max 22
        "TUT_DONE": "Bereit!", // max 12
        "TUT_DONE_H": "A: Los!   B: Titel", // max 24
        "TUT_RETRY": "Nochmal!", // max 12
        "TUT_EARLY": "Zu früh!", // max 12
        "TUT_GOOD": "Super!", // max 12
        "TUT_ABORT": "RUNTER halten: beenden", // max 24
        "TUT_ABORT_B": "B halten: beenden", // max 24
        "NEW_BEST": "NEUER REKORD!", // max 16
        "GO_TITLE": "VORBEI!", // max 10
        "GO_SCORE": "Punkte", // max 9
        "GO_BEST": "Rekord", // max 9
        "GO_RANK": "Platz", // max 9
        "GO_KEYS": "A: Nochmal   B: Titel", // max 24
        "INI_TITLE": "Dein Kürzel:", // max 16
        "INI_KEYS": "HOCH/RUNTER  A: OK", // max 20
        "SC_TITLE": "Bestenliste", // max 12
        "SC_EMPTY": "Erst ab {0} Punkten.", // max 20
        "BACK": "B: Zurück", // max 12
        "PA_TITLE": "Pause", // max 8
        "PA_RESUME": "Fortsetzen", // max 12
        "PA_RESTART": "Neu starten", // max 12
        "PA_TUT_QUIT": "Tutorial beenden", // max 18
        "PA_VOLUME": "Lautstärke", // max 12
        "PA_QUIT": "Zum Titel", // max 14
        "PA_KEYS": "A: OK   B: Zurück", // max 20
    }

    // Setzt den Katalog des Spiels. Ablauf.starte ruft das einmal auf, bevor der erste Text erscheint.
    export function setzeSpielkatalog(c: { [schluessel: string]: string }): void {
        spielKatalog = c
    }

    // Text zu einem Schlüssel; fehlt der Schlüssel, kommt der Schlüssel selbst zurück.
    export function text(schluessel: string): string {
        let s = grundKatalog[schluessel]
        if (!s && spielKatalog) s = spielKatalog[schluessel]
        return s ? s : schluessel
    }

    // true, wenn es den Schlüssel in einem der beiden Kataloge gibt.
    export function hatText(schluessel: string): boolean {
        return !!grundKatalog[schluessel] || (!!spielKatalog && !!spielKatalog[schluessel])
    }

    // Setzt Zahlen oder Wörter für {0} und {1} in den Text ein.
    export function fuelle(schluessel: string, a: number | string, b?: number | string): string {
        let s = text(schluessel)
        s = ersetzeEinmal(s, "{0}", "" + a)
        if (b !== undefined) s = ersetzeEinmal(s, "{1}", "" + b)
        return s
    }

    function ersetzeEinmal(s: string, platzhalter: string, wert: string): string {
        const i = s.indexOf(platzhalter)
        if (i < 0) return s
        return s.substr(0, i) + wert + s.substr(i + platzhalter.length)
    }
}
