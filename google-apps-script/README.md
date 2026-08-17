# Feedbacker V3 → Google Sheets

Таблица: https://docs.google.com/spreadsheets/d/1Zep-v3wXnR31nM9WYmxHZanhJc1ftj9HyWqXtyXRf_4/edit  
Лист: **Feedbacker_V3**

## Колонки

| Project | Designer_va | Mark | Comment | sent | Designer_web | mark_description |
|---------|-------------|------|---------|------|--------------|------------------|
| Задача # | граф. дизайн | 1–5 | chip + текст | дата | web-дизайн | подпись к сердцу |

Фронт фидбекера **не меняется**: по-прежнему отправляет `Name`, `Project`, `Comment`, `Mark`, `Mark_description`, `sent` (строка `dd.MM.yyyy HH:mm`).  
Apps Script:
- раскладывает `Name` в **Designer_va** / **Designer_web**;
- превращает `sent` в **Date** (не текст) — в ячейке работает календарь Google Sheets.

## Колонка sent — дата с календарём

**Важно:** правило «Проверка данных → дата → отклонять ввод» **нужно оставить** — без него в Google Sheets не появляется календарь при клике в ячейку.

Красная ошибка «нарушает правило проверки» возникает, если в ячейке **текст** (`14.08.2026 12:33`), а не настоящая дата.  
Обновлённый `Code.gs` пишет `Date` через `setValue` и один раз конвертирует старые текстовые значения.

### После обновления Code.gs

1. Вставить новый `Code.gs` → Сохранить
2. **Развернуть → Новое развёртывание** (веб-приложение, доступ «Все»)
3. **Один раз** открыть в браузере: `https://…/exec?action=setup`  
   (или в редакторе выполнить **setupFeedbackerSheet**)
4. Проверка: **testSentWrite** — строка `TEST-DATE-…` без красной ошибки, дата по правому краю, при клике — календарь

## Установка Apps Script

1. Откройте таблицу → **Расширения → Apps Script**
2. Вставьте **весь** файл `Code.gs` → **Сохранить**
3. Убедитесь, что на листе `Feedbacker_V3` есть шапка с колонками выше (в том же порядке)
4. **Развернуть → Новое развёртывание → Веб-приложение**
   - Выполнять как: **Я**
   - Доступ: **Все**
5. Откройте URL `/exec` в браузере — ожидается:
   ```json
   {"result":"ok","message":"Feedbacker V3 Sheets bridge is live"}
   ```
6. **Новый URL** `/exec` вставьте в блок **01** Tilda (`sheetsWebAppUrl`) — старый URL от таблицы IF-сборщик больше не используется

## Проверка записи

Тестовый POST (curl):

```bash
curl -X POST 'https://script.google.com/macros/s/ВАШ_EXEC_URL/exec' \
  -H 'Content-Type: text/plain;charset=utf-8' \
  -d '{"Name":"Маргарита Пазынюк","Project":"TEST-001","Comment":"тест","Mark":4,"Mark_description":"Выше ожиданий","sent":"14.08.2026 12:00"}'
```

В таблице должна появиться строка: `Designer_web` = Маргарита Пазынюк, `Designer_va` пусто.

## Обновление списков дизайнеров

При добавлении людей в фидбекер (`App.jsx` → `TEAMS`) нужно синхронно обновить  
`GRAPH_DESIGNER_NAMES` / `WEB_DESIGNER_NAMES` в `Code.gs` и сделать **новое развёртывание** веб-приложения.
