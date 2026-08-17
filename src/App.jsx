import { forwardRef, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import { formatSentDate, submitFeedbackToSheet } from './submitToSheet.js'

if (typeof window !== 'undefined') {
  window.__FEEDBACKER_DESIGN_URL_SYNC_IN_APP__ = true
}

const RATINGS = [
  {
    id: 1,
    label: 'Значительно ниже ожиданий',
    off: '/assets/heart1-off.png',
  },
  {
    id: 2,
    label: 'Ниже ожиданий',
    // Figma 759:2353 — Property 1, the shorter base crack
    off: '/assets/heart2-chip.png',
  },
  {
    id: 3,
    label: 'Соответствует ожиданиям',
    off: '/assets/heart3-off.png',
  },
  {
    id: 4,
    label: 'Выше ожиданий',
    off: '/assets/heart4-off.png',
  },
  {
    id: 5,
    label: 'Значительно выше ожиданий',
    off: '/assets/heart5-off.png',
  },
]


const CHIP_ICON_GLASS_BASE =
  'https://coddmac.store/IC/feedbacker_avatars/ostalnoe/icons_glass'

function chipGlassIcon(file) {
  return `${CHIP_ICON_GLASS_BASE}/${file}`
}

/* Оценки 1–2 */
const FEEDBACK_CHIPS_LOW = [
  {
    id: 'sorvany-sroki',
    label: 'Сорваны сроки',
    lines: ['Сорваны', 'сроки'],
    icon: chipGlassIcon('sorvani_sroki.png'),
  },
  {
    id: 'ne-po-zadaniyu',
    label: 'Не по заданию',
    lines: ['Не по', 'заданию'],
    icon: chipGlassIcon('ne_po_zadaniyu.png'),
  },
  {
    id: 'zadacha-ne-reshena',
    label: 'Задача не решена',
    lines: ['Задача', 'не решена'],
    icon: chipGlassIcon('zadacha_ne_reshena.png'),
  },
  {
    id: 'ne-razobralis',
    label: 'Не разобрались',
    lines: ['Не', 'разобрались'],
    icon: chipGlassIcon('ne_razobralis.png'),
  },
  {
    id: 'slozhno-dogovoritsya',
    label: 'Сложно договориться',
    lines: ['Сложно', 'договориться'],
    icon: chipGlassIcon('slozhno_dogovoritsa.png'),
  },
  {
    id: 'ne-uchli-kommentarii',
    label: 'Не учли комментарии',
    lines: ['Не учли', 'комментарии'],
    icon: chipGlassIcon('ne_uchli_commentarii.png'),
  },
]

/* Оценка 3 */
const FEEDBACK_CHIPS_MID = [
  {
    id: 'v-srok',
    label: 'В срок',
    lines: ['В срок'],
    icon: chipGlassIcon('v_srok.png'),
  },
  {
    id: 'po-zadaniyu',
    label: 'По заданию',
    lines: ['По', 'заданию'],
    icon: chipGlassIcon('po_zadaniyu.png'),
  },
  {
    id: 'vse-logichno',
    label: 'Всё логично',
    lines: ['Всё', 'логично'],
    icon: chipGlassIcon('vse_logichno.png'),
  },
  {
    id: 'horosho-razobralis',
    label: 'Хорошо разобрались',
    lines: ['Хорошо', 'разобрались'],
    icon: chipGlassIcon('horosho_razobralis.png'),
  },
  {
    id: 'legko-rabotat',
    label: 'Легко работать',
    lines: ['Легко', 'работать'],
    icon: chipGlassIcon('legko_rabotat.png'),
  },
  {
    id: 'zamechaniya-uchteny',
    label: 'Замечания учтены',
    lines: ['Замечания', 'учтены'],
    icon: chipGlassIcon('zamechaniya_uchteni.png'),
  },
]

/* Оценки 4–5 */
const FEEDBACK_CHIPS_HIGH = [
  {
    id: 'ranshe-sroka',
    label: 'Раньше срока',
    lines: ['Раньше', 'срока'],
    icon: chipGlassIcon('ranshe_sroka.png'),
  },
  {
    id: 'umopomrachitelno',
    label: 'Умопомрачительно',
    lines: ['Умопом-', 'рачительно'],
    icon: chipGlassIcon('umopomrachitelno.png'),
  },
  {
    id: 'predlozheny-uluchsheniya',
    label: 'Предложены улучшения',
    lines: ['Предложены', 'улучшения'],
    icon: chipGlassIcon('predlozheni_uluchsheniya.png'),
  },
  {
    id: 'doskonально-razobralis',
    label: 'Досконально разобрались',
    lines: ['Досконально', 'разобрались'],
    icon: chipGlassIcon('doskanalno_razobralis.png'),
  },
  {
    id: 'vovlechenno',
    label: 'Вовлеченно',
    lines: ['Вовлеченно'],
    icon: chipGlassIcon('vovlechenno.png'),
  },
  {
    id: 'proaktivno',
    label: 'Проактивно',
    lines: ['Проактивно'],
    icon: chipGlassIcon('proaktivno.png?v=2'),
  },
]

function getFeedbackChips(ratingId) {
  if (ratingId <= 2) return FEEDBACK_CHIPS_LOW
  if (ratingId === 3) return FEEDBACK_CHIPS_MID
  if (ratingId >= 4) return FEEDBACK_CHIPS_HIGH
  return FEEDBACK_CHIPS_MID
}

function getChipsHeading(ratingId) {
  return ratingId <= 2
    ? 'Что пошло не так?'
    : 'Что вам понравилось больше всего?'
}

/** Selected hint labels + free-text review → one Comment cell */
function buildSheetComment(activeChipIds, chips, freeText) {
  const selected = chips
    .filter((chip) => activeChipIds.includes(chip.id))
    .map((chip) => chip.label)
  const text = String(freeText ?? '').trim()
  const parts = []
  if (selected.length) parts.push(selected.join(', '))
  if (text) parts.push(text)
  return parts.join('\n')
}

const AVATAR_BASE = 'https://coddmac.store/IC/feedbacker_avatars'

/** CDN portraits for graph design team (920×990) */
const GRAPH_AVATAR_URLS = {
  darya: `${AVATAR_BASE}/darya.png?v=3`,
  elizaveta: `${AVATAR_BASE}/elizaveta.png?v=3`,
  elena: `${AVATAR_BASE}/elena.png?v=3`,
  anna1: `${AVATAR_BASE}/anna1.png?v=3`,
  anna2: `${AVATAR_BASE}/anna2.png?v=3`,
}

function avatarUrl(id) {
  // Same CDN URLs as in the live Tilda build
  return `${AVATAR_BASE}/${id}.png?v=3`
}

function avatarHeroUrl(id) {
  return avatarUrl(id)
}

const PRELOADED_IMAGES = new Set()
const IMAGE_LOAD_PROMISES = new Map()

function loadImage(src, { priority = 'normal' } = {}) {
  if (!src) return Promise.resolve()
  const cached = IMAGE_LOAD_PROMISES.get(src)
  if (cached) return cached

  const promise = new Promise((resolve) => {
    const run = () => {
      const img = new Image()
      img.decoding = 'async'
      if (priority === 'high' && 'fetchPriority' in img) {
        img.fetchPriority = 'high'
      }
      const done = () => resolve()
      img.onload = done
      img.onerror = done
      img.src = src
      if (img.complete) done()
    }

    if (priority === 'idle' && typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(run, { timeout: 2500 })
      return
    }

    run()
  })

  IMAGE_LOAD_PROMISES.set(src, promise)
  return promise
}

function preloadImage(src, { priority = 'normal' } = {}) {
  if (!src || typeof window === 'undefined' || PRELOADED_IMAGES.has(src)) return
  PRELOADED_IMAGES.add(src)
  loadImage(src, { priority })
}

const HEART_ACTIVE_ASSETS = {
  1: ['/assets/heart1a.png', '/assets/heart1b.png', '/assets/heart1c.png'],
  2: ['/assets/heart2-chip.png', '/assets/heart2-on.png'],
  3: ['/assets/heart3-on.png'],
  4: ['/assets/heart3-on.png', '/assets/sparkle.png'],
  5: [
    '/assets/fire34.png',
    '/assets/fire39.png',
    '/assets/fire35.png',
    '/assets/fire36.png',
    '/assets/fire19.png',
    '/assets/fire20.png',
    '/assets/fire21.png',
    '/assets/fire24.png',
    '/assets/fire-heart.png',
    '/assets/fire17.png',
    '/assets/fire22.png',
    '/assets/fire23.png',
    '/assets/fire25.png',
    '/assets/fire26.png',
    '/assets/fire27.png',
    '/assets/fire30.png',
    '/assets/fire31.png',
    '/assets/fire32.png',
    '/assets/fire00.png',
  ],
}

function preloadHeartRating(ratingId, priority = 'normal') {
  HEART_ACTIVE_ASSETS[ratingId]?.forEach((src) => preloadImage(src, { priority }))
  const off = RATINGS.find((item) => item.id === ratingId)?.off
  if (off) preloadImage(off, { priority })
}

function loadImages(sources) {
  return Promise.all((sources ?? []).map((src) => loadImage(src, { priority: 'high' })))
}

function useActiveHeartReady(ratingId, enabled) {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!enabled) {
      setReady(false)
      return undefined
    }

    let cancelled = false
    setReady(false)
    loadImages(HEART_ACTIVE_ASSETS[ratingId]).then(() => {
      if (!cancelled) setReady(true)
    })

    return () => {
      cancelled = true
    }
  }, [ratingId, enabled])

  return ready
}

function preloadChipsForRating(ratingId, priority = 'normal') {
  getFeedbackChips(ratingId).forEach((chip) => preloadImage(chip.icon, { priority }))
}

function preloadTeamAvatars(team, priority = 'normal') {
  team.people.forEach((member, index) => {
    preloadImage(member.avatar, {
      priority: priority === 'high' && index < 6 ? 'high' : priority,
    })
  })
}

function preloadRateScreenEssentials(selectedPerson, ratingId, priority = 'high') {
  const selectedPriority = priority === 'high' ? 'high' : priority
  HEART_ACTIVE_ASSETS[ratingId]?.forEach((src) => preloadImage(src, { priority: selectedPriority }))
  const selectedOff = RATINGS.find((item) => item.id === ratingId)?.off
  if (selectedOff) preloadImage(selectedOff, { priority: selectedPriority })
  if (selectedPerson?.avatar) preloadImage(selectedPerson.avatar, { priority: selectedPriority })
  preloadImage('/assets/glow.svg', { priority })
  RATINGS.forEach((item) => {
    if (item.id === ratingId) return
    preloadImage(item.off, { priority: 'idle' })
  })
  preloadChipsForRating(ratingId, priority)
}

const AssetImg = forwardRef(function AssetImg(
  {
    src,
    alt = '',
    className,
    priority = false,
    ...rest
  },
  ref,
) {
  return (
    <img
      ref={ref}
      src={src}
      alt={alt}
      className={className}
      decoding="async"
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'low'}
      {...rest}
    />
  )
})

function figureMaskStyle(src) {
  return {
    WebkitMaskImage: `url("${src}")`,
    maskImage: `url("${src}")`,
    WebkitMaskSize: 'contain',
    maskSize: 'contain',
    WebkitMaskPosition: 'center bottom',
    maskPosition: 'center bottom',
    WebkitMaskRepeat: 'no-repeat',
    maskRepeat: 'no-repeat',
  }
}

function useImageLoaded(src) {
  const imgRef = useRef(null)
  const [loaded, setLoaded] = useState(false)

  useLayoutEffect(() => {
    const img = imgRef.current
    if (img?.complete && img.naturalWidth > 0) {
      setLoaded(true)
      return
    }
    setLoaded(false)
  }, [src])

  return { imgRef, loaded, markLoaded: () => setLoaded(true) }
}

const TEAMS = {
  graph: {
    id: 'graph',
    label: 'Графический дизайн',
    people: [
      {
        id: 'darya',
        name: 'Дарья',
        surname: 'Джафарова',
        fullName: 'Дарья Джафарова',
        shortName: 'Дарьи Д.',
        role: 'Начальник отдела',
        avatar: GRAPH_AVATAR_URLS.darya,
      },
      {
        id: 'elizaveta',
        name: 'Елизавета',
        surname: 'Тимонина',
        fullName: 'Елизавета Тимонина',
        shortName: 'Елизаветы Т.',
        role: 'Графический дизайнер',
        avatar: GRAPH_AVATAR_URLS.elizaveta,
      },
      {
        id: 'elena',
        name: 'Елена',
        surname: 'Вылейко',
        fullName: 'Елена Вылейко',
        shortName: 'Елены В.',
        role: 'Графический дизайнер',
        avatar: GRAPH_AVATAR_URLS.elena,
      },
      {
        id: 'annat',
        name: 'Анна',
        surname: 'Ткаченко',
        fullName: 'Анна Ткаченко',
        shortName: 'Анны Т.',
        role: 'Графический дизайнер',
        avatar: GRAPH_AVATAR_URLS.anna1,
      },
      {
        id: 'annae',
        name: 'Анна',
        surname: 'Евдокимова',
        fullName: 'Анна Евдокимова',
        shortName: 'Анны Е.',
        role: 'Коммуникационный дизайнер',
        avatar: GRAPH_AVATAR_URLS.anna2,
      },
    ],
  },
  web: {
    id: 'web',
    label: 'Web-дизайн',
    people: [
      {
        id: 'gleb',
        name: 'Глеб',
        surname: 'Любавский',
        fullName: 'Глеб Любавский',
        shortName: 'Глеба Л.',
        role: 'Начальник отдела',
        avatar: avatarUrl('gleb'),
      },
      {
        id: 'konstantin',
        name: 'Константин',
        surname: 'Курылев',
        fullName: 'Константин Курылев',
        shortName: 'Константина К.',
        role: 'Тимлид продуктового дизайна',
        avatar: avatarUrl('konstantin'),
      },
      {
        id: 'alexk',
        name: 'Александр',
        surname: 'Кравец',
        fullName: 'Александр Кравец',
        shortName: 'Александра К.',
        role: 'UX/UI дизайнер',
        avatar: avatarUrl('alex1'),
      },
      {
        id: 'alexch',
        name: 'Александр',
        surname: 'Чулин',
        fullName: 'Александр Чулин',
        shortName: 'Александра Ч.',
        role: 'UX/UI дизайнер',
        avatar: avatarUrl('alex2'),
      },
      {
        id: 'alexz',
        name: 'Александр',
        surname: 'Зюзиков',
        fullName: 'Александр Зюзиков',
        shortName: 'Александра З.',
        role: 'Mobile дизайнер',
        avatar: avatarUrl('alex3'),
      },
      {
        id: 'vadim',
        name: 'Вадим',
        surname: 'Пьявкин',
        fullName: 'Вадим Пьявкин',
        shortName: 'Вадима П.',
        role: 'Motion‑дизайнер',
        avatar: avatarUrl('vadim'),
      },
      {
        id: 'arseniy',
        name: 'Арсений',
        surname: 'Логачев',
        fullName: 'Арсений Логачев',
        shortName: 'Арсения Л.',
        role: 'Frontend‑разработчик',
        avatar: avatarUrl('arseniy'),
      },
      {
        id: 'evgeniya',
        name: 'Евгения',
        surname: 'Балашова',
        fullName: 'Евгения Балашова',
        shortName: 'Евгении Б.',
        role: 'UX/UI дизайнер',
        avatar: avatarUrl('evgeniya'),
      },
      {
        id: 'mariya',
        name: 'Мария',
        surname: 'Первакова',
        fullName: 'Мария Первакова',
        shortName: 'Марии П.',
        role: 'UX/UI дизайнер',
        avatar: avatarUrl('mariya'),
      },
      {
        id: 'margarita',
        name: 'Маргарита',
        surname: 'Пазынюк',
        fullName: 'Маргарита Пазынюк',
        shortName: 'Маргариты П.',
        role: 'UX/UI дизайнер',
        avatar: avatarUrl('margarita'),
        avatarHero: avatarHeroUrl('margarita'),
      },
      {
        id: 'pavel',
        name: 'Павел',
        surname: 'Медников',
        fullName: 'Павел Медников',
        shortName: 'Павла М.',
        role: 'UX/UI дизайнер',
        avatar: avatarUrl('pavel'),
      },
      {
        id: 'ekaterina',
        name: 'Екатерина',
        surname: 'Фатеева',
        fullName: 'Екатерина Фатеева',
        shortName: 'Екатерины Ф.',
        role: 'Администратор проектов',
        avatar: avatarUrl('ekaterina'),
      },
      {
        id: 'sergey',
        name: 'Сергей',
        surname: 'Губерин',
        fullName: 'Сергей Губерин',
        shortName: 'Сергея Г.',
        role: 'UX/UI дизайнер',
        avatar: avatarUrl('sergey'),
      },
      {
        id: 'veronika',
        name: 'Вероника',
        surname: 'Конева',
        fullName: 'Вероника Конева',
        shortName: 'Вероники К.',
        role: 'UX/UI дизайнер',
        avatar: avatarUrl('veronika'),
      },
      {
        id: 'kamila',
        name: 'Камила',
        surname: 'Гилязетдинова',
        fullName: 'Камила Гилязетдинова',
        shortName: 'Камилы Г.',
        role: 'UX/UI дизайнер',
        avatar: avatarUrl('kamila'),
      },
    ],
  },
}

const ALL_PEOPLE = [...TEAMS.graph.people, ...TEAMS.web.people]

/**
 * Personal deep-link: ?designer=<personId>
 * Department picker: ?design=web | ?design=graph
 * Example: https://i.transport.mos.ru/des_feedback?designer=gleb
 * Example: https://i.transport.mos.ru/des_feedback?design=graph
 * Duplicate names use surname initial: alexk / alexch / alexz, annat / annae
 */
function resolveTeamFromUrl(search = typeof window !== 'undefined' ? window.location.search : '') {
  const params = new URLSearchParams(search)
  const raw = params.get('design')
  if (!raw) return null
  const value = String(raw).trim().toLowerCase()
  if (value === 'graph') return 'graph'
  if (value === 'web') return 'web'
  return null
}

function resolvePersonFromUrl(search = typeof window !== 'undefined' ? window.location.search : '') {
  const params = new URLSearchParams(search)
  const raw = params.get('designer') || params.get('utm_content')
  if (!raw) return null
  const personId = String(raw).trim().toLowerCase()
  const person = ALL_PEOPLE.find((p) => p.id === personId)
  if (!person) return null
  const teamId = TEAMS.graph.people.some((p) => p.id === personId) ? 'graph' : 'web'
  return { personId, teamId }
}

/** Update address bar without navigation when URL actually changed. */
function pushUrlIfChanged(url) {
  const next = `${url.pathname}${url.search}${url.hash}`
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`
  if (next === current) return
  window.history.pushState({}, '', next)
}

/** Picker screen: ?design=web|graph, no ?designer= */
function syncPickerUrl(teamId) {
  if (typeof window === 'undefined') return
  if (teamId !== 'graph' && teamId !== 'web') return
  const url = new URL(window.location.href)
  url.searchParams.delete('utm_content')
  url.searchParams.delete('designer')
  url.searchParams.set('design', teamId)
  pushUrlIfChanged(url)
}

/** Rate screen: ?designer=<id>, no ?design= */
function syncPersonInUrl(personId) {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  url.searchParams.delete('utm_content')
  url.searchParams.delete('design')
  if (personId) {
    url.searchParams.set('designer', personId)
  } else {
    url.searchParams.delete('designer')
  }
  pushUrlIfChanged(url)
}

const HEART_SKELETON_SHAPE = {
  viewBox: '0 0 489 427',
  d: 'M244.5 368C244.5 368 55 255 55 148C55 96 96 52 152 52C192 52 228 82 244.5 122C261 82 297 52 337 52C393 52 434 96 434 148C434 255 244.5 368 244.5 368Z',
}

function HeartSkeleton({ id, hidden }) {
  const gradId = `heart-sk-grad-${id}`

  return (
    <span
      className={`heart-skeleton heart-skeleton--${id}${hidden ? ' is-hidden' : ''}`}
      aria-hidden="true"
    >
      <svg
        className="heart-skeleton-art"
        viewBox={HEART_SKELETON_SHAPE.viewBox}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#e2c3f9" stopOpacity="0.44" />
            <stop offset="100%" stopColor="#9b7bc4" stopOpacity="0.24" />
          </linearGradient>
        </defs>
        <path fill={`url(#${gradId})`} d={HEART_SKELETON_SHAPE.d} />
      </svg>
      <span className="ui-shimmer ui-shimmer--shaped" aria-hidden="true" />
    </span>
  )
}

function HeartButton({ item, selected, breathing, onSelect }) {
  const [hovered, setHovered] = useState(false)
  const showColor = selected || hovered
  const { imgRef, loaded: offLoaded, markLoaded } = useImageLoaded(item.off)
  const colorReady = useActiveHeartReady(item.id, showColor)
  const showFinal = showColor ? colorReady : offLoaded

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={`${item.id}: ${item.label}`}
      className={[
        'heart-btn',
        `heart-btn--${item.id}`,
        selected ? 'is-selected' : '',
        hovered && !selected ? 'is-hover' : '',
        breathing && !selected ? 'is-breathing' : '',
        showFinal ? 'is-loaded' : 'is-loading',
      ]
        .filter(Boolean)
        .join(' ')}
      onMouseEnter={() => {
        setHovered(true)
        preloadHeartRating(item.id, 'high')
      }}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      onClick={() => onSelect(item.id)}
    >
      <span className="heart-media">
        <HeartSkeleton id={item.id} hidden={showFinal} />
        <AssetImg
          ref={imgRef}
          src={item.off}
          className={`heart-off heart-off--${item.id}${showColor ? ' is-hidden' : ''}`}
          priority={selected || breathing}
          onLoad={markLoaded}
          onError={markLoaded}
        />
        {showColor && showFinal && (
          <span className="heart-on is-visible">
            <HeartActive rating={item.id} />
          </span>
        )}
      </span>
    </button>
  )
}

function HeartActive({ rating }) {
  if (rating === 1) {
    return (
      <div className="heart-active heart-active--broken" aria-hidden>
        <span className="broken-stack">
          <AssetImg src="/assets/heart1a.png" className="piece piece-a" priority />
          <AssetImg src="/assets/heart1b.png" className="piece piece-b" priority />
          <AssetImg src="/assets/heart1c.png" className="piece piece-c" priority />
        </span>
      </div>
    )
  }

  if (rating === 2) {
    return (
      <div className="heart-active heart-active--cracked" aria-hidden>
        <AssetImg src="/assets/heart2-chip.png" className="heart-art heart-chip" priority />
        <AssetImg src="/assets/heart2-on.png" className="heart-art heart-crack" priority />
      </div>
    )
  }

  if (rating === 3) {
    return (
      <div className="heart-active heart-active--plain" aria-hidden>
        <AssetImg src="/assets/heart3-on.png" className="heart-art" priority />
      </div>
    )
  }

  if (rating === 4) {
    return (
      <div className="heart-active heart-active--sparkle" aria-hidden>
        <AssetImg src="/assets/heart3-on.png" className="heart-art sparkle-heart" priority />
        <AssetImg src="/assets/sparkle.png" className="sparkle s1" priority />
        <AssetImg src="/assets/sparkle.png" className="sparkle s2" priority />
        <AssetImg src="/assets/sparkle.png" className="sparkle s3" priority />
      </div>
    )
  }

  return (
    <div className="heart-active heart-active--fire" aria-hidden>
      <span className="fire-fit">
        <AssetImg src="/assets/fire34.png" className="f f34" priority />
        <AssetImg src="/assets/fire39.png" className="f f39" priority />
        <AssetImg src="/assets/fire35.png" className="f f35" priority />
        <AssetImg src="/assets/fire36.png" className="f f36" priority />
        <AssetImg src="/assets/fire19.png" className="f f19" priority />
        <AssetImg src="/assets/fire20.png" className="f f20" priority />
        <AssetImg src="/assets/fire21.png" className="f f21" priority />
        <AssetImg src="/assets/fire24.png" className="f f24" priority />
        <AssetImg src="/assets/fire-heart.png" className="f fheart" priority />
        <AssetImg src="/assets/fire17.png" className="f f17" priority />
        <AssetImg src="/assets/fire22.png" className="f f22" priority />
        <AssetImg src="/assets/fire23.png" className="f f23" priority />
        <AssetImg src="/assets/fire25.png" className="f f25" priority />
        <AssetImg src="/assets/fire26.png" className="f f26" priority />
        <AssetImg src="/assets/fire27.png" className="f f27" priority />
        <AssetImg src="/assets/fire30.png" className="f f30" priority />
        <AssetImg src="/assets/fire31.png" className="f f31" priority />
        <AssetImg src="/assets/fire32.png" className="f f32" priority />
        <AssetImg src="/assets/fire00.png" className="f f00" priority />
      </span>
    </div>
  )
}

function PrimaryButton({ children, onClick, className = '', disabled = false }) {
  return (
    <button
      type="button"
      className={`btn-primary ${className}${disabled ? ' is-disabled' : ''}`}
      onClick={onClick}
      disabled={disabled}
    >
      <span className="btn-primary-outer">
        <span className="btn-primary-inner">
          <span className="btn-glows" aria-hidden>
            <AssetImg src="/assets/btn-glow1.svg" className="btn-glow g1" priority />
            <AssetImg src="/assets/btn-glow2.svg" className="btn-glow g2" priority />
            <AssetImg src="/assets/btn-glow3.svg" className="btn-glow g3" priority />
            <AssetImg src="/assets/btn-glow2-hover.svg" className="btn-glow g2h" />
            <AssetImg src="/assets/btn-glow3-hover.svg" className="btn-glow g3h" />
          </span>
          <span className="btn-primary-text">{children}</span>
        </span>
      </span>
    </button>
  )
}

function SuccessModal({ onClose }) {
  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function onKey(event) {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return (
    <div
      className="success-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="success-title"
      onClick={onClose}
    >
      <div
        className="success-modal-card"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="success-modal-close"
          aria-label="Закрыть"
          onClick={onClose}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M6.4 6.4L17.6 17.6M17.6 6.4L6.4 17.6"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </button>

        <div className="success-modal-check" aria-hidden>
          <svg className="success-check-svg" viewBox="0 0 120 120" width="150" height="150">
            <circle className="success-check-ring" cx="60" cy="60" r="46" />
            <circle className="success-check-fill" cx="60" cy="60" r="40" />
            <path
              className="success-check-tick"
              d="M38 62.5 L53 77 L84 44"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <p id="success-title" className="success-modal-text">
          Спасибо, что оценили нашу работу!
        </p>

        <button type="button" className="success-modal-btn" onClick={onClose}>
          Оценить ещё
        </button>
      </div>
    </div>
  )
}

function PersonAvatar({ person, className = '', priority = false }) {
  const { imgRef, loaded, markLoaded } = useImageLoaded(person.avatar)

  return (
    <div
      className={[
        'person-ava',
        loaded ? 'is-loaded' : 'is-loading',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span
        className={`person-ava-skeleton${loaded ? ' is-hidden' : ''}`}
        aria-hidden="true"
      >
        <span className="ui-shimmer" aria-hidden="true" />
      </span>
      <AssetImg
        ref={imgRef}
        src={person.avatar}
        alt=""
        className="person-ava-img"
        priority={priority}
        onLoad={markLoaded}
        onError={markLoaded}
      />
    </div>
  )
}

function PersonFigureSkeleton({ src, hidden }) {
  const maskStyle = figureMaskStyle(src)

  useEffect(() => {
    loadImage(src, { priority: 'high' })
  }, [src])

  return (
    <span
      className={`person-figure-skeleton${hidden ? ' is-hidden' : ''}`}
      aria-hidden="true"
    >
      <span
        className="person-figure-skeleton-glass"
        style={maskStyle}
        aria-hidden="true"
      />
      <span
        className="ui-shimmer ui-shimmer--shaped"
        style={maskStyle}
        aria-hidden="true"
      />
    </span>
  )
}

function RateHeroFigure({ person }) {
  const src = person.avatarHero || person.avatar
  const { imgRef, loaded, markLoaded } = useImageLoaded(src)

  return (
    <div className={`person-figure${loaded ? ' is-loaded' : ' is-loading'}`}>
      <PersonFigureSkeleton src={src} hidden={loaded} />
      <AssetImg
        ref={imgRef}
        src={src}
        alt={person.name}
        className="person-figure-photo"
        priority
        onLoad={markLoaded}
        onError={markLoaded}
      />
    </div>
  )
}

function ChipIcon({ src }) {
  const { imgRef, loaded, markLoaded } = useImageLoaded(src)

  return (
    <span className={`chip-icon-wrap${loaded ? ' is-loaded' : ' is-loading'}`}>
      {!loaded ? (
        <span className="chip-icon-skeleton" aria-hidden="true">
          <span className="ui-shimmer" aria-hidden="true" />
        </span>
      ) : null}
      <AssetImg
        ref={imgRef}
        src={src}
        alt=""
        className="chip-icon"
        width={50}
        height={50}
        draggable={false}
        onLoad={markLoaded}
        onError={markLoaded}
      />
    </span>
  )
}

function PickerScreen({
  teamId,
  onTeamChange,
  onSelectPerson,
}) {
  const team = TEAMS[teamId]
  // Fill only the incomplete last row so card slots stay aligned (size comes from CSS grid)
  const gridCols = 6
  const fillers = Math.max(0, gridCols - (team.people.length % gridCols || gridCols)) % gridCols

  return (
    <div className="content picker-content">
      <h1 className="picker-title">Кто вам помог?</h1>

      <div className="tabs" data-active={teamId} role="tablist" aria-label="Отдел">
        <span className="tabs-thumb" aria-hidden="true" />
        {Object.values(TEAMS).map((item) => {
          const active = item.id === teamId
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`tab ${active ? 'is-active' : ''}`}
              onClick={() => onTeamChange(item.id)}
            >
              {item.label}
            </button>
          )
        })}
      </div>

      <div className="picker-body">
        <div className="person-grid" role="listbox" aria-label={team.label}>
          {team.people.map((person, index) => (
            <button
              key={person.id}
              type="button"
              role="option"
              className="person-card"
              onClick={() => onSelectPerson(person.id)}
            >
              <span className="person-card-bg" aria-hidden />
              <PersonAvatar person={person} priority={index < 6} />
              <span className="person-card-name">
                <span>{person.name}</span>
                <span>{person.surname}</span>
              </span>
            </button>
          ))}
          {Array.from({ length: fillers }, (_, index) => (
            <div key={`filler-${index}`} className="person-card person-card--filler" aria-hidden />
          ))}
        </div>
      </div>
    </div>
  )
}

function App() {
  // Personal link (?designer=<id>) → rate screen; otherwise picker first
  const entry = useMemo(() => resolvePersonFromUrl(), [])
  const [view, setView] = useState(entry ? 'rate' : 'picker')
  const [teamId, setTeamId] = useState(
    entry?.teamId ?? resolveTeamFromUrl() ?? 'web',
  )
  const [personId, setPersonId] = useState(entry?.personId ?? null)
  const [draftId, setDraftId] = useState(entry?.personId ?? null)
  const [rating, setRating] = useState(3)
  const [taskId, setTaskId] = useState('')
  const [feedback, setFeedback] = useState('')
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')
  const [taskError, setTaskError] = useState(false)
  const [taskShake, setTaskShake] = useState(false)
  const [activeChips, setActiveChips] = useState([])
  const [breathingId, setBreathingId] = useState(null)
  const feedbackRef = useRef(null)

  const person = useMemo(
    () => ALL_PEOPLE.find((p) => p.id === personId) ?? null,
    [personId],
  )
  const current = RATINGS[rating - 1]
  const feedbackChips = getFeedbackChips(rating)
  const chipsHeading = getChipsHeading(rating)

  // Sequential heart breathe: skip selected, pulses back-to-back with no gaps
  useEffect(() => {
    if (view !== 'rate') {
      setBreathingId(null)
      return undefined
    }

    let cancelled = false
    let pulseTimer = 0
    const PULSE_MS = 1850

    const nextUnselected = (startIndex) => {
      for (let step = 0; step < RATINGS.length; step += 1) {
        const index = (startIndex + step) % RATINGS.length
        if (RATINGS[index].id !== rating) {
          return { id: RATINGS[index].id, index }
        }
      }
      return null
    }

    const pulseFrom = (startIndex) => {
      if (cancelled) return
      const current = nextUnselected(startIndex)
      if (!current) return

      setBreathingId(current.id)
      pulseTimer = window.setTimeout(() => {
        if (cancelled) return
        // Immediately next unselected — no gap, no empty slot for selected
        pulseFrom(current.index + 1)
      }, PULSE_MS)
    }

    pulseFrom(0)
    return () => {
      cancelled = true
      window.clearTimeout(pulseTimer)
      setBreathingId(null)
    }
  }, [view, rating])

  useLayoutEffect(() => {
    const area = feedbackRef.current
    if (!area) return
    area.style.height = '0px'
    const styles = window.getComputedStyle(area)
    const fontSize = Number.parseFloat(styles.fontSize) || 16
    const lineHeight =
      styles.lineHeight === 'normal'
        ? fontSize * 1.35
        : Number.parseFloat(styles.lineHeight) || fontSize * 1.35
    const maxHeight = lineHeight * 3
    const contentHeight = area.scrollHeight
    const next = Math.min(Math.max(contentHeight, lineHeight), maxHeight)
    area.style.height = `${next}px`
    area.style.overflowY = contentHeight > maxHeight + 1 ? 'auto' : 'hidden'
  }, [feedback, view])

  useEffect(() => {
    preloadImage('/assets/btn-glow1.svg', { priority: 'high' })
    preloadImage('/assets/btn-glow2.svg', { priority: 'high' })
    preloadImage('/assets/btn-glow3.svg', { priority: 'high' })
    preloadImage('/assets/btn-glow2-hover.svg', { priority: 'idle' })
    preloadImage('/assets/btn-glow3-hover.svg', { priority: 'idle' })

    if (entry) {
      const linkedPerson = ALL_PEOPLE.find((p) => p.id === entry.personId) ?? null
      preloadRateScreenEssentials(linkedPerson, 3, 'high')
      ;[1, 2, 4, 5].forEach((ratingId) => {
        preloadHeartRating(ratingId, 'idle')
        preloadChipsForRating(ratingId, 'idle')
      })
      return
    }

    const pickerTeamId = resolveTeamFromUrl() ?? 'web'
    preloadTeamAvatars(TEAMS[pickerTeamId], 'high')
    preloadTeamAvatars(pickerTeamId === 'web' ? TEAMS.graph : TEAMS.web, 'idle')
    RATINGS.forEach((item) => preloadImage(item.off, { priority: 'idle' }))
    preloadChipsForRating(3, 'idle')
    ;[1, 2, 4, 5].forEach((ratingId) => preloadChipsForRating(ratingId, 'idle'))
  }, [entry])

  useEffect(() => {
    preloadTeamAvatars(TEAMS[teamId], 'high')
    const otherTeam = teamId === 'web' ? TEAMS.graph : TEAMS.web
    preloadTeamAvatars(otherTeam, 'idle')
  }, [teamId])

  useEffect(() => {
    if (view !== 'rate' || !person) return
    preloadRateScreenEssentials(person, rating, 'high')
  }, [view, person, rating])

  // Browser back/forward: restore picker or rate from ?designer=
  useEffect(() => {
    function onPopState() {
      const resolved = resolvePersonFromUrl()
      if (resolved) {
        setTeamId(resolved.teamId)
        setPersonId(resolved.personId)
        setDraftId(resolved.personId)
        setView('rate')
      } else {
        setPersonId(null)
        setDraftId(null)
        setTeamId(resolveTeamFromUrl() ?? 'web')
        setView('picker')
      }
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  function openPicker() {
    let nextTeamId = resolveTeamFromUrl() ?? 'web'
    if (personId) {
      const fromGraph = TEAMS.graph.people.some((p) => p.id === personId)
      nextTeamId = fromGraph ? 'graph' : 'web'
      setDraftId(personId)
    } else {
      setDraftId(null)
    }
    setTeamId(nextTeamId)
    setTaskError(false)
    setTaskShake(false)
    setView('picker')
    syncPickerUrl(nextTeamId)
  }

  function confirmPerson(id) {
    const nextId = id ?? draftId
    if (!nextId) return
    setPersonId(nextId)
    setDraftId(nextId)
    setRating(3)
    setFeedback('')
    setActiveChips([])
    setTaskError(false)
    setTaskShake(false)
    setView('rate')
    syncPersonInUrl(nextId)
  }

  function toggleChip(id) {
    setActiveChips((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  function handleRating(next) {
    setRating(next)
    setActiveChips([])
  }

  async function handleSend() {
    if (sending) return
    if (!taskId.trim()) {
      setTaskError(true)
      setTaskShake(false)
      window.requestAnimationFrame(() => setTaskShake(true))
      return
    }

    setTaskError(false)
    setTaskShake(false)
    setSendError('')
    setSending(true)

    try {
      await submitFeedbackToSheet({
        name: person.fullName,
        project: taskId,
        comment: buildSheetComment(activeChips, feedbackChips, feedback),
        mark: rating,
        markDescription: current.label,
        sent: formatSentDate(),
      })
      setSent(true)
    } catch (error) {
      console.error('Feedbacker sheet submit failed:', error)
      setSendError(error?.message || 'Не удалось отправить отзыв')
      window.setTimeout(() => setSendError(''), 4200)
    } finally {
      setSending(false)
    }
  }

  function handleRateAgain() {
    const pickerTeam = person
      ? TEAMS.graph.people.some((p) => p.id === person.id)
        ? 'graph'
        : 'web'
      : resolveTeamFromUrl() ?? 'web'
    setSent(false)
    setPersonId(null)
    setDraftId(null)
    setTeamId(pickerTeam)
    setView('picker')
    setFeedback('')
    setActiveChips([])
    setRating(3)
    setTaskId('')
    setSendError('')
    setTaskError(false)
    setTaskShake(false)
    syncPickerUrl(pickerTeam)
  }

  return (
    <div className={`screen${view === 'picker' || !person ? ' screen--picker' : ''}`}>
      {view === 'picker' || !person ? (
        <PickerScreen
          teamId={teamId}
          onTeamChange={(id) => {
            setTeamId(id)
            setDraftId(null)
            syncPickerUrl(id)
          }}
          onSelectPerson={confirmPerson}
        />
      ) : (
        <div className="content">
          <header className="title">
            <h1>Оцените результат работы</h1>
            <div className="title-row">
              <h2>{person.shortName}</h2>
              <button type="button" className="btn-secondary" onClick={openPicker}>
                Выбрать другого
              </button>
            </div>
          </header>

          <div className="body">
            <div className="person">
              <AssetImg src="/assets/glow.svg" className="person-glow" priority />
              <RateHeroFigure person={person} />
            </div>

            <div className="feedback">
              <div className="hearts-block">
                <div className="hearts" role="radiogroup" aria-label="Оценка">
                  {RATINGS.map((item) => {
                    const labelActive = rating === item.id
                    return (
                      <div
                        key={item.id}
                        className={`heart-item${labelActive ? ' is-active' : ''}`}
                      >
                        <HeartButton
                          item={item}
                          selected={rating === item.id}
                          breathing={breathingId === item.id}
                          onSelect={handleRating}
                        />
                        <span className="heart-label" aria-hidden={!labelActive}>
                          {item.label}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="fields">
                <div className="field-task-wrap">
                  <div
                    className={`field field--task${taskError ? ' is-invalid' : ''}${taskShake ? ' is-shake' : ''}`}
                    onAnimationEnd={(e) => {
                      if (e.animationName === 'field-shake') setTaskShake(false)
                    }}
                  >
                    <input
                      id="task-id"
                      value={taskId}
                      onChange={(e) => {
                        setTaskId(e.target.value.replace(/\D/g, ''))
                        if (taskError) setTaskError(false)
                        if (taskShake) setTaskShake(false)
                      }}
                      inputMode="numeric"
                      placeholder=" "
                      aria-label="Номер задачи"
                      aria-required="true"
                      aria-invalid={taskError}
                      aria-describedby={taskError ? 'task-error' : undefined}
                    />
                    <label className="field-label" htmlFor="task-id">
                      Задача #
                    </label>
                  </div>
                  {taskError ? (
                    <p className="field-hint-error" id="task-error" role="alert">
                      Впишите номер задачи
                    </p>
                  ) : null}
                </div>

                <div className="chips-block">
                  <h3 className="chips-heading">{chipsHeading}</h3>
                  <div className="chips" role="group" aria-label={chipsHeading}>
                    {feedbackChips.map((chip) => {
                      const active = activeChips.includes(chip.id)
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          className={`chip${active ? ' is-active' : ''}`}
                          aria-pressed={active}
                          onClick={() => toggleChip(chip.id)}
                        >
                          <ChipIcon src={chip.icon} />
                          <span className="chip-text">
                            {chip.lines.map((line) => (
                              <span key={line}>{line}</span>
                            ))}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="field field--review">
                  <textarea
                    id="feedback"
                    ref={feedbackRef}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    rows={1}
                    placeholder=" "
                  />
                  <label className="field-label" htmlFor="feedback">
                    Ваш отзыв
                  </label>
                </div>
              </div>
            </div>
          </div>

          <PrimaryButton onClick={handleSend} disabled={sending}>
            {sending ? 'Отправка…' : 'Отправить'}
          </PrimaryButton>
        </div>
      )}

      {sent && <SuccessModal onClose={handleRateAgain} />}

      {sendError && (
        <div className="toast toast--error" role="alert">
          {sendError}
        </div>
      )}
    </div>
  )
}

export default App
