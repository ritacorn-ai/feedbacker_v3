const SHEETS_WEBAPP_URL =
  'https://script.google.com/macros/s/AKfycbwDqpU9purf7AqNfsVq_n48uap3CrziitBgwP-37Ws1vBxeIw7dVqYRF5o_hKC8DZfOTw/exec'

const SHEET_WEBAPP_FALLBACK = SHEETS_WEBAPP_URL

function getSheetsWebAppUrl() {
  if (typeof window !== 'undefined') {
    const runtimeUrl = window.__FEEDBACKER_RUNTIME__?.sheetsWebAppUrl
    if (typeof runtimeUrl === 'string' && runtimeUrl.startsWith('http')) {
      return runtimeUrl.trim()
    }

    const configUrl = window.__FEEDBACKER_T123__?.sheetsWebAppUrl
    if (typeof configUrl === 'string' && configUrl.startsWith('http')) {
      return configUrl.trim()
    }
  }

  const envUrl = import.meta.env?.VITE_SHEETS_WEBAPP_URL
  if (typeof envUrl === 'string' && envUrl.startsWith('http')) {
    return envUrl.trim()
  }

  return SHEET_WEBAPP_FALLBACK
}

export function formatSentDate(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0')
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function explainSheetFailure(text) {
  const sample = String(text || '').slice(0, 500)
  if (/doPost|doGet/i.test(sample) && /nav atrasta|not found|не найден/i.test(sample)) {
    return 'Google Apps Script задеплоен без doPost/doGet. Вставьте Code.gs и создайте НОВОЕ развёртывание веб-приложения.'
  }
  if (/sign in|войти|authorization|authorize|login/i.test(sample)) {
    return 'Нет доступа к веб-приложению Apps Script. В развёртывании выберите доступ: Все.'
  }
  if (/<!DOCTYPE|<html/i.test(sample)) {
    return 'Веб-приложение Apps Script отвечает HTML (нет доступа или устарело развёртывание). В таблице: Apps Script → Развернуть → Новое развёртывание → доступ «Все», затем обновите sheetsWebAppUrl в блоке 01 Тильды.'
  }
  return 'Не удалось записать отзыв в Google Sheets.'
}

/**
 * Sends one feedback row to the Google Apps Script web app (Feedbacker_V3).
 * Columns: Project | Designer_va | Mark | Comment | sent | Designer_web | mark_description
 */
export async function submitFeedbackToSheet({
  name,
  project,
  comment,
  mark,
  markDescription,
  sent = formatSentDate(),
}) {
  const url = getSheetsWebAppUrl()
  if (!url || url.includes('PASTE_')) {
    throw new Error(
      'Не задан URL Google Apps Script. Вставьте его в блок 01 (sheetsWebAppUrl).',
    )
  }

  const payload = {
    Name: String(name ?? '').trim(),
    Project: String(project ?? '').trim(),
    Comment: String(comment ?? '').trim(),
    Mark: Number(mark),
    Mark_description: String(markDescription ?? '').trim(),
    sent: String(sent ?? '').trim(),
  }

  // text/plain avoids a CORS preflight; Apps Script still receives the JSON body.
  let response
  try {
    response = await fetch(url, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
    })
  } catch (error) {
    throw new Error(
      'Сеть/CORS: браузер не смог достучаться до Apps Script. Проверьте URL и доступ «Все».',
    )
  }

  const text = await response.text()

  if (!response.ok) {
    throw new Error(explainSheetFailure(text) || `Ошибка отправки (${response.status})`)
  }

  let json
  try {
    json = JSON.parse(text)
  } catch {
    throw new Error(explainSheetFailure(text))
  }

  if (json.result === 'error') {
    throw new Error(json.error || 'Ошибка Google Apps Script')
  }

  if (json.result && json.result !== 'success' && json.result !== 'ok') {
    throw new Error(explainSheetFailure(text))
  }

  return { ok: true, json }
}
