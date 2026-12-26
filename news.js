/* Ігри й новинки. Після кожного оновлення гри додай новий запис ПЕРШИМ у її news:
   id — будь-що унікальне, pic — кадр у pics/, text — короткий підпис (він же ключ запису голосу).
   Дитина бачить «НОВЕ», доки не перегляне запис. Потім підніми CACHE у sw.js.
   old — попередня версія гри: path від теки гри, level читає її старе збереження, pic — її кадр (якщо інший). */
window.GAMES = [
  { id: 'romchyk-tunnel', path: 'tunnel/', name: 'Копай тунель!', color: '#8d5524', pic: 'tunnel-word',
    level: function (get) { return JSON.parse(get('rd2_progress')).level; },
    news: [
      { id: 'tunnel-new', pic: 'tunnel-word', text: 'Нова гра!' },
      { id: 'tunnel-garden', pic: 'tunnel-garden', text: 'Полий квіти!' },
      { id: 'tunnel-order', pic: 'tunnel-order', text: 'Склади слово!' },
      { id: 'tunnel-sum', pic: 'tunnel-sum', text: 'Порахуй і знайди цифру!' }
    ] },
  // Живе в теці цього ж репозиторію, тож має path. say — що каже голос, доки назву не начитано.
  { id: 'romchyk-crane', path: 'crane/', name: 'Кран-будівельник!', say: 'Збудуй!', color: '#f9a825', pic: 'crane2',
    level: function (get) { return JSON.parse(get('rc2_progress')).level; },
    old: { path: 'v1/', pic: 'crane', level: function (get) { return JSON.parse(get('rc_progress')).level; } },
    news: [
      { id: 'crane4-city', pic: 'crane4-city', text: 'Салют на фініші!' },
      { id: 'crane4-rocket', pic: 'crane4-rocket', text: 'Збудуй!' },
      { id: 'crane3-feed', pic: 'crane3-feed', text: 'Нагодуй звірят!' },
      { id: 'crane2-smash', pic: 'crane2-smash', text: 'Бум!' }
    ] },
  { id: 'romchyk-train', name: 'Веселий потяг!', color: '#8e24aa', pic: 'train3-way',
    level: function (get) { return JSON.parse(get('rt2_progress')).level; },
    old: { path: 'v1/', pic: 'train', level: function (get) { return JSON.parse(get('rt_progress')).level; } },
    news: [
      { id: 'train5-home', pic: 'train5-home', text: 'Розвези всіх додому!' },
      { id: 'train4-riders', pic: 'train4-riders', text: 'Забери пасажирів!' },
      { id: 'train4-wash', pic: 'train4-wash', text: 'Помий потяг!' },
      { id: 'train3-count', pic: 'train3-count', text: 'Порахуй і вези на цю станцію!' },
      { id: 'train3-word', pic: 'train3-word', text: 'Склади слово!' },
      { id: 'train3-way', pic: 'train3-way', text: 'Перемкни стрілку!' },
      { id: 'train-new', pic: 'train', text: 'Нова гра!' },
      { id: 'train-build', pic: 'train-build', text: 'Збери потяг і перемкни стрілки!' },
      { id: 'train-cargo', pic: 'train-cargo', text: 'Довези вантаж до станції!' }
    ] },
  { id: 'romchyk-road', name: 'Намалюй дорогу!', color: '#1e88e5', pic: 'road4-paint',
    level: function (get) { return JSON.parse(get('rb2_progress')).level; },
    old: { path: 'v1/', pic: 'road', level: function (get) { return JSON.parse(get('rb_progress')).level; } },
    news: [
      { id: 'road4-paint', pic: 'road4-paint', text: 'А тепер ти!' },
      { id: 'road4-bells', pic: 'road4-bells', text: 'Слухай і повтори!' },
      { id: 'road3-pencils', pic: 'road3-pencils', text: 'Намалюй дорогу!' },
      { id: 'road3-word', pic: 'road3-word', text: 'Склади слово!' },
      { id: 'road-castle', pic: 'road-castle', text: 'Збудуй замок і потяг!' },
      { id: 'road-van', pic: 'road-van', text: 'Розвези посилки за літерою!' },
      { id: 'road-word', pic: 'road-word', text: 'Склади слово з літер!' },
      { id: 'road-peak', pic: 'road-peak', text: 'Висока скеля й острови!' }
    ] },
  { id: 'romchyk-game', name: 'Великі перегони!', color: '#e53935', pic: 'game4-loop',
    level: function (get) { return +get('romchyk2-level'); },
    old: { path: 'v1/', pic: 'game-choose', level: function (get) { return +get('romchyk-level'); } },
    news: [
      { id: 'game4-loop', pic: 'game4-loop', text: 'Тримайся, друже!' },
      { id: 'game4-fire', pic: 'game4-fire', text: 'Погаси вогонь!' },
      { id: 'game4-bus', pic: 'game4-bus', text: 'Забери пасажирів!' },
      { id: 'game3-word', pic: 'game3-word', text: 'Склади слово!' },
      { id: 'game3-jump', pic: 'game3-jump', text: 'Вжух!' },
      { id: 'game-voice', pic: 'game', text: 'Новий голос!' },
      { id: 'game-balloon', pic: 'game-balloon', text: 'Торкнись кульки — і машина стрибне!' },
      { id: 'game-choose', pic: 'game-choose', text: 'Вибери, чим поїдеш далі!' },
      { id: 'game-salute', pic: 'game-salute', text: 'Салют на фініші!' }
    ] },
  { id: 'romchyk-racing', name: 'Гонщик!', color: '#fb8c00', pic: 'racing3-word',
    level: function (get) { return JSON.parse(get('rg2_progress')).races; },
    old: { path: 'v1/', pic: 'racing-space', level: function (get) { return JSON.parse(get('rg_progress')).races; } },
    news: [
      { id: 'racing3-word', pic: 'racing3-word', text: 'Склади слово!' },
      { id: 'racing3-sum', pic: 'racing3-sum', text: 'Порахуй і знайди цифру!' },
      { id: 'racing2-finish', pic: 'racing2-finish', text: 'Турбо!' },
      { id: 'racing-winter', pic: 'racing-winter', text: 'Зимова траса!' },
      { id: 'racing-night', pic: 'racing-night', text: 'Нічна траса!' },
      { id: 'racing-space', pic: 'racing-space', text: 'Космічна траса!' },
      { id: 'racing-gift', pic: 'racing-gift', text: 'Машина в подарунок!' },
      { id: 'racing-train', pic: 'racing-train', text: 'Великий потяг перед капотом!' },
      { id: 'racing-air', pic: 'racing', text: 'Трампліни й зірочки!' },
      { id: 'racing-dogs', pic: 'racing-dogs', text: 'Хаскі зустрічають на фініші!' }
    ] },
  { id: 'romchyk-farm', name: 'Весела ферма!', color: '#43a047', pic: 'farm4-road',
    level: function (get) { return JSON.parse(get('rf2_progress')).level; },
    old: { path: 'v1/', pic: 'farm-parade', level: function (get) { return +get('rf_vehicle'); } },
    news: [
      { id: 'farm4-road', pic: 'farm4-road', text: 'Їдемо далі!' },
      { id: 'farm4-taxi', pic: 'farm4-taxi', text: 'Забери пасажирів!' },
      { id: 'farm3-village', pic: 'farm3-village', text: 'Розвези посилки за літерою!' },
      { id: 'farm3-market', pic: 'farm3-market', text: 'Порахуй і знайди цифру!' },
      { id: 'farm3-word', pic: 'farm3-word', text: 'Склади слово!' },
      { id: 'farm2-order', pic: 'farm2-order', text: 'Тваринки хочуть гостинців!' },
      { id: 'farm2-lineup', pic: 'farm2-lineup', text: 'Порахуймо тваринок!' },
      { id: 'farm2-word', pic: 'farm2-word', text: 'Склади слово!' },
      { id: 'farm-voice', pic: 'farm', text: 'Новий голос!' },
      { id: 'farm-gift', pic: 'farm-gift', text: 'Нова техніка із сараю!' },
      { id: 'farm-parade', pic: 'farm-parade', text: 'Парад тваринок!' },
      { id: 'farm-count', pic: 'farm-count', text: 'Порахуй і знайди цифру!' }
    ] }
];
