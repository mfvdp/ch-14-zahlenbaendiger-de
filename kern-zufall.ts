// Vorlage: Zufallszahlen aus einem Startwert (Verfahren xorshift32).
// Derselbe Startwert ergibt immer dieselben Zahlen. So sind Aufträge und Tutorial jedes Mal gleich,
// und die Prüfprogramme auf dem Computer rechnen genau wie das Spiel. Nur neuerStartwert() nutzt das Gerät.
// Beispiel: const z = new Zufall.Generator(startwert); z.naechste(), z.zwischen(min, max), z.chance(promille).

namespace Zufall {
    export class Generator {
        private s: number
        constructor(startwert: number) { this.s = (startwert | 0) == 0 ? 0x9e3779b9 : (startwert | 0) }
        naechste(): number {        // 0 bis 2^31-1
            let x = this.s
            x ^= x << 13; x ^= x >>> 17; x ^= x << 5
            this.s = x | 0
            return this.s & 0x7fffffff
        }
        zwischen(min: number, max: number): number { return min + this.naechste() % (max - min + 1) }
        chance(promille: number): boolean { return this.naechste() % 1000 < promille }
    }
    export function neuerStartwert(): number { return randint(1, 0x7ffffffe) } // echter Zufall vom Gerät
}
