# Эталон Feedbacker v2 (final)

Откат в корень репозитория: `bash etalon_copy/restore.sh`

Замороженный эталон v1: `../etalon-2026-08-11/` (**не трогать**).

Live: [des_feedback](https://i.transport.mos.ru/des_feedback)

**Не обновлять эталон без явного указания.**

## Зафиксировано (2026-08-14, final)

- **Страница:** `https://i.transport.mos.ru/des_feedback`
- **Google Sheets** Feedbacker_V3 + Apps Script V3 (`sent` = Date, календарь в столбце E)
- **URL-параметры:**
  - `?designer=<id>` — персональная ссылка, сразу экран оценки
  - `?design=web` / `?design=graph` — picker с нужной вкладкой; URL меняется при переключении табов
  - на странице исполнителя только `?designer=`, без `?design=`
- Direct card→rate, heart breathe, chip-карточки (6 × 3 набора), glass icons CDN
- Tilda: 11 блоков T123, безопасный split JS (по `;` / переводу строки)
- Блок 11: запуск + URL-bridge + sync `?design=` для picker

Персональные ссылки: `DESIGNER_LINKS.txt`  
Apps Script: `google-apps-script/Code.gs`, `google-apps-script/README.md`

## Запуск локально

```bash
cd etalon_copy && npm install && npm run dev -- --host 127.0.0.1 --port 5230 --strictPort
```

Пример: http://127.0.0.1:5230/?designer=margarita  
Отдел: http://127.0.0.1:5230/?design=graph

## Проверка

```bash
cd etalon_copy && node scripts/verify-des-feedback.mjs
cd etalon_copy && node scripts/verify-design-param.mjs
```

### Tilda — сборка и копирование

Готовые блоки для вставки: `tilda-export/READY-COPY/` + `copy-one-click.html`

```bash
cd etalon_copy && npm run build:tilda   # пересобрать при изменении src/
cd etalon_copy/tilda-export && python3 -m http.server 8766 --bind 127.0.0.1
```

→ http://127.0.0.1:8766/copy-one-click.html — блоки **01 → 11**

Структура `tilda-export/`:
- `READY-COPY/` — HTML-блоки 01–11 + `Code.gs`
- `copy-one-click.html`, `copy-manifest.json` — копирование в Tilda
- `FILES.md` — справка по ассетам (папка `Files/` создаётся при `build:tilda`)

Подробнее: `SNAPSHOT.txt`, `google-apps-script/README.md`
