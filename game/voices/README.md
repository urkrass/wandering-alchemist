# Voices of First Ferry

The game plays prerecorded dialogue and narration. The chapter dialogue uses the text in `shared/chapter.js`. The Spring in a Bottle opening uses the approved ElevenLabs v4 take in `game/art/opening/spring-voice.ogg`, with scene and caption timing in `spring-cues.json`. Its ambient and chest sounds are separate tracks, with no music. The game plays these bundled recordings locally.

| Role | Voice preset | Direction |
| --- | --- | --- |
| Chapter and legacy opening narrator | Pocket TTS `charles` | Leaves room for the spring ritual to sink in before the story turns to Elise's notes and Mara. |
| Mara | Kokoro `bf_emma` | Measured phrasing for the perfumer. The last line leaves space between recollections. |
| Ines | Kokoro `af_bella` | A quicker, clear delivery in the lavender garden. |
| Neri | Kokoro `bm_daniel` | Direct and practical at the sluice, then slower on discovering the intact jar. |
| Elise | Kokoro `bf_isabella` | An intimate reading of the inscription on the ferry board. |

The filenames match the nine keys in `voices`, and `lines.json` records each line's exact text and duration. The seven character tracks use 48 kbit/s mono Opus. The three narrator tracks use 64 kbit/s mono Opus. Each narration is a continuous reading with a 60 Hz high-pass filter and a single level adjustment. The word “wind” at the sluice uses its verb pronunciation.

## Model and generation provenance

- Pocket TTS 4.0.1 synthesized the narrator with the English October 2026 model and the published `charles` preset. The MIT runtime and CC BY 4.0 preset-only weights come from Kyutai. The preset is derived from CSTR VCTK Corpus v0.92 by Junichi Yamagishi, Christophe Veaux and Kirsten MacDonald, University of Edinburgh, under CC BY 4.0. [Runtime](https://github.com/kyutai-labs/pocket-tts) · [Preset-only weights](https://huggingface.co/kyutai/pocket-tts-without-voice-cloning/tree/a7056f505a4a8ca72d8b5fb1440071d6f1a35739) · [Kyutai voice presets](https://huggingface.co/kyutai/tts-voices) · [CSTR VCTK Corpus](https://doi.org/10.7488/ds/2645) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [Kokoro-82M v1.0](https://huggingface.co/hexgrad/Kokoro-82M) and its released voice presets are supplied under Apache-2.0. The [cast list](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md) documents the presets. The original audio model card credits [Koniwa tnc](https://github.com/koniwa/koniwa) under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) and the [SIWIS corpus](https://datashare.ed.ac.uk/handle/10283/2353) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) among its training sources.
- The local inference wrapper [kokoro-onnx 0.6.1](https://github.com/thewh1teagle/kokoro-onnx) is MIT-licensed. Its [model-files-v1.0 release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) supplies the fp16 CPU-compatible model and voices. The game includes the generated recordings and the generator source. The voice model, phonemizer and synthesis runtime are development dependencies, obtained separately if regenerating the cast.
- The published dialogue text is original. This production used the released presets with no recordings of students, staff or named performers. No paid service or recurring generation fee is required.

## Reproduce

Install Python 3.12, `kokoro-onnx==0.6.1`, Node and FFmpeg with libopus. Download `kokoro-v1.0.fp16.onnx` and `voices-v1.0.bin` from the model-files-v1.0 release. Run `python game/voices/render.py /path/to/kokoro-v1.0.fp16.onnx /path/to/voices-v1.0.bin`. The script reads the chapter module and writes the seven character Ogg files and updated dialogue manifest.

For the narrator, install CPU PyTorch 2.8 and `pocket-tts==4.0.1` in a Python 3.12 environment. Run `HF_HUB_DISABLE_IMPLICIT_TOKEN=1 python scripts/render-narration.py` at the repository root with FFmpeg and libopus available. The first run downloads the public preset-only model and voice state. The script writes the narration and exact track durations. This script writes the chapter readings and legacy opening. Updating the active cinematic requires aligning its bundled take with `game/art/opening/spring-cues.json`.

| Input | SHA-256 |
| --- | --- |
| kokoro-v1.0.fp16.onnx | c1610a859f3bdea01107e73e50100685af38fff88f5cd8e5c56df109ec880204 |
| voices-v1.0.bin | bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d |

## Recording checks

FFmpeg decoded all three finished narration files. Whisper base.en recovered the complete script for each of them without a source-text prompt. The legacy 19.09-second opening cuts between spoken beats. The next lines enter about a quarter of a second after the camera cuts. True peaks in the decoded tracks ranged from −2.0 to −1.7 dBFS. The separate character-track transcript recovered the directions for the wheel and latch and rendered “round” as “around” in Ines’s line. These checks cover decoding, loudness, transcription and timing.

## The alchemical workshop

The five new guild recordings use the same local Kokoro model, levels and encoding as the village cast. Mara and Elise retain their chapter voices. Ione uses af_nicole, Ada uses bf_lily and Lucia uses af_sarah. The four merchants read their in-world greetings on the first visit of a session. Elise reads the handwritten observation when her leaf is recovered. Subtitles and the existing voice volume setting apply. To regenerate this group, append `--guild` to the character render command above.
