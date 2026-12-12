#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""从 AOSP 真源生成 `drop-in/aosp/avdPaths.ts`（第 49 轮视觉逐像素对齐；第 52 轮切到 drop-in 真源）。

用法（仓库根目录）：
    python3 scripts/gen-avd-paths.py            # 写 drop-in/aosp/avdPaths.ts
    python3 scripts/gen-avd-paths.py --check   # 只比对，不写；漂移时退出码 1

真源：docs/reference/aosp-11.0.0_r48/
  btn_checkbox_{unchecked,checked}_mtrl.xml
  btn_radio_{on,off}_mtrl.xml
  btn_checkbox_to_{checked,unchecked}_*_animation.xml 的 valueFrom / valueTo

group transform 在构建期烘焙进 pathData（仿射变换保持形状、命令串不变）：
  CheckBox    icon_null translate(24,24) scale(.2) × check/box_dilate scale(7.5)
              → 净 scale 1.5 + translate 24（viewport 48×48，drawable 32dp）
  RadioButton translate(16,16) → 净平移 16（viewport 32×32，drawable 32dp）

每条 from/to 的命令序列完全一致（AOSP 本来就是为 pathData morph 设计的），
因此 CSS `d: path()` 可逐像素插值。`src/index.css` 里的 path() 常量必须与
本脚本输出一致 —— `npm run verify:checkbox` 会做交叉校验。
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
R = ROOT / 'docs/reference/aosp-11.0.0_r48'
OUT = ROOT / 'drop-in/aosp/avdPaths.ts'  # 第 51 轮起唯一真源在 drop-in/，src/ 为转发壳

TOK = re.compile(r'[A-Za-z]|[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?')
CMD = re.compile(r'[A-Za-z]')
ARITY = {'M': 2, 'L': 2, 'c': 6, 'C': 6, 'l': 2, 'h': 1, 'v': 1,
         'H': 1, 'V': 1, 'Z': 0, 'z': 0, 'Q': 4, 'S': 4}


def parse(d):
    toks = TOK.findall(d)
    out, i, cur = [], 0, None
    while i < len(toks):
        t = toks[i]
        if CMD.fullmatch(t):
            cur = t
            out.append([t, []])
            i += 1
        else:
            out[-1][1].append(float(t))
            i += 1
    return out


def signature(d):
    return ''.join(c for c, _ in parse(d))


def bake(d, s=1.0, tx=0.0, ty=0.0):
    """绝对点 → 缩放 + 平移；相对向量 → 只缩放。"""
    res = []
    for cmd, args in parse(d):
        if not args:
            res.append(cmd)
            continue
        v = []
        for j, x in enumerate(args):
            if cmd in ('c', 'l', 'h', 'v', 'C', 'Q', 'S'):
                y = x * s
            elif cmd in ('M', 'L', 'C', 'Q', 'S'):
                y = x * s + (tx if j % 2 == 0 else ty)
            elif cmd == 'H':
                y = x * s + tx
            elif cmd == 'V':
                y = x * s + ty
            else:
                y = x * s
            v.append(f'{y:.9g}')
        res.append(cmd + ' ' + ' '.join(v))
    return ' '.join(res)


def values(f, key):
    return re.findall(r'android:' + key + '="(M[^"]+)"', (R / f).read_text(encoding='utf8'))


def collect():
    o = values('btn_checkbox_to_checked_box_outer_merged_animation.xml', 'valueFrom')
    o2 = values('btn_checkbox_to_checked_box_outer_merged_animation.xml', 'valueTo')
    i = values('btn_checkbox_to_checked_box_inner_merged_animation.xml', 'valueFrom')
    i2 = values('btn_checkbox_to_checked_box_inner_merged_animation.xml', 'valueTo')
    po = values('btn_checkbox_to_unchecked_check_path_merged_animation.xml', 'valueFrom')
    pt = values('btn_checkbox_to_unchecked_check_path_merged_animation.xml', 'valueTo')
    jo = values('btn_checkbox_to_unchecked_box_inner_merged_animation.xml', 'valueFrom')
    jt = values('btn_checkbox_to_unchecked_box_inner_merged_animation.xml', 'valueTo')
    rp = re.findall(r'android:pathData="([^"]+)"',
                    (R / 'btn_radio_off_mtrl.xml').read_text(encoding='utf8'))

    raw = {
        'cbUncheckedOuter': (o[0], 1.5, 24, 24),
        'cbCheckedPath': (o2[1], 1.5, 24, 24),
        'cbUncheckedInner': (i[0], 1.5, 24, 24),
        'cbCheckedInner': (i2[0], 1.5, 24, 24),
        'cbOutShapeFrom': (po[0], 1.5, 24, 24),
        'cbOutShapeTo': (pt[0], 1.5, 24, 24),
        'cbOutHoleFrom': (jo[0], 1.5, 24, 24),
        'cbOutHoleTo': (jt[1], 1.5, 24, 24),
        'rbRing': (rp[0], 1.0, 16, 16),
        'rbDot': (rp[1], 1.0, 16, 16),
    }
    baked = {}
    for name, (d, s, tx, ty) in raw.items():
        b = bake(d, s, tx, ty)
        assert signature(b) == signature(d), f'{name}: 命令串被改变'
        baked[name] = b
    # morph 配对必须命令串一致，否则 CSS d 无法插值
    for a, z in [('cbUncheckedOuter', 'cbCheckedPath'), ('cbUncheckedInner', 'cbCheckedInner'),
                 ('cbOutShapeFrom', 'cbOutShapeTo'), ('cbOutHoleFrom', 'cbOutHoleTo')]:
        assert signature(baked[a]) == signature(baked[z]), f'{a} ↔ {z}: 命令串不一致'
        assert len(parse(baked[a])) == len(parse(baked[z]))
    return baked


HEADER = '''/**
 * 第 49 轮 · AOSP AnimatedVectorDrawable 的原始 pathData（视觉逐像素对齐）
 *
 * 本文件由 `python3 scripts/gen-avd-paths.py` 从
 * docs/reference/aosp-11.0.0_r48/ 真源生成，请勿手工编辑。
 * 生成逻辑（含 group transform 烘焙、命令串一致性校验）见该脚本。
 *
 * 仿射变换：CheckBox 净 scale 1.5 + translate 24（viewport 48×48 / drawable 32dp），
 *           RadioButton 净平移 16（viewport 32×32 / drawable 32dp）。
 * 每条 from/to 命令序列一致 → CSS `d: path()` 可逐像素插值。
 */
export const AVD_PATHS = {
'''


def render(baked):
    lines = [HEADER]
    for name, d in baked.items():
        lines.append(f'  {name}:')
        lines.append(f"    '{d}',")
    lines.append('} as const;')
    lines.append('')
    return '\n'.join(lines)


if __name__ == '__main__':
    b = collect()
    text = render(b)
    if '--check' in sys.argv:
        cur = OUT.read_text(encoding='utf8') if OUT.exists() else ''
        if cur != text:
            print('  ❌ avdPaths.ts 与真源不一致，请运行 python3 scripts/gen-avd-paths.py')
            sys.exit(1)
        print(f'  ✅ avdPaths.ts 与真源一致（{len(b)} 条 path）')
    else:
        OUT.write_text(text, encoding='utf8')
        print(f'  ✅ {OUT.relative_to(ROOT)} · {len(b)} 条 path · {sum(len(v) for v in b.values())} 字节')
