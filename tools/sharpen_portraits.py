"""Sharpen trainer portraits with Real-ESRGAN's anime model (runs on the CPU). See docs/trainer-art.md.

    pip install ncnn numpy pillow
    pip download --no-deps --only-binary=:all: --python-version 3.11 --platform manylinux1_x86_64 -d /tmp/esrgan realesrgan-ncnn-py
    unzip -q /tmp/esrgan/*.whl -d /tmp/esrgan
    python3 tools/sharpen_portraits.py /tmp/esrgan/realesrgan_ncnn_py/models [trainer ...]

A portrait in CROPS (scripts/trainer-art.ts) is cut again from its card in .art/cards, so run
`npm run trainer-art -- crop <trainer>` first. Any other is read from src/ui/trainers/portraits, shrunk to HEIGHT
(the detail its source really had) and enlarged from there.
"""
import re
import sys
from pathlib import Path

import ncnn
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PORTRAITS = ROOT / 'src/ui/trainers/portraits'
OUT = 800  # Saved height: the title screen draws them about 620px high on a 1080p screen.
PAD = 16   # Border around each tile, so the seams and edges don't show.
TILE = 128

# Portraits not in CROPS, and how many pixels high their source was.
HEIGHT = {
    'agatha': 300, 'bea': 300, 'briar': 300, 'dawn': 300, 'gardenia': 300, 'gloria': 300, 'iono': 300, 'lana': 300,
    'lusamine': 300, 'mela': 300, 'sada': 300, 'zinnia': 300, 'elesa': 350, 'cynthia': 355, 'karen': 347,
    'maylene': 312, 'nemona': 264, 'nessa': 321, 'sabrina': 371, 'sonia': 328,
}
# Cut from their card as [trainer: (card id, x0, y0, x1, y1)] on a 600x825 card.
CROPS = {m[0]: (m[1], *map(int, m[2:])) for m in re.findall(
    r"\['portraits', '(\w+)', '([\w.-]+)', (\d+), (\d+), (\d+), (\d+)\]", (ROOT / 'scripts/trainer-art.ts').read_text())}


def source(name):
    if name in CROPS:
        card, *box = CROPS[name]
        im = Image.open(ROOT / f'.art/cards/{card}.png').convert('RGBA').convert('RGB')
        return im.crop([round(v * im.width / 600) for v in box])
    im = Image.open(PORTRAITS / f'{name}.webp').convert('RGB')
    h = HEIGHT[name]
    return im if im.height == h else im.resize((round(im.width * h / im.height), h), Image.LANCZOS)


def enlarge(net, im):
    """Four times the size, in tiles: a whole portrait at once takes over 10 GB of memory."""
    a = np.pad(np.asarray(im), ((PAD, PAD), (PAD, PAD), (0, 0)), 'reflect').astype(np.float32) / 255
    out = np.zeros((im.height * 4, im.width * 4, 3), np.uint8)
    for y in range(0, im.height, TILE):
        for x in range(0, im.width, TILE):
            # `part` and `mat` keep their names until the end: ncnn reads their memory without holding on to it.
            part = np.ascontiguousarray(a[y:y + TILE + 2 * PAD, x:x + TILE + 2 * PAD].transpose(2, 0, 1))
            mat = ncnn.Mat(part)
            ex = net.create_extractor()
            ex.input(net.input_names()[0], mat)
            _, big = ex.extract(net.output_names()[0])
            big = np.array(big).transpose(1, 2, 0)[PAD * 4:-PAD * 4, PAD * 4:-PAD * 4]
            out[y * 4:y * 4 + big.shape[0], x * 4:x * 4 + big.shape[1]] = (big.clip(0, 1) * 255 + .5).astype(np.uint8)
    return Image.fromarray(out)


def main(models, *names):
    net = ncnn.Net()
    net.load_param(f'{models}/realesrgan-x4plus-anime.param')
    net.load_model(f'{models}/realesrgan-x4plus-anime.bin')
    for name in names or sorted([*CROPS, *HEIGHT]):
        im = enlarge(net, source(name))
        im = im.resize((round(im.width * OUT / im.height), OUT), Image.LANCZOS)
        im.save(PORTRAITS / f'{name}.webp', quality=86, method=6)
        print(f'{name}.webp {im.width}x{im.height}', flush=True)


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    main(*sys.argv[1:])
