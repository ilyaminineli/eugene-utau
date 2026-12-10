# 友人 (Eugene) / 友人RE — Japanese UTAU Voicebanks

Repository for **友人 (Eugene)** and **友人RE (Eugene:RE)** by **Ilya Minin (Eli)**.

> **The Friend You Hear Differently.**

The repository contains two Japanese CVVC recordings of the same character: the original 友人 voicebank and the later 友人RE release. Both remain available separately.

## Voicebank Line

### 友人 — Original

The original Japanese CVVC voicebank remains available as its own release.

- Engine: UTAU / OpenUtau
- Language: Japanese
- Recording: Japanese CVVC

**Subbanks and ranges**

| Subbank / pitch | Range  |
| --------------- | ------ |
| `_A4`           | G4–B7  |
| `_A3`           | G#3–B7 |
| `F3`            | C1–F#4 |

The creator-confirmed specification uses `F3` for the third suffix; the GitHub release summary lists `_F3`. The original package metadata is not tracked here, so the packaged alias is not independently verified. See [VOICEBANK.md](docs/VOICEBANK.md) for the source note.

- Recommended tools: TIPS, Moresampler, WORLDLINE-R, wavtool4vcv

See [Character](eugene.html) and [Technical Specification](docs/VOICEBANK.md).

### 友人RE — Eugene:RE

**Version v2.0 · Released 05 October 2026**

友人RE is the second recording of the same character. It adds phonetic material, breath and vocal-fry samples, rougher textures and non-speech vocal sounds. The original bank remains available as a separate release.

#### RE specifications

| Property            | Official value                   |
| ------------------- | -------------------------------- |
| Name                | 友人RE (Eugene:RE)               |
| Version             | v2.0                             |
| Engine              | UTAU / OpenUtau                  |
| Language            | Japanese                         |
| Recording           | CVVC                             |
| Encoding            | Romaji-encoded, CVVC aliased     |
| Samples             | 44.1kHz / 16-bit                 |
| Approx. sample size | ~500MB                           |
| Recommended         | Moresampler / TIPS / WORLDLINE-R |

**Subbanks and ranges**

| Subbank / pitch | Range  |
| --------------- | ------ |
| `_G4`           | F4–B7  |
| `_F3`           | D#3–E4 |
| `_B2`           | C1–D3  |

## Quick Links

- [Official Website](https://ilyaminineli.github.io/eugene-utau/)
- [Download / Releases](https://github.com/ilyaminineli/eugene-utau/releases)
- [BowlRoll — original 友人](https://bowlroll.net/file/354839)
- [UTAU Wiki](https://utau.fandom.com/wiki/%E5%8F%8B%E4%BA%BA)
- [友人RE archive](eugene-re.html)
- [Documentation](docs/README.md)
- [Official Manual](docs/MANUAL.md)
- [Technical Specifications](docs/VOICEBANK.md)
- [Character](docs/CHARACTER.md)
- [Media Archive](docs/MEDIA.md)
- [Release History](docs/RELEASES.md)
- [Terms of Use](TERMS.md)
- [Machine-readable Metadata](voicebank.json)

## About 友人RE

友人RE is the second recording of the character, with a warm, gentle voice and additional phonetic and expressive samples. The original 友人 remains available as a separate generation.

## Installation

1. Download the desired release from [GitHub Releases](https://github.com/ilyaminineli/eugene-utau/releases).
2. Extract the voicebank archive.
3. Install it into UTAU's `voice` directory or import it into OpenUtau according to your usual workflow.

## Usage

For 友人RE, start with **Moresampler** or **TIPS**. WORLDLINE-R is also recommended.

The bank is listed for dark pop, industrial and experimental material, including melancholic and lyrical arrangements.

## Terms of Use

The canonical rules are maintained in [TERMS.md](TERMS.md). For 友人RE, the voicebank name must be credited as **友人RE** or **Eugene:RE**, and the author as **Ilya Minin (Eli)**.

Sexual, political or religious content requires author permission. Violent content is permitted. Criminal/illegal content, explicit underage sexual content, bigotry/hate and violations of UTAU's usage policy are prohibited.

Commercial use requires contacting the author. The voicebank and included assets may not be used in NFT or cryptocurrency projects.

## Credits

- **Creator:** Ilya Minin (Eli)
- **Voice Provider:** Possum Eugene
- **Character Design:** Ilya Minin (Eli)
- **OTO / Technical:** eikton

## Character

友人 is a non-binary character using he/him pronouns. The character's themes include memory, disappearance and unfinished things. The original and RE voicebanks are separate recordings of the same character.

The RE release uses a new recording set while keeping the same character.

## Repository Structure

- `docs/` — canonical documentation and history
- `assets/` — character and promotional material
- `voicebank.json` — machine-readable family metadata
- `TERMS.md` — canonical terms
- `index.html`, `info.html`, `download.html`, `eugene-re.html`, `changelog.html`, `contact.html` — GitHub Pages site
- `sample.wav`, `solfege.wav` — audio samples

## Contact

- **Ilya Minin (Eli):** <https://t.me/ilyaminineli>
- **eikton:** <https://t.me/e1kton>

## Source of Truth

Use the generation-specific manual/specification and terms as the canonical source for technical values and permissions. The repository pages should reference those documents rather than maintaining competing values.
