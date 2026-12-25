# Ігри Ромчика 🎮

Меню всіх ігор: <https://colobocman.github.io/romchyk-games/>

Шість великих карток, найновіша гра перша. На грі з новинками крутиться «НОВЕ»: дотик показує великі кадри з озвученими підписами,
далі «Грати». Коли все переглянуто, дотик одразу відкриває гру, а 🎁 показує новинки ще раз. Рівень на картці
береться зі збереження самої гри (адреса спільна). Нічого не встановлюється, дані нікуди не надсилаються, без інтернету працює.

| Гра | Репозиторій |
|---|---|
| Кран-будівельник! | тека [crane](crane/) цього репозиторію |
| Веселий потяг! | [romchyk-train](https://github.com/colobocman/romchyk-train) |
| Намалюй дорогу! | [romchyk-road](https://github.com/colobocman/romchyk-road) |
| Великі Перегони | [romchyk-game](https://github.com/colobocman/romchyk-game) |
| Гонщик | [romchyk-racing](https://github.com/colobocman/romchyk-racing) |
| Весела Ферма | [romchyk-farm](https://github.com/colobocman/romchyk-farm) |

«Кран» живе в теці `crane/`, тож `sw.js` меню його не чіпає (рядок із `/crane/`), а в `news.js` у нього є `path`.

## Як додати новинку

1. Кадр 800×450 у `pics/` (без підписів з іменами).
2. Запис першим у `news` потрібної гри в `news.js`.
3. Голос: фразу начитати голосом Leda (`romchyk-racing/tools/voice/extra.py`), далі `python3 tools/build_voice.py`. Без запису лишається тільки підпис.
4. Додати кадр у `FILES` і підняти `CACHE` у `sw.js` (префікс `rm-`, чужих кешів не чіпати). `node tests/all.js`.
