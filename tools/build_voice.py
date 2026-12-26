# -*- coding: utf-8 -*-
"""Збирає voice.js (назви ігор і підписи з news.js) і voice-album.js (літери, числа й слова для альбому нагород) із записів Leda (../romchyk-racing/tools/voice/extra.json)."""
import json, os, re
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
new = json.load(open('../romchyk-racing/tools/voice/extra.json', encoding='utf-8'))
src = open('news.js', encoding='utf-8').read()
keys = ['Обери гру!', 'Дивись, що нового!', 'Граймо!', 'Подарунок!', 'Молодець, чемпіоне!', 'Нова наліпка!', 'Торкнись подарунка!', 'Мої нагороди!'] + re.findall(r"(?:name|text|say): '([^']+)'", src)
miss = [k for k in keys if k not in new]
if miss:
    print('ще не начитано:', ' | '.join(miss))
out = {k: new[k][0] for k in dict.fromkeys(keys) if k in new}
open('voice.js', 'w', encoding='utf-8').write('// Згенеровано tools/build_voice.py: записи голосу Leda.\nwindow.VOICE = ' + json.dumps(out, ensure_ascii=False, separators=(',\n', ':')) + ';\n')
print('фраз', len(out), 'КБ', os.path.getsize('voice.js') // 1024)

# Альбом вантажиться окремо, лише коли його відкрили.
src = open('../romchyk-racing/js/voice-data.js', encoding='utf-8').read()
base = json.JSONDecoder().raw_decode(src[src.index('root.voiceData = ') + 17:])[0]
get = lambda k: (new.get(k) or base.get(k) or [None])[0]
album = {c: get(c) for c in 'АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ'}
album.update({'%d!' % n: get('%d!' % n) for n in range(1, 21)})
words = re.findall(r"([А-ЯІЇЄҐ]{2,}): '", open('awards.js', encoding='utf-8').read())
for w in words:
    k = w[0] + w[1:].lower()
    album[k + '!'] = get(k + '!') or get(k)
print('в альбомі мовчить:', ' '.join(k for k, v in album.items() if not v) or 'нічого')
album = {k: v for k, v in album.items() if v}
open('voice-album.js', 'w', encoding='utf-8').write('// Згенеровано tools/build_voice.py: літери, числа й слова для альбому.\nwindow.VOICE_ALBUM = ' + json.dumps(album, ensure_ascii=False, separators=(',\n', ':')) + ';\n')
print('альбом', len(album), 'КБ', os.path.getsize('voice-album.js') // 1024)
