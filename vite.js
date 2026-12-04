/**
 * @typedef {import('./index').UpdatePopupOptions} UpdatePopupOptions
 */

const fs = require('fs-extra')
const UpdatePopup = require('./index')
const {resolve, correctPath, replaceStr} = require('./utils')

const NAME = 'femessage-update-popup'
const VIRTUAL_ID = 'virtual:update-popup'
const RESOLVED_ID = `\0${VIRTUAL_ID}`
const CONFIG_VIRTUAL_ID = 'virtual:update-popup/config'
const CONFIG_RESOLVED_ID = `\0${CONFIG_VIRTUAL_ID}`

/**
 * Vite 插件：复用本包在浏览器端运行的代码，并在构建时生成版本号文件。
 *
 * Vite 没有 webpack 的 plugin / entry 机制，无法像 `options.inject` 那样
 * 自动注入运行时，需要在应用入口手动引入虚拟模块：
 *
 * ```js
 * import 'virtual:update-popup'
 * ```
 *
 * @param {UpdatePopupOptions} [options]
 * @returns {import('vite').Plugin}
 */
module.exports = function updatePopupVite(options) {
  const updatePopup = new UpdatePopup(options)
  const {versionFileName} = updatePopup.options
  let base = '/'
  let isBuild = false

  return {
    name: NAME,
    configResolved(config) {
      base = config.base || '/'
      isBuild = config.command === 'build'
    },
    resolveId(id, importer) {
      if (id === VIRTUAL_ID) return RESOLVED_ID
      // 运行时模板里的 config 与实际 i18n 模块没有物理路径，按本包位置解析
      if (id === CONFIG_VIRTUAL_ID) return CONFIG_RESOLVED_ID
      if (importer === RESOLVED_ID) {
        if (id === './config') return CONFIG_RESOLVED_ID
        if (id === '../src/i18n') return resolve('src', 'i18n.js')
        // 虚拟模块没有物理路径，Vite 默认从项目根目录解析裸模块，
        // 这里改为从本包所在位置解析，避免使用 pnpm 等严格依赖隔离时找不到 vercel-toast
        if (id.startsWith('vercel-toast')) {
          return require.resolve(id)
        }
      }
    },
    load(id) {
      if (id === CONFIG_RESOLVED_ID) {
        return `export default ${JSON.stringify(updatePopup.options.i18n)}`
      }
      if (id !== RESOLVED_ID) return

      // Vite 中由 base 决定静态资源访问路径，webpack 的 publicPath 不参与
      const code = replaceStr(fs.readFileSync(resolve('src', 'main.js'), 'utf8'), {
        envKey: updatePopup.options.envKey,
        currentVersion: updatePopup.version,
        VERSION_FILE_PATH: correctPath(base, versionFileName)
      }).replace(
        /process\.env\.NODE_ENV/g,
        JSON.stringify(isBuild ? 'production' : 'development')
      )
      // 运行时模板靠字符串占位符拼接，pupa 对未知 token 会替换成空串且不报错。
      // 本包升级若改了 src/main.js 的占位符格式，替换会静默失效（产物带占位符或空值、
      // 运行时请求 404、版本永远读不到）。这里显式断言，让问题在构建/开发期直接暴露。
      if (code.includes('{{') || code.includes('process.env.NODE_ENV')) {
        throw new Error(
          '[update-popup] 运行时模板占位符未全部替换，src/main.js 模板格式可能已变更'
        )
      }
      return code
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: versionFileName,
        source: updatePopup.version
      })
    }
  }
}
