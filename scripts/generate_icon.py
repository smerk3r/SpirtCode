from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

out = Path("assets")
out.mkdir(parents=True, exist_ok=True)
size = 256
im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
d = ImageDraw.Draw(im)

# Rounded purple tile with a subtle lower-right depth layer.
d.rounded_rectangle((10, 10, 246, 246), radius=54, fill=(69, 48, 174, 255))
d.rounded_rectangle((10, 10, 246, 226), radius=54, fill=(111, 78, 238, 255))
d.rounded_rectangle((24, 24, 232, 232), radius=43, outline=(177, 157, 255, 180), width=4)

font_path = "C:/Windows/Fonts/consola.ttf"
try:
    font = ImageFont.truetype(font_path, 82)
except OSError:
    font = ImageFont.load_default()

text = "</>"
bbox = d.textbbox((0, 0), text, font=font, stroke_width=0)
tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
d.text(((size - tw) / 2 - 2, (size - th) / 2 - 14), text, font=font, fill=(255, 255, 255, 255))

# Small cyan lightning accent.
bolt = [(188, 31), (164, 75), (185, 75), (170, 111), (215, 58), (192, 58)]
d.polygon(bolt, fill=(70, 224, 255, 255))

im.save(out / "spirtcode.png")
im.save(out / "spirtcode.ico", format="ICO", sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])
