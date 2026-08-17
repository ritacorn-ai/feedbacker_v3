# Feedbacker для блока T123

## Рекомендуемый вариант: несколько блоков T123

Файлы в папке `T123-blocks` уже расположены в правильном порядке.
Создайте 11 блоков T123 и вставьте в каждый содержимое
соответствующего файла — от `01-...` до последнего `start`.

## Порядок публикации

1. Загрузите все файлы из папки `Files` в выбранное файловое хранилище.
2. Для каждого файла получите прямую публичную HTTPS-ссылку.
3. Откройте первый файл в `T123-blocks` и заполните блок ссылок.
4. Замените только значения `PASTE_TILDA_FILE_URL__...` на соответствующие ссылки.
5. Остальные файлы вставьте в отдельные T123-блоки без изменений.
6. Сохраните порядок блоков и опубликуйте страницу. Код выполняется только после публикации.

## Структура

```text
tilda-export/
├── T123-blocks/                  # 11 блоков, вставлять по порядку
├── feedbacker-t123.html          # прежний монолитный вариант
├── feedbacker-t123.preview.html  # локальная проверка
├── FILES.md                      # эта инструкция и полный список
└── Files/                        # файлы для загрузки
```

Интерфейс запускается внутри Shadow DOM: CSS Tilda не проникает внутрь приложения,
а стили приложения не изменяют `html`, `body` или элементы Tilda.

## Файлы (40, 2.9 MB)

- `assets__btn-glow1.svg` — /assets/btn-glow1.svg (0.6 KB)
- `assets__btn-glow2-hover.svg` — /assets/btn-glow2-hover.svg (0.6 KB)
- `assets__btn-glow2.svg` — /assets/btn-glow2.svg (0.6 KB)
- `assets__btn-glow3-hover.svg` — /assets/btn-glow3-hover.svg (0.6 KB)
- `assets__btn-glow3.svg` — /assets/btn-glow3.svg (0.6 KB)
- `assets__fire-heart.png` — /assets/fire-heart.png (191.4 KB)
- `assets__fire00.png` — /assets/fire00.png (2.2 KB)
- `assets__fire17.png` — /assets/fire17.png (30.7 KB)
- `assets__fire19.png` — /assets/fire19.png (38.5 KB)
- `assets__fire20.png` — /assets/fire20.png (30.5 KB)
- `assets__fire21.png` — /assets/fire21.png (38.6 KB)
- `assets__fire22.png` — /assets/fire22.png (41.0 KB)
- `assets__fire23.png` — /assets/fire23.png (19.9 KB)
- `assets__fire24.png` — /assets/fire24.png (49.2 KB)
- `assets__fire25.png` — /assets/fire25.png (37.6 KB)
- `assets__fire26.png` — /assets/fire26.png (40.2 KB)
- `assets__fire27.png` — /assets/fire27.png (28.7 KB)
- `assets__fire30.png` — /assets/fire30.png (5.6 KB)
- `assets__fire31.png` — /assets/fire31.png (4.8 KB)
- `assets__fire32.png` — /assets/fire32.png (3.2 KB)
- `assets__fire34.png` — /assets/fire34.png (336.2 KB)
- `assets__fire35.png` — /assets/fire35.png (71.0 KB)
- `assets__fire36.png` — /assets/fire36.png (64.1 KB)
- `assets__fire39.png` — /assets/fire39.png (112.3 KB)
- `assets__glow.svg` — /assets/glow.svg (0.7 KB)
- `assets__heart1-off.png` — /assets/heart1-off.png (115.1 KB)
- `assets__heart1a.png` — /assets/heart1a.png (148.0 KB)
- `assets__heart1b.png` — /assets/heart1b.png (142.2 KB)
- `assets__heart1c.png` — /assets/heart1c.png (77.7 KB)
- `assets__heart2-chip.png` — /assets/heart2-chip.png (241.0 KB)
- `assets__heart2-on.png` — /assets/heart2-on.png (265.2 KB)
- `assets__heart3-off.png` — /assets/heart3-off.png (77.1 KB)
- `assets__heart3-on.png` — /assets/heart3-on.png (209.6 KB)
- `assets__heart4-off.png` — /assets/heart4-off.png (86.2 KB)
- `assets__heart5-off.png` — /assets/heart5-off.png (149.8 KB)
- `assets__sparkle.png` — /assets/sparkle.png (28.1 KB)
- `fonts__MoscowSans-Bold.otf` — /fonts/MoscowSans-Bold.otf (72.8 KB)
- `fonts__MoscowSans-Light.otf` — /fonts/MoscowSans-Light.otf (72.8 KB)
- `fonts__MoscowSans-Medium.otf` — /fonts/MoscowSans-Medium.otf (73.5 KB)
- `fonts__MoscowSans-Regular.otf` — /fonts/MoscowSans-Regular.otf (72.9 KB)
