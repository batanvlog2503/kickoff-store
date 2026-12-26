# Rập áo phẳng, dùng chung cho phần dựng vải và phần vẽ họa tiết.
# Đơn vị là mét. x: ngang, z: cao. Chỉ khai báo nửa bên phải, nửa trái là hình lật lại
import numpy as np

NECK = (0.080, 0.742)  # đầu trong của vai
SHOULDER = (0.222, 0.692)  # chỗ vai nối tay áo
CUFF_TOP = (0.402, 0.500)
CUFF_BOTTOM = (0.292, 0.402)
ARMPIT = (0.262, 0.470)
HEM = (0.268, 0.0)
FRONT_NECK_DEPTH = 0.088
BACK_NECK_DEPTH = 0.022

# Khung ảnh họa tiết: x từ -0.45 tới 0.45, z từ -0.08 tới 0.82
SPAN = 0.9
X0, Z0 = -0.45, -0.08


def curve(a, control, b, n=40):
    """Đường cong từ a tới b, bị kéo về phía control."""
    t = np.linspace(0, 1, n)[:, None]
    a, control, b = map(np.array, (a, control, b))
    return (1 - t) ** 2 * a + 2 * t * (1 - t) * control + t**2 * b


def neck_line(depth):
    """Nửa cổ áo, từ vai tới giữa cổ."""
    x, z = NECK
    return curve(NECK, (x * 0.86, z - depth * 1.0), (0, z - depth))


def armhole():
    """Đường may nối tay áo, từ vai tới nách."""
    return curve(SHOULDER, (0.196, 0.57), ARMPIT)


def right_edges(depth):
    """Các cạnh bên phải theo thứ tự từ cổ xuống gấu. True là cạnh được may lại."""
    return [
        (neck_line(depth)[::-1], False),
        (curve(NECK, (0.155, 0.722), SHOULDER), True),
        (curve(SHOULDER, (0.300, 0.655), CUFF_TOP), True),
        (curve(CUFF_TOP, (0.352, 0.445), CUFF_BOTTOM), False),
        (curve(CUFF_BOTTOM, (0.270, 0.440), ARMPIT), True),
        (curve(ARMPIT, (0.247, 0.25), HEM), True),
        (curve(HEM, (0.14, -0.012), (0, -0.012)), False),
    ]


def resample(points, step):
    """Chia lại đường gấp khúc thành các đoạn dài gần bằng step."""
    seg = np.linalg.norm(np.diff(points, axis=0), axis=1)
    total = np.concatenate([[0], np.cumsum(seg)])
    n = max(2, int(round(total[-1] / step)) + 1)
    at = np.linspace(0, total[-1], n)
    return np.stack([np.interp(at, total, points[:, i]) for i in (0, 1)], axis=1)


def distance(points, line):
    """Khoảng cách ngắn nhất từ mỗi điểm tới đường gấp khúc."""
    best = np.full(len(points), 9.0)
    for a, b in zip(line[:-1], line[1:]):
        d = b - a
        t = np.clip(((points - a) @ d) / max(d @ d, 1e-12), 0, 1)[:, None]
        best = np.minimum(best, np.linalg.norm(points - (a + t * d), axis=1))
    return best
