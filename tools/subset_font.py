# 用法：python3 -I tools/subset_font.py <字体.ttf>  → web/fonts/kailong.woff2（只留界面里出现过的字）
import sys, pathlib, re
from fontTools import subset
from fontTools.ttLib import TTFont
root = pathlib.Path(__file__).resolve().parent.parent; txt = ''.join(p.read_text('utf8') for p in (root/'web').rglob('*') if p.suffix in ('.js', '.html', '.css') and p.name != 'glyphs.js')
chars = {c for c in txt if ord(c) > 0x7f} | {chr(i) for i in range(0x20, 0x7f)} | set('，。！？、：；“”‘’（）《》—…·×＋－％↑↓←→')
f = TTFont(sys.argv[1]); have = set(f.getBestCmap()); miss = ''.join(sorted(c for c in chars if ord(c) not in have and '\u4e00' <= c <= '\u9fff'))
o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'liga', 'palt']; o.hinting = False; o.desubroutinize = True; o.name_IDs = [0, 1, 2, 13, 14]
s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in chars if ord(c) in have]); s.subset(f); f.flavor = 'woff2'; (root/'web/fonts').mkdir(exist_ok=True); out = root/'web/fonts/kailong.woff2'; f.save(out)
cjk = ''.join(sorted(c for c in chars if ord(c) in have and ord(c) > 0x7f))
(root/'web/js/core/glyphs.js').write_text("// 由 tools/subset_font.py 生成：标题字体子集里有的字。玩家自己起的名字若有字不在里面，就整串改用系统字体。\nconst G = new Set('" + cjk.replace('\\', '').replace("'", '') + "');\nexport const covered = (s) => { for (const c of String(s)) if (c > '\\x7f' && !G.has(c)) return false; return true; };\n", 'utf8')
print('字数', len(chars), '大小', out.stat().st_size, '缺字', miss or '无')
