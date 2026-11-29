# Claude Style -- 1.0.7

**Claude Style --** 是面向 **CodexHost Web（CH Web）** 的非官方精简版。保留六套主题预设、字体、像素蟹、对话大纲与提示音，并整合 Claude Logo。配色跟随主题预设，也可以沿用宿主配色。

**上游署名：** 基于 [@Solren-zhen](https://github.com/Solren-zhen) 的 [Claude Style](https://github.com/Solren-zhen/codexhost-claude-style) 改编；上游主题与像素素材的来源见 [NOTICE](assets/licenses/NOTICE.md)。

## 在 Claude Style 基础上改了什么

本扩展源自 Claude Style 1.3.0，经本地 Style 1.3.3 调整后合入 hhucz 的 Claude Logo 1.2.0，并选择性移植上游 1.3.1、1.4.0、1.4.2 的改进。

- **按上游移除耗时／轮次胶囊。** 宠物旁不再显示计时、轮次或两个快捷按钮，设置工作台也不再显示胶囊开关。宠物、配色设置和大纲保留。
- **调整宠物停靠与设置页遮挡。** 宠物默认向左让位，避免遮住输入框右侧的排队会话控件；这不是可调的偏移设置。CH Web 打开设置时，通过宿主按钮状态或设置面板识别，隐藏宠物和对话大纲，关闭后恢复。
- **合入 CH Web 品牌外观。** 侧栏和新对话使用 CSS 内嵌的星芒与字标；深色字标反白，手机侧栏展开和收起时浮钮保持星芒。保留原生按钮及点击行为。这个模块来自本地 Claude Logo，不是 Claude Style 上游功能。
- **保留原扩展的核心体验。** 主题、字体、宠物互动、对话大纲、提示音与设置工作台。

- **上游选定更新。** 1.3.1 的通用遮挡检测、宽屏侧栏透明和磨砂大纲；1.4.0 的合成层动效、主题细节与工作台排版；1.4.2 的后台暂停、DOM 自触发防护、路由刷新与工作台字体。
- **1.0.3 精简设置。** 移除界面缩放、对话宽度、输入框底部留白、侧栏密度及新对话欢迎语。布局交由宿主处理；CH Web 仍可用原生对话宽度控件，浏览器缩放不受影响。
- **1.0.4 精简宠物与配色。** 固定使用 Clawd 像素蟹，移除宠物选择（含隐藏选项）与像素／SVG 切换；强调色跟随主题。
- **1.0.5 更名与精简。** 显示名由 Claude Style++ 改为 Claude Style --，内部 ID `claude-style-plus-plus` 不变。移除浅色画布、深色画布和代码块底色的自定义，设置剩六项。
- **1.0.6 支持说明与署名。** 对外说明聚焦 CH Web；在插件简介、工作台和 README 标明上游作者。运行入口与设置不变。
- **1.0.7 移除 Desktop 注入。** 主题、宠物、大纲和 Logo 仅在 CH Web 主界面生效。保留设置工作台；市场会把带 `page` 入口的扩展标为双端，这不代表 Desktop 有外观注入。

保持原有手机侧栏和输入卡外观；不带入 1.3.2 的手机布局、1.4.1 的输入卡修复或 1.4.2 对该修复的横屏扩展。

## 本地安装

插件中心 → 导入插件 → 本地文件夹，选择本目录。计划切换时，先停用原 **Claude Style** 和 **Claude Logo（Claude Brand）**，再启用本扩展；不要同时启用。新 ID 使用独立设置存储，不会自动同步旧插件的偏好。

## 许可与公开发布门槛

- [LICENSE](assets/licenses/LICENSE) 是明确适用的主题与适配代码的 MIT 许可；[UPSTREAM-LICENSE.txt](assets/licenses/UPSTREAM-LICENSE.txt) 记录 [DSH Claude Style v0.22.1](https://github.com/Nwflower/dsh-claude-style/tree/v0.22.1) 的例外，包括 Clawd 非 MIT、Sodium 为 PolyForm Shield 1.0.0。当前目录未发现 Sodium/重写助手实现或 Anthropic 专有字体；[NOTICE](assets/licenses/NOTICE.md) 保留上游原文并区分其描述与本目录实际内容。
- 字体按 [SIL OFL 1.1](assets/fonts/OFL.txt) 保留各自版权，发布前复核字体元数据和像素字体子集的保留名称条款。原项目的 MIT 声明不能替代素材授权。
- **公开发布前先核实再分发权限。** Clawd、Claude 星芒和字标不因代码采用 MIT 或公开托管而自动获准使用。另需核实继承图标、截图及本地新增代码的授权。权利未确认的素材应替换为可再分发素材，并检查发布包、源码历史和测试夹具。[Anthropic 品牌使用条款](https://www.anthropic.com/legal/consumer-terms)

## 发布结构建议（许可确认后）

1. **源码仓库**：根目录放 `manifest.json`、`README.md`，保留 `web/`、`page/`、`shared/`、`assets/` 和 `tests/`。原始许可与衍生说明随源码和安装包保留。
2. **Release**：以最终 manifest 版本打正式标签，并附唯一的 `claude-style-plus-plus-<version>.zip`。ZIP 根目录放 manifest、所有入口及导入模块、运行资源和许可；通常排除测试与开发文件。使用 STORE/DEFLATE，无符号链接。按 [registry 要求](https://github.com/BytePioneer-AI/codexhost-extensions-registry#扩展包与校验要求)，声明了 `icon` / `screenshots` 时还须把字节一致的同名图片单独附到 Release。
3. **投稿**：由公开源码仓库所有者在 [CodexHost 扩展投稿表单](https://github.com/BytePioneer-AI/codexhost-extensions-registry/issues/new?template=submit-extension.yml) 填写仓库主页。通过校验后，机器人生成 `sources/claude-style-plus-plus.json` 的 PR。手动投稿时也可按下面格式创建来源记录；未验证最低兼容版本，不填 `minCodexHostVersion`。

   ```json
   {
     "id": "claude-style-plus-plus",
     "repository": "https://github.com/OWNER/claude-style-plus-plus",
     "trustTier": "community"
   }
   ```

## 上架前测试清单

- [ ] 语法检查、manifest 和设置 schema 校验、入口与导入闭包、字体/精灵图/图片签名、许可文件和 ZIP 内容校验。
- [ ] 在隔离 HTTP 页面运行 `tests/browser-harness.mjs` 的 `runBrowserHarness()`；验证主题、设置事件、字体/宠物、SVG 渲染、深浅色、手机抽屉过渡、原生按钮操作与卸载恢复。
- [ ] 在干净 Host 上测试 localDir 与最终 ZIP：先确认 disabled/valid，再单独启用，验证 CH Web 设置保存与恢复。
- [ ] 在 Windows CH Web 和 iPhone 真机验证明暗主题、宠物停靠与设置遮挡、手机侧栏、浮钮及新对话。
- [ ] 过一遍 registry 静态校验、Release 图片字节比对、素材授权和社区署名。
