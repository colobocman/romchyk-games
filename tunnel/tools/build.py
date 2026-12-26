# -*- coding: utf-8 -*-
"""Збирає js/voice-data.js із записів Leda, що лежать у ../../romchyk-racing (репозиторії поруч).
   Фрази знаходить у коді сам і друкує, чого ще бракує. python3 tools/build.py"""
import json, os, re
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
RACING = '../../romchyk-racing/'
src = open(RACING + 'js/voice-data.js', encoding='utf-8').read()
data = json.JSONDecoder().raw_decode(src[src.index('root.voiceData = ') + 17:])[0]
new = json.load(open(RACING + 'tools/voice/extra.json', encoding='utf-8'))
core = open('js/core.js', encoding='utf-8').read()
main = open('js/main.js', encoding='utf-8').read()
letters = re.search(r"core\.LETTERS = '([^']+)'", core).group(1)
words = list(dict.fromkeys(re.findall(r"\['([А-ЯІЇЄҐ]{2,})', '", core)))
keys = sorted(set(letters) | set(''.join(words))) + [f'{i}!' for i in range(1, 21)] + [f'{i}?' for i in range(1, 11)]
keys += [f'{i} плюс' for i in range(1, 11)] + [f'{i} мінус' for i in range(2, 11)] + ['Скільки буде']
keys += [w[0] + w[1:].lower() + '!' for w in words if w != 'РОМЧИК']  # ім'я дитини навмисно не начитуємо
keys += re.findall(r"'([А-ЯІЇЄҐ][^']*(?:!|\?|\.\.\.))'", main)
out, miss = {}, []
for k in dict.fromkeys(keys):
    if k in data: out[k] = data[k]
    elif k in new: out[k] = new[k]
    else: miss.append(k)
if miss: print('ще не начитано:', ' | '.join(miss))
open('js/voice-data.js', 'w', encoding='utf-8').write(
    '// Згенеровано tools/build.py: записи голосу Leda.\n(function (root) {\n  root.voiceData = '
    + json.dumps(out, ensure_ascii=False, separators=(',', ':'))
    + ";\n  if (typeof module !== 'undefined' && module.exports) module.exports = root.voiceData;\n"
      "})(typeof window !== 'undefined' ? (window.RG = window.RG || {}) : {});\n")
print('фраз', len(out), 'КБ', os.path.getsize('js/voice-data.js') // 1024)
