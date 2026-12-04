import type { Plugin } from 'vite'

export interface UpdatePopupViteOptions {
  /** Vite 下不生效，仅保留与 webpack 一致的选项形状 */
  publicPath?: string
  /** Vite 下不生效：Vite 没有 webpack 的入口注入机制 */
  inject?: boolean
  envKey?: string
  versionFileName?: string
  auto?: boolean
  versionType?: string
  /**
   * 提示文案的多语言配置。内置 `zh-CN` / `en-US` 文案，可按 locale、按 key 覆盖。
   * 弹窗显示时按 `document.documentElement.lang`、`navigator.language` 解析语言，
   * 应用内切换语言时必须同步更新 `<html lang>`。
   */
  i18n?: {
    /** 兜底语言，默认 'zh-CN' */
    defaultLocale?: string
    /** 匹配失败时的回退语言，默认等于 defaultLocale */
    fallbackLocale?: string
    /** 项目覆盖文案，如 {'en-US': {title: '...', action: '...'}} */
    locales?: {[locale: string]: {title?: string; action?: string}}
  }
}

declare function updatePopupVite(
  options?: UpdatePopupViteOptions
): Plugin

export default updatePopupVite
