# -*- coding: utf-8 -*-
"""Збирає voice.js із записів Leda (../romchyk-racing/tools/voice/extra.json): назви ігор і підписи з news.js."""
import json, os, re
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
new = json.load(open('../romchyk-racing/tools/voice/extra.json', encoding='utf-8'))
src = open('news.js', encoding='utf-8').read()
keys = ['Обери гру!', 'Дивись, що нового!', 'Граймо!'] + re.findall(r"(?:name|text|say): '([^']+)'", src)
miss = [k for k in keys if k not in new]
if miss:
    print('ще не начитано:', ' | '.join(miss))
out = {k: new[k][0] for k in dict.fromkeys(keys) if k in new}
open('voice.js', 'w', encoding='utf-8').write('// Згенеровано tools/build_voice.py: записи голосу Leda.\nwindow.VOICE = ' + json.dumps(out, ensure_ascii=False, separators=(',\n', ':')) + ';\n')
print('фраз', len(out), 'КБ', os.path.getsize('voice.js') // 1024)
