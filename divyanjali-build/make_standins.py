"""Stand-in images for photo slots that are still empty.

Run after build.py:  python3 divyanjali-build/make_standins.py

For every slot in divyanjali-site/IMAGE-SLOTS.md whose file does not exist yet, this writes a
stand-in under the exact same file name: the real portrait where one exists, otherwise a title
card in the site's colours. Stand-ins are listed in divyanjali-build/standins.json. A file that
is not on that list is a real photo and is never touched, so uploading the real photo with the
same name simply replaces the stand-in for good.
"""
import json, os, re
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(ROOT, '..', 'divyanjali-site')
IMG = os.path.join(SITE, 'assets', 'img')
LIST = os.path.join(ROOT, 'standins.json')
SERIF = '/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf'
SANS = '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'

# Slots the real photos already cover; the crop keeps the face in frame.
PORTRAITS = {'home-divyasena.jpg': ('divyasena-portrait.webp', (0.32, 0.40)),
             'home-haribabu.jpg': ('haribabu-mridangam.webp', (0.52, 0.4))}
# Words for the cards that are not productions.
CARDS = {'home-natyaiq.jpg': ('Divyanjali', 'Natya IQ', 'Test what you know about Bharatanatyam'),
         'flood-before.jpg': ('2015', 'The flood', 'The workspace under seven feet of water'),
         'flood-after.jpg': ('After the flood', 'The way back', 'The library, rebuilt'),
         'store-nrithyaharam.jpg': ('Audio CD', 'Nrithyaharam', 'Dr. S. Divyasena'),
         'store-essence.jpg': ('Book', 'Essence and Essentials of Dance', 'Dr. S. Divyasena'),
         'store-duta-mahima.jpg': ('Book', 'Duta Mahima', 'Dr. S. Divyasena')}
SKIP = ('.png',)  # book mock-ups: the 3D book on the page already stands in for them


def cover(src, size, focus):
    im = Image.open(src).convert('RGB')
    w, h = size
    k = min(1, im.width / w, im.height / h)  # never enlarge a small photo: keep the shape, shrink the size
    w, h = round(w * k), round(h * k)
    s = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x = min(max(0, round(im.width * focus[0] - w / 2)), im.width - w)
    y = min(max(0, round(im.height * focus[1] - h / 2)), im.height - h)
    return im.crop((x, y, x + w, y + h))


def wrap(draw, text, font, width):
    lines, cur = [], ''
    for word in text.split():
        test = (cur + ' ' + word).strip()
        if draw.textlength(test, font=font) <= width or not cur:
            cur = test
        else:
            lines.append(cur); cur = word
    return lines + [cur]


def card(size, kicker, title, line):
    w, h = size
    im = Image.new('RGB', size)
    top, mid, bot = (42, 15, 8), (110, 30, 30), (178, 60, 0)
    px = im.load()
    for y in range(h):
        t = y / (h - 1)
        a, b, u = (top, mid, t / 0.6) if t < 0.6 else (mid, bot, (t - 0.6) / 0.4)
        c = tuple(round(a[i] + (b[i] - a[i]) * u) for i in range(3))
        for x in range(w):
            px[x, y] = c
    glow = Image.new('L', size, 0)
    ImageDraw.Draw(glow).ellipse((w * 0.35, -h * 0.15, w * 1.25, h * 0.55), fill=90)
    im = Image.composite(Image.new('RGB', size, (255, 102, 0)), im, glow.filter(ImageFilter.GaussianBlur(w // 6)))
    logo = os.path.join(SITE, 'assets', 'logo-mark-white.webp')
    if os.path.exists(logo):
        m = Image.open(logo).convert('RGBA')
        side = round(min(w, h) * 0.62)
        m = m.resize((side, round(m.height * side / m.width)), Image.LANCZOS)
        m.putalpha(m.getchannel('A').point(lambda v: v * 0.10))
        im.paste(m, (w - side + side // 6, -side // 8), m)
    d = ImageDraw.Draw(im)
    pad = round(w * 0.08)
    big = ImageFont.truetype(SERIF, round(w * (0.11 if len(title) < 18 else 0.085)))
    small = ImageFont.truetype(SANS, round(w * 0.032))
    body = ImageFont.truetype(SERIF, round(w * 0.045))
    lines = wrap(d, title, big, w - 2 * pad)
    lh = round(big.size * 1.1)
    y = h - pad - round(body.size * 1.6) - lh * len(lines)
    d.text((pad, y - round(small.size * 2.6)), ' '.join(kicker.upper()), font=small, fill=(255, 217, 194))
    d.rectangle((pad, y - round(small.size * 1.1), pad + round(w * 0.12), y - round(small.size * 1.1) + max(3, w // 300)), fill=(255, 102, 0))
    for i, ln in enumerate(lines):
        d.text((pad, y + i * lh), ln, font=big, fill=(255, 255, 255))
    d.text((pad, h - pad - body.size), line, font=body, fill=(255, 227, 211))
    return im


def main():
    made = set(json.load(open(LIST))) if os.path.exists(LIST) else set()
    rows = re.findall(r'^\| `([^`]+)` \| (.+?) \| (\d+)×(\d+) \|', open(os.path.join(SITE, 'IMAGE-SLOTS.md'), encoding='utf-8').read(), re.M)
    done = []
    for name, label, w, h in rows:
        path = os.path.join(IMG, name)
        if name.endswith(SKIP) or (os.path.exists(path) and name not in made):
            continue  # a real photo, or a slot that needs no stand-in
        size = (int(w), int(h))
        if name in PORTRAITS:
            src, focus = PORTRAITS[name]
            im = cover(os.path.join(IMG, src), size, focus)
        elif name in CARDS:
            im = card(size, *CARDS[name])
        elif name.startswith('prod-'):
            im = card(size, 'Divyanjali presents', label.split('·', 1)[-1].strip(), 'A production by Dr. S. Divyasena')
        else:
            continue
        im.save(path, quality=84, optimize=True, progressive=True)
        made.add(name); done.append(name)
    json.dump(sorted(made), open(LIST, 'w'), indent=1)
    md = os.path.join(SITE, 'IMAGE-SLOTS.md')
    text = open(md, encoding='utf-8').read().split('\n## Stand-ins for now')[0].rstrip('\n')
    live = [n for n in sorted(made) if os.path.exists(os.path.join(IMG, n))]
    if live:
        text += ('\n\n## Stand-ins for now\n\nThese slots show a temporary image (a title card or an existing portrait). '
                 'Upload the real photo with the same file name and it replaces the stand-in.\n\n' + '\n'.join(f'- `{n}`' for n in live))
    open(md, 'w', encoding='utf-8').write(text + '\n')
    print(len(done), 'stand-ins written:', ', '.join(done) or 'none')


def cards(width=600):
    """Small copies of the production photos for the Choreographies cards (assets/img/card/)."""
    out = os.path.join(IMG, 'card'); os.makedirs(out, exist_ok=True)
    n = 0
    for name in sorted(os.listdir(IMG)):
        if not (name.startswith('prod-') and name.endswith('.jpg')):
            continue
        src, dst = os.path.join(IMG, name), os.path.join(out, name)
        if os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src):
            continue
        im = Image.open(src).convert('RGB'); im.thumbnail((width, width * 2), Image.LANCZOS)
        im.save(dst, quality=78, optimize=True, progressive=True); n += 1
    print(n, 'card copies written')


if __name__ == '__main__':
    main()
    cards()
