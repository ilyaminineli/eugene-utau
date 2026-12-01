# 友人 (Eugene) / 友人RE — Voicebank Specification

This is the technical reference for both released generations. The generations are separate recordings of the same character and remain separate downloads.

## How to read the subbank data

The **subbank suffix** is the alias used by the bank metadata. The **range** is the tone range assigned to that subbank. Do not infer the alias from a sample-folder name: in the RE package, for example, the audio folders are named `G4`, `F3` and `B2`, while the packaged `character.yaml` assigns the suffixes `_G4`, `_F3` and `_B2`.

## Generation 1 — 友人

- Engine: UTAU / OpenUtau
- Language: Japanese
- Recording: Japanese CVVC
- Encoding: Romaji-encoded
- Aliasing: CVVC

### Subbanks and tone ranges

| Subbank suffix | Tone range |
| -------------- | ---------- |
| `_A4`          | G4–B7      |
| `_A3`          | G#3–B7     |
| `F3`           | C1–F#4     |

- Optimum BPM: 70–120
- Genres: dark pop, industrial and experimental
- Documented strengths: consonant clarity, high register and bass

**Source status:** The ranges and the third suffix spelling above follow the creator-confirmed original-bank specification. The public [original release](https://github.com/ilyaminineli/eugene-utau/releases/tag/release) lists the pitch labels as `_A4`, `_A3` and `_F3`, but does not publish the tone-range endpoints. Its third label therefore differs from the `F3` spelling recorded above. The original package's `character.yaml`, `prefix.map` and `oto.ini` are not tracked in this repository, so that final suffix spelling still needs a direct check against the original archive before it is treated as independently package-verified. Do not silently normalize it to `_F3`.

## Generation 2 — 友人RE

**友人RE (Eugene:RE) · v2.0 · Released 05 October 2026**

### Basic information

| Field                      | Value              |
| -------------------------- | ------------------ |
| Name                       | 友人RE (Eugene:RE) |
| Voice provider             | Possum Eugene      |
| Creator / character design | Ilya Minin (Eli)   |
| OTO / technical            | eikton             |
| Engine                     | UTAU / OpenUtau    |
| Language                   | Japanese           |
| Recording                  | Japanese CVVC      |
| Encoding                   | Romaji-encoded     |
| Sample format              | 44.1 kHz / 16-bit  |
| Approximate sample size    | 500 MB             |

### Subbanks and tone ranges

| Subbank suffix in `character.yaml` | Tone range |
| ---------------------------------- | ---------- |
| `_G4`                              | F4–B7      |
| `_F3`                              | D#3–E4     |
| `_B2`                              | C1–D3      |

**Source status:** These suffixes and ranges were checked against the RE package's `character.yaml`; the packaged `readme.txt` independently repeats the same three pitch/range pairs. The archive's sample directories use the shorter folder names `G4`, `F3` and `B2`; those directory names are not a replacement for the metadata suffixes shown in the table.

### Recorded material and features

The RE package includes the main Japanese CVVC recording, additional phonetic material and consonant releases, plus:

- long vowels
- glottal stops
- vocal fry
- breath and exhale samples
- additional nasal and consonant material
- L, V and TH material
- English R and trilled R material
- laughs, giggles, sobs, coughs, throat sounds and gasps

### Recommended setup

- OpenUtau 0.10+ (Windows / Linux)
- 4 GB+ RAM
- Moresampler or TIPS; WORLDLINE-R is also listed
- Moresampler expressions: Breathiness, Tension and Growl, among others

## Credits

- Creator: Ilya Minin (Eli)
- Voice provider: Possum Eugene
- Character design: Ilya Minin (Eli)
- OTO / technical: eikton

## Release sources

- [Original 友人 release](https://github.com/ilyaminineli/eugene-utau/releases/tag/release)
- [友人RE v2.0 release](https://github.com/ilyaminineli/eugene-utau/releases/tag/%E5%8F%8B%E4%BA%BARE)
- [Machine-readable family metadata](../voicebank.json)
