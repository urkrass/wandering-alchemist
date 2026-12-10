"""Bake the character dialogue with Kokoro 1.0. Usage: python render.py MODEL VOICES.

Requires Node, ffmpeg with libopus, kokoro-onnx==0.6.1 and its CPU dependencies.
Model and voice file provenance are in README.md. Neither is shipped to browsers.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess

import numpy as np
import onnxruntime as ort
from kokoro_onnx import Kokoro

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]

# One consistent actor per character. Speeds and inter-sentence beats are directed
# independently so emotional lines have time to land without long empty tails.
TAKES = {
    "mara_start":  ("Mara",    "bf_emma",     "en-gb",  0.92, [0.21, 0.19, 0.33]),
    "mara_still":  ("Mara",    "bf_emma",     "en-gb",  0.97, [0.18, 0.25]),
    "mara_end":    ("Mara",    "bf_emma",     "en-gb",  0.90, [0.34, 0.25, 0.29]),
    "ines_garden": ("Ines",    "af_bella",    "en-us",  1.02, [0.18]),
    "neri_river":  ("Neri",    "bm_daniel",   "en-gb",  0.95, [0.21]),
    "neri_open":   ("Neri",    "bm_daniel",   "en-gb",  0.92, [0.24]),
    "elise_cedar": ("Elise",   "bf_isabella", "en-gb",  0.96, [0.25]),
}

# The guild encounters are baked separately to preserve the original chapter takes.
GUILD = {
    "guild_supplier": ("Ione", "af_nicole", "en-us", 1.00, [0.19]),
    "guild_glassblower": ("Ada", "bf_lily", "en-gb", 0.94, [0.15]),
    "guild_perfumer": ("Mara", "bf_emma", "en-gb", 0.95, [0.20]),
    "guild_bookseller": ("Lucia", "af_sarah", "en-us", 0.98, [0.22]),
    "guild_leaf": ("Elise", "bf_isabella", "en-gb", 0.94, [0.24])
}

def pcm_line(model, text, role, voice, lang, speed, beats):
    clips = []
    for i, sentence in enumerate(re.split(r"(?<=[.!?])\s+", text.strip())):
        phones = model.tokenizer.phonemize(sentence, lang)
        # The chest is raised by winding a wheel (verb). Keep the spoken words
        # identical to the subtitle while disambiguating this heteronym.
        if sentence.startswith("Wind the old wheel"):
            phones = re.sub(r"w[ˈˌ]?ɪnd", "wˈaɪnd", phones, count=1)
        audio, rate = model.create(phones, voice=voice, speed=speed, lang=lang, is_phonemes=True)
        audio = np.asarray(audio, dtype=np.float32)
        # Retain short natural onsets and decay after each recorded phrase.
        peaks = np.flatnonzero(np.abs(audio) > .002)
        if not peaks.size or not np.isfinite(audio).all():
            raise ValueError("Empty voice take for " + role)
        audio = audio[max(0, peaks[0]-int(.023*rate)):peaks[-1]+int(.060*rate)]
        fade = min(int(.009*rate), len(audio)//2)
        audio[:fade] *= np.linspace(0, 1, fade)
        audio[-fade:] *= np.linspace(1, 0, fade)
        if i:
            clips.append(np.zeros(round(beats[i-1]*rate),dtype=np.float32))
        clips.append(audio)
    return np.concatenate(clips), rate

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model")
    parser.add_argument("voices")
    parser.add_argument("--guild", action="store_true", help="Render only the expansion's field manuscript and merchant lines")
    args=parser.parse_args()
    opt=ort.SessionOptions()
    opt.intra_op_num_threads=2
    opt.inter_op_num_threads=1
    opt.log_severity_level=3
    inference=ort.InferenceSession(args.model,sess_options=opt,providers=["CPUExecutionProvider"])
    model=Kokoro.from_session(inference, args.voices)
    lines=json.loads(subprocess.check_output(["node","--input-type=module","-e",
        "import {voices} from './shared/chapter.js'; console.log(JSON.stringify(voices));"], cwd=ROOT))
    takes=TAKES
    narrations={"intro", "ending"}
    if args.guild:
        takes=GUILD
        narrations=set()
        guild_text = """import {MERCHANTS} from './shared/alchemy-trade.js';
        const texts=Object.fromEntries(Object.values(MERCHANTS).map(m=>['guild_'+m.id,m.description.slice(1,-1)]));
        texts.guild_leaf='Look at the bond beside the oxygen. That little bridge is what I came here to find.';
        console.log(JSON.stringify(texts));"""
        lines=json.loads(subprocess.check_output(["node","--input-type=module","-e",guild_text], cwd=ROOT))
    assert lines.keys()==takes.keys() | narrations,"Update the cast when adding or removing lines."
    manifest=HERE/"lines.json"
    existing=json.loads(manifest.read_text(encoding="utf-8"))
    records={k:v for k,v in existing.items() if k not in lines}
    for name,text in lines.items():
        if name in narrations:
            records[name]={**existing[name], "text":text}
            continue
        role,voice,lang,speed,beats=takes[name]
        samples,rate=pcm_line(model,text,role,voice,lang,speed,beats)
        file=HERE/(name+".ogg")
        audio_filter="highpass=f=64,loudnorm=I=-18:TP=-2.0:LRA=7"
        subprocess.run(["ffmpeg","-y","-loglevel","error","-f","f32le","-ar",str(rate),"-ac","1","-i","pipe:0",
            "-af",audio_filter,"-ar","48000","-ac","1","-c:a","libopus","-application","audio","-b:a","48k",
            "-metadata","title="+name,"-metadata","artist=The Wandering Alchemist",str(file)],
            input=samples.astype("<f4").tobytes(),check=True)
        duration=round(len(samples)/rate,3)
        records[name]={"speaker":role,"voice":voice,"seconds":duration,"text":text}
        print(name,voice,duration,flush=True)
    manifest.write_text(json.dumps(records,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    for path in [args.model,args.voices]:
        print(Path(path).name,hashlib.file_digest(open(path,"rb"),"sha256").hexdigest())
if __name__=="__main__":
    main()
