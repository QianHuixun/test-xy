---
name: commit
description: 把当前改动按 Conventional Commits 规范提交、推送，并创建 Pull Request。当用户说“提交代码 / commit / 帮我提交 / 推一下 / 提个 PR / 把改动提交并创建 PR”等时使用。
---

# 代码提交（commit → push → PR）

把工作区的改动整理成一次规范提交，推送到远程，并按需创建 Pull Request。
全程用**中文**与用户沟通，commit message 采用 **Conventional Commits** 规范。

## 提交规范

格式：`<type>(<scope>): <中文描述>`

- `<scope>` 可选，填模块名（如 `ProductTable`、`sync`）。
- 描述用简洁中文，说明“做了什么”，不超过 50 字，结尾不加句号。
- 改动跨多个关注点时，拆成多次提交，**不要**把无关改动塞进一条。

常用 type：

| type | 含义 |
| --- | --- |
| `feat` | 新功能 |
| `fix` | 修复 bug |
| `docs` | 文档 |
| `style` | 格式调整（不影响逻辑） |
| `refactor` | 重构（非新增也非修复） |
| `perf` | 性能优化 |
| `test` | 测试 |
| `build` | 构建/依赖 |
| `ci` | CI 配置 |
| `chore` | 杂项 |

示例：
```
feat(ProductTable): 详情按钮改为横向排版
fix(sync): 修复批量同步并发上限失效
docs: 补充需求文档
```

## 执行步骤

### 1. 查看改动
并行运行，了解要提交什么：
- `git status`
- `git diff`（已修改未暂存）
- `git diff --staged`（已暂存）
- `git log --oneline -10`（参考历史 message 风格；若无历史则跳过）

### 2. 确认分支
- 若当前在默认分支（`main`/`master`）且本次是功能性改动，**先创建特性分支**再提交：
  `git checkout -b <type>/<简短英文描述>`（如 `feat/product-table-actions`）。
- 已在特性分支则直接用当前分支。
- 不确定时询问用户。

### 3. 暂存
- 只暂存与本次提交相关的文件：`git add <files>`。
- 改动属于多个独立关注点时，分批暂存、分多次提交。
- 留意不该提交的内容（密钥、本地配置、`node_modules`、构建产物等），发现就提示用户并跳过。

### 4. 提交
- 根据改动生成符合上面规范的 message。
- 用 heredoc 保证格式正确：
  ```bash
  git commit -m "$(cat <<'EOF'
  feat(scope): 中文描述

  可选的正文，解释为什么这么改。
  EOF
  )"
  ```
- 不要追加任何营销性签名或与改动无关的内容（遵循仓库现有约定）。
- 提交后用 `git status` 确认成功。

### 5. 推送
- `git push`；若分支无上游，用 `git push -u origin <branch>`。
- 推送失败（如被拒绝）时把错误原样反馈给用户，不要强推。

### 6. 创建 Pull Request
- 用 `gh pr create` 创建，标题沿用 commit 摘要，正文用中文写清：
  - **改动内容**：做了什么
  - **原因**：为什么
  - **测试**：如何验证（没跑测试就如实说明）
- 命令示例：
  ```bash
  gh pr create --title "feat(scope): 中文描述" --body "$(cat <<'EOF'
  ## 改动内容
  - ...

  ## 原因
  - ...

  ## 测试
  - ...
  EOF
  )"
  ```
- 创建成功后把 PR 链接给用户。
- 若仓库无远程 / 未配置 `gh` / 用户只想本地提交，则停在对应步骤并说明。

## 注意

- 推送和建 PR 是对外动作，执行前若用户没明确说“推送 / 提 PR”，先简要确认再做。
- 提交前若有明显语法错误或 lint 报错，先提示用户。
- 每一步如实汇报结果：失败就贴出输出，跳过的步骤要说明。
