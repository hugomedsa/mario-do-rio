#!/usr/bin/env python3
"""Recorta sprites de personagens da cartela 'Mário do Rio' para uso 2.5D.

Uso: python3 tools/sprite-cutout.py <cartela.png> <saida_dir> [--contact <arquivo>]

Pipeline por célula: flood-fill de fundo a partir das bordas (tolerância sobre a
mediana das cores de borda), feather no alpha, trim pelo bbox do alpha.
"""
import os
import sys
from collections import deque

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

PANELS = [  # (slug, x0, y0)
    ("malandro", 0, 145), ("jogador-futevolei", 384, 145),
    ("mulata-samba", 768, 145), ("loira-copacabana", 1152, 145),
    ("traficante-morro", 0, 400), ("ambulante", 384, 400),
    ("tio-churrasco", 768, 400), ("garota-rio", 1152, 400),
    ("pescador", 0, 650), ("moleque-laje", 384, 650),
    ("vendedora-agua", 768, 650), ("bando-rio", 1152, 650),
]
POSES = ["parado", "andar", "correr", "pular", "agachar", "deslizar"]
DX = [190, 270, 350]
DY = [105, 180]
HALF_BY_COL = [40, 40, 32]
TOL = 60
# overrides manuais (x, y, half) para células com card/gutter colado no grid automático
OVERRIDES = {}


def keep_largest(alpha: np.ndarray) -> np.ndarray:
    """Mantem apenas o maior componente conexo opaco (remove sobras de fundo no retrato)."""
    h, w = alpha.shape
    op = alpha > 0
    seen = np.zeros((h, w), bool)
    comps = []
    for y in range(h):
        for x in range(w):
            if not op[y, x] or seen[y, x]:
                continue
            dq = deque([(y, x)])
            seen[y, x] = True
            comp = [(y, x)]
            while dq:
                cy, cx = dq.popleft()
                for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                    if 0 <= ny < h and 0 <= nx < w and op[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        dq.append((ny, nx))
                        comp.append((ny, nx))
            comps.append(comp)
    if not comps:
        return alpha
    big = max(len(c) for c in comps)
    out = np.zeros_like(alpha)
    for comp in comps:
        if len(comp) >= 0.12 * big:
            for y, x in comp:
                out[y, x] = alpha[y, x]
    return out


def drop_edge_junk(alpha: np.ndarray) -> np.ndarray:
    """Remove componentes opacos finos que tocam a borda (labels, gutter) e ilhas < 15px."""
    h, w = alpha.shape
    op = alpha > 0
    seen = np.zeros((h, w), bool)
    out = alpha.copy()
    for y in range(h):
        for x in range(w):
            if not op[y, x] or seen[y, x]:
                continue
            dq = deque([(y, x)])
            seen[y, x] = True
            comp = [(y, x)]
            while dq:
                cy, cx = dq.popleft()
                for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                    if 0 <= ny < h and 0 <= nx < w and op[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        dq.append((ny, nx))
                        comp.append((ny, nx))
            ys = [p[0] for p in comp]
            xs = [p[1] for p in comp]
            bw, bh = max(xs) - min(xs) + 1, max(ys) - min(ys) + 1
            # labels/sombras: finhos horizontal; gutter/postes: finhos vertical; ilhas: minúsculos
            if bw < 20 or (bh < 25 and bw < 110):
                for py, px in comp:
                    out[py, px] = 0
    return out


def bg_centers(rgb: np.ndarray, k: int = 3) -> np.ndarray:
    """Centros dos k clusters de cor das bordas (card + gutter + vizinho)."""
    borders = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
    q = (borders // 24) * 24 + 12
    uniq, counts = np.unique(q, axis=0, return_counts=True)
    order = np.argsort(-counts)[:k]
    return uniq[order].astype(float)


def cutout(rgb: np.ndarray, tol: float = TOL) -> np.ndarray:
    """Alpha 0 onde o fundo (conectado às bordas) é parecido com um cluster de borda."""
    h, w, _ = rgb.shape
    centers = bg_centers(rgb)
    dist = np.min(np.sqrt(((rgb[:, :, None, :].astype(float) - centers) ** 2).sum(-1)), axis=-1)
    ok = dist < tol
    mask = np.zeros((h, w), bool)
    dq = deque()
    seeds = [(0, x) for x in range(w)] + [(h - 1, x) for x in range(w)] + \
            [(y, 0) for y in range(h)] + [(y, w - 1) for y in range(h)]
    for y, x in seeds:
        if ok[y, x] and not mask[y, x]:
            mask[y, x] = True
            dq.append((y, x))
    while dq:
        y, x = dq.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < h and 0 <= nx < w and not mask[ny, nx] and ok[ny, nx]:
                mask[ny, nx] = True
                dq.append((ny, nx))
    alpha = np.where(mask, 0, 255).astype(np.uint8)
    return alpha


def trim_feather(img: Image.Image) -> Image.Image:
    a = np.array(img.split()[3])
    ys, xs = np.where(a > 0)
    if len(ys) == 0:
        return img
    pad = 2
    y0, y1 = max(0, ys.min() - pad), min(a.shape[0], ys.max() + 3)
    x0, x1 = max(0, xs.min() - pad), min(a.shape[1], xs.max() + 3)
    out = img.crop((x0, y0, x1, y1))
    alpha = out.split()[3].filter(ImageFilter.GaussianBlur(0.8))
    out.putalpha(alpha)
    return out


def main() -> int:
    if len(sys.argv) < 3:
        print(__doc__)
        return 2
    sheet = Image.open(sys.argv[1]).convert("RGB")
    out_dir = sys.argv[2]
    contact_path = None
    if "--contact" in sys.argv:
        contact_path = sys.argv[sys.argv.index("--contact") + 1]

    cells = []  # (label, img)
    for slug, x0, y0 in PANELS:
        for pi, pose in enumerate(POSES):
            key = f"{slug}-{pose}"
            if key in OVERRIDES:
                cx, cy, half = OVERRIDES[key]
            else:
                cx, cy, half = x0 + DX[pi % 3], y0 + DY[pi // 3], HALF_BY_COL[pi % 3]
            box = sheet.crop((cx - half, cy - half, cx + half, cy + half))
            alpha = drop_edge_junk(cutout(np.array(box)))
            rgba = np.dstack([np.array(box), alpha])
            img = trim_feather(Image.fromarray(rgba.astype(np.uint8), "RGBA"))
            os.makedirs(f"{out_dir}/{slug}", exist_ok=True)
            img.save(f"{out_dir}/{slug}/{pose}.png")
            cells.append((f"{slug}/{pose}", img))
        # retrato grande (HUD)
        px0, py0 = x0 + 15, y0 + 55
        box = sheet.crop((px0, py0, px0 + 155, min(py0 + 195, sheet.height)))
        alpha = cutout(np.array(box), tol=TOL + 25)
        alpha = keep_largest(alpha)
        rgba = np.dstack([np.array(box), alpha])
        img = trim_feather(Image.fromarray(rgba.astype(np.uint8), "RGBA"))
        img.save(f"{out_dir}/{slug}/portrait.png")
        cells.append((f"{slug}/portrait", img))

    if contact_path:
        cols = 7
        cw, ch = 150, 170
        rows = (len(cells) + cols - 1) // cols
        sheet_c = Image.new("RGBA", (cols * cw, rows * ch), (40, 40, 48, 255))
        d = ImageDraw.Draw(sheet_c)
        for i, (label, img) in enumerate(cells):
            r, c = divmod(i, cols)
            im2 = img.copy()
            im2.thumbnail((cw - 10, ch - 30))
            sheet_c.paste(im2, (c * cw + (cw - im2.width) // 2, r * ch + 5), im2)
            d.text((c * cw + 4, r * ch + ch - 22), label, fill=(255, 255, 120, 255))
        sheet_c.save(contact_path)
    print(f"ok: {len(cells)} sprites -> {out_dir}")
    return 0


if __name__ == "__main__":
    sys.exit(main())