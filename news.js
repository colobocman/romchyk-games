/* Ігри й новинки. Після кожного оновлення гри додай новий запис ПЕРШИМ у її news:
   id — будь-що унікальне, pic — кадр у pics/, text — короткий підпис (він же ключ запису голосу).
   Дитина бачить «НОВЕ», доки не перегляне запис. Потім підніми CACHE у sw.js. */
window.GAMES = [
  { id: 'romchyk-road', name: 'Намалюй дорогу!', color: '#1e88e5', pic: 'road',
    level: function (get) { return JSON.parse(get('rb_progress')).level; },
    news: [
      { id: 'road-castle', pic: 'road-castle', text: 'Збудуй замок і потяг!' },
      { id: 'road-van', pic: 'road-van', text: 'Розвези посилки за літерою!' },
      { id: 'road-word', pic: 'road-word', text: 'Склади слово з літер!' },
      { id: 'road-peak', pic: 'road-peak', text: 'Висока скеля й острови!' }
    ] },
  { id: 'romchyk-game', name: 'Великі перегони!', color: '#e53935', pic: 'game-choose',
    level: function (get) { return +get('romchyk-level'); },
    news: [
      { id: 'game-voice', pic: 'game', text: 'Новий голос!' },
      { id: 'game-balloon', pic: 'game-balloon', text: 'Торкнись кульки — і машина стрибне!' },
      { id: 'game-choose', pic: 'game-choose', text: 'Вибери, чим поїдеш далі!' },
      { id: 'game-salute', pic: 'game-salute', text: 'Салют на фініші!' }
    ] },
  { id: 'romchyk-racing', name: 'Гонщик!', color: '#fb8c00', pic: 'racing-train',
    level: function (get) { return JSON.parse(get('rg_progress')).races; },
    news: [
      { id: 'racing-gift', pic: 'racing-gift', text: 'Машина в подарунок!' },
      { id: 'racing-train', pic: 'racing-train', text: 'Великий потяг перед капотом!' },
      { id: 'racing-air', pic: 'racing', text: 'Трампліни й зірочки!' },
      { id: 'racing-dogs', pic: 'racing-dogs', text: 'Хаскі зустрічають на фініші!' }
    ] },
  { id: 'romchyk-farm', name: 'Весела ферма!', color: '#43a047', pic: 'farm-parade',
    level: function (get) { return +get('rf_vehicle'); },
    news: [
      { id: 'farm-voice', pic: 'farm', text: 'Новий голос!' },
      { id: 'farm-gift', pic: 'farm-gift', text: 'Нова техніка із сараю!' },
      { id: 'farm-parade', pic: 'farm-parade', text: 'Парад тваринок!' },
      { id: 'farm-count', pic: 'farm-count', text: 'Порахуй і знайди цифру!' }
    ] }
];
