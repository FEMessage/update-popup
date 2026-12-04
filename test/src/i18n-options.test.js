/// <reference types="jest" />

import UpdatePopup from '../../index'

const normalize = i18n => new UpdatePopup({i18n}).options.i18n

describe('i18n 选项归一化', () => {
  test('缺省配置', () => {
    expect(normalize(undefined)).toEqual({
      defaultLocale: 'zh-CN',
      fallbackLocale: 'zh-CN',
      locales: {}
    })
  })

  test('fallbackLocale 缺省等于 defaultLocale', () => {
    expect(normalize({defaultLocale: 'en-US'})).toEqual({
      defaultLocale: 'en-US',
      fallbackLocale: 'en-US',
      locales: {}
    })
  })

  test('构建期只透传项目覆盖，不与内置文案合并', () => {
    expect(
      normalize({
        defaultLocale: 'ja-JP',
        fallbackLocale: 'en-US',
        locales: {'ja-JP': {title: '新しいバージョンがあります'}}
      })
    ).toEqual({
      defaultLocale: 'ja-JP',
      fallbackLocale: 'en-US',
      locales: {'ja-JP': {title: '新しいバージョンがあります'}}
    })
  })

  test('非法 i18n / locales 回退默认值', () => {
    expect(normalize('en-US')).toEqual({
      defaultLocale: 'zh-CN',
      fallbackLocale: 'zh-CN',
      locales: {}
    })
    expect(normalize({locales: ['zh-CN']}).locales).toEqual({})
    expect(normalize({locales: {'ja-JP': '新版本'}}).locales).toEqual({})
  })
})
