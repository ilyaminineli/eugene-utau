# Releases & Future Eugene Revisions

## Current releases

### 友人 — Original

Released 12 June 2026.

- Release archive: `Eugene_JP.zip`
- [GitHub release](https://github.com/ilyaminineli/eugene-utau/releases/tag/release)
- [BowlRoll distribution](https://bowlroll.net/file/354839)

**Creator-confirmed subbanks and tone ranges**

| Subbank suffix | Tone range |
| -------------- | ---------- |
| `_A4`          | G4–B7      |
| `_A3`          | G#3–B7     |
| `F3`           | C1–F#4     |

The GitHub release summary lists the three pitch labels as `_A4`, `_A3` and `_F3`, but does not publish range endpoints. Its third label differs from the creator-confirmed `F3` spelling shown here. The original package's configuration files are not tracked in this repository; check the original archive's metadata before changing that spelling.

### 友人RE — Eugene:RE v2.0

Released 05 October 2026.

- Release archive: `EugeneRE.zip`
- [GitHub release](https://github.com/ilyaminineli/eugene-utau/releases/tag/%E5%8F%8B%E4%BA%BARE)
- [BowlRoll distribution](https://bowlroll.net/file/361801)

**Subbanks and tone ranges**

| Subbank suffix | Tone range |
| -------------- | ---------- |
| `_G4`          | F4–B7      |
| `_F3`          | D#3–E4     |
| `_B2`          | C1–D3      |

The RE values match the `character.yaml` subbank suffixes and `tone_ranges` in the packaged bank; the package's `readme.txt` repeats the same pitch/range pairs.

Other documented details:

- Japanese CVVC, Romaji-encoded
- 44.1 kHz / 16-bit samples
- Approximate sample size: 500 MB
- Expanded phonetic coverage and additional consonants
- Breath, vocal fry, rough textures and expressive material
- Moresampler expression support

## Future revisions

Future versions may add pitch layers, aliases, expression material, compatibility improvements, validation, demos and other documented enhancements. These are future possibilities only and are not part of the current releases.

## Revision model

### v1.x

Maintenance releases for the original generation.

### v2.x

Major expansions such as 友人RE. Each major revision is preserved as its own reproducible release.

## Principle

Enhance Eugene's expressive capabilities without replacing the recognizable character of the original voice.
