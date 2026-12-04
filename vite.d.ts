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
}

declare function updatePopupVite(
  options?: UpdatePopupViteOptions
): Plugin

export default updatePopupVite
