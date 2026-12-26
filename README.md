# Codex Pixel Appearance

![Codex Pixel Appearance 演示图](docs/demo.svg)

把 [DSH Pixel Appearance](https://github.com/phos9herus/dsh-pixel-appearance) 的像素外观体验带到 Codex 桌面界面的 Codex++ 拓展。

本项目保留上游的像素绘制引擎，并针对 Codex 的界面结构重新实现设置、主画布、侧栏、输入框和响应波纹适配。

## 功能

- **五种主题**：原生、像素动画、响应交互、静态图片、内容回顾。
- **四套循环动画**：涟漪、像素雨、极光、脉冲。
- **响应主题**：鼠标光晕、动态呼吸、尾迹、点击波纹、输入波纹与衰减。
- **输入光标波纹**：选择“输入光标”时以光标为圆心作圆形扩散；选择“整张输入框”时沿圆角矩形轮廓扩散。
- **主题配色**：六套配色预设、自定义主色和背景色。
- **独立主题背景色**：填写十六进制背景色后会覆盖任何配色预设的背景；留空则使用预设背景或跟随深浅模式。
- **两色渐变**：统一渐变、颜色预设和自定义两端颜色。
- **材质设置**：主画布、侧栏和输入框分别支持原生、毛玻璃或透明外观。
- **主画布不透明度**：`glass` 下可通过 `canvasOpacity` 在 `0–1` 间调节遮罩强度。
- **新对话输入框圆角**：独立使用内部材质层，避免左右上角露出矩形背景或阴影。
- **静态背景**：支持包内默认图片、图片 data URL 或用户指定的 `http(s)` 地址。
- **回顾主题**：根据当前会话内容在代码、调查、创作和讨论副主题之间选择。
- **完整清理**：切换回“原生”或停用拓展后移除全部注入样式和画布。

## 设置布局

设置项按以下顺序排列，并使用中文分组标题与说明：

1. 主题
2. 像素
3. 渐变
4. 响应
5. 回顾
6. 静态
7. 主画布
8. 侧栏
9. 输入框
10. 模糊强度

所有设置由 Codex++ 拓展管理器保存，不依赖 DSH 的 Host Config。

## 安装

需要支持本地或 GitHub 拓展的 Codex++ 版本。

### 从 GitHub 安装

发布后可在 Codex++ 拓展管理器的安装入口中使用仓库地址：

```text
https://github.com/phos9herus/codex-pixel-appearance
```

### 从源码安装

```powershell
git clone https://github.com/phos9herus/codex-pixel-appearance.git
```

然后在 Codex++ 拓展安装入口中指向仓库根目录，或把该目录作为本地拓展项目导入。仓库根目录包含 Codex++ 可识别的 `codexpp.json`。

安装后默认使用“像素动画”主题。打开 **Codex++ → 拓展 → 像素外观 → 设置** 即可调整。

## 开发

只需要 Node.js 20 或更高版本，无需安装 npm 依赖。

```powershell
node build.mjs
node --check renderer.js
node --test
```

`renderer.js` 是由 `src/` 与 `vendor/` 生成的单文件页面产物。修改源码后必须重新构建，不要直接编辑 `renderer.js`。

目录概览：

```text
assets/                  拓展预览与默认静态背景
docs/demo.svg            仓库演示图
src/appearance-model.js  配色、材质、CSS 与波纹规格
src/runtime.js           Codex++ 页面运行时
vendor/pixel-engine.js   保留的上游像素引擎
tests/                   配置、画面与挂载测试
extension.manifest.json  制作与安装源清单
codexpp.json             Codex++ 生成的分发清单
renderer.js              构建产物
```

## 与 DSH 原版的边界

- DSH 的 Host-backed Config 改为 Codex++ 拓展配置。
- DSH 的页面插槽和主题令牌改为 Codex 当前可用的稳定属性。
- 原版回顾主题的四种专属绘制形状，在 Codex++ 版中映射为现有像素动画：代码→脉冲、调查→涟漪、创作→极光、讨论→像素雨。
- 依赖 DSH Creator 的提示词入口没有迁移。
- 为遵守 Codex++ 单拓展最多 32 项设置的限制，没有暴露原始“渐变目标映射 JSON”；统一渐变、预设和自定义两端颜色仍可使用。

## 隐私与网络

- 像素动画、响应光晕和内容回顾均在本地浏览器内存中处理。
- 拓展不会上传会话内容、密钥、配置文件或本机文件。
- 只有用户主动填写远程静态图片地址时，Codex 页面才会直接请求该图片。

## 兼容性

该拓展依赖 Codex 的少量语义化 DOM 属性，例如：

- `data-app-shell-frame`
- `data-app-shell-main-surface`
- `data-app-shell-surface-backing`
- `data-request-input-activity-root`
- `data-thread-reading`
- `data-thread-scroll-footer`
- `data-composer-surface-variant`

Codex 更新界面结构后，相关选择器可能需要在 `src/appearance-model.js` 中同步调整。

## 许可证与致谢

- 本项目使用 [MIT License](LICENSE)。
- 像素绘制引擎来自 [phos9herus/dsh-pixel-appearance](https://github.com/phos9herus/dsh-pixel-appearance)，来源版本、提交和许可证信息见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
