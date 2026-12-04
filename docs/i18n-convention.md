# update-popup 多语言接入规范

适用于所有接入 `@femessage/update-popup` 的双语 / 多语项目。

1. **`<html lang>` 是应用当前语言的唯一公开事实来源**

   语言切换逻辑中必须同步 `document.documentElement.lang = newLocale`（BCP-47，如 `zh-CN` / `en-US`）。禁止只在状态管理里保存语言而不更新 `<html lang>`，否则弹窗不会跟随切换。

2. **文案唯一来源是项目的 locale 文件，插件内置文案仅作兜底**

   key 是扁平的两个字段 `title` / `action`（在项目 locale 文件中通常放在 `updatePopup` 命名空间下），文件按 locale 命名：`locales/zh-CN.js`、`locales/en-US.js`。

3. **构建配置直接引用项目 locale 文件，禁止两处各写一份副本**

   ```js
   // nuxt.config.js
   ['@femessage/update-popup/nuxt', {
     auto: true,
     i18n: {
       defaultLocale: 'zh-CN',
       fallbackLocale: 'en-US',
       locales: {
         'zh-CN': require('./locales/zh-CN').updatePopup,
         'en-US': require('./locales/en-US').updatePopup
       }
     }
   }]
   ```

   ```js
   // vue.config.js / poi.config.js / .umirc.ts（chainWebpack 方式）
   config.plugin('femessage-update-popup').use(
     require('@femessage/update-popup'),
     [{
       auto: true,
       i18n: {defaultLocale: 'zh-CN', fallbackLocale: 'en-US', locales: {/* 同上 */}}
     }]
   )
   ```

4. **新增语种 = 增加一个 locale 文件 + 一处 map 条目，不改库代码**

   同时确认该语言的 `<html lang>` 取值，并验证解析链（如 `ja-JP` 需显式加入 `locales`）。

5. **locale 文件 key 集合必须对齐**

   各语种文件的 key 集合需一致，建议加 CI 校验脚本（对比 `zh-CN` 与其它语种的 key 差集，缺失即报错），避免漏翻译后静默回退到兜底文案。

6. **插件文档保持双语同步**

   `README.md`（英文）与 `README-zh.md`（中文）在新增任何 option 时必须同时更新。

7. **按钮文案长度**

   `action` 建议不超过约 12 个字符；样式已允许换行且不截断，但仍应避免过长文案破坏布局。
