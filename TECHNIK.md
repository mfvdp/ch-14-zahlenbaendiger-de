# Technik: Zahlenbändiger

Hier steht kurz, wie der Quelltext aufgebaut ist und wie du ihn baust. Die Begrüßung und die ersten Ideen zum Umbauen
stehen in `README.md`.

## Aufbau

Das ist ein Projekt für MakeCode Arcade, geschrieben in TypeScript. `pxt.json` nennt den Projektnamen `zahlenbaendiger`
und alle Dateien in der Reihenfolge, in der MakeCode sie liest. `mkc.json` sagt, für welches Gerät gebaut wird: den
Calliope mini 3 mit GameKit (Variante „n3“).

Die Dateien des Spiels:

- `spielwerte.ts`: Werte dieses Spiels für die Vorlage (erste Datei in pxt.json, noch vor den Kerndateien).
- `texte.ts`: Textkatalog des Spiels SpielTexte.katalog: 67 Schlüssel.
- `werte.ts`: Alle festen Zahlen des Spiels und die drei Aufzählungen Paket, Spielart und Phase.
- `grafik.ts`: Farbrollen, sieben Paletten und alles, was das Spiel selbst zeichnet.
- `klang.ts`: Toneffekte, Musik des Intros und Titelmelodie.
- `spielstand.ts`: Felder des Spiels im Spielstand, zusätzlich zum Spielstand der Vorlage (kern-speicher.ts, Speicher).
- `wellen.ts`: Daten der Wellen und Firewalls.
- `regeln.ts`: Die Regeln des Spiels ohne Bild und Ton: Pakete, Muster, Strahl, Kombo, Punkte, Kern, Firewall,
  Sonderpakete, Folge der Wellen und Ereignisse.
- `spiel.ts`: Ein Lauf des Spiels, gebaut auf den Regeln.
- `leiste.ts`: Leiste oben, Sektorkarte und Schlusskarte, Zeilen beim Spielende, Zusatz in der Bestenliste, Zeile im
  Titel.
- `kino.ts`: Szenen des Intros und Hintergrund des Titels.
- `seiten.ts`: Eigene Seiten über dem Hintergrund des Titels: die Sektorwahl (erste Seite).
- `tutorial.ts`: Plan des Tutorials für den Rahmen der Vorlage: SpielTutorial.plan (ein Tutorial.Plan).
- `main.ts`: Gibt die Haken des Spiels an die Vorlage und startet damit das Spiel.

Die Dateien, deren Name mit `kern-` beginnt, sind die Vorlage. Sie sind in mehreren Spielen von Calliope Hacker gleich:
Start, Menüs, Tasten, Texte, Spielstand, Ton und Tutorial. Ihre Grundwerte stehen im Namensraum `Kern` (zum Beispiel
`Kern.ZEITSCHRITT_MS`), die übrigen Bausteine in Namensräumen wie `Ablauf`, `Anzeige` und `Ton`. Der Kern, den du im
Spiel verteidigst, steckt dagegen in Namen wie `KERN_MAX` oder `zeichneKern`.

- `kern-werte.ts`: Grundwerte und Testschalter, die alle Spiele gemeinsam haben.
- `kern-zufall.ts`: Zufallszahlen aus einem Startwert (Verfahren xorshift32).
- `kern-eingabe.ts`: Tasten lesen.
- `kern-texte.ts`: Texte des Spiels.
- `kern-speicher.ts`: Spielstand mit Versionsnummer und Prüfsumme, Bestenliste mit Kürzeln, Lautstärke.
- `kern-ton.ts`: Toneffekte, Musik im Intro, kurze Erkennungsmelodien, Lautstärke.
- `kern-anzeige.ts`: Texte zeichnen, Kästen, große Schrift, Banner, kurze Einblendungen und die Testzeile.
- `kern-tutorial.ts`: Rahmen für das Tutorial.
- `kern-ablauf.ts`: Der Ablauf des Spiels vom Einschalten bis zum Spielende, die Menüs und die Hauptschleife.

Die Regeln des Spiels stehen ohne Bild und Ton in `regeln.ts`: Pakete, Muster, Strahl, Kombo, Punkte und Firewall.
Sie rechnen in festen Schritten von 10 ms und melden, was passiert ist, als Ereignisse; `spiel.ts` führt einen ganzen
Lauf und macht aus den Ereignissen Töne und Bilder. Die Wellen und Firewalls stehen als Tabellen in `wellen.ts`.
Alles, was man sieht, zeichnen `grafik.ts`, `spiel.ts`, `leiste.ts` und `kino.ts`.

## Bauen

- **Im Browser:** Öffne arcade.makecode.com, wähle „Importieren“ und öffne die Spieldatei `zahlenbaendiger.hex`. In der
  Spieldatei steckt der ganze Quelltext. Der Simulator zeigt das Spiel sofort.
- **Am Computer:** Mit dem Kommandozeilenwerkzeug von MakeCode (npm-Paket `makecode`) rufst du in diesem Ordner
  `makecode build` auf. Die Spieldatei für das Gerät liegt danach in `built/n3/binary.hex`.

## Auf das Gerät

Steck den Calliope mini 3 mit dem USB-Kabel an den Computer. Er erscheint als Laufwerk. Zieh die Spieldatei (`.hex`)
auf dieses Laufwerk; danach startet das Spiel von selbst. Der Bildschirm des GameKit hat 160 × 120 Pixel und 16 Farben.
Wenn du ein anderes Programm aufspielst, löscht MakeCode beim nächsten Start den gespeicherten Spielstand.

Dieses Spiel gibt es auch auf Englisch, Französisch und Spanisch. Alle vier Fassungen entstehen aus demselben
Ausgangsprojekt.
