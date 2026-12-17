"""Build Palladium's portrait Reel and tour from captures of its interactive lessons.

Requires Pillow, NumPy and FFmpeg. The two edits share four-second scenes.
"""

import argparse
from functools import lru_cache
import json
import math
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import wave

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
MEDIA = ROOT / "assets" / "videos"
SOURCE = MEDIA / "palladium-tour-source" / "flagships"
WIDTH, HEIGHT, FPS, LENGTH = 1080, 1920, 30, 4
INK = "#071427"
WHITE = "#f3f7fc"
MUTED = "#bed0e1"
AQUA = "#71e5d8"
CORAL = "#ffa491"
GOLD = "#ffd582"
BLUE = "#9ccfff"
CLIPS = {"wave": 96, "particles": 96, "bohr-up": 96, "bohr-down": 96,
         "balance": 90, "planck": 48, "glow": 48}
HITS = [1, 10, 25, 50, 100, 200, 400, 700, 1000]
STILLS = [f"hits-{n}" for n in HITS] + ["bohr-lines"] + [
    f"{kind}-{plane}" for plane in ("xy", "yz", "zx") for kind in ("cut", "map")
]

# Short captions remain readable in a four-second scene with the sound muted.
SCENES = {
    "slits": ("Particles vs Waves", AQUA, ("What gets through", "two slits?"),
              ("Compare independent particles", "with a coherent wave.")),
    "hits": ("Particles vs Waves", AQUA, ("One electron", "at a time."),
             ("With path detectors off, individual", "electron hits build interference fringes.")),
    "absorb": ("Bohr’s Model", CORAL, ("Give hydrogen", "a photon."),
               ("A photon with the right energy", "raises the electron from n = 1 to n = 3.")),
    "emit": ("Bohr’s Model", CORAL, ("Where does the", "red line come from?"),
             ("A fall from n = 3 to n = 2", "emits a photon near 656 nm.")),
    "balance": ("Blackbody Radiation", GOLD, ("What warms", "a blackbody?"),
                ("The sphere warms when it absorbs", "more power than it emits.")),
    "peak": ("Blackbody Radiation", GOLD, ("Turn up the", "temperature."),
             ("Double the temperature in kelvin.", "The peak wavelength halves.")),
    "orbital": ("3D Hydrogen Orbitals", BLUE, ("Slice through", "a 3d orbital."),
                ("Slice the same orbital in three planes.", "Brightness maps the probability density.")),
    "visit": ("Palladium", AQUA, ("Try the", "experiments."),
              ("Open the simulations and change", "the settings yourself.")),
}
EDITS = {
    "palladium-flagship-reel": ["slits", "hits", "absorb", "emit", "balance", "peak"],
    "palladium-tour": ["absorb", "emit", "slits", "hits", "balance", "peak", "orbital", "visit"],
}
URL = "muralipalla.github.io/Palladium"


def ffmpeg(*args):
    executable = shutil.which("ffmpeg")
    if not executable:
        raise RuntimeError("FFmpeg with libx264 and AAC is required")
    return [executable, "-hide_banner", "-loglevel", "error", "-y", *map(str, args)]


def import_captures(directory):
    SOURCE.mkdir(parents=True, exist_ok=True)
    for name, count in CLIPS.items():
        frames = sorted((directory / name).glob("[0-9][0-9][0-9].jpg"))
        if len(frames) != count:
            raise ValueError(f"{name} needs {count} frames, found {len(frames)}")
        subprocess.run(ffmpeg("-framerate", 24, "-i", directory / name / "%03d.jpg",
                              "-vf", "pad=ceil(iw/2)*2:ceil(ih/2)*2", "-an", "-c:v",
                              "libx264", "-preset", "fast", "-crf", 16, "-threads", 3,
                              "-pix_fmt", "yuv420p", SOURCE / f"{name}.mp4"), check=True)
    for name in STILLS:
        with Image.open(directory / f"{name}.jpg") as picture:
            picture.save(SOURCE / f"{name}.webp", quality=94, method=5)
    shutil.copyfile(directory / "peaks.json", SOURCE / "peaks.json")


@lru_cache(maxsize=None)
def face(size, weight="regular"):
    windows = {"regular": "segoeui.ttf", "bold": "segoeuib.ttf", "mono": "consola.ttf"}
    linux = {"regular": "DejaVuSans.ttf", "bold": "DejaVuSans-Bold.ttf", "mono": "DejaVuSansMono.ttf"}
    candidates = [Path("C:/Windows/Fonts") / windows[weight],
                  Path("/usr/share/fonts/truetype/dejavu") / linux[weight]]
    return ImageFont.truetype(str(next(p for p in candidates if p.exists())), size)


def write(draw, x, y, words, size, fill=WHITE, weight="regular", width=None):
    f = face(size, weight)
    if width:
        while f.getlength(words) > width:
            size -= 1
            f = face(size, weight)
    draw.text((x, y), words, font=f, fill=fill, anchor="lt")


def brand(draw, x, y, small=False):
    side = 66 if small else 78
    draw.rounded_rectangle((x, y, x + side, y + side), radius=16, fill="#173657",
                           outline="#76cde1", width=2)
    write(draw, x + 9, y + 9, "46", 15, AQUA, "mono")
    write(draw, x + 9, y + 25, "Pd", 33 if small else 40, WHITE, "bold")
    write(draw, x + side + 20, y + 12, "Palladium", 36 if small else 45, WHITE, "bold")


@lru_cache(maxsize=1)
def background():
    y, x = np.mgrid[0:480, 0:270]
    light = np.exp(-((x - 250) / 180) ** 2 - ((y - 85) / 230) ** 2)
    rgb = np.array([5, 14, 28]) + light[:, :, None] * np.array([10, 19, 31])
    return Image.fromarray(rgb.astype("uint8")).resize((WIDTH, HEIGHT), Image.Resampling.BILINEAR)


def well(draw, box):
    draw.rounded_rectangle(box, radius=25, fill=INK, outline="#34506a", width=2)


@lru_cache(maxsize=None)
def template(key):
    name, colour, title, copy = SCENES[key]
    canvas = background().copy()
    d = ImageDraw.Draw(canvas)
    brand(d, 78, 128)
    d.line((78, 250, 979, 250), fill="#385165", width=2)
    write(d, 80, 292, name.upper(), 32, colour, "bold", 875)
    for row, words in enumerate(title):
        write(d, 74, 359 + row * 96, words, 87, WHITE, "bold", 904)
    well(d, (65, 588, 992, 1396))
    for row, words in enumerate(copy):
        write(d, 80, 1460 + row * 61, words, 44, WHITE, width=890)
    d.line((80, 1640, 954, 1640), fill="#385165", width=2)
    write(d, 80, 1683, URL, 32, colour, "mono")
    return canvas


def part(im, bounds):
    x, y, w, h = bounds
    return im.crop((round(im.width*x), round(im.height*y),
                    round(im.width*(x+w)), round(im.height*(y+h))))


def fit(canvas, image, box, crop=None):
    if crop:
        image = part(image, crop)
    x, y, w, h = box
    pic = ImageOps.contain(image, (w, h), method=Image.Resampling.BICUBIC)
    canvas.paste(pic, (x + (w - pic.width)//2, y + (h - pic.height)//2))


def label(draw, x, y, words, colour=MUTED, size=30):
    write(draw, x, y, words, size, colour, "bold")


@lru_cache(maxsize=24)
def still(name):
    with Image.open(SOURCE / f"{name}.webp") as original:
        return original.convert("RGB")


class Footage:
    def __init__(self, directory):
        self.directory = Path(directory)
        self.peaks = json.loads((SOURCE / "peaks.json").read_text())

    @lru_cache(maxsize=18)
    def frame(self, name, n):
        directory = self.directory / name
        if not directory.is_dir():
            directory.mkdir()
            subprocess.run(ffmpeg("-i", SOURCE / f"{name}.mp4", "-vsync", 0,
                                  "-q:v", 2, "-start_number", 0, directory / "%03d.jpg"), check=True)
        with Image.open(directory / f"{n:03d}.jpg") as im:
            return im.convert("RGB")

    def timed(self, name, pos):
        return self.frame(name, min(CLIPS[name]-1, round(pos * (CLIPS[name]-1))))


def paint(key, pos, src):
    canvas = template(key).copy()
    d = ImageDraw.Draw(canvas)
    if key == "slits":
        # Both views use the same two-open-slit setting in the lesson.
        for name, y, caption in [("particles", 624, "Independent particles"), ("wave", 1016, "Coherent wave")]:
            label(d, 100, y, caption, AQUA)
            fit(canvas, src.timed(name, pos), (87, y + 46, 881, 314))
    elif key == "hits":
        n = HITS[min(len(HITS)-1, int(pos * len(HITS)))]
        label(d, 99, 633, "Both slits open", AQUA)
        write(d, 99, 894, f"{n:,}", 93, WHITE, "mono", 276)
        write(d, 102, 1009, "electron hit" if n == 1 else "electron hits", 36, MUTED)
        label(d, 396, 733, "Screen", GOLD, 29)
        label(d, 638, 733, "Detection density", AQUA, 29)
        # Isolate the detector and graph from the wide source–slits–screen apparatus.
        fit(canvas, still(f"hits-{n}"), (393, 790, 552, 548), (.590, .0, .405, .945))
    elif key == "absorb":
        label(d, 100, 630, "Hydrogen  /  excitation", CORAL)
        fit(canvas, src.timed("bohr-up", pos), (89, 705, 878, 645), (0, .075, .443, .86))
    elif key == "emit":
        label(d, 100, 628, "Hydrogen  /  emission", CORAL)
        fit(canvas, src.timed("bohr-down", pos), (90, 700, 875, 452), (.019, .167, .656, .66))
        d.line((104, 1195, 951, 1195), fill="#35475a", width=2)
        write(d, 104, 1242, "656 nm", 63, CORAL, "mono")
        fit(canvas, src.timed("bohr-down", pos), (509, 1208, 411, 91), (.730, .408, .124, .063))
        label(d, 518, 1315, "Emission screen", MUTED, 28)
    elif key == "balance":
        label(d, 100, 630, "Sunlight at 85%", GOLD)
        label(d, 698, 630, "Net heating", WHITE)
        fit(canvas, src.timed("balance", pos), (93, 700, 866, 646), (.005, .006, .990, .95))
    elif key == "peak":
        index = min(47, round(max(0, min(1, (pos-.09)/.79)) * 47))
        reading = src.peaks[index]
        peak_nm = re.search(r"([\d,.]+)\s*nm", reading["peak"]).group(1)
        label(d, 100, 630, "Blackbody spectrum", GOLD)
        fit(canvas, src.frame("planck", index), (85, 706, 885, 455))
        d.line((104, 1179, 951, 1179), fill="#35475a", width=2)
        fit(canvas, src.frame("glow", index), (105, 1200, 125, 151), (.105, .29, .79, .44))
        write(d, 253, 1221, f"{reading['temperature']:,} K", 54, WHITE, "mono")
        write(d, 251, 1303, f"Peak wavelength   {peak_nm} nm", 36, GOLD, "mono", 696)
    elif key == "orbital":
        plane = ("xy", "yz", "zx")[min(2, int(pos*3))]
        label(d, 100, 629, "Hydrogen   /   3d", BLUE)
        write(d, 102 + face(30, "bold").getlength("Hydrogen   /   3d"), 650, "z²", 22, BLUE, "bold")
        write(d, 103, 729, plane.upper() + " plane", 66, WHITE, "mono")
        fit(canvas, still("cut-"+plane), (88, 873, 436, 405))
        fit(canvas, still("map-"+plane), (548, 873, 393, 405))
        label(d, 111, 1314, "Orbital cut", MUTED)
        label(d, 566, 1314, "Density slice", MUTED)
    else:
        cards = [(src.frame("wave", 65), "Particles vs Waves", None, AQUA),
                 (still("bohr-lines"), "Bohr’s Model", (.025, .12, .38, .74), CORAL),
                 (src.frame("planck", 47), "Blackbody Radiation", None, GOLD)]
        for i, (pic, title, crop, colour) in enumerate(cards):
            y = 638 + 245 * i
            fit(canvas, pic, (99, y, 355, 194), crop)
            write(d, 485, y + 75, title, 42, colour, "bold", 460)
            if i < 2:
                d.line((102, y+219, 950, y+219), fill="#35475a", width=2)
    return canvas


def soundtrack(destination, duration):
    rate = 48000
    signal = np.zeros((rate * duration, 2), np.float64)
    chords = [[52, 55, 59, 64], [48, 52, 55, 60], [43, 47, 50, 55], [50, 54, 57, 62]]

    def note(start, duration, midi, volume, pan=0, pluck=False):
        at = int(start * rate)
        length = min(int(duration * rate), len(signal) - at)
        if length <= 0:
            return
        t = np.arange(length) / rate
        hz = 440 * 2 ** ((midi - 69) / 12)
        sound = np.sin(2 * np.pi * hz * t) + .18 * np.sin(4 * np.pi * hz * t)
        envelope = (1 - np.exp(-t * 35)) * np.minimum(1, (duration - t) / .18)
        if pluck:
            envelope *= np.exp(-t * 5)
        sound *= envelope * volume
        signal[at:at + length, 0] += sound * math.sqrt((1 - pan) / 2)
        signal[at:at + length, 1] += sound * math.sqrt((1 + pan) / 2)

    for bar in range(math.ceil(duration / 2)):
        chord = chords[(bar // 2) % len(chords)]
        for n in chord:
            note(bar * 2, 2.05, n, .032, (n % 3 - 1) * .25)
        for beat in range(4):
            note(bar * 2 + beat * .5, .45, chord[0] - 12, .07, pluck=True)
        for step in range(8):
            note(bar * 2 + step * .25, .46, chord[[0, 2, 1, 3, 2, 1, 3, 2][step]] + 12, .047, (-1) ** step * .3, True)
    time = np.arange(len(signal)) / rate
    signal *= (np.minimum(1, time / .8) * np.minimum(1, (duration - time) / 1.4))[:, None]
    signal = np.tanh(signal * 1.5) * .66
    with wave.open(str(destination), "wb") as wav:
        wav.setnchannels(2)
        wav.setsampwidth(2)
        wav.setframerate(rate)
        wav.writeframes((signal * 32767).astype("<i2").tobytes())


def cues(base, scenes):
    entries = ["WEBVTT", ""]
    for index, key in enumerate(scenes):
        name, _, heading, caption = SCENES[key]
        text = " ".join(caption)
        if key == "peak":
            text += " 3000 K: 966 nm. 6000 K: 483 nm."
        elif key == "hits":
            text += " 1 to 1,000 hits."
        elif key == "orbital":
            text += " XY, YZ, ZX."
        elif key == "visit":
            text += " " + URL
        start, stop = index * LENGTH, (index + 1) * LENGTH
        entries.extend([f"00:00:{start:02d}.000 --> 00:00:{stop:02d}.000",
                        f"{name}. {' '.join(heading)}", text, ""])
    (MEDIA / f"{base}.vtt").write_text("\n".join(entries), encoding="utf-8")


def artwork(src):
    moments = {"absorb": .17, "emit": .72, "hits": .98}
    frames = {key: paint(key, moments.get(key, .55), src) for key in SCENES}
    for base, scenes in EDITS.items():
        frames[scenes[0]].save(MEDIA / f"{base}-poster.jpg", quality=91, optimize=True)
        cues(base, scenes)
    board = Image.new("RGB", (1080, 960), INK)
    for i, scene in enumerate(EDITS["palladium-tour"]):
        board.paste(frames[scene].resize((270, 480), Image.Resampling.LANCZOS),
                    ((i % 4) * 270, (i // 4) * 480))
    board.save(MEDIA / "palladium-tour-storyboard.jpg", quality=92, optimize=True)
    social = background().resize((1200, 630), Image.Resampling.LANCZOS)
    d = ImageDraw.Draw(social)
    brand(d, 50, 42, small=True)
    write(d, 48, 182, "Particles, atoms", 77, WHITE, "bold", 682)
    write(d, 48, 275, "and light.", 83, AQUA, "bold")
    write(d, 52, 452, "Watch the 32-second tour", 35, WHITE)
    write(d, 52, 536, "Palladium  /  Interactive lessons", 25, MUTED, "mono")
    for row, image, crop in [(0, src.frame("wave", 60), None),
                             (1, still("bohr-lines"), (.045, .24, .33, .40)),
                             (2, src.frame("planck", 30), None)]:
        fit(social, image, (749, 17 + row*198, 418, 185), crop)
    social.save(MEDIA / "palladium-tour-social.jpg", quality=92, optimize=True)


def encode_scene(key, src, directory):
    output = directory / f"{key}.mp4"
    args = ffmpeg("-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{WIDTH}x{HEIGHT}",
                  "-framerate", FPS, "-i", "pipe:0", "-an", "-c:v", "libx264",
                  "-preset", "veryfast", "-crf", 19, "-pix_fmt", "yuv420p",
                  "-profile:v", "high", "-level:v", "4.0", "-threads", 4, output)
    encoder = subprocess.Popen(args, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL)
    try:
        for i in range(FPS * LENGTH):
            encoder.stdin.write(paint(key, i/(FPS*LENGTH-1), src).tobytes())
        encoder.stdin.close()
        if encoder.wait():
            raise RuntimeError(f"Encoding {key} failed")
    finally:
        if encoder.poll() is None:
            encoder.kill()
            encoder.wait()
    print(f"Rendered {SCENES[key][0]} / {key}", flush=True)


def assemble(base, scenes, directory):
    duration = len(scenes)*LENGTH
    playlist = directory / "edit.txt"
    playlist.write_text("".join(f"file '{name}.mp4'\n" for name in scenes), encoding="ascii")
    music = directory / f"{base}.wav"
    soundtrack(music, duration)
    output = directory / f"{base}.mp4"
    subprocess.run(ffmpeg("-f", "concat", "-safe", 1, "-i", playlist.name, "-i", music.name,
                          "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac",
                          "-b:a", "128k", "-ar", 48000, "-ac", 2, "-t", duration,
                          "-movflags", "+faststart", output.name), check=True, cwd=directory)
    shutil.copyfile(output, MEDIA / output.name)
    print(f"{base}.mp4 • {duration}s", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--captures", type=Path, help="import numbered lesson frames and readouts")
    parser.add_argument("--preview-only", action="store_true")
    args = parser.parse_args()
    if args.captures:
        import_captures(args.captures)
    with tempfile.TemporaryDirectory(prefix="palladium-films-") as temp:
        directory = Path(temp)
        src = Footage(directory / "footage")
        src.directory.mkdir()
        artwork(src)
        if not args.preview_only:
            for key in SCENES:
                encode_scene(key, src, directory)
            for base, scenes in EDITS.items():
                assemble(base, scenes, directory)


if __name__ == "__main__":
    main()
