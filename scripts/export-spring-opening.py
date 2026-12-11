#!/usr/bin/env python3
"""Export the editable miniature geometry as the browser's opening-scene mesh pack.

Run with NumPy and Pillow installed and pass a Cormorant Garamond Bold TTF.
The output contains static meshes and poses. The game animates their transforms
and renders lighting, shadows, camera moves, and focus live.
"""

from argparse import ArgumentParser
import gzip
from pathlib import Path
from struct import pack

import numpy as np
from PIL import Image, ImageDraw, ImageFont

import spring_geometry as models


OUTPUT = Path(__file__).resolve().parents[1] / "game" / "art" / "opening"
PACK_FORMAT = np.dtype([
    ("position", "<i2", (3,)),
    ("normal", "i1", (3,)),
    ("colors", "u1", (3,)),
    ("material", "u1"),
    ("uv", "u1", (2,)),
    ("padding", "u1"),
])


def geometry_chunks():
    # Match the prototype call order to reproduce the seeded paint variation.
    yield models.village()
    yield models.workshop()
    yield models.workshop(reveal=True)
    yield models.title()
    yield models.water()
    yield models.figure()
    yield models.workshop_limbs()
    yield models.lid()
    yield models.vial()

    for frame in range(64):
        yield models.walking_limbs(frame * 7.75 / 8)
    for frame in range(32):
        yield models.ribbon(4 + frame / 8)


def encode_vertices(mesh):
    vertices = mesh.array()
    position = np.rint(vertices[:, :3] * 1024)
    assert np.all(np.abs(position) < 32768), "Positions exceed the packed mesh range"
    packed = np.zeros(len(vertices), dtype=PACK_FORMAT)
    packed["position"] = position
    packed["normal"] = np.rint(vertices[:, 3:6] * 127)
    packed["colors"] = np.rint(vertices[:, 6:9] * 255)
    packed["material"] = vertices[:, 9]
    packed["uv"] = np.rint(vertices[:, 10:] * 255)
    return pack("<I", len(packed)) + packed.tobytes()


def draw_title(font_path):
    texture = Image.new("RGBA", (1024, 410))
    pen = ImageDraw.Draw(texture)
    settings = [("WANDERING", 109, 137, 9), ("ALCHEMIST", 151, 270, 5)]
    for text, size, baseline, spacing in settings:
        face = ImageFont.truetype(str(font_path), size)
        advances = [face.getlength(character) for character in text]
        x = (texture.width - sum(advances) - spacing * (len(text) - 1)) / 2
        for character, advance in zip(text, advances):
            pen.text((x, baseline), character, font=face, anchor="ls", fill=(255, 255, 255, 255))
            x += advance + spacing
    pen.line((370, 321, 654, 321), fill=(255, 255, 255, 160), width=2)
    for x in (486, 512, 538):
        pen.polygon([(x, 338), (x + 4, 344), (x, 350), (x - 4, 344)], fill=(255, 255, 255, 210))
    return texture


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--font", type=Path, required=True, help="Cormorant Garamond Bold TTF path")
    args = parser.parse_args()

    records = [encode_vertices(mesh) for mesh in geometry_chunks()]
    data = b"SPR1" + pack("<I", len(records)) + b"".join(records)
    (OUTPUT / "spring-geometry.bin.gz").write_bytes(gzip.compress(data, compresslevel=9, mtime=0))
    draw_title(args.font).save(OUTPUT / "spring-title.png", optimize=True)


if __name__ == "__main__":
    main()
