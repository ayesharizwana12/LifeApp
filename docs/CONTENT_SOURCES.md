# Content sources

No Quranic text, translation or explanation in this app was written by an AI. The code copies source text without editing it, and a test compares it with a stored checksum.

| Content | Source | Terms |
| --- | --- | --- |
| Quranic Arabic, Uthmani script, Hafs | The Noble Quran Encyclopedia, [QuranEnc.com](https://quranenc.com), taken from the `quran-json` package 3.1.2 | May be republished unmodified, with credit, the version, and kept up to date |
| English translation | Marmaduke Pickthall, *The Meaning of the Glorious Koran*, 1930, digital copy from [Tanzil](https://tanzil.net/trans/) | Public domain in the United States since 2026. Check your own country before a public release |
| Surah names, counts, place of revelation | [Tanzil](https://tanzil.net) metadata | Creative Commons Attribution |
| Quran font | KFGQPC HAFS Uthmanic Script, [King Fahd Complex](https://qurancomplex.gov.sa/fonts) | Free to use and distribute. May not be modified or sold. Text in `assets/fonts/LICENSE-UthmanicHafs.txt` |
| Prayer times | [adhan](https://github.com/batoulapps/adhan-js), calculated on the phone | MIT |
| Marcellus, Figtree | Google Fonts | SIL Open Font License |
| Scene, avatar, icons | Drawn in code for this app | Own work |

## How the text was checked

1. All 6,236 ayat were compared, letter by letter and mark by mark, with a second edition (Tanzil Uthmani 1.0.2).
2. The letters differ in two places, 12:39 and 12:41. There the older Tanzil edition has spelling errors that [Tanzil corrected in version 1.1](https://tanzil.net/docs/text_updates), so the QuranEnc text was used.
3. Two copies of the Pickthall translation were compared. `scripts/build-quran-content.py` prints any difference and stops on any unexplained Arabic one.
4. Every ayah was run through the font to confirm that no mark is missing. One mark, in 11:41, exists only in the 2011 release of the same font, so that ayah uses it.

These are mechanical checks. **A person who knows the mushaf well should read through the app before it is shared widely.**

## Quiz questions

They are assembled from the bundled text: match an ayah with its translation, or pick the ayah that comes next. Nothing is interpreted.

## Not included, and shown as unavailable

Tafsir, context of revelation, hadith, recitation audio, word-by-word meanings, tajweed lessons and selected duas. Each needs a licensed source, and the lessons need a qualified reviewer.

## Before a public release

Tell QuranEnc about the use and confirm the edition number, get a modern translation if wanted (most need written permission), and check for text updates.
