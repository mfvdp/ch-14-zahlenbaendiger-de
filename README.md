# Zahlenbändiger

Hallo! Das ist **Zahlenbändiger**, ein Spiel von **Calliope Hacker** für den **Calliope mini 3 mit GameKit**.

Datenpakete mit Zahlen fallen auf den Kern zu. Unten in der Konsole stehen vier Bits mit den Werten 8, 4, 2 und 1.
Schalte sie so, dass sie zusammen die Zahl des untersten Pakets ergeben, und schick mit A einen Strahl los. Fünf
Sektoren mit je einer Firewall warten auf dich; ab Sektor 4 kannst du auch endlos spielen.

## So spielst du

- **Steuerkreuz:** ein Bit umschalten (links Bit 8, oben Bit 4, unten Bit 2, rechts Bit 1)
- **A:** Strahl auf das unterste passende Paket schicken
- **B:** alle Bits aus (ab Sektor 4 mit acht Bits: zur anderen Hälfte wechseln)
- **Menü:** Pause

## Selbst weiterbauen

Der ganze Quelltext steckt in dieser Spieldatei. Öffne sie in MakeCode Arcade (arcade.makecode.com, „Importieren“).
Ein guter Anfang ist die Datei `werte.ts`: Dort stehen alle Zahlen des Spiels. Drei Ideen zum Ausprobieren:

- `BIT_BONUS = 15`: So viele Punkte gibt es extra, wenn du seit dem letzten Treffer genau ein Bit umgeschaltet hast.
  Setz 50 ein, dann zeigt das Tutorial im vierten Schritt („Nur ein Bit“) „+60 BIT“ statt „+25 BIT“.
- `SPERRE_MS = 500`: So viele Millisekunden bleibt der Port zu, wenn dein Strahl kein Paket findet. Probier 2000:
  Dann überlegst du ganz schnell, bevor du A drückst.
- `OHNE_RINGVERLUST = false` ist ein Schalter zum Testen. Setz `true` ein: Ein Paket, das den Kern erreicht, kostet
  keinen Ring mehr, und du kannst dir alle Sektoren in Ruhe ansehen.

Ändere eine Zahl, starte den Simulator und schau, was passiert. Wenn etwas nicht mehr geht, setz die alte
Zahl wieder ein.

Die Erklärung des Quelltexts für Kinder, Eltern und Lehrkräfte steht auf calliope-hacker.de.
