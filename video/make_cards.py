#!/usr/bin/env python3
"""Title / end cards for the TAO Lens demo video (1920x1080, dark theme)."""
from PIL import Image, ImageDraw, ImageFont

W, H = 1920, 1080
BG = (7, 11, 20)
GREEN = (20, 241, 149)
WHITE = (255, 255, 255)
GREY = (160, 175, 195)

def font(size, bold=False):
    path = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
    return ImageFont.truetype(path, size)

def centered(draw, y, text, f, fill):
    w = draw.textlength(text, font=f)
    draw.text(((W - w) / 2, y), text, font=f, fill=fill)

def card(path, lines):
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    d.rectangle([760, 300, 1160, 312], fill=GREEN)
    y = 360
    for text, f, fill in lines:
        centered(d, y, text, f, fill)
        y += f.size + 28
    img.save(path)

card("title.png", [
    ("TAO LENS", font(110, True), GREEN),
    ("Bittensor Subnet Health & Validator Analyser", font(52), WHITE),
    ("Live health scores  ·  Metagraph checks  ·  No key, no funds moved", font(34), GREY),
    ("Bittensor Global Hackathon 2026  ·  Track 2: Dev Tools", font(34), GREY),
])
card("end.png", [
    ("TAO LENS", font(96, True), GREEN),
    ("Web app + CLI — every figure live,", font(44), WHITE),
    ("nothing invented, nothing moved.", font(44), WHITE),
    ("github.com/ajfaysal/tao-lens", font(36), GREY),
    ("Built for the Bittensor Global Hackathon, Track 2", font(36), GREY),
])
print("cards done")
