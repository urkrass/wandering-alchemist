"""Bake First Ferry's narrator with the Pocket TTS English Charles preset.

Requires pocket-tts==4.0.1, CPU PyTorch and FFmpeg with libopus. Voice provenance
and directions for adjusting the cinematic cue times are in game/voices/README.md.
"""
import json
from pathlib import Path
import re
import subprocess

from pocket_tts import TTSModel
import torch


ROOT = Path(__file__).resolve().parents[1]
OPENING = ROOT / 'game' / 'art' / 'opening'
VOICES = ROOT / 'game' / 'voices'
PRESET = 'charles'
HIGH_PASS = 'highpass=f=60'


def write_manifest(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def record(model, state, text, *, seed, lead, tail):
    torch.manual_seed(seed)
    # Each script is read in one continuous take. Within-scene pacing and
    # emphasis come from the narrator's delivery across complete sentences.
    audio = model.generate_audio(state, text, copy_state=True, max_tokens=512)
    if not audio.numel() or not torch.isfinite(audio).all() or audio.abs().max() < .001:
        raise ValueError('Empty narrator take')
    padding = round(lead * model.sample_rate), round(tail * model.sample_rate)
    return torch.nn.functional.pad(audio, padding)


def export(audio, rate, path, title):
    pcm = audio.detach().numpy().astype('<f4', copy=False).tobytes()
    source = ['-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', 'pipe:0']
    probe = subprocess.run(
        ['ffmpeg', '-hide_banner', *source, '-af',
         f'{HIGH_PASS},loudnorm=I=-18:TP=-2:print_format=json', '-f', 'null', '-'],
        input=pcm, stderr=subprocess.PIPE, check=True
    )
    measured = json.loads(re.search(rb'\{[^{}]+\}', probe.stderr).group())
    gain = min(-18 - float(measured['input_i']), -2 - float(measured['input_tp']))
    # Apply one gain to the entire take to keep quiet beats and emphasis intact.
    subprocess.run(
        ['ffmpeg', '-y', '-v', 'error', *source, '-af', f'{HIGH_PASS},volume={gain:.2f}dB',
         '-ar', '48000', '-c:a', 'libopus', '-application', 'audio', '-b:a', '64k',
         '-metadata', f'title={title}', '-metadata', 'artist=The Wandering Alchemist', str(path)],
        input=pcm, check=True
    )
    return round(audio.numel() / rate, 3)


def main():
    torch.set_num_threads(3)
    torch.set_num_interop_threads(1)
    model = TTSModel.load_model(language='english', temp=.34)
    state = model.get_state_for_audio_prompt(PRESET)
    rate = model.sample_rate

    cue_path = OPENING / 'cues.json'
    cues = json.loads(cue_path.read_text(encoding='utf-8'))
    opening = record(model, state, ' '.join(shot['text'] for shot in cues['shots']),
                     seed=12, lead=.38, tail=.95)
    duration = opening.numel() / rate
    starts = [shot['start'] for shot in cues['shots']]
    if not starts or starts[0] != 0 or starts != sorted(set(starts)) or starts[-1] >= duration:
        raise ValueError('Opening cues must start at zero and increase within the take')

    line_path = VOICES / 'lines.json'
    lines = json.loads(line_path.read_text(encoding='utf-8'))
    takes = {}
    for name, seed in [('intro', 12), ('ending', 37)]:
        takes[name] = record(model, state, lines[name]['text'], seed=seed, lead=.14, tail=.30)

    cues['duration'] = export(opening, rate, OPENING / 'narration.ogg', 'First Ferry — opening narration')
    write_manifest(cue_path, cues)
    for name, take in takes.items():
        lines[name]['voice'] = f'pocket-tts:{PRESET}'
        lines[name]['seconds'] = export(take, rate, VOICES / f'{name}.ogg', f'First Ferry — {name}')
    write_manifest(line_path, lines)


if __name__ == '__main__':
    main()
