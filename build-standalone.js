/* Сборка автономной версии: ОДИН html-файл без внешних файлов.
   Запуск:  npm run build  →  dist/fitness-one.html
   Для телефона этот файл не нужен (правильный путь — PWA через Chrome),
   но пригодится для архива, пересылки или запуска на десктопе без сервера. */
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
let out = src;

// 1) убрать ссылки на файлы, которых рядом не будет
out = out.replace(/\n<link rel="manifest"[^\n]*>/, '');
out = out.replace(/\n<link rel="apple-touch-icon"[^\n]*>/, '');
// 2) убрать регистрацию service worker (для file:// она и так неактивна)
out = out.replace(/\n\/\* PWA: офлайн-кэш[\s\S]*?catch\(e\)\{\}/, '');
// 3) пометка в заголовке
out = out.replace(/<title>FITNESS ONE — макет v0\.[0-9]+<\/title>/,
  '<title>FITNESS ONE v0.2 — автономная сборка</title>');

if (out.includes('manifest.json') || out.includes('serviceWorker.register')) {
  console.error('ОШИБКА: не удалось вычистить внешние ссылки'); process.exit(1);
}

// проверка синтаксиса собранного файла
const m = out.match(/<script>([\s\S]*)<\/script>/);
new Function(m[1]);

fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
const dst = path.join(__dirname, 'dist', 'fitness-one.html');
fs.writeFileSync(dst, out);
console.log('OK: ' + dst + ' (' + Math.round(out.length / 1024) + ' КБ, один файл)');
