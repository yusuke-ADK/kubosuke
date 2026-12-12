#!/usr/bin/env python3
"""見た目の部品の名前（CSSのクラス名）のぶつかりを見つける。

使い方: python3 tools/check_css_names.py <くらべる元のコミット>
前の版ですでに使っていたクラス名を、新しい部品にも付けて（class="..." が増えて）、
しかも見た目の決まり（{ ... }）も足していたら知らせる。今ある部品の見た目を直すだけなら知らせない。
（例：メニューのボタン .lk と同じ名前を、別の画面の部品に付けてしまい、メニューが崩れた）
新しい部品の名前は、頭に機能の名前を付ける（例：body-tile、fit-badge、tk-row）。
"""
import re, subprocess, sys
FILES = ['index.html', 'tatekae/index.html']
RULE = re.compile(r'\.([A-Za-z][\w-]*)(?=[^{};]*\{)')

def css_of(text):
    # <style> の中だけを見る
    return '\n'.join(re.findall(r'<style[^>]*>(.*?)</style>', text, re.S))

def counts(text):
    c = {}
    for m in RULE.finditer(css_of(text)):
        c[m.group(1)] = c.get(m.group(1), 0) + 1
    return c

def uses(text):
    c = {}
    for m in re.finditer(r'class(?:Name)?\s*=\s*["\'`]([^"\'`]*)', text):
        for n in re.sub(r'\$\{[^}]*\}', ' ', m.group(1)).split():
            c[n] = c.get(n, 0) + 1
    return c

def main():
    base = sys.argv[1] if len(sys.argv) > 1 else 'HEAD~1'
    bad = []
    for f in FILES:
        try:
            old = subprocess.run(['git', 'show', f'{base}:{f}'], capture_output=True, text=True, check=True).stdout
        except subprocess.CalledProcessError:
            continue
        new = open(f, encoding='utf-8').read()
        a, b = counts(old), counts(new)
        ua, ub = uses(old), uses(new)
        for name, n in sorted(b.items()):
            if name in a and n > a[name] and ub.get(name, 0) > ua.get(name, 0):
                bad.append(f'{f}: .{name}（前からある名前を新しい部品にも付けて、見た目の決まりも{n - a[name]}つ足しています）')
    if bad:
        print('見た目の部品の名前が、前からある部品とぶつかっているかもしれません。')
        print('わざと同じ部品の見た目を変えたのでなければ、新しい部品の名前の頭に機能の名前を付けてください（例：body-、fit-、tk-）。\n')
        print('\n'.join(bad))
        sys.exit(1)
    print('ぶつかっている名前はありません。')

main()
