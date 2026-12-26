# Bước 2: vẽ họa tiết lên rập áo phẳng. Trả về ảnh màu và ảnh độ nổi (đường may, cổ, gấu)
from functools import lru_cache

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

import shape

SIZE = 1536  # ảnh chụp ra 1000 px nên chừng này là đủ nét, lớn hơn thì tốn RAM


def rgb(color):
    return np.array([int(color[i : i + 2], 16) for i in (1, 3, 5)], dtype=np.float32) / 255


def to_mask(image):
    """Ảnh đen trắng thành số từ 0 tới 1. float32 tốn nửa bộ nhớ so với mặc định."""
    return np.asarray(image, dtype=np.float32) / 255


def luminance(c):
    return c @ np.array([0.3, 0.59, 0.11], dtype=np.float32)


def to_pixel(points):
    points = np.asarray(points)
    x = (points[:, 0] - shape.X0) / shape.SPAN * SIZE
    y = (1 - (points[:, 1] - shape.Z0) / shape.SPAN) * SIZE
    return list(zip(x, y))


def fill_shape(*areas):
    """Tô kín các hình. Vẽ to gấp ba rồi thu nhỏ để mép mịn, không răng cưa."""
    image = Image.new('L', (SIZE * 3, SIZE * 3))
    for area in areas:
        ImageDraw.Draw(image).polygon([(x * 3, y * 3) for x, y in to_pixel(area)], fill=255)
    return image.resize((SIZE, SIZE), Image.BOX)


def band(line, width):
    """Vùng nằm cách một đường không quá width mét, mép mềm."""
    scale = 512
    axis = (np.arange(scale) + 0.5) / scale * shape.SPAN
    x, z = np.meshgrid(axis + shape.X0, shape.SPAN - axis + shape.Z0)
    d = shape.distance(np.stack([np.abs(x).ravel(), z.ravel()], 1), np.asarray(line))
    image = Image.fromarray(d.reshape(scale, scale).astype(np.float32))
    d = np.asarray(image.resize((SIZE, SIZE), Image.BICUBIC))
    return np.clip((width - d) / 0.0006, 0, 1)


def make_masks(side):
    depth = shape.FRONT_NECK_DEPTH if side == 'front' else shape.BACK_NECK_DEPTH
    armhole = shape.armhole()
    # Tay áo là phần nằm ngoài đường may nối tay
    area = np.vstack([armhole, [(0.262, 0.30), (0.5, 0.30), (0.5, 0.8), (0.222, 0.8)]])
    sleeve = fill_shape(area, area * [-1, 1])
    return {
        'sleeve': to_mask(sleeve),
        'neck': shape.neck_line(depth),
        'armhole': armhole,
        'cuff': shape.curve(shape.CUFF_TOP, (0.352, 0.445), shape.CUFF_BOTTOM),
        'side': shape.curve(shape.ARMPIT, (0.247, 0.25), shape.HEM),
        'hem': shape.curve(shape.HEM, (0.14, -0.012), (0, -0.012)),
        'shoulder': shape.curve(shape.NECK, (0.155, 0.722), shape.SHOULDER),
    }


CACHE = {}


def masks(side):
    """Các vùng này giống nhau ở mọi áo nên chỉ tính một lần."""
    if side not in CACHE:
        m = make_masks(side)
        for name, width in (('neck', 0.017), ('cuff', 0.017), ('side', 0.020), ('hem', 0.016)):
            m[name + '_band'] = band(m[name], width)
        m['rib'] = band(m['neck'], 0.0175) - band(m['neck'], 0.0155)
        m['seams'] = np.maximum.reduce([
            band(m['armhole'], 0.0012), m['rib'],
            band(m['cuff'], 0.0180) - band(m['cuff'], 0.0168),
            band(m['hem'], 0.0180) - band(m['hem'], 0.0168),
        ])
        CACHE[side] = m
    return CACHE[side]


def pattern_mask(name, x, z):
    """Chỗ nào dùng màu phụ: 0 là màu thân, 1 là màu phụ."""
    soft = lambda d: np.clip(d / 0.0006 + 0.5, 0, 1)
    if name == 'stripes':
        period = 0.116
        return soft(np.abs((x + period / 2) % period - period / 2) * -1 + period / 4)
    if name == 'pinstripe':
        period = 0.032
        return soft(np.abs(x % period - period / 2) * -1 + 0.0011) * 0.85
    if name == 'band':
        return soft(0.047 - np.abs(z - 0.43))
    if name == 'sash':
        return soft(0.047 - np.abs((x * 0.80 + (z - 0.40) * 0.60)))
    if name == 'center':
        return np.maximum(soft(0.055 - np.abs(x)), soft(0.004 - np.abs(np.abs(x) - 0.068)))
    if name == 'fade':
        # Chuyển màu bằng các vạch ngang dày dần về phía gấu áo
        level = np.clip((0.46 - z) / 0.42, 0, 1)
        period = 0.013
        return soft((level - (z % period) / period) * period) * (level > 0)
    if name == 'waves':
        # Vân chìm: gần màu thân, chỉ thấy rõ khi nhìn gần
        wave = np.sin(z * 95 + np.sin(x * 21) * 2.1 + np.sin(x * 9 + z * 13) * 1.7)
        return np.clip(wave * 2.5 - 0.6, 0, 1) * 0.34
    return np.zeros_like(x)


def draw_number(number, fill, border):
    font = ImageFont.truetype('C:/Windows/Fonts/bahnschrift.ttf', 640 * SIZE // 2048)
    font.set_variation_by_axes([700, 75])
    image = Image.new('L', (SIZE, SIZE))
    outline = Image.new('L', (SIZE, SIZE))
    at = to_pixel([(0, 0.40)])[0]
    ImageDraw.Draw(image).text(at, str(number), font=font, fill=255, anchor='mm')
    ImageDraw.Draw(outline).text(at, str(number), font=font, fill=255, anchor='mm', stroke_width=13 * SIZE // 2048)
    return [(to_mask(outline), border), (to_mask(image), fill)]


@lru_cache
def draw_badge():
    """Huy hiệu chữ K của KickOff Store ở ngực trái. Không dùng logo của đội hay hãng."""
    letter = Image.new('L', (SIZE, SIZE))
    cx, cy, w, h = 0.112, 0.545, 0.024, 0.030
    points = np.vstack([
        [(cx - w, cy + h), (cx + w, cy + h)],
        shape.curve((cx + w, cy + h * 0.1), (cx + w, cy - h * 0.7), (cx, cy - h * 1.15)),
        shape.curve((cx, cy - h * 1.15), (cx - w, cy - h * 0.7), (cx - w, cy + h * 0.1)),
    ])
    shield = fill_shape(points)
    font = ImageFont.truetype('C:/Windows/Fonts/bahnschrift.ttf', 100 * SIZE // 2048)
    font.set_variation_by_axes([700, 75])
    ImageDraw.Draw(letter).text(to_pixel([(cx, cy)])[0], 'K', font=font, fill=255, anchor='mm')
    border = shield.filter(ImageFilter.MaxFilter(7))
    return [to_mask(layer) for layer in (border, shield, letter)]


def paint(kit, side):
    body, accent, sleeve = (rgb(c) for c in kit['colors'][:3])
    pattern = kit['colors'][3]
    m = masks(side)
    axis = (np.arange(SIZE, dtype=np.float32) + 0.5) / SIZE * shape.SPAN
    x, z = np.meshgrid(axis + shape.X0, shape.SPAN - axis + shape.Z0)

    def lay(under, mask, color):
        mask = np.asarray(mask, dtype=np.float32)[..., None]
        return under * (1 - mask) + np.asarray(color, dtype=np.float32) * mask

    # Màu thân, họa tiết, tay áo
    art = lay(np.broadcast_to(body, (SIZE, SIZE, 3)), pattern_mask(pattern, x, z), accent)
    if kit['lastSeason']:  # mùa trước: sọc hông và viền gấu
        art = lay(art, m['side_band'], accent)
        art = lay(art, m['hem_band'], accent)
    sleeves = np.broadcast_to(sleeve, (SIZE, SIZE, 3))
    if pattern == 'waves' and np.allclose(body, sleeve):
        sleeves = lay(sleeves, pattern_mask(pattern, x, z), accent)
    art = lay(art, m['sleeve'], sleeves)

    # Cổ và viền tay. Áo xưa có cổ, viền tay to hơn
    if kit['retro']:
        art = lay(art, band(m['cuff'], 0.030), accent)
        art = lay(art, band(m['neck'], 0.024), accent)
    else:
        art = lay(art, m['cuff_band'], accent)
        art = lay(art, m['neck_band'], accent)
    art = lay(art, m['seams'] * 0.22, art * 0.45)

    raised = np.zeros((SIZE, SIZE), dtype=np.float32)
    if side == 'front':
        border, shield, letter = draw_badge()
        dark = luminance(accent) < luminance(body)
        base = accent if np.abs(accent - body).sum() > 0.4 else (body * 0.2 if dark else body * 0.2 + 0.8)
        ink = np.array([1, 1, 1]) if luminance(base) < 0.6 else np.array([0.07, 0.07, 0.08])
        art = lay(lay(lay(art, border, ink), shield, base), letter, ink)
        raised += shield * 0.5 + letter * 0.3
    else:
        busy = pattern in ('stripes', 'center', 'band', 'sash', 'fade')
        light = luminance(body) > 0.55
        fill, border = accent, body
        if busy or abs(luminance(accent) - luminance(body)) < 0.25:
            fill = np.array([0.07, 0.07, 0.08]) if light else np.array([0.98, 0.98, 0.98])
            border = np.array([0.98, 0.98, 0.98]) if light else np.array([0.07, 0.07, 0.08])
        for mask, color in draw_number(kit['number'], fill, border):
            art = lay(art, mask, color)
            raised += mask * 0.25
        # Mảnh sau được nhìn từ phía sau nên phải lật ảnh
        art, raised = art[:, ::-1], raised[:, ::-1]

    if kit['retro']:  # vải cũ hơi ngả vàng, bạc màu
        art = art * 0.90 + np.array([0.94, 0.89, 0.76]) * 0.10
    # Gân cổ và viền tay nổi lên, đường may lõm xuống
    height = 0.5 + 0.22 * (m['neck_band'] + m['cuff_band']) - 0.4 * m['seams'] + raised * 0.5
    image = Image.fromarray((np.clip(art, 0, 1) * 255).astype(np.uint8))
    bump = Image.fromarray((np.clip(height, 0, 1) * 255).astype(np.uint8))
    return image, bump.filter(ImageFilter.GaussianBlur(1.2))
