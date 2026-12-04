/**
 * @typedef {import('./utils').PathLike} PathLike
 * @typedef {import('./utils').obj} obj
 */

/**
 * @typedef {{
 *  publicPath?: string
 *  inject?: boolean
 *  envKey?: string
 *  versionFileName?: string
 *  auto?: boolean
 *  versionType?: string
 *  i18n?: {
 *    defaultLocale?: string
 *    fallbackLocale?: string
 *    locales?: {[locale: string]: {title?: string, action?: string}}
 *  }
 * }} UpdatePopupOptions
 */

const fs = require('fs-extra')
const _get = require('lodash.get')
const {
  resolveWebpackEntry,
  replaceStr,
  correctPath,
  resolve,
  join,
  resolveApp
} = require('./utils')

/** @type {(filePath: PathLike) => string} */
const readFile = filePath => fs.readFileSync(filePath, 'utf8')

const NAME = 'femessage-update-popup'

const VERSION_TYPES = {
  TIMESTAMP: 'timestamp'
}

/**
 * 归一化 i18n 选项：补齐默认 locale、过滤非法的覆盖项。
 * 内置文案与项目覆盖的合并在运行时（src/i18n.js 的 mergeLocales）统一完成，
 * 构建期只透传项目覆盖，避免同一套合并逻辑维护两份。
 *
 * @type {(i18n?: UpdatePopupOptions['i18n']) => {
 *   defaultLocale: string
 *   fallbackLocale: string
 *   locales: {[locale: string]: {[key: string]: string}}
 * }}}
 */
function normalizeI18n(i18n = {}) {
  const isObject = value =>
    value && typeof value === 'object' && !Array.isArray(value)

  if (!isObject(i18n) && process.env.NODE_ENV === 'production') {
    console.warn(
      '[update-popup] options.i18n 应为对象，已忽略非法配置并回退默认值'
    )
  }

  const options = isObject(i18n) ? i18n : {}
  const defaultLocale =
    typeof options.defaultLocale === 'string' && options.defaultLocale
      ? options.defaultLocale
      : 'zh-CN'
  const fallbackLocale =
    typeof options.fallbackLocale === 'string' && options.fallbackLocale
      ? options.fallbackLocale
      : defaultLocale

  const locales = {}
  if (isObject(options.locales)) {
    for (const locale of Object.keys(options.locales)) {
      const messages = options.locales[locale]
      if (!isObject(messages)) continue
      locales[locale] = Object.assign({}, messages)
    }
  }

  return {defaultLocale, fallbackLocale, locales}
}

class UpdatePopup {
  /** @param {UpdatePopupOptions} options */
  constructor(options) {
    this.options = Object.assign(
      {
        publicPath: '',
        inject: true, // 自动注入到 webpack.entry
        envKey: 'UPDATE_POPUP_VERSION',
        versionFileName: 'update_popup_version.txt',
        auto: false, // 是否自动生成 version
        versionType: VERSION_TYPES.TIMESTAMP, // 自动生成的 version 的方式
        i18n: {} // 提示文案的多语言配置，缺省使用内置 zh-CN
      },
      options
    )

    this.options.i18n = normalizeI18n(this.options.i18n)

    if (this.options.auto) {
      if (!Object.values(VERSION_TYPES).includes(this.options.versionType)) {
        if (process.env.NODE_ENV === 'production') {
          console.warn(
            `Unknown versionType: ${this.options.versionType}. Falling back to ${VERSION_TYPES.TIMESTAMP}`
          )
        }

        this.options.versionType = VERSION_TYPES.TIMESTAMP
      }

      switch (this.options.versionType) {
        case VERSION_TYPES.TIMESTAMP:
          this.version = `${Date.now()}.0.0`
          break
        default:
          break
      }
    } else {
      this.version = process.env[this.options.envKey] || '1.0.0'
    }
  }

  /** @type {(compiler: import('webpack').Compiler) => void} */
  apply(compiler) {
    // common
    if (process.env.NODE_ENV !== 'production') return
    // v4
    if (_get(compiler, 'options.mode') !== 'production') return

    // 修改 webpack 入口文件
    if (this.options.inject) {
      compiler.options.entry = resolveWebpackEntry(compiler.options.entry, {
        NAME,
        filePath: resolveApp('main.js')
      })
    }

    // 先生成写入版本号的文件到 app
    compiler.hooks.beforeRun.tap(NAME, () => {
      // 清空缓存文件夹
      fs.emptyDirSync(resolveApp())

      const publicPath =
        _get(this, 'options.publicPath') ||
        _get(compiler, 'options.output.publicPath', '')

      this.generateFile(
        resolveApp('main.js'),
        readFile(resolve('src', 'main.js')),
        {
          VERSION_FILE_PATH: correctPath(
            publicPath,
            this.options.versionFileName
          )
        }
      )

      // 文案配置独立成文件，用 JSON.stringify 写入，避免文案中的 `{{` 破坏模板
      fs.outputFileSync(
        resolveApp('config.js'),
        `export default ${JSON.stringify(this.options.i18n)}\n`
      )
    })

    // 复制文件到 webpack 输出目录
    compiler.hooks.done.tap(NAME, () => {
      const outputPath = _get(compiler, 'outputPath', '')

      // 版本号文件
      fs.outputFileSync(
        join(outputPath, this.options.versionFileName),
        this.version
      )
    })
  }

  /** @type {(dest: PathLike, content: string, extraReplacement: obj) => void} */
  generateFile(dest = '', content = '', extraReplacement = {}) {
    fs.outputFileSync(
      dest,
      replaceStr(content, {
        envKey: this.options.envKey,
        currentVersion: this.version,
        ...extraReplacement
      })
    )
  }
}

module.exports = UpdatePopup
