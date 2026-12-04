import DEFAULT_LOCALES from './locales.json'

export {DEFAULT_LOCALES}

/**
 * 归一化 locale：去掉首尾空白、`_` 转 `-`、统一小写。
 *
 * @type {(locale?: string) => string}
 */
export function normalizeLocale(locale) {
  if (typeof locale !== 'string') return ''

  return locale
    .trim()
    .replace(/_/g, '-')
    .toLowerCase()
}

/**
 * 从候选 locale 中解析出可用 locale。
 *
 * 匹配顺序：精确匹配 → 语言前缀匹配 → fallbackLocale → defaultLocale
 * → 首个可用 locale，最终结果一定在 available 之内。
 * 中文繁简不自动降级（如 `zh-TW` 不会命中 `zh-CN`），避免出现繁体界面显示简体文案。
 *
 * @type {(
 *   available: string[],
 *   candidates: Array<string | undefined>,
 *   fallbackLocale?: string,
 *   defaultLocale?: string
 * ) => string}
 */
export function resolveLocale(
  available,
  candidates,
  fallbackLocale,
  defaultLocale
) {
  const list = (available || [])
    .filter(locale => typeof locale === 'string' && locale)
    .map(locale => ({locale, key: normalizeLocale(locale)}))

  for (const candidate of candidates || []) {
    const key = normalizeLocale(candidate)
    if (!key) continue

    const exact = list.find(item => item.key === key)
    if (exact) return exact.locale

    // 语言前缀匹配：en-GB → en-US；中文只接受精确匹配
    const language = key.split('-')[0]
    if (language === 'zh') continue

    const prefixed = list.find(item => item.key.split('-')[0] === language)
    if (prefixed) return prefixed.locale
  }

  // 兜底只返回实际存在的 locale，避免把配置里不支持的 fallbackLocale 当作结果
  for (const fallback of [fallbackLocale, defaultLocale]) {
    const key = normalizeLocale(fallback)
    if (!key) continue

    const match = list.find(item => item.key === key)
    if (match) return match.locale
  }

  return list.length ? list[0].locale : normalizeLocale(defaultLocale)
}

/**
 * 按 key 取文案，查找链：locale → defaultLocale → 内置兜底。
 * 任何情况下都不会返回空串。
 *
 * @type {(
 *   catalog: {[locale: string]: {[key: string]: string}},
 *   locale: string,
 *   key: string,
 *   defaultLocale?: string
 * ) => string}
 */
export function pickMessage(catalog, locale, key, defaultLocale) {
  const chain = [locale, defaultLocale]

  for (const item of chain) {
    const messages = catalog && catalog[item]
    if (messages && typeof messages[key] === 'string' && messages[key]) {
      return messages[key]
    }
  }

  const defaults = DEFAULT_LOCALES[defaultLocale] || DEFAULT_LOCALES['zh-CN']
  return defaults[key] || DEFAULT_LOCALES['zh-CN'][key] || key
}

/**
 * 按 locale、按 key 深合并内置文案与项目覆盖文案。
 *
 * @type {(
 *   builtin: {[locale: string]: {[key: string]: string}},
 *   overrides: {[locale: string]: {[key: string]: string}}
 * ) => {[locale: string]: {[key: string]: string}}}
 */
export function mergeLocales(builtin = {}, overrides = {}) {
  const result = {}

  for (const locale of Object.keys(builtin)) {
    result[locale] = Object.assign({}, builtin[locale])
  }

  for (const locale of Object.keys(overrides || {})) {
    const messages = overrides[locale]
    if (!messages || typeof messages !== 'object') continue

    result[locale] = Object.assign({}, result[locale], messages)
  }

  return result
}
