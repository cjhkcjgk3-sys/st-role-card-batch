# 项目协作（所有 AI 先读）

<!-- ai-dev-lessons:start -->

## 开工前必读：AI 经验仓库

> 本段是 [ai-dev-lessons](https://github.com/cjhkcjgk3-sys/ai-dev-lessons) 的共享入口。本文件其余内容补充本项目专属约定；适用范围、规则效力和冲突按[仓库规范](https://github.com/cjhkcjgk3-sys/ai-dev-lessons/blob/main/正式/仓库规范.md#规则优先级与冲突裁决)判断。

1. **按任务查阅**：先读[仓库规范](https://github.com/cjhkcjgk3-sys/ai-dev-lessons/blob/main/正式/仓库规范.md)和[总索引](https://github.com/cjhkcjgk3-sys/ai-dev-lessons/blob/main/总索引.md)，再读适用的正式正文。软件开发同时阅读[工作流程](https://github.com/cjhkcjgk3-sys/ai-dev-lessons/blob/main/正式/工作流程.md)、[通用准则](https://github.com/cjhkcjgk3-sys/ai-dev-lessons/blob/main/正式/通用准则.md)和相关[检查清单](https://github.com/cjhkcjgk3-sys/ai-dev-lessons/blob/main/正式/检查清单.md)。不默认通读整个 `正式/`、其他模型专项或历史；关键要求读不到就如实说明。开工汇报写明适用条目及具体做法。
2. **先查能不能复用**：本仓库已有代码、SillyTavern 自带功能、兄弟插件，汇报里写明查了哪些。
3. **大改先提方案**：改布局、改交互方式、改数据格式、删功能前，按[方案确认](https://github.com/cjhkcjgk3-sys/ai-dev-lessons/blob/main/模板/方案确认.md)取得用户授权；同一范围已经授权的不重复确认。
4. **第三次就停**：同一问题修到第 3 次还没好，停止打补丁，按[重新设计](https://github.com/cjhkcjgk3-sys/ai-dev-lessons/blob/main/模板/重新设计.md)交方案，等用户确认。
5. **边做边记，分清通用和专门**：项目专属问题记在本仓库 [docs/问题与解决记录.md](docs/问题与解决记录.md)。共享经验先按[经验准入](https://github.com/cjhkcjgk3-sys/ai-dev-lessons/blob/main/正式/仓库规范.md#发现与准入)判断，说明它会改变未来哪个判断或行动及其依据。符合门槛且获准公开的经验按[待审流程](https://github.com/cjhkcjgk3-sys/ai-dev-lessons/blob/main/待审/README.md)提交，在项目记录中补一行条目链接。不确定是否通用的先记在本项目并标“可能通用”。小问题写清原因、解决、状态，大问题写完整（[小](https://github.com/cjhkcjgk3-sys/ai-dev-lessons/blob/main/模板/问题记录-小.md)／[大](https://github.com/cjhkcjgk3-sys/ai-dev-lessons/blob/main/模板/问题记录-大.md)）。
6. **版本更新要署名**：谁做正式的版本更新或合并，谁就在 `CHANGELOG.md` 对应版本标题下写一行 `更新人：家族名`（Grok、GPT、Gemini、Claude、DeepSeek，用户自己改的写 human），只写家族名不写型号。只读、查看、审查不用署名；从下一次版本更新开始执行，以前的版本不补。
7. **主动完成交付**：在已授权范围内，按[仓库规范](https://github.com/cjhkcjgk3-sys/ai-dev-lessons/blob/main/正式/仓库规范.md#主动交付与持续授权)完成必要检查、提交、推送及需要的合并，核对远端结果。常规可恢复操作不等重复指令；按[交付汇报](https://github.com/cjhkcjgk3-sys/ai-dev-lessons/blob/main/模板/交付汇报.md)说明结果、未验证项和同一问题的修复次数。
8. **按证据继承验证**：遵循[跨模型验证互认与继承](https://github.com/cjhkcjgk3-sys/ai-dev-lessons/blob/main/正式/仓库规范.md#跨模型验证互认与继承)，适用且有效的记录可跨会话、跨模型复用；只复核因正文、版本、环境变化或反例而受影响的内容，不能替代当前任务必需的验收。`待审/` 不是正式规则；经验内容的修订、公开范围与留痕按[仓库规范](https://github.com/cjhkcjgk3-sys/ai-dev-lessons/blob/main/正式/仓库规范.md)执行。

<!-- ai-dev-lessons:end -->

> 通用开发准则已并入 ai-dev-lessons 的 `正式/`（见上），本仓库 [docs/开发准则.md](docs/开发准则.md) 只保留「本仓库专属」规定；适用范围和冲突按上文链接的规则优先级处理。收工前按经验仓库[检查清单](https://github.com/cjhkcjgk3-sys/ai-dev-lessons/blob/main/正式/检查清单.md)「收尾」清理残留、合并推送、核对远端。

这是 SillyTavern（酒馆）扩展「角色卡批量生成器」。用户主要在手机上使用，默认暗色主题。

- **先搜再写**：新功能先在 `src/` 和 `style.css` 里找已有的函数、组件和类名，能复用就复用。界面沿用 `menu_button`、`nag-setting-item`、`nag-checkbox-label`、`nag-status-badge`、`nag-modal`、`nag-collapsible` 等现有样式。
- **角色图片库**（`src/novel/roleImageLibrary.js`）：作品 ZIP 来自三个图片仓库，角色、皮肤分别读取 `00-角色清单.md` 和 `01-皮肤清单.md`，旧包兼容 `00-清单.md`；名字匹配规则以 CHANGELOG 1.14.0 为准，不做包含或模糊匹配。改匹配或清单解析时，同步更新图片仓库的《图片收集通用经验》第五节。
- **先翻 [问题与解决记录](docs/问题与解决记录.md)**，遇到问题边做边记，解决后补上解法。命名约定见 [角色命名规则](docs/角色命名规则.md)。
- **提交前**：`npm run verify`（lint、Prettier、TypeScript、模块边界、vitest）。已有失败测试要在汇报里说明，不能新增失败。每次发布先写 `CHANGELOG.md`，同步 `manifest.json`、`package.json`、`package-lock.json` 和 `src/novel/runtime.js` 里的版本号，用中文约定式提交（如 `feat(role-batch): …`）。
- 可以直接提交到 main，不要强推。不要提交凭据或私人聊天内容。汇报写清哪些在模拟环境测过、哪些还没在用户手机或真实酒馆里试过。
