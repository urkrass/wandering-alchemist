# Voices of First Ferry

Nine original, pre-rendered dialogue takes use the chapter text in `shared/chapter.js`. The game downloads the audio during play. Speech synthesis runs only during asset production.

| Role | Kokoro preset | Direction |
| --- | --- | --- |
| Narrator | bm_fable | The storyteller introduces the old custom, then returns for the epilogue. |
| Mara | bf_emma | Measured phrasing for the perfumer. The last line leaves space between recollections. |
| Ines | af_bella | A quicker, clear delivery in the lavender garden. |
| Neri | bm_daniel | Direct and practical at the sluice, then slower on discovering the intact jar. |
| Elise | bf_isabella | An intimate reading of the inscription on the ferry board. |

The filenames match the nine keys in `voices`. Exact subtitles and durations are in `lines.json`. The nine in-game recordings total 55.8 seconds. Each is mono Opus, encoded in Ogg at 48 kbit/s from 24 kHz synthesis. The mix uses a 64 Hz high-pass filter, programme loudness normalization and short natural pauses. The word “wind” at the sluice uses its verb pronunciation.

## Model and generation provenance

- [Kokoro-82M v1.0](https://huggingface.co/hexgrad/Kokoro-82M) and its released voice presets are supplied under Apache-2.0. The [cast list](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md) documents the presets. The original audio model card credits [Koniwa tnc](https://github.com/koniwa/koniwa) under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) and the [SIWIS corpus](https://datashare.ed.ac.uk/handle/10283/2353) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) among its training sources.
- The local inference wrapper [kokoro-onnx 0.6.1](https://github.com/thewh1teagle/kokoro-onnx) is MIT-licensed. Its [model-files-v1.0 release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) supplies the fp16 CPU-compatible model and voices. The game includes the generated recordings and the generator source. The voice model, phonemizer and synthesis runtime are development dependencies, obtained separately if regenerating the cast.
- The published dialogue text is original. This production used the released presets with no recordings of students, staff or named performers. No paid service or recurring generation fee is required.

## Reproduce

Install Python 3.12, `kokoro-onnx==0.6.1`, Node and FFmpeg with libopus. Download `kokoro-v1.0.fp16.onnx` and `voices-v1.0.bin` from the model-files-v1.0 release. Run `python game/voices/render.py /path/to/kokoro-v1.0.fp16.onnx /path/to/voices-v1.0.bin`. The script gets its dialogue directly from the authoritative chapter module and emits the Ogg recordings and manifest beside this file.

The opening cinematic uses a separately directed recording of the same narrator. Run `python scripts/render-narration.py /path/to/kokoro-v1.0.fp16.onnx /path/to/voices-v1.0.bin` from the repository root after the chapter render. The script uses FFmpeg with rubberband for formant-preserving pitch changes, records the opening and epilogue, and synchronizes both cue files to the revised audio.

| Input | SHA-256 |
| --- | --- |
| kokoro-v1.0.fp16.onnx | c1610a859f3bdea01107e73e50100685af38fff88f5cd8e5c56df109ec880204 |
| voices-v1.0.bin | bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d |

## Recording checks

All nine finished files were decoded with FFmpeg. A separate English speech recognizer (faster-whisper 1.2.1, Whisper base.en on CPU) transcribed the decoded Opus mixes without being given the source text. The first ferryman take blurred “flood chest”. Three readings were compared and both Neri lines were recast with bm_daniel. The final transcription recovered all instructional wording for the wheel and latch. Across the cast, eight of nine scripts matched after ignoring punctuation and capitalization; the recognizer transcribed “round” as “around” in Ines’s line. The measured sample peaks of the nine decoded recordings stayed below 0.82 full scale. These are acoustic and recognition checks. No human listening panel participated.
