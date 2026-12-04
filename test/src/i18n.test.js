/// <reference types="jest" />

import {
  DEFAULT_LOCALES,
  mergeLocales,
  normalizeLocale,
  pickMessage,
  resolveLocale
} from '../../src/i18n'

const AVAILABLE = ['zh-CN', 'en-US']

describe('locale 归一化', () => {
  test('大小写与分隔符归一', () => {
    expect(normalizeLocale('en_us')).toBe('en-us')
    expect(normalizeLocale(' EN-us ')).toBe('en-us')
    expect(normalizeLocale(undefined)).toBe('')
  })
})

describe('locale 解析链', () => {
  test('精确匹配', () => {
    expect(resolveLocale(AVAILABLE, ['en-US'], 'zh-CN', 'zh-CN')).toBe('en-US')
  })

  test('归一化后精确匹配', () => {
    expect(resolveLocale(AVAILABLE, ['en_us'], 'zh-CN', 'zh-CN')).toBe('en-US')
  })

  test('语言前缀匹配 en-GB → en-US', () => {
    expect(resolveLocale(AVAILABLE, ['en-GB'], 'zh-CN', 'zh-CN')).toBe('en-US')
  })

  test('中文繁简不跨区降级', () => {
    expect(resolveLocale(AVAILABLE, ['zh-TW'], 'en-US', 'zh-CN')).toBe('en-US')
  })

  test('空候选回退 defaultLocale', () => {
    expect(resolveLocale(AVAILABLE, ['', undefined], '', 'zh-CN')).toBe('zh-CN')
  })

  test('候选按顺序优先', () => {
    expect(resolveLocale(AVAILABLE, ['en-US', 'zh-CN'], 'zh-CN', 'zh-CN')).toBe(
      'en-US'
    )
  })

  test('未知 locale 回退 fallbackLocale', () => {
    expect(resolveLocale(AVAILABLE, ['fr-FR'], 'en-US', 'zh-CN')).toBe('en-US')
  })

  test('fallbackLocale 不在可用列表中时只返回可用 locale', () => {
    expect(resolveLocale(AVAILABLE, ['fr-FR'], 'fr-FR', 'zh-CN')).toBe('zh-CN')
    expect(resolveLocale(['en-US'], ['fr-FR'], 'fr-FR', 'zh-CN')).toBe('en-US')
  })
})

describe('文案查找与合并', () => {
  test('缺 key 时回退 defaultLocale', () => {
    const catalog = {
      'zh-CN': {title: '发现新版本可用', action: '刷新'},
      'en-US': {title: 'A new version is available'}
    }

    expect(pickMessage(catalog, 'en-US', 'title', 'zh-CN')).toBe(
      'A new version is available'
    )
    expect(pickMessage(catalog, 'en-US', 'action', 'zh-CN')).toBe('刷新')
  })

  test('项目覆盖未覆盖的 key 保持内置值', () => {
    const merged = mergeLocales(DEFAULT_LOCALES, {'zh-CN': {title: '有更新'}})

    expect(merged['zh-CN'].title).toBe('有更新')
    expect(merged['zh-CN'].action).toBe('刷新')
  })

  test('catalog 为空时仍有硬兜底，不返回空串', () => {
    expect(pickMessage({}, 'fr-FR', 'title', 'fr-FR')).toBe('发现新版本可用')
    expect(pickMessage({}, 'fr-FR', 'action', 'fr-FR')).toBe('刷新')
  })

  test('不传 i18n 时文案与 1.0.x 逐字一致', () => {
    const catalog = mergeLocales(DEFAULT_LOCALES, {})
    const locale = resolveLocale(Object.keys(catalog), [''], 'zh-CN', 'zh-CN')

    expect(locale).toBe('zh-CN')
    expect(pickMessage(catalog, locale, 'title', 'zh-CN')).toBe(
      '发现新版本可用'
    )
    expect(pickMessage(catalog, locale, 'action', 'zh-CN')).toBe('刷新')
  })
})
