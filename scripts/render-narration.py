"""Record directed opening and closing narration with the game's Kokoro narrator.

Run with Kokoro ONNX 0.6.1, NumPy and an FFmpeg build with libopus and rubberband.
Arguments are the Kokoro 1.0 ONNX model and voices file documented in game/voices.
"""
import argparse
import json
from pathlib import Path
import subprocess

from kokoro_onnx import Kokoro
import numpy as np
import onnxruntime as ort


ROOT = Path(__file__).resolve().parents[1]
OPENING = ROOT / 'game' / 'art' / 'opening'
VOICES = ROOT / 'game' / 'voices'
RATE = 24000
VOICE = 'bm_fable'
LANGUAGE = 'en-gb'

# Pitch in semitones and gain in dB, from onset to tail. Record the clauses
# separately to give the title, the loss and the invitation their own beats.
PERFORMANCE = {
    'landing': (
        .50, .38,
        [
            ('Each spring, the ferry brought the village the scent of Elise’s perfume.',
             .98, .22, [.4, 1.45, .15, .75, -.40], [-.8, .4, .2, -.3, -1.7]),
            ('She called it… First Ferry.',
             .94, 0, [-.5, .1, 1.72, .95, -.22], [-1.0, -.6, .8, .4, -1.2])
        ]
    ),
    'recipe': (
        .31, .34,
        [
            ('This year… the perfume is gone.',
             .90, .29, [-1.6, -1.75, -1.60, -2.35, -2.75], [-1.9, -1.5, -.3, -1.1, -2.1]),
            ('All that remains are clues in her notes and samples.',
             1.00, 0, [-1.45, -1.00, .70, .35, -.65], [-1.5, -.7, .7, .15, -1.05])
        ]
    ),
    'mara': (
        .34, .68,
        [
            ('Find her sister Mara at the perfumery.',
             1.02, .30, [.45, .9, 1.45, .45, -.2], [.0, .5, .8, .35, -.9]),
            ('Help her bring First Ferry back.',
             .95, 0, [.3, .75, 1.35, 1.05, -.45], [.45, .35, 1.0, .95, -1.15])
        ]
    ),
    'ending': (
        .24, .36,
        [
            ('The next ferry carried no formula.',
             .96, .36, [.35, 1.0, .26, .03, -.65], [-.8, .45, .0, -.3, -1.45]),
            ('A small bottle crossed in every coat.',
             .94, 0, [.25, .9, 1.35, .12, -.86], [-.35, .1, .8, -.4, -2.2])
        ]
    )
}


def ffmpeg_for_pcm(audio, filters):
    data = subprocess.check_output(
        ['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1',
         '-i', 'pipe:0', '-af', filters, '-f', 'f32le', 'pipe:1'],
        input=audio.astype('<f4').tobytes()
    )
    return np.frombuffer(data, dtype='<f4').copy()


def process_phrase(model, words, speed, pitch, gain):
    phones = model.tokenizer.phonemize(words, LANGUAGE)
    audio, rate = model.create(
        phones, voice=VOICE, speed=speed, lang=LANGUAGE, is_phonemes=True,
        sentence_pause=.25, clause_pause=.16
    )
    assert rate == RATE
    # Kokoro provides the pronunciation and native F0. The pitch automation
    # adds a gentle contour without shifting the speaker's vowel formants.
    length = len(audio) / RATE
    steps = np.arange(.075, length, .075)
    bend = np.interp(steps / length, np.linspace(0, 1, len(pitch)), pitch)
    commands = ';'.join(f'{at:.3f} rubberband pitch {2 ** (shift / 12):.6f}'
                        for at, shift in zip(steps, bend))
    audio = ffmpeg_for_pcm(audio,
        f"asendcmd=c='{commands}',rubberband=pitch={2 ** (pitch[0] / 12):.6f}:"
        'formant=preserved:pitchq=consistency:smoothing=on'
    )
    peaks = np.flatnonzero(np.abs(audio) > .002)
    if not peaks.size or not np.isfinite(audio).all():
        raise ValueError('Empty narration take')
    audio = audio[max(0, peaks[0] - 480):min(len(audio), peaks[-1] + 1250)]
    envelope = np.interp(np.linspace(0, 1, len(audio)), np.linspace(0, 1, len(gain)), gain)
    audio *= 10 ** (envelope / 20)
    fade = min(round(.009 * RATE), len(audio)//2)
    audio[:fade] *= np.linspace(0, 1, fade)
    audio[-fade:] *= np.linspace(1, 0, fade)
    return audio


def silence(seconds):
    return np.zeros(round(seconds * RATE), dtype=np.float32)


def record(model, cue):
    lead, tail, takes = PERFORMANCE[cue]
    track = [silence(lead)]
    for words, speed, beat, pitch, gain in takes:
        track.append(process_phrase(model, words, speed, pitch, gain))
        if beat:
            track.append(silence(beat))
    track.append(silence(tail))
    return np.concatenate(track)


def export(audio, path, title):
    subprocess.run(
        ['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1',
         '-i', 'pipe:0', '-af', 'highpass=f=64,loudnorm=I=-18:TP=-2.0:LRA=7',
         '-ar', '48000', '-ac', '1', '-c:a', 'libopus', '-b:a', '48k',
         '-metadata', f'title={title}', '-metadata', 'artist=The Wandering Alchemist',
         str(path)],
        input=audio.astype('<f4').tobytes(), check=True
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('model')
    parser.add_argument('voices')
    args = parser.parse_args()
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    options.inter_op_num_threads = 1
    options.log_severity_level = 3
    session = ort.InferenceSession(args.model, sess_options=options, providers=['CPUExecutionProvider'])
    model = Kokoro.from_session(session, args.voices)
    track = []

    cues = json.loads((OPENING / 'cues.json').read_text(encoding='utf-8'))
    samples = 0
    for shot in cues['shots']:
        shot['start'] = round(samples / RATE, 4)
        take = record(model, shot['id'])
        track.append(take)
        samples += len(take)
    cues['duration'] = round(samples / RATE, 4)
    export(np.concatenate(track), OPENING / 'narration.ogg', 'First Ferry — opening narration')
    (OPENING / 'cues.json').write_text(json.dumps(cues, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')

    lines = json.loads((VOICES / 'lines.json').read_text(encoding='utf-8'))
    close = record(model, 'ending')
    lines['ending']['seconds'] = round(len(close) / RATE, 3)
    export(close, VOICES / 'ending.ogg', 'First Ferry — closing narration')
    (VOICES / 'lines.json').write_text(json.dumps(lines, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')


if __name__ == '__main__':
    main()
