/// <reference types="jest" />

import updatePopupVite from '../vite'

describe('vite 插件 i18n 虚拟模块', () => {
  const createPlugin = () =>
    updatePopupVite({
      i18n: {
        defaultLocale: 'en-US',
        locales: {'fr-FR': {title: 'Nouvelle version'}}
      }
    })

  test("运行时模板的 './config' 解析到虚拟模块", () => {
    const plugin = createPlugin()

    expect(typeof plugin.resolveId('./config', '\0virtual:update-popup')).toBe(
      'string'
    )
    // 非运行时模板内的 './config' 不处理
    expect(plugin.resolveId('./config', 'other')).toBeUndefined()
  })

  test('虚拟模块输出项目覆盖配置', () => {
    const plugin = createPlugin()
    const id = plugin.resolveId('./config', '\0virtual:update-popup')
    const code = plugin.load(id)

    expect(JSON.parse(code.replace(/^export default /, ''))).toEqual({
      defaultLocale: 'en-US',
      fallbackLocale: 'en-US',
      locales: {'fr-FR': {title: 'Nouvelle version'}}
    })
  })

  test('i18n 模块按本包位置解析', () => {
    const plugin = createPlugin()

    expect(plugin.resolveId('../src/i18n', '\0virtual:update-popup')).toMatch(
      /src[\\/]i18n\.js$/
    )
  })

  test('运行时模板占位符全部替换', () => {
    const plugin = createPlugin()
    plugin.configResolved({command: 'build', base: '/'})

    expect(plugin.load('\0virtual:update-popup')).not.toContain('{{')
  })
})
