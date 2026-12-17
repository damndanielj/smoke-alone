# Smoke Alone

*You'll never smoke alone.*

Una piazza virtuale in pixel art, vista dall'alto, dove ti colleghi mentre fumi
e vedi chi altro è lì in quel momento. Pensata per il telefono, in verticale.

## Come provarla

Apri `index.html` nel browser. Non servono installazioni: è HTML, CSS e
JavaScript semplici, con un `<canvas>`.

## Struttura

| File | Cosa contiene |
| --- | --- |
| `index.html` | struttura delle schermate |
| `style.css` | stili e colori (dalla guida di design) |
| `js/piazza.js` | piazza, panchine, alberi, lampioni, cestino |
| `js/omini.js` | i personaggi, disegnati a griglia di pixel |
| `js/logo.js` | il logo in pixel art |
| `js/audio.js` | radio a 8 bit ed effetti sonori, generati dalla pagina |
| `js/caricamento.js` | schermata di caricamento |
| `js/dialoghi.js` | **tutti i testi delle conversazioni** (si possono modificare) |
| `js/config.js` | **indirizzo e chiave pubblica di Supabase** (vuoto = modalità prova) |
| `js/rete.js` | la piazza online: presenza, frasi in panchina, mozziconi e firme condivisi |
| `js/gioco.js` | movimento, conversazioni, mozziconi, sessione |
| `js/personaggio.js` | schermata "Crea il tuo personaggio" |
| `js/main.js` | tocchi, pulsanti e ciclo di disegno |
| `supabase/setup.sql` | il database da incollare in Supabase |
| `supabase/LEGGIMI.md` | **come attivare l'online** e la struttura dei dati |
| `fonts/` | font Silkscreen (licenza SIL OFL, vedi `fonts/OFL.txt`) |
| `originale/` | il primo prototipo, per riferimento |

## Tappe

1. Prototipo migliorato, senza server: **fatta**
2. Online con Supabase (presenza in tempo reale, conversazioni, mozziconi, firme)
3. Pubblicazione su GitHub Pages
