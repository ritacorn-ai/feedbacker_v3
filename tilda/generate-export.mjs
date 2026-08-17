import { copyFile, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const exportRoot = join(projectRoot, 'tilda-export')
const buildRoot = join(exportRoot, '.build')
const filesRoot = join(exportRoot, 'Files')
const blocksRoot = join(exportRoot, 'T123-blocks')

const jsPath = join(buildRoot, 'feedbacker.js')
const cssPath = join(buildRoot, 'feedbacker.css')

const [bundle, builtCss] = await Promise.all([
  readFile(jsPath, 'utf8'),
  readFile(cssPath, 'utf8'),
])

const isolationCss = `
:host {
  all: initial;
  display: block;
  width: 100%;
  min-height: 100vh;
  min-height: 100dvh;
  isolation: isolate;
}

#root {
  width: 100%;
  min-height: 100%;
  min-height: 100vh;
  min-height: 100dvh;
  font-family: "Moscow Sans", system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
  color: #fff;
}
`

const css = `${builtCss}\n${isolationCss}`
// Only quoted / url(...) asset paths — avoid false hits like "//#region src/assets/..."
const resourcePattern = /(?:["'`]|url\()(\/(?:assets|fonts)\/[^"'`)\s]+)/g
function collectResources(source) {
  const found = []
  for (const match of source.matchAll(resourcePattern)) {
    found.push(match[1])
  }
  return found
}
const resources = [...new Set([...collectResources(bundle), ...collectResources(css)])]
  .sort()

await rm(filesRoot, { recursive: true, force: true })
await mkdir(filesRoot, { recursive: true })

const fileRows = []

for (const resourcePath of resources) {
  const sourcePath = join(projectRoot, 'public', resourcePath)
  const flatName = resourcePath.slice(1).replaceAll('/', '__')
  const destinationPath = join(filesRoot, flatName)

  await copyFile(sourcePath, destinationPath)
  const { size } = await stat(destinationPath)
  fileRows.push({ resourcePath, flatName, size })
}

function escapeScriptContents(source) {
  return source.replaceAll(/<\/script/gi, '<\\/script')
}

const CDN_ASSET_BASE = 'https://coddmac.store/IC/feedbacker_avatars/ostalnoe'
const CDN_CHIP_ICON_BASE = `${CDN_ASSET_BASE}/icons`
const SHEETS_WEBAPP_URL =
  'https://script.google.com/macros/s/AKfycbwDqpU9purf7AqNfsVq_n48uap3CrziitBgwP-37Ws1vBxeIw7dVqYRF5o_hKC8DZfOTw/exec'
const LIVE_PAGE_URL = 'https://i.transport.mos.ru/des_feedback'

// Chip PNGs on CDN use transliterated names under /icons (not assets__chips__*).
const CDN_CHIP_FILES = {
  '/assets/chips/bad.png': 'plohoy_rezultat.png',
  '/assets/chips/convenient.png': 'udobnoe_reshenie.png',
  '/assets/chips/creative.png': 'kreativniy_podhod.png',
  '/assets/chips/deadline.png': 'sorvany_sroki.png',
  '/assets/chips/errors.png': 'est_oshibki.png',
  '/assets/chips/exceeded.png': 'prevzoshyol_ozhidaniya.png',
  '/assets/chips/fast.png': 'bystraya_rabota.png',
  '/assets/chips/first-try.png': 'vsyo_s_pervogo_raza.png',
  '/assets/chips/high-quality.png': 'vysokoe_kachestvo.png',
  '/assets/chips/late.png': 'narusheny_sroki.png',
  '/assets/chips/many-edits.png': 'mnogo_pravok.png',
  '/assets/chips/min-edits.png': 'minimum_pravok.png',
  '/assets/chips/not-tz.png': 'ne_uchteno_tz.png',
  '/assets/chips/ontime.png': 'sdelano_vovremya.png',
  '/assets/chips/quality.png': 'dostatochnoe_kachestvo.png',
  '/assets/chips/redo.png': 'polnostiy_peredelat.png',
  '/assets/chips/responsible.png': 'otvetstvenniy_podhod.png',
  '/assets/chips/result.png': 'ozhidaemiy_rezultat.png',
  '/assets/chips/revisions.png': 'pravki_ne_uchteny.png',
  '/assets/chips/rework.png': 'trebuetsya_dorabotka.png',
  '/assets/chips/solution.png': 'rabochee_reshenie.png',
  '/assets/chips/tz.png': 'vsyo_po_tz.png',
  '/assets/chips/unsolved.png': 'zadacha_ne_reshena.png',
  '/assets/chips/very-fast.png': 'ochen_bystro.png',
  '/assets/chips/wishes.png': 'uchteny_pozhelaniya.png',
}

function cdnUrlFor(resourcePath, flatName) {
  const chipFile = CDN_CHIP_FILES[resourcePath]
  if (chipFile) return `${CDN_CHIP_ICON_BASE}/${chipFile}`
  return `${CDN_ASSET_BASE}/${flatName}`
}

function createConfig(mode) {
  return fileRows
    .map(({ resourcePath, flatName }) => {
      const value =
        mode === 'preview'
          ? `./Files/${flatName}`
          : cdnUrlFor(resourcePath, flatName)
      const note = CDN_CHIP_FILES[resourcePath]
        ? `icons/${CDN_CHIP_FILES[resourcePath]}`
        : flatName

      return `    ${JSON.stringify(resourcePath)}: ${JSON.stringify(value)}, // ${note}`
    })
    .join('\n')
}

function createHtml(mode) {
  const isPreview = mode === 'preview'
  const title = isPreview ? 'Feedbacker — Tilda preview' : 'Feedbacker — T123 code'

  return `<meta charset="UTF-8">

<!--
  ${title}

  ВАЖНО: перед вставкой в T123 загрузите все файлы из папки Files в файловое
  хранилище и замените значения PASTE_TILDA_FILE_URL__... в отмеченном блоке
  FEEDBACKER_FILES на прямые HTTPS-ссылки. Другие части кода менять не нужно.
-->

<div id="feedbacker-t123-host" style="display:block;width:100%;min-height:100vh;min-height:100dvh;isolation:isolate"></div>

<script type="text/plain" id="feedbacker-t123-css">
${escapeScriptContents(css)}
</script>

<script type="text/plain" id="feedbacker-t123-bundle">
${escapeScriptContents(bundle)}
</script>

<script>
(() => {
  'use strict';

  /* ================================================================
     FEEDBACKER_SHEETS_WEBAPP_URL — URL веб-приложения Apps Script
     FEEDBACKER_FILES — прямые HTTPS-ссылки на ассеты
     ================================================================ */
  const FEEDBACKER_SHEETS_WEBAPP_URL = ${JSON.stringify(SHEETS_WEBAPP_URL)};
  const FEEDBACKER_FILES = {
${createConfig(mode)}
  };
  /* ================= КОНЕЦ БЛОКА ССЫЛОК ================= */

  const host = document.getElementById('feedbacker-t123-host');
  if (!host || host.shadowRoot) return;
${createPropertyRegistrationSnippet()}
  const replaceFilePaths = (source) => {
    let result = source;
    for (const [originalPath, publishedUrl] of Object.entries(FEEDBACKER_FILES)) {
      result = result.split(originalPath).join(publishedUrl);
    }
    return result;
  };

  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  const root = document.createElement('div');
  root.id = 'root';
  style.textContent = replaceFilePaths(
    document.getElementById('feedbacker-t123-css').textContent
  );
  shadow.append(style, root);

  const moduleSource = replaceFilePaths(
    document.getElementById('feedbacker-t123-bundle').textContent
  );
  const moduleUrl = URL.createObjectURL(
    new Blob([moduleSource], { type: 'text/javascript' })
  );

  import(moduleUrl)
    .then(({ mount }) => mount(root))
    .catch((error) => {
      console.error('Feedbacker failed to start:', error);
    })
    .finally(() => {
      URL.revokeObjectURL(moduleUrl);
      window.__FEEDBACKER_RUNTIME__ = {
        sheetsWebAppUrl: FEEDBACKER_SHEETS_WEBAPP_URL,
      };
    });
})();
</script>
`
}

function splitIntoChunks(source, maxLength = 38000) {
  const chunks = []
  let start = 0

  while (start < source.length) {
    let end = Math.min(start + maxLength, source.length)

    if (end < source.length) {
      const windowStart = Math.max(end - 800, start)
      const window = source.slice(windowStart, end)
      let breakOffset = -1

      for (const token of [';\n', '\n', ';']) {
        const at = window.lastIndexOf(token)
        if (at > breakOffset) breakOffset = at + token.length
      }

      if (breakOffset > 0) {
        end = windowStart + breakOffset
      }
    }

    chunks.push(source.slice(start, end))
    start = end
  }

  return chunks
}

function createSetupBlock(mode) {
  const heart3OnUrl = cdnUrlFor('/assets/heart3-on.png', 'assets__heart3-on.png')
  return `<meta charset="UTF-8">
<link rel="preconnect" href="https://coddmac.store" crossorigin>
<link rel="dns-prefetch" href="https://coddmac.store">
<link rel="preload" href="${heart3OnUrl}" as="image" fetchpriority="high">

<!-- БЛОК 01 — КОНТЕЙНЕР, ССЫЛКИ НА ФАЙЛЫ И ТАБЛИЦА -->
<div id="feedbacker-t123-host" style="display:block;width:100%;min-height:100vh;min-height:100dvh;isolation:isolate"></div>

<script>
(function () {
  var heart3On = ${JSON.stringify(heart3OnUrl)};
  var img = new Image();
  if ('fetchPriority' in img) img.fetchPriority = 'high';
  img.src = heart3On;
  var params = new URLSearchParams(window.location.search);
  var personId = String(params.get('designer') || params.get('utm_content') || '').trim().toLowerCase();
  if (personId) {
    var avatar = 'https://coddmac.store/IC/feedbacker_avatars/' + personId + '.png?v=3';
    var avatarImg = new Image();
    if ('fetchPriority' in avatarImg) avatarImg.fetchPriority = 'high';
    avatarImg.src = avatar;
  }
})();
window.__FEEDBACKER_T123__ = {
  /* ================================================================
     1) sheetsWebAppUrl — URL веб-приложения Google Apps Script
        (см. google-apps-script/Code.gs → Развернуть → Веб-приложение)
     2) files — прямые HTTPS-ссылки на ассеты
     ================================================================ */
  sheetsWebAppUrl: ${JSON.stringify(SHEETS_WEBAPP_URL)},
  files: {
${createConfig(mode)}
  }
};
</script>
`
}

function createStyleBlock() {
  return `<!-- БЛОК 02 — ИЗОЛИРОВАННЫЕ СТИЛИ -->
<script type="text/plain" data-feedbacker-t123-css>
${escapeScriptContents(css)}
</script>
`
}

function createRuntimeBlocks() {
  const chunks = splitIntoChunks(escapeScriptContents(bundle))

  return chunks.map((chunk, index) => {
    const number = String(index + 3).padStart(2, '0')
    return `<!-- БЛОК ${number} — JAVASCRIPT, ЧАСТЬ ${index + 1} ИЗ ${chunks.length} -->
<script type="text/plain" data-feedbacker-t123-js="${String(index + 1).padStart(2, '0')}">${chunk}</script>
`
  })
}

function createPropertyRegistrationSnippet() {
  // @property inside Shadow DOM does not animate. Register on the document.
  return `
  const registerAnimatedAngles = () => {
    const props = [
      ['--gradient-angle', '0deg'],
      ['--gradient-person-angle', '0deg'],
      ['--gradient-chip-angle', '0deg'],
      ['--rim-angle', '128.37deg'],
    ];
    if (window.CSS && typeof CSS.registerProperty === 'function') {
      for (const [name, initialValue] of props) {
        try {
          CSS.registerProperty({
            name,
            syntax: '<angle>',
            inherits: false,
            initialValue,
          });
        } catch (ignore) {}
      }
    }
    if (!document.getElementById('feedbacker-css-properties')) {
      const propStyle = document.createElement('style');
      propStyle.id = 'feedbacker-css-properties';
      propStyle.textContent = [
        '@property --gradient-angle{syntax:"<angle>";inherits:false;initial-value:0deg}',
        '@property --gradient-person-angle{syntax:"<angle>";inherits:false;initial-value:0deg}',
        '@property --gradient-chip-angle{syntax:"<angle>";inherits:false;initial-value:0deg}',
        '@property --rim-angle{syntax:"<angle>";inherits:false;initial-value:128.37deg}',
      ].join('');
      document.documentElement.appendChild(propStyle);
    }
  };
  registerAnimatedAngles();
`
}

function createPersonUrlBridgeSnippet() {
  // Public deep-link param is `designer`. Bridge legacy `utm_content` so older
  // published JS chunks still open the right person and write clean URLs.
  return `
  /* feedbacker-person-param:designer */
  const PERSON_PARAM = 'designer';
  const LEGACY_PARAM = 'utm_content';
  const DESIGN_PARAM = 'design';
  const spGetNative = URLSearchParams.prototype.get;
  const spSetNative = URLSearchParams.prototype.set;
  const spDeleteNative = URLSearchParams.prototype.delete;

  const readPersonId = (params) => {
    const raw =
      spGetNative.call(params, PERSON_PARAM) ||
      spGetNative.call(params, LEGACY_PARAM) ||
      '';
    return String(raw).trim();
  };

  const readDesignTeam = (params) => {
    const raw = spGetNative.call(params, DESIGN_PARAM);
    if (!raw) return '';
    const value = String(raw).trim().toLowerCase();
    return value === 'graph' || value === 'web' ? value : '';
  };

  const toPublicPersonUrl = (url) => {
    if (url == null || url === '') return url;
    try {
      const parsed = new URL(String(url), window.location.href);
      const id = readPersonId(parsed.searchParams);
      const design = readDesignTeam(parsed.searchParams);
      spDeleteNative.call(parsed.searchParams, PERSON_PARAM);
      spDeleteNative.call(parsed.searchParams, LEGACY_PARAM);
      spDeleteNative.call(parsed.searchParams, DESIGN_PARAM);
      if (id) {
        spSetNative.call(parsed.searchParams, PERSON_PARAM, id.toLowerCase());
      } else if (design) {
        spSetNative.call(parsed.searchParams, DESIGN_PARAM, design);
      }
      return \`\${parsed.pathname}\${parsed.search}\${parsed.hash}\`;
    } catch (ignore) {
      return url;
    }
  };

  URLSearchParams.prototype.get = function (name) {
    let value = spGetNative.call(this, name);
    if ((value == null || value === '') && name === LEGACY_PARAM) {
      value = spGetNative.call(this, PERSON_PARAM);
    }
    if ((value == null || value === '') && name === PERSON_PARAM) {
      value = spGetNative.call(this, LEGACY_PARAM);
    }
    return value;
  };

  URLSearchParams.prototype.set = function (name, value) {
    if (name === PERSON_PARAM || name === LEGACY_PARAM) {
      spSetNative.call(this, PERSON_PARAM, value);
      spSetNative.call(this, LEGACY_PARAM, value);
      return;
    }
    return spSetNative.call(this, name, value);
  };

  URLSearchParams.prototype.delete = function (name) {
    if (name === PERSON_PARAM || name === LEGACY_PARAM) {
      spDeleteNative.call(this, PERSON_PARAM);
      spDeleteNative.call(this, LEGACY_PARAM);
      return;
    }
    return spDeleteNative.call(this, name);
  };

  const patchHistory = (method) => {
    const original = window.history[method].bind(window.history);
    window.history[method] = function (state, title, url) {
      if (typeof url === 'string') url = toPublicPersonUrl(url);
      return original(state, title, url);
    };
  };
  patchHistory('pushState');
  patchHistory('replaceState');

  const normalized = toPublicPersonUrl(window.location.href);
  const current = \`\${window.location.pathname}\${window.location.search}\${window.location.hash}\`;
  if (normalized !== current) {
    window.history.replaceState(window.history.state, '', normalized);
  }

  const syncPickerDesignUrl = (teamId) => {
    if (teamId !== 'graph' && teamId !== 'web') return;
    if (readPersonId(new URL(window.location.href).searchParams)) return;
    const parsed = new URL(window.location.href);
    spDeleteNative.call(parsed.searchParams, PERSON_PARAM);
    spDeleteNative.call(parsed.searchParams, LEGACY_PARAM);
    spSetNative.call(parsed.searchParams, DESIGN_PARAM, teamId);
    const next = \`\${parsed.pathname}\${parsed.search}\${parsed.hash}\`;
    const cur = \`\${window.location.pathname}\${window.location.search}\${window.location.hash}\`;
    if (next !== cur) window.history.pushState({}, '', next);
  };

  const setupPickerDesignUrlSync = (root) => {
    if (window.__FEEDBACKER_DESIGN_URL_SYNC_IN_APP__) return;
    const tabs = root.querySelector('.tabs[data-active]');
    if (!tabs) return;
    const apply = () => {
      if (!root.querySelector('.picker-content')) return;
      syncPickerDesignUrl(tabs.getAttribute('data-active'));
    };
    new MutationObserver(apply).observe(tabs, {
      attributes: true,
      attributeFilter: ['data-active'],
    });
    apply();
  };
`
}

function createStartBlock(blockNumber) {
  return `<!-- БЛОК ${blockNumber} — ЗАПУСК. ДОЛЖЕН БЫТЬ ПОСЛЕДНИМ -->
<script>
(() => {
  'use strict';

  const state = window.__FEEDBACKER_T123__;
  const host = document.getElementById('feedbacker-t123-host');
  if (!state || !host || host.shadowRoot) return;
${createPropertyRegistrationSnippet()}
${createPersonUrlBridgeSnippet()}
  const replaceFilePaths = (source) => {
    let result = source;
    for (const [originalPath, publishedUrl] of Object.entries(state.files)) {
      result = result.split(originalPath).join(publishedUrl);
    }
    return result;
  };

  const cssSource = Array.from(
    document.querySelectorAll('script[data-feedbacker-t123-css]')
  ).map((node) => node.textContent).join('');

  const moduleSource = Array.from(
    document.querySelectorAll('script[data-feedbacker-t123-js]')
  ).sort((left, right) =>
    left.dataset.feedbackerT123Js.localeCompare(right.dataset.feedbackerT123Js)
  ).map((node) => node.textContent).join('');

  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  const root = document.createElement('div');
  root.id = 'root';
  style.textContent = replaceFilePaths(cssSource);
  shadow.append(style, root);

  const moduleUrl = URL.createObjectURL(
    new Blob([replaceFilePaths(moduleSource)], { type: 'text/javascript' })
  );

  window.__FEEDBACKER_RUNTIME__ = {
    sheetsWebAppUrl: state.sheetsWebAppUrl || '',
  };

  import(moduleUrl)
    .then(({ mount }) => {
      mount(root);
      setupPickerDesignUrlSync(root);
    })
    .catch((error) => console.error('Feedbacker failed to start:', error))
    .finally(() => {
      URL.revokeObjectURL(moduleUrl);
      delete window.__FEEDBACKER_T123__;
    });
})();
</script>
`
}

async function writeSplitBlocks(mode, destinationRoot) {
  await rm(destinationRoot, { recursive: true, force: true })
  await mkdir(destinationRoot, { recursive: true })

  const runtimeBlocks = createRuntimeBlocks()
  const blocks = [
    createSetupBlock(mode),
    createStyleBlock(),
    ...runtimeBlocks,
    createStartBlock(String(runtimeBlocks.length + 3).padStart(2, '0')),
  ]

  await Promise.all(blocks.map((contents, index) => {
    const fileName = `${String(index + 1).padStart(2, '0')}-${index === 0
      ? 'setup-and-file-links'
      : index === 1
        ? 'styles'
        : index === blocks.length - 1
          ? 'start'
          : `javascript-part-${String(index - 1).padStart(2, '0')}`}.html`

    return writeFile(join(destinationRoot, fileName), contents, 'utf8')
  }))

  return blocks
}

const splitPreviewRoot = join(exportRoot, '.split-preview')
const [tildaBlocks, previewBlocks] = await Promise.all([
  writeSplitBlocks('tilda', blocksRoot),
  writeSplitBlocks('preview', splitPreviewRoot),
])

await Promise.all([
  writeFile(join(exportRoot, 'feedbacker-t123.html'), createHtml('tilda'), 'utf8'),
  writeFile(join(exportRoot, 'feedbacker-t123.preview.html'), createHtml('preview'), 'utf8'),
  writeFile(
    join(exportRoot, 'feedbacker-t123-blocks.preview.html'),
    previewBlocks.join('\n'),
    'utf8',
  ),
])

const totalSize = fileRows.reduce((sum, file) => sum + file.size, 0)
const fileList = fileRows
  .map(({ flatName, resourcePath, size }) => `- \`${flatName}\` — ${resourcePath} (${(size / 1024).toFixed(1)} KB)`)
  .join('\n')

const readme = `# Feedbacker для блока T123

## Рекомендуемый вариант: несколько блоков T123

Файлы в папке \`T123-blocks\` уже расположены в правильном порядке.
Создайте ${tildaBlocks.length} блоков T123 и вставьте в каждый содержимое
соответствующего файла — от \`01-...\` до последнего \`start\`.

## Порядок публикации

1. Загрузите все файлы из папки \`Files\` в выбранное файловое хранилище.
2. Для каждого файла получите прямую публичную HTTPS-ссылку.
3. Откройте первый файл в \`T123-blocks\` и заполните блок ссылок.
4. Замените только значения \`PASTE_TILDA_FILE_URL__...\` на соответствующие ссылки.
5. Остальные файлы вставьте в отдельные T123-блоки без изменений.
6. Сохраните порядок блоков и опубликуйте страницу. Код выполняется только после публикации.

## Структура

\`\`\`text
tilda-export/
├── T123-blocks/                  # ${tildaBlocks.length} блоков, вставлять по порядку
├── feedbacker-t123.html          # прежний монолитный вариант
├── feedbacker-t123.preview.html  # локальная проверка
├── FILES.md                      # эта инструкция и полный список
└── Files/                        # файлы для загрузки
\`\`\`

Интерфейс запускается внутри Shadow DOM: CSS Tilda не проникает внутрь приложения,
а стили приложения не изменяют \`html\`, \`body\` или элементы Tilda.

## Файлы (${fileRows.length}, ${(totalSize / 1024 / 1024).toFixed(1)} MB)

${fileList}
`

await writeFile(join(exportRoot, 'FILES.md'), readme, 'utf8')

// READY-COPY + one-click copy page (CDN URLs already baked into tilda blocks)
const readyRoot = join(exportRoot, 'READY-COPY')
await rm(readyRoot, { recursive: true, force: true })
await mkdir(readyRoot, { recursive: true })

const blockFiles = (await readdir(blocksRoot)).filter((name) => name.endsWith('.html')).sort()
const readyBlocks = []
for (const fileName of blockFiles) {
  const code = await readFile(join(blocksRoot, fileName), 'utf8')
  await writeFile(join(readyRoot, fileName), code, 'utf8')
  const index = Number.parseInt(fileName.slice(0, 2), 10)
  readyBlocks.push({
    n: index,
    name: fileName,
    title: `Шаг ${String(index).padStart(2, '0')}: ${fileName.replace(/^\d+-/, '').replace(/\.html$/, '')}`,
    code,
  })
}

await writeFile(
  join(readyRoot, 'README.md'),
  `# READY-COPY

HTML-блоки для вставки в Tilda (01–11). Шаг 00: \`Code.gs\` в этой же папке.

Удобное копирование: откройте через локальный сервер \`../copy-one-click.html\` (нужен \`copy-manifest.json\` рядом).
`,
  'utf8',
)

const appsScript = await readFile(join(projectRoot, 'google-apps-script', 'Code.gs'), 'utf8')
await writeFile(join(readyRoot, 'Code.gs'), appsScript, 'utf8')

const copyManifest = [
  {
    n: 0,
    name: 'Code.gs',
    title: 'Шаг 00: Code.gs (Apps Script — только если меняли таблицу)',
    file: 'READY-COPY/Code.gs',
    bytes: Buffer.byteLength(appsScript, 'utf8'),
  },
  ...readyBlocks.map((block) => ({
    n: block.n,
    name: block.name,
    title: block.title,
    file: `READY-COPY/${block.name}`,
    bytes: Buffer.byteLength(block.code, 'utf8'),
  })),
]

await writeFile(join(exportRoot, 'copy-manifest.json'), `${JSON.stringify(copyManifest, null, 2)}\n`, 'utf8')

const copyHtml = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Feedbacker — копирование блоков T123</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: system-ui, sans-serif;
    background: #14071b;
    color: #fff;
    padding: 24px 16px 64px;
  }
  header { max-width: 860px; margin: 0 auto 24px; }
  h1 { margin: 0 0 10px; font-size: 28px; }
  .hint { color: #9e83b7; line-height: 1.45; font-size: 15px; }
  main { max-width: 860px; margin: 0 auto; display: grid; gap: 12px; }
  .row {
    display: grid;
    grid-template-columns: 42px 1fr auto;
    gap: 14px;
    align-items: center;
    background: #1d0c28;
    border: 1px solid #6b4e7b88;
    border-radius: 18px;
    padding: 16px;
  }
  .num {
    width: 42px; height: 42px; border-radius: 50%;
    display: grid; place-items: center;
    background: #8a38f5; font-weight: 700;
  }
  .num.z { background: #2f9e64; }
  .title { font-weight: 600; }
  .sub { font-size: 12px; color: #9e83b7; margin-top: 4px; }
  .actions { display: flex; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
  button, .link-btn {
    border: 0; border-radius: 999px; padding: 12px 18px;
    background: linear-gradient(#8a38f5, #7f3bd7);
    color: #fff; font-weight: 700; cursor: pointer; min-width: 120px;
    text-decoration: none; display: inline-grid; place-items: center;
    font-size: 14px;
  }
  .link-btn { background: #2a1738; border: 1px solid #6b4e7b; min-width: auto; padding: 12px 14px; }
  button.ok { background: #2f9e64; }
  .err { color: #ff8a8a; max-width: 860px; margin: 0 auto 16px; }
</style>
</head>
<body>
<header>
  <h1>Feedbacker — скопируйте блоки в Tilda</h1>
  <div class="hint">
    Вставьте по порядку <b>01 → ${String(readyBlocks.length).padStart(2, '0')}</b> в блоки T123 на
    <a href="${LIVE_PAGE_URL}" style="color:#d8c4ef">des_feedback</a>.
    <br>Шаг 00 (Code.gs) нужен только если обновляете Google Apps Script.
    <br>В блоке 01 уже прописаны CDN и sheetsWebAppUrl.
    <br>Если кнопка не сработала — откройте файл через «Файл» и скопируйте вручную.
  </div>
</header>
<p class="err" id="err" hidden></p>
<main id="list"></main>
<script>
const list = document.getElementById('list');
const err = document.getElementById('err');
const cache = new Map();

function showError(message) {
  err.hidden = false;
  err.textContent = message;
}

async function loadBlockCode(block) {
  if (cache.has(block.file)) return cache.get(block.file);
  const response = await fetch(block.file, { cache: 'no-store' });
  if (!response.ok) throw new Error('Не удалось загрузить ' + block.file);
  const code = await response.text();
  cache.set(block.file, code);
  return code;
}

fetch('copy-manifest.json', { cache: 'no-store' })
  .then((response) => {
    if (!response.ok) throw new Error('Не найден copy-manifest.json — пересоберите export');
    return response.json();
  })
  .then((blocks) => {
    for (const block of blocks) {
      const row = document.createElement('div');
      row.className = 'row';
      row.innerHTML = \`
        <div class="num\${block.n === 0 ? ' z' : ''}">\${String(block.n).padStart(2, '0')}</div>
        <div>
          <div class="title">\${block.title}</div>
          <div class="sub">\${block.name} · \${block.bytes.toLocaleString('ru-RU')} байт</div>
        </div>
        <div class="actions">
          <a class="link-btn" href="\${block.file}" target="_blank" rel="noopener">Файл</a>
          <button type="button">Копировать</button>
        </div>
      \`;
      const btn = row.querySelector('button');
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        try {
          const code = await loadBlockCode(block);
          await navigator.clipboard.writeText(code);
          btn.textContent = 'Скопировано';
          btn.classList.add('ok');
          window.setTimeout(() => {
            btn.textContent = 'Копировать';
            btn.classList.remove('ok');
          }, 1600);
        } catch (error) {
          showError(error.message || 'Ошибка копирования');
        } finally {
          btn.disabled = false;
        }
      });
      list.append(row);
    }
  })
  .catch((error) => showError(error.message || 'Ошибка загрузки списка блоков'));
</script>
</body>
</html>
`

await writeFile(join(exportRoot, 'copy-one-click.html'), copyHtml, 'utf8')

const mdParts = [
  '# Feedbacker — копирование в T123',
  '',
  'Откройте `copy-one-click.html` или вставляйте файлы из `READY-COPY/` / `T123-blocks/` по порядку.',
  '',
  ...readyBlocks.map((block) => `## ${block.title}\n\n\`\`\`html\n${block.code}\n\`\`\`\n`),
]
await writeFile(join(exportRoot, 'COPY-PASTE-T123.md'), mdParts.join('\n'), 'utf8')

await rm(buildRoot, { recursive: true, force: true })
await rm(splitPreviewRoot, { recursive: true, force: true })

const outputFiles = await readdir(exportRoot)
console.log(`Created ${join(exportRoot, 'feedbacker-t123.html')}`)
console.log(`Created ${tildaBlocks.length} ordered T123 blocks`)
console.log(`Created READY-COPY + copy-one-click.html + copy-manifest.json`)
console.log(`Prepared ${fileRows.length} resources (${(totalSize / 1024 / 1024).toFixed(1)} MB)`)
console.log(`Export contents: ${outputFiles.join(', ')}`)
