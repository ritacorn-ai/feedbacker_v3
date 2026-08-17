# Публикация Feedbacker на Netlify

Проект подготовлен как полностью статический Vite-сайт. Серверная часть и
переменные окружения не требуются.

## Вариант 1 — Netlify Drop

1. Выполните `npm install`, затем `npm run build`.
2. Перетащите папку `dist` целиком в Netlify Drop.

Для повторной публикации сначала снова выполните `npm run build`, а затем
загрузите обновлённую папку `dist`.

## Вариант 2 — публикация из Git

1. Подключите репозиторий в Netlify.
2. Оставьте Base directory пустым.
3. Netlify автоматически прочитает `netlify.toml`:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Node.js: `22`
4. Запустите Deploy.

Файлы `_redirects` и `_headers` автоматически попадают в production-сборку,
поэтому маршрутизация и заголовки работают как при Git-деплое, так и при
Netlify Drop.

## Локальная проверка production-сборки

```sh
npm run build
npm run preview
```

Откройте адрес, который напечатает Vite. Проверять нужно именно через HTTP,
а не открытием `dist/index.html` через `file://`.
