import 'vercel-toast/dist/vercel-toast.css'
import {createToast} from 'vercel-toast'
// 构建产物为 app/main.js 时解析到 app/config.js（插件生成）；
// 直接运行 src/main.js 时解析到 src/config.js（默认配置）。
import updatePopupConfig from './config'
// 生成目录 app/ 与本目录 src/ 的上一级都是包根目录，两种运行方式都指向 src/i18n.js
import {
  DEFAULT_LOCALES,
  mergeLocales,
  pickMessage,
  resolveLocale
} from '../src/i18n'

// 内置文案与项目覆盖只在这里合并一次
const CATALOG = mergeLocales(DEFAULT_LOCALES, updatePopupConfig.locales)

main()

function main() {
  if (process.env.NODE_ENV !== 'production') return

  // 当前应用版本
  const currentVersion = '{{currentVersion}}'
  // 上次访问时间 ms
  let lastSeenMS = 0
  // 一秒 ms
  const OneSecondMS = 1000

  const {dispatch} = createInterval(fetchVersion)

  let popupFlag = false

  checker()

  document.addEventListener('visibilitychange', checker)

  function showRefreshPopup() {
    popupFlag = true

    dispatch('stopInterval')

    // 延后 1 秒显示以使得没有那么唐突
    setTimeout(() => {
      // 在弹窗时刻解析，应用内切换语言后只要同步了 <html lang>，下次弹窗即为新语言
      const locale = resolveLocale(
        Object.keys(CATALOG),
        [
          document.documentElement.lang,
          ...(navigator.languages || []),
          navigator.language
        ],
        updatePopupConfig.fallbackLocale,
        updatePopupConfig.defaultLocale
      )
      const title = pickMessage(
        CATALOG,
        locale,
        'title',
        updatePopupConfig.defaultLocale
      )
      const action = pickMessage(
        CATALOG,
        locale,
        'action',
        updatePopupConfig.defaultLocale
      )

      const toast = createToast(title, {
        action: {
          text: action,
          callback: () => {
            window.location.reload()
          }
        }
      })

      if (toast && toast.el) {
        applyToastStyle(toast.el)
        toast.el.setAttribute('lang', locale)
      }
    }, OneSecondMS)
  }

  function checker() {
    if (popupFlag) return

    if (document.hidden) {
      // 离开时
      lastSeenMS = Date.now()
      dispatch('stopInterval')
    } else {
      const currentMS = Date.now()

      // 防止10秒之内频繁切换
      if (currentMS - lastSeenMS > OneSecondMS * 10) {
        dispatch('immediate')
        dispatch('startInterval', {interval: OneSecondMS * 60 * 60})
      }
    }
  }

  function fetchVersion() {
    fetch('{{VERSION_FILE_PATH}}' + '?_=' + Date.now())
      .then(res => res.text())
      .then(version => {
        if (compareVersion((version || '').trim(), currentVersion)) {
          if (popupFlag) return
          showRefreshPopup()
        }
      })
  }
}

/**
 * 放宽本弹窗的宽度并允许长文案换行，避免在 441–508px 视口下被裁切。
 * vercel-toast 会在插入约 50ms 后重写 toast 元素的 className，class 无法稳定保留，
 * 因此直接写内联样式（属性不受影响），也不影响宿主页面上其他 vercel-toast。
 * @param {HTMLDivElement} el
 */
function applyToastStyle(el) {
  el.style.width = 'min(468px, calc(100vw - 40px))'

  const text = el.querySelector('.toast-text')
  if (text) {
    text.style.wordBreak = 'break-word'
    text.style.overflowWrap = 'anywhere'
  }
}

/** @type {(newVersion: string, currentVersion: string) => boolean}*/
export function compareVersion(newVersion, currentVersion) {
  if (newVersion && currentVersion) {
    const n = newVersion.split('.')
    const c = currentVersion.split('.')

    for (let i = 0; i <= n.length; i++) {
      if (Number(n[i]) > Number(c[i] || 0)) return true
    }
  }

  return false
}

function createInterval(callback) {
  let interval

  const startInterval = data => {
    interval = setInterval(callback, data.interval)
  }
  const stopInterval = () => clearInterval(interval)

  const cmd = {
    immediate: callback,
    startInterval,
    stopInterval
  }

  const dispatch = (command, data = {}) => {
    const fn = cmd[command] || (() => {})
    fn(data)
  }

  return {interval, dispatch}
}
