/* ============================================================
   FITNESS ONE — 30 автотестов (jsdom)
   Запуск:  node tests/run-tests.js
   Цель: проверять сборку на компе ДО перекидывания на телефон.
   ============================================================ */
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));

let pass = 0, fail = 0;
function T(name, cond, detail = '') {
  if (cond) { pass++; console.log('  ✅ ' + name); }
  else { fail++; console.log('  ❌ ' + name + (detail ? '  → ' + detail : '')); }
}

function boot() {
  const vc = new VirtualConsole();
  const errors = [];
  vc.on('jsdomError', e => {
    if (!/Not implemented|Could not parse CSS/.test(e.message)) errors.push(e.message);
  });
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    url: 'http://localhost/',
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(window) {
      if (!window.localStorage) { // страховка для старых jsdom
        const s = {};
        Object.defineProperty(window, 'localStorage', { value: {
          getItem: k => (k in s ? s[k] : null),
          setItem: (k, v) => { s[k] = String(v); },
          removeItem: k => { delete s[k]; },
          clear: () => { for (const k in s) delete s[k]; },
        } });
      }
    },
  });
  dom.errors = errors;
  return dom;
}

(async () => {
  console.log('\n=== FITNESS ONE · прогоночный набор (30 тестов) ===\n');

  /* --- Блок 1: старт и режимы --- */
  const dom = boot(), w = dom.window;
  const $t = () => w.document.getElementById('screen').textContent;
  T('1. Приложение стартует без ошибок JS',
    dom.errors.length === 0 && w.document.getElementById('screen').innerHTML.length > 50,
    dom.errors.join('; '));

  T('2. Первый запуск: экран выбора цели',
    $t().includes('С какой цели начнём?'));

  w.eval("setMode('mass')");
  T('3. Выбор «Набор»: дашборд с целью 88 кг',
    $t().includes('Вес → цель 88 кг'));

  w.eval("setMode('cut')");
  const cutOk = $t().includes('Сушка → цель 75 кг') && $t().includes('Мотивированный спортсмен');
  w.eval("setMode('norm')");
  const normOk = $t().includes('Поддержание → цель 82.5 кг') && $t().includes('Стандарт (Баланс)');
  T('4. Режимы «Похудение» (75 кг, спортсмен) и «Стандарт» (82.5 кг, баланс)',
    cutOk && normOk);

  T('5. Переключатель режимов в шапке (3 кнопки: Набор, Стандарт, Похудение)',
    w.document.querySelectorAll('.modesw button').length === 3);

  w.eval("setMode('cut')");
  T('6. Режим сохраняется в localStorage',
    w.localStorage.getItem('fo_mode') === JSON.stringify('cut'));

  w.eval("setMode('mass')");
  const kcalMass = $t().includes('3050–3250');
  w.eval("setMode('norm')");
  const kcalNorm = $t().includes('2750–2850');
  w.eval("setMode('cut')");
  const kcalCut = $t().includes('2400–2600');
  T('7. Калории пересчитываются по 3 режимам (3050 ↔ 2750 ↔ 2400)',
    kcalMass && kcalNorm && kcalCut);

  /* --- Блок 2: трекеры воды и соли --- */
  w.eval("setMode('mass');store('water',0);store('salt',0);render();addWater()");
  const wcnt = () => w.document.getElementById('wcnt').textContent;
  const scnt = () => w.document.querySelectorAll('.card.water .cnt')[1].textContent;
  T('8. Вода: +250 мл → счётчик 0.25',
    wcnt() === '0.25');

  w.eval("subWater()");
  const w1 = wcnt() === '0.00';
  w.eval("subWater()");
  T('9. Вода: −250 мл → 0 и не уходит в минус',
    w1 && wcnt() === '0.00');

  w.eval("store('water',2.5);store('waterD','01.01.2001');render()");
  T('10. Вода: ежедневный сброс при смене даты',
    wcnt() === '0.00');

  w.eval("addSalt();addSalt()");
  T('11. Соль: +0.5 г ×2 → счётчик 1.0',
    scnt() === '1.0');

  w.eval("setMode('mass');store('water',0);store('salt',0);render()");
  const saltMass = $t().includes('/ 5–6 г');
  w.eval("setMode('cut');render()");
  const saltCut = $t().includes('/ 4–6 г');
  T('12. Норма соли зависит от режима (5–6 ↔ 4–6)',
    saltMass && saltCut);

  w.eval("setMode('mass');store('water',3.9);render()");
  T('13. Перебор воды (>нормы): жёлтое предупреждение',
    !!w.document.querySelector('.wWarn') && !w.document.querySelector('.wWarn.red'));

  w.eval("store('water',4.75);render()");
  T('14. Вода > лимита 4.5 л: красное предупреждение',
    !!w.document.querySelector('.wWarn.red'));

  w.eval("store('water',0);render()");
  T('15. Шкала воды: 18 точек (до лимита 4.5 л)',
    w.document.querySelector('.dots').children.length === 18);

  /* --- Блок 3: приёмы пищи и режимы --- */
  w.eval("go('dash')");
  w.eval("toggle('m1',document.querySelectorAll('.tl .item')[1])");
  const m1 = w.localStorage.getItem('fo_m1');
  const eatenA = w.document.querySelector('.kcal-eq').textContent.includes('760');
  w.eval("setVarIdx(1,1)");
  const eatenB = w.document.querySelector('.kcal-eq').textContent.includes('690');
  w.eval("setMode('cut')");
  w.eval("toggle('cm0',document.querySelector('.tl .item'))");
  T('16. Чекбоксы приёмов и смена варианта (А=760 → Б=690 ккал) обновляют баланс',
    m1 === JSON.stringify(true) && eatenA && eatenB &&
    w.localStorage.getItem('fo_cm0') === JSON.stringify(true));

  w.eval("setMode('mass');adjWeight('cur',0.5);adjGoalKcal(100);go('food')");
  const wAndKcalEdited = w.eval("getCurWeight()===83 && getGoalMacros('mass').k===3250");
  T('17. Редактирование веса (82.5→83 кг) и нормы калорий (+100) + 8 приёмов',
    wAndKcalEdited && w.document.querySelectorAll('#screen details.acc').length === 8);

  w.eval("setMode('cut')");
  T('18. Конструктор (срез): 8 приёмов + «бургер без булочки»',
    w.document.querySelectorAll('#screen details.acc').length === 8 &&
    $t().includes('бургер без булочки'));

  const mealIds = [...w.document.querySelectorAll('#screen details.acc')].map(e => e.id);
  T('19. У всех приёмов есть якоря meal-0…meal-7',
    mealIds.length === 8 && mealIds.every((id, i) => id === 'meal-' + i));

  /* --- Блок 4: навигация и перекрёстные ссылки --- */
  const targets = [...html
    .replace(/\/\*[\s\S]*?\*\//g, '') // вырезать JS-комментарии, чтобы примеры не считались ссылками
    .matchAll(/\{\{.+?\|(.+?)\}\}/g)].map(m => m[1]);
  const combos = [
    ['dash', null], ['cook', null], ['drink', null], ['supp', null], ['log', null],
    ['food', 'meals'], ['food', 'prot'], ['food', 'rules'], ['food', 'rec'], ['food', 'fats'],
    ['train', 'gym'], ['train', 'home'], ['train', 'rehab'], ['train', 'meth'], ['train', 'prog'],
  ];
  const validTabs = new Set(['dash', 'cook', 'food', 'drink', 'train', 'supp', 'log']);
  const ids = new Set();
  for (const md of ['mass', 'norm', 'cut']) {
    w.eval("setMode('" + md + "')");
    for (const [t, s] of combos) {
      w.eval("tab='" + t + "';" + (s ? "sub." + (t === 'food' ? 'food' : 'train') + "='" + s + "';" : '') + "render()");
      w.document.querySelectorAll('[id]').forEach(e => ids.add(e.id));
    }
  }
  const missing = targets.filter(tg => {
    const a = tg.split(':');
    return !validTabs.has(a[0]) || (a[2] && !ids.has(a[2]));
  });
  T('20. Все ссылки-якоря существуют (' + targets.length + ' ссылок)',
    missing.length === 0, missing.join(', '));

  w.eval("setMode('mass');jump('cook','','anc-cook-mussels')");
  await sleep(250);
  const jEl = w.document.getElementById('anc-cook-mussels');
  T('21. jump(): переход на «Приготовление» + подсветка карточки',
    !!jEl && jEl.className.includes('flash'));

  const marks = {
    dash: 'Расписание дня', cook: 'Ленивые» ужины', food: 'Конструктор',
    drink: 'Гид по напиткам', train: 'Зал PPL', supp: 'Креатин моногидрат', log: 'Еженедельный контроль',
  };
  let tabsOk = true, badTab = '';
  for (const t in marks) {
    w.eval("go('" + t + "')");
    if (!$t().includes(marks[t])) { tabsOk = false; badTab = t; }
  }
  T('22. Все 7 вкладок (включая «Напитки») переключаются и рендерятся',
    tabsOk, badTab);

  w.eval("go('cook')");
  T('23. Ленивые ужины: 5 строк с якорями',
    w.document.querySelectorAll('tr[id^="anc-lazy"]').length === 5);

  const rings = w.document.getElementById('anc-cook-rings');
  const mussels = w.document.getElementById('anc-cook-mussels');
  T('24. Рецепты: кольца 🟡 и мидии 🟢 с флагами',
    !!rings && !!mussels &&
    rings.querySelector('.flag').className.includes('yellow') &&
    mussels.querySelector('.flag').className.includes('green'));

  /* --- Блок 5: протоколы, правила, флаги демо --- */
  w.eval("toggleDemo();go('food');goSub('food','prot')");
  const p0 = w.document.getElementById('anc-prot-0');
  T('25. Протоколы: 5 карточек, компенсация синяя в демо',
    w.eval('DATA.protocols.length') === 5 &&
    p0.querySelector('.flag').className.includes('blue'));

  w.eval("goSub('food','rules')");
  T('26. Правила: 8 карточек, включая «Вода» и «Напитки и соки»',
    w.eval('DATA.rules.length') === 8 &&
    $t().includes('Вода: норма и лимит') &&
    $t().includes('Напитки и соки: биохимия и запреты'));

  w.eval("go('train');goSub('train','meth');" +
    "document.getElementById('rmW').value='100';" +
    "document.getElementById('rmR').value='6';calcRM()");
  T('27. Калькулятор 1ПМ: 100 кг × 6 повторов → 120 кг',
    w.document.getElementById('rmRes').textContent.includes('120'));

  w.eval("go('dash')");
  const redBan = $t().includes('1 опасное') && $t().includes('3 нарекания');
  w.eval("toggleDemo()");
  const greenBan = $t().includes('День в протоколе');
  T('28. Демо-баннер: красный 1+3 ↔ зелёный',
    redBan && greenBan);

  w.eval("toggleDemo();go('food');goSub('food','rules')");
  const r3 = w.document.getElementById('anc-rule-3');
  const nutsRed = !!r3 && r3.querySelector('.flag').className.includes('red') &&
    r3.textContent.includes('передоз: 6 шт!');
  w.eval("toggleDemo()");
  T('29. Демо: правило орехов получает красный «передоз: 6 шт!»',
    nutsRed);

  /* --- Блок 6: подсказка новичка --- */
  const d2 = boot(), w2 = d2.window;
  const $t2 = () => w2.document.getElementById('screen').textContent;
  w2.eval("setMode('mass')");
  const hintShown = $t2().includes('Первый раз здесь?');
  w2.eval("dismissHint()");
  w2.eval("go('cook');go('dash')");
  T('30. Подсказка новичка: показывается один раз и закрывается',
    hintShown && !$t2().includes('Первый раз здесь?'));

  /* --- Итог --- */
  console.log('\n=== ИТОГ: ' + pass + '/30');
  if (fail > 0) { console.log('ПРОВАЛЕНО: ' + fail); process.exitCode = 1; }
  else console.log('ВСЕ ТЕСТЫ ПРОЙДЕНЫ — можно заливать на телефон ✅');
})();
