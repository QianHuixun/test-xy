关于使用 AI 的过程和本项目的设计取舍，请看：[设计取舍](docs/设计取舍.md)

# 商品同步管理系统

一个面向前端笔试考察的商品同步管理系统 Demo。项目模拟跨境电商 SaaS 平台中的商品管理与多渠道同步能力，重点展示 React + TypeScript 工程组织、Mock API 设计、复杂表单、列表交互，以及批量异步任务的受控并发执行。

本项目不接真实后端、不接数据库、不接 Redis、不接真实第三方渠道 API。所有商品数据、同步状态和同步记录均由前端内存 Mock API 模拟。

## 项目目标

系统用于模拟商家将商品同步到多个第三方销售渠道：

- Amazon
- Shopify
- TikTok Shop
- Shopee

核心目标包括：

- 商品 CRUD：新增、列表、详情、编辑、删除。
- 商品 SKU 管理：支持动态增删 SKU 行和表单校验。
- 商品列表能力：分页、搜索防抖、渠道/状态筛选、排序。
- 同步记录展示：在详情页查看商品同步日志。
- 批量同步：选中多个商品后同步到多个渠道。
- 受控并发：任意时刻最多 3 个同步任务执行。
- 失败隔离：单个任务失败不影响其他任务。
- 顺序一致：同步结果展示顺序与任务输入顺序一致。
- 进度可观测：实时展示排队、同步中、成功、失败和总进度。
- 失败重试：支持单个失败任务重试和全部失败任务重试。

## 技术栈

| 类型 | 技术 |
| --- | --- |
| 框架 | React 18 + Hooks |
| 语言 | TypeScript strict |
| 构建工具 | Vite |
| UI 组件库 | Ant Design |
| 路由 | React Router |
| 请求封装 | Axios |
| Mock 数据 | 前端内存 Mock |
| 时间处理 | dayjs |
| ID 生成 | nanoid |
| 测试 | Vitest |

## 快速开始

### 环境要求

建议使用 Node.js 18+。当前项目已在 Node.js 24 环境下完成安装、测试和构建验证。

### 安装依赖

```bash
npm install
```

### 启动开发服务

```bash
npm run dev
```

默认访问地址：

```txt
http://127.0.0.1:5173
```

如果 Vite 使用了其他端口，请以终端输出为准。

### 运行测试

```bash
npm run test
```

### 生产构建

```bash
npm run build
```

## npm scripts

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 启动 Vite 开发服务 |
| `npm run build` | TypeScript 检查并执行生产构建 |
| `npm run test` | 运行 Vitest 测试 |
| `npm run test:watch` | 以 watch 模式运行 Vitest |

## 目录结构

```txt
.
├── docs/
│   ├── 需求文档.md
│   └── 项目开发文档.md
├── src/
│   ├── api/
│   │   ├── mock.ts
│   │   ├── products.ts
│   │   └── request.ts
│   ├── components/
│   │   ├── BatchSyncPanel/
│   │   ├── ProductForm/
│   │   ├── ProductTable/
│   │   ├── SkuEditor/
│   │   └── SyncStatusTags/
│   ├── hooks/
│   │   ├── useBatchSync.ts
│   │   ├── useDebounce.ts
│   │   └── useProductList.ts
│   ├── pages/
│   │   ├── ProductDetailPage.tsx
│   │   └── ProductListPage.tsx
│   ├── types/
│   │   ├── api.ts
│   │   ├── product.ts
│   │   └── sync.ts
│   ├── utils/
│   │   ├── concurrency.ts
│   │   ├── concurrency.test.ts
│   │   └── format.ts
│   ├── App.tsx
│   ├── main.tsx
│   └── styles.css
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 核心模块说明

### `src/types`

集中定义领域模型和接口契约。

主要类型：

- `Channel`：第三方渠道。
- `SyncState`：单渠道同步状态。
- `Sku`：商品 SKU。
- `Product`：商品。
- `SyncRecord`：同步记录。
- `ProductQuery`：商品列表查询参数。
- `ProductPayload`：新增/编辑商品提交数据。
- `SyncTaskVM`：批量同步任务视图模型。
- `BatchSyncSummary`：批量同步汇总数据。

### `src/api`

负责请求封装和 Mock API。

- `request.ts`：统一响应包、Mock 延迟、错误类型。
- `mock.ts`：内存商品数据、同步记录、列表查询、同步模拟。
- `products.ts`：商品 API 方法统一导出。

Mock API 行为：

- 普通接口延迟：200ms 到 1s。
- 同步接口延迟：5s 到 10s。
- 同步接口约 20% 概率失败。
- 成功或失败都会写入同步记录。
- 同步中商品禁止删除。

### `src/utils/concurrency.ts`

实现受控并发池 `runWithConcurrency`。

设计目标：

- 最大并发数由 `limit` 控制，批量同步固定传入 `3`。
- 使用固定数量 worker 消费任务队列。
- 用 `results[index]` 按输入下标写入结果，保证顺序一致。
- 每个任务内部捕获异常，失败任务不会中断整体流程。
- 整体 Promise 正常 resolve，失败结果以 `rejected` 形式返回。

核心约束：

```ts
runWithConcurrency(tasks, 3, onProgress)
```

不能使用以下方式一次性发起所有请求：

```ts
Promise.all(tasks.map((task) => task()))
```

### `src/hooks/useBatchSync.ts`

批量同步状态机。

负责：

- 根据商品和渠道生成同步任务。
- 管理任务状态：`pending`、`running`、`success`、`failed`。
- 管理批次状态：`idle`、`running`、`finished`。
- 调用并发池执行任务。
- 更新主列表中的同步状态。
- 支持失败任务重试。
- 防止同一商品同一渠道重复触发。

任务粒度为：

```txt
商品 × 渠道
```

例如选择 3 个商品同步到 4 个渠道，会生成 12 个任务，但同时最多只会运行 3 个。

### `src/components`

组件职责：

- `ProductTable`：商品表格、分页、排序、选择、操作入口。
- `ProductForm`：新增/编辑商品共用表单。
- `SkuEditor`：SKU 动态行编辑器。
- `SyncStatusTags`：渠道同步状态标签。
- `BatchSyncPanel`：批量同步进度、任务结果、失败重试。

### `src/pages`

页面职责：

- `ProductListPage`：商品列表、筛选区、新增/编辑弹窗、批量同步入口。
- `ProductDetailPage`：商品基础信息、SKU 列表、同步记录、编辑/删除操作。

## 功能说明

### 商品列表

列表展示：

- 商品 ID
- 商品名称
- SKU 数量
- 同步状态
- 更新时间
- 操作

支持能力：

- 分页
- 按商品名称 / ID 搜索
- 搜索输入防抖
- 按渠道筛选
- 按同步状态筛选
- 按更新时间、SKU 数量、名称排序
- 当前页商品选择
- 批量同步入口

选择策略：

- 只保留当前页选中项。
- 切换分页、搜索、筛选、排序时清空选择。
- 未选择商品时禁用批量同步按钮。

### 商品新增与编辑

新增和编辑复用 `ProductForm`。

字段：

- 商品名称
- 分类
- 描述
- SKU 列表

SKU 字段：

- SKU 编码
- 规格
- 价格
- 库存

校验规则：

- 商品名称必填，最多 60 个字符。
- 至少保留一条 SKU。
- SKU 编码必填。
- 同一商品内 SKU 编码不可重复。
- 价格大于等于 0。
- 库存为大于等于 0 的整数。

新增商品默认所有渠道同步状态为 `not_synced`。

### 商品详情

详情页包含三个区域：

- 基础信息
- SKU 列表
- 同步记录

同步记录展示：

- 渠道
- 结果
- 耗时
- 原因
- 创建时间

删除商品前会二次确认；如果商品正在同步，Mock API 会阻止删除并给出提示。

### 批量同步

批量同步入口位于商品列表页。

流程：

1. 勾选商品。
2. 点击“批量同步”。
3. 打开同步面板。
4. 点击“开始同步”。
5. 系统生成“商品 × 渠道”任务队列。
6. 并发池以最大 3 个任务并行执行。
7. 面板实时展示进度和每个任务状态。
8. 全部完成后可重试失败项。

状态流转：

```txt
pending -> running -> success / failed
```

批次状态：

```txt
idle -> running -> finished
```

## Mock API 说明

本项目没有真实后端，所有接口由前端内存数据模拟。

主要 API：

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/products` | 商品列表，支持分页、搜索、筛选、排序 |
| GET | `/products/:id` | 商品详情 |
| POST | `/products` | 新增商品 |
| PUT | `/products/:id` | 编辑商品 |
| DELETE | `/products/:id` | 删除商品 |
| GET | `/products/:id/sync-records` | 商品同步记录 |
| POST | `/products/:id/sync` | 单商品单渠道同步 |

说明：

- 实际代码中这些接口通过 `productApi` 调用 Mock 方法模拟。
- Mock 数据刷新页面后会恢复到初始种子数据。
- 同步接口有随机失败，属于预期行为，用于验证失败隔离和重试。

## 测试说明

当前测试覆盖：

- 并发池最大 in-flight 不超过 3。
- 并发任务乱序完成时，结果顺序仍与输入顺序一致。
- 单个任务失败不会影响其他任务。
- 空任务数组正常返回。
- 新增商品默认渠道状态为 `not_synced`。
- 商品搜索和分页。
- 同步中商品禁止删除。
- 同步成功后写入记录并更新状态。

运行：

```bash
npm run test
```

已验证结果：

```txt
Test Files  2 passed
Tests       8 passed
```

## 构建说明

运行：

```bash
npm run build
```

构建流程：

1. `tsc -b` 执行 TypeScript 类型检查。
2. `vite build` 生成生产构建产物。

构建产物输出到：

```txt
dist/
```

Ant Design 体积较大，构建时可能出现 chunk size warning，这是后台 Demo 项目中的常见提示，不影响功能运行。

## 验收清单

### 功能验收

- [x] 商品可新增、查看列表、查看详情、编辑、删除。
- [x] 商品表单支持 SKU 动态增删。
- [x] 表单包含名称、SKU 编码、价格、库存等关键校验。
- [x] 列表支持分页、搜索防抖、渠道/状态筛选、排序。
- [x] 同步状态以渠道 Tag 展示。
- [x] 详情页展示基础信息、SKU、同步记录。

### 批量同步验收

- [x] 选中多个商品后可以打开批量同步面板。
- [x] 任务粒度为商品 × 渠道。
- [x] 任意时刻 in-flight 任务数不超过 3。
- [x] 单个任务失败不会中断其他任务。
- [x] 整体流程不会因为单任务失败而 reject。
- [x] 结果顺序与输入任务顺序一致。
- [x] 任务状态实时展示 pending、running、success、failed。
- [x] 主列表同步状态在同步中和同步后刷新。
- [x] 失败项支持单独重试和批量重试。

### 工程质量验收

- [x] TypeScript strict 已开启。
- [x] 请求层统一封装。
- [x] 并发池独立于 UI。
- [x] 页面、组件、Hook、工具函数职责拆分。
- [x] 已补充核心单元测试。

## 项目边界

本项目明确不做：

- 真实后端服务
- 真实数据库
- Redis
- 真实任务队列
- 真实第三方渠道 API
- 登录注册
- 权限管理
- 多租户
- 渠道 OAuth 授权
- 生产级监控和日志系统

这些能力在真实 SaaS 系统中很重要，但不属于当前前端笔试项目范围。

## 后续可优化项

如果继续扩展，可以考虑：

- 使用 localStorage 保存 Mock 数据，刷新后保留商品和同步记录。
- 为同步任务增加取消能力。
- 为失败任务增加自动重试和指数退避。
- 同步任务数量较大时使用虚拟列表。
- 增加更多组件交互测试。
- 增加 Playwright E2E 测试。
- 拆分 Ant Design chunk，优化构建体积提示。

## 相关文档

- [需求文档](docs/需求文档.md)
- [项目开发文档](docs/项目开发文档.md)
- [设计取舍](docs/设计取舍.md)
- [Codex 项目规则](.codex/rules.md)
