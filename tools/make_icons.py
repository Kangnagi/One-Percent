# 앱 아이콘·스플래시 이미지 만들기 (Pillow)
# 사용: python tools/make_icons.py
#   → frontend/android/app/src/main/res 의 mipmap-*/ic_launcher*.png, drawable*/splash.png 덮어씀
#   → assets/icon.png (512px, Electron 등 다른 곳에서 쓸 원본)
# 색이나 글자를 바꿀 때 아래 상수만 고치고 다시 실행한다.
import os
from PIL import Image, ImageDraw, ImageFont

LABEL = "1%"             # 아이콘 종이 위 글자
LABEL_SIZE = 140         # 글자 크기 (512 기준, 글자가 길면 줄인다. 예: "하루"는 112)
APP_NAME = "원퍼센트"     # 스플래시 아래 이름
GREEN = "#3f7d5c"        # 앱 강조색 (styles.css --accent)
PAGE = "#fffdf9"         # 종이 색
LINE = "#cfe5d6"         # 종이 위 밑줄
SPLASH_BG, SPLASH_TEXT = (247, 244, 238), (43, 40, 35)  # styles.css --bg, --text
FONT = "C:/Windows/Fonts/malgunbd.ttf"
SS = 4  # 4배로 그린 뒤 줄여서 가장자리를 부드럽게

HERE = os.path.dirname(os.path.abspath(__file__))
RES = os.path.join(HERE, "..", "frontend", "android", "app", "src", "main", "res")
OUT = os.path.join(HERE, "..", "assets")
DENS = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}


def icon(size, bg=None):
    """512 좌표계 그림을 size 크기로. bg: None=배경 없음(적응형 앞쪽), 'square'=둥근 사각, 'circle'=원"""
    S = size * SS
    k = S / 512
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if bg == "square":
        d.rounded_rectangle((0, 0, S - 1, S - 1), radius=110 * k, fill=GREEN)
    elif bg == "circle":
        d.ellipse((0, 0, S - 1, S - 1), fill=GREEN)
    if bg == "circle":  # 원 안에 들어가도록 줄임
        k *= 0.82
        off = (S - 512 * k) / 2
    else:
        off = 0
    R = lambda x, y, w, h: (off + x * k, off + y * k, off + (x + w) * k, off + (y + h) * k)
    # 종이
    d.rounded_rectangle(R(120, 104, 272, 304), radius=40 * k, fill=PAGE)
    # 글자 (LABEL)
    font = ImageFont.truetype(FONT, round(LABEL_SIZE * k))
    d.text((off + 256 * k, off + 250 * k), LABEL, font=font, fill=GREEN, anchor="mm")
    # 밑줄 두 개 (기록하는 공책 느낌)
    d.rounded_rectangle(R(172, 330, 168, 16), radius=8 * k, fill=LINE)
    d.rounded_rectangle(R(172, 362, 112, 16), radius=8 * k, fill=LINE)
    return im.resize((size, size), Image.LANCZOS)


def foreground(size):
    """적응형 아이콘 앞쪽(108dp 중 가운데 안전 영역): 그림을 가운데에"""
    inner = round(size * 320 / 432)
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    im.alpha_composite(icon(inner), ((size - inner) // 2, (size - inner) // 2))
    return im


def splash(w, h):
    m = min(w, h)
    im = Image.new("RGB", (w, h), SPLASH_BG)
    ic = icon(round(m * 0.28), "square")
    font = ImageFont.truetype(FONT, round(m * 0.06))
    l, t, r, b = font.getbbox(APP_NAME)
    gap = round(m * 0.055)
    y = (h - (ic.size[1] + gap + (b - t))) // 2
    im.paste(ic, ((w - ic.size[0]) // 2, y), ic)
    ImageDraw.Draw(im).text(((w - (r - l)) // 2 - l, y + ic.size[1] + gap - t), APP_NAME, font=font, fill=SPLASH_TEXT)
    return im


for name, f in DENS.items():
    folder = os.path.join(RES, f"mipmap-{name}")
    base = round(48 * f)
    icon(base, "square").save(os.path.join(folder, "ic_launcher.png"))
    icon(base, "circle").save(os.path.join(folder, "ic_launcher_round.png"))
    foreground(round(108 * f)).save(os.path.join(folder, "ic_launcher_foreground.png"))

# 적응형 아이콘 뒤쪽 색
with open(os.path.join(RES, "values", "ic_launcher_background.xml"), "w", encoding="utf-8") as fp:
    fp.write(f'<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">{GREEN.upper()}</color>\n</resources>\n')

for dirpath, _, files in os.walk(RES):
    if "splash.png" in files:
        p = os.path.join(dirpath, "splash.png")
        w, h = Image.open(p).size
        splash(w, h).save(p)

os.makedirs(OUT, exist_ok=True)
icon(512, "square").save(os.path.join(OUT, "icon.png"))
print("done")
