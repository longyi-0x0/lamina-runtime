# 贡献指南

## Commit 格式

Commit message 使用以下格式：

```text
<type>(<scope>): <summary>
```

- `type` 使用 `feat`、`fix`、`docs`、`refactor`、`test`、`build`、`ci` 或 `chore`。
- `scope` 使用受影响的模块或范围，例如 `core`、`react`、`docs`、`examples`；无法归入具体范围时可省略括号及 scope。
- `summary` 简洁说明本次变更，使用动词描述结果，不加句号。
- 一次 commit 聚焦一个目的；有意义的功能变更和测试应放在同一 commit 中。

示例：

```text
feat(core): 支持跨区域移动 Layer
fix(react): 修复遮挡层的交互状态
docs: 补充使用说明
```

## Pull Request 格式

PR 标题沿用 commit 格式：

```text
<type>(<scope>): <summary>
```

PR 正文使用以下格式：

```text
Refs #xxx

原因
<仅 Bug 填写>

修改内容
<Bug 写修复后的业务表现，其他类型写对应的业务变化>
```

- 有关联 issue 时填写 `Refs #xxx`，没有时删除这一行。
- `原因` 仅用于 Bug；其他类型删除该段。
- 正文只描述业务表现，不写代码标识符或实现细节。尽量用一段话简洁说明；确有必要时可以使用 Mermaid 表达流程。

提交前按改动范围运行适用的检查：

```bash
pnpm run typecheck
pnpm test
pnpm run build
```

## 注释原则

- 默认少写或不写注释。流程应由代码本身表达，不要逐步复述实现过程。
- 仅在说明业务背景、约束或非显而易见的原因时添加注释；可放在文件顶部或函数顶部。
- 避免与代码、类型、测试或文档重复的注释，尤其避免会随实现变化而过期的注释。
- 若注释只是描述代码正在做什么，优先改进命名或结构，而不是增加注释。