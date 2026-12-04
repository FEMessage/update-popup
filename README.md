# update-popup

[![CI](https://github.com/FEMessage/update-popup/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/FEMessage/update-popup/actions/workflows/ci.yml)
[![NPM Download](https://badgen.net/npm/dm/@femessage/update-popup)](https://www.npmjs.com/package/@femessage/update-popup)
[![NPM Version](https://badge.fury.io/js/%40femessage%2Fupdate-popup.svg)](https://www.npmjs.com/package/@femessage/update-popup)
[![NPM License](https://badgen.net/npm/license/@femessage/update-popup)](https://github.com/FEMessage/update-popup/blob/master/LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/FEMessage/update-popup/pulls)
[![Automated Release Notes by gren](https://img.shields.io/badge/%F0%9F%A4%96-release%20notes-00B2EE.svg)](https://github-tools.github.io/github-release-notes/)

![](https://user-images.githubusercontent.com/53422750/88611099-eb654b00-d0ba-11ea-89b9-ca92afc1078c.gif)

## Table of Contents

- [Features](#features)
- [Install](#install)
- [Usage](#usage)
- [Options](#options)
- [Notice](#notice)
- [Contributing](#contributing)
- [Contributors](#contributors)
- [License](#license)

## Features

Check if the current application is the latest version. If not, it reminds you to reload the current page.

[⬆ Back to Top](#table-of-contents)

## Install

```console
yarn add @femessage/update-popup
```

[⬆ Back to Top](#table-of-contents)

## Usage

### popup.txt

You need to set environment variables `UPDATE_POPUP_VERSION`, when iteratively updating, modify the variables greater than current value.

Environment variables

```bash
# .env
UPDATE_POPUP_VERSION=1.0.0 # Support more. e.g.: 1.0.0.1, 1.0.0.1.1
```

You may use [auto](#auto) to ignore this.

### popup.js

Project configurations:

```js
// nuxt.config.js
const config = {
  modules: [['@femessage/update-popup/nuxt', {auto: true}]]
}
```

```js
// vue.config.js
// poi.config.js
// .umirc.ts
const config = {
  chainWebpack: config => {
    config
      .plugin('femessage-update-popup')
      .use(require('@femessage/update-popup'), [{auto: true}])
  }
}

// and remember add import in your App.js
// you may need to ignore IDE's warning
import '@femessage/update-popup/app/main'
```

It's so easy.

### Vite

`index.js` is a webpack plugin. Use `@femessage/update-popup/vite` in Vite:

```js
// vite.config.js
import updatePopup from '@femessage/update-popup/vite'

export default {
  plugins: [updatePopup({auto: true})]
}
```

Vite has no webpack entry injection, so import the runtime once in your app entry:

```js
// src/main.js
import 'virtual:update-popup'
```

The version file is emitted to the root of `outDir`, and its URL is resolved
against Vite's `base`. `options.inject` and `options.publicPath` are ignored in Vite.

No version file is generated in dev, and the runtime returns early without checking.

TypeScript projects can reference the virtual module declaration from a type entry
(e.g. `env.d.ts`):

```ts
/// <reference types="@femessage/update-popup/client" />
```

[⬆ Back to Top](#table-of-contents)

## Options

### publicPath

- Type: `string`
- Default: `webpackConfig.output.publicPath`
- Reference: [webpack publicPath](https://webpack.docschina.org/configuration/output/#outputpublicpath)

Use publicPath setting

[⬆ Back to Top](#table-of-contents)

### auto

- Type: `boolean`
- Default: `false`

to make updated version code automaticly

**Note**：If true，the environment variable `UPDATE_POPUP_VERSION` doesn't work.

### versionType

- Type: `'timestamp' | Support more...`
- Default: `timestamp`

The way of automatically generated version，values：

- `timestamp`:

  Using the current timestamp，it looks like this: `1603184005919.0.0`. it was put in the first place to ensure that it would always be bigger than the previous version.

  **Note**：this will lose the control of version semantics.

### inject

- Type: `boolean`
- Default: `true`

Does it need to be automatically added to the webpack entry file?
If set `false` Need to manually `@femessage/update-popup/app/main` Inject it into your code.
When to set this parameter, see [Notice.QianKun](#qiankun)。

### envKey

- Type: `string`
- Default: `'UPDATE_POPUP_VERSION'`

Key of the environment variable. e.g. `process.env.UPDATE_POPUP_VERSION=1.0.0`

### versionFileName

- Type: `string`
- Default: `'update_popup_version.txt'`

Version filename.

### i18n

- Type: `object`
- Default: `{defaultLocale: 'zh-CN', fallbackLocale: 'zh-CN', locales: {}}`

Localized popup messages. `zh-CN` and `en-US` are built in; project overrides are merged per locale and per key, so a locale may override only one field. This option works for the Vite plugin as well as the webpack / Nuxt integrations.

```js
// vite.config.js
import updatePopup from '@femessage/update-popup/vite'
import zhCN from './src/i18n/locales/zh-CN'
import enUS from './src/i18n/locales/en-US'

export default {
  plugins: [
    updatePopup({
      auto: true,
      i18n: {
        defaultLocale: 'zh-CN',
        fallbackLocale: 'en-US',
        locales: {
          'zh-CN': zhCN.updatePopup,
          'en-US': enUS.updatePopup
        }
      }
    })
  ]
}
```

The locale is resolved when the toast shows, using `document.documentElement.lang`, then the browser's preferred languages (`navigator.languages`), then `navigator.language`: exact match, then language-prefix match (e.g. `en-GB` → `en-US`; `zh-TW` never falls back to `zh-CN`), then `fallbackLocale`, then `defaultLocale`, and finally the first available locale. Missing keys fall back to `defaultLocale`, then to the built-in messages, so an empty message is never rendered.

**Note**: when switching the app language at runtime, you must also update `document.documentElement.lang` to the new BCP-47 locale (e.g. `zh-CN` / `en-US`). It is the only public source of truth for the current language.

Project integration rules (locale file layout, `<html lang>` sync, CI checks) are documented in [docs/i18n-convention.md](docs/i18n-convention.md).

[⬆ Back to Top](#table-of-contents)

## Notice

### QianKun

This plugin automatically generates a common js file and adds it to the webpack entry file,
however, due to the requirement to **[export lifecycle hooks](https://qiankun.umijs.org/zh/guide/getting-started#1-%E5%AF%BC%E5%87%BA%E7%9B%B8%E5%BA%94%E7%9A%84%E7%94%9F%E5%91%BD%E5%91%A8%E6%9C%9F%E9%92%A9%E5%AD%90)** for the sub-application's entry file.  
It is necessary to disable the automatic addition of entry files, with the following adjustments:

#### Use in sub-applications

Adjust the project configuration file

```diff
# nuxt.config.js
const config = {
-  modules: ['@femessage/update-popup/nuxt']
+  modules: [['@femessage/update-popup/nuxt'], { inject: false }]
}

# vue.config.js or poi.config.js
const config = {
  chainWebpack: config => {
    config.plugin('update-popup').use(UpdatePopup, [{
+     inject: false
    }])
  }
}
```

Add an entry file in your **Sub-application** at last

```diff
+ import '@femessage/update-popup/app/main'
```

[⬆ Back to Top](#table-of-contents)

## Contributing

For those who are interested in contributing to this project, such as:

- report a bug
- request new feature
- fix a bug
- implement a new feature

Please refer to our [contributing guide](https://github.com/FEMessage/.github/blob/master/CONTRIBUTING.md).

### Release

CI and publishing run on GitHub Actions:

- `.github/workflows/ci.yml` — pushes to `dev` and every pull request run `yarn test`;
- `.github/workflows/release.yml` — a push to `master` releases: `standard-version` bumps the version and writes the CHANGELOG based on commit messages, then pushes the commit and tag, runs `npm publish`, creates a GitHub Release, and sends a DingTalk notification.

`master` does not re-run tests: code reaches it through a reviewed PR from `dev`, which is already covered by CI.

Configure `NPM_TOKEN` and `DINGTALK_ROBOT_TOKEN` in Settings → Secrets.

[⬆ Back to Top](#table-of-contents)

## Contributors

Thanks goes to these wonderful people ([emoji key](https://allcontributors.org/docs/en/emoji-key)):

<!-- ALL-CONTRIBUTORS-LIST:START - Do not remove or modify this section -->
<!-- prettier-ignore-start -->
<!-- markdownlint-disable -->
<table>
  <tr>
    <td align="center"><a href="https://evila.me/"><img src="https://avatars3.githubusercontent.com/u/19513289?v=4?s=100" width="100px;" alt=""/><br /><sub><b>EVILLT</b></sub></a><br /><a href="https://github.com/FEMessage/update-popup/commits?author=evillt" title="Code">💻</a> <a href="https://github.com/FEMessage/update-popup/commits?author=evillt" title="Tests">⚠️</a> <a href="#ideas-evillt" title="Ideas, Planning, & Feedback">🤔</a> <a href="https://github.com/FEMessage/update-popup/commits?author=evillt" title="Documentation">📖</a> <a href="#maintenance-evillt" title="Maintenance">🚧</a></td>
    <td align="center"><a href="https://4ark.me"><img src="https://avatars0.githubusercontent.com/u/27952659?v=4?s=100" width="100px;" alt=""/><br /><sub><b>4Ark</b></sub></a><br /><a href="https://github.com/FEMessage/update-popup/commits?author=gd4Ark" title="Documentation">📖</a> <a href="#translation-gd4Ark" title="Translation">🌍</a> <a href="https://github.com/FEMessage/update-popup/commits?author=gd4Ark" title="Code">💻</a> <a href="https://github.com/FEMessage/update-popup/issues?q=author%3Agd4Ark" title="Bug reports">🐛</a></td>
    <td align="center"><a href="http://aa"><img src="https://avatars.githubusercontent.com/u/10540920?v=4?s=100" width="100px;" alt=""/><br /><sub><b>ynwshy</b></sub></a><br /><a href="https://github.com/FEMessage/update-popup/issues?q=author%3Aynwshy" title="Bug reports">🐛</a></td>
  </tr>
</table>

<!-- markdownlint-restore -->
<!-- prettier-ignore-end -->

<!-- ALL-CONTRIBUTORS-LIST:END -->

This project follows the [all-contributors](https://github.com/all-contributors/all-contributors) specification. Contributions of any kind welcome!

[⬆ Back to Top](#table-of-contents)

## License

[MIT](./LICENSE)

[⬆ Back to Top](#table-of-contents)
