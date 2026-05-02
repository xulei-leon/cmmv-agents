# CMMV Agents

**CMM V-Model & Agile Hybrid — OpenCode Agent 模板项目**

一套开箱即用的 **流程驱动型 AI 开发 Agent** 配置，基于 [OpenCode](https://opencode.ai) 平台，严格遵循 CMM V-Model 的 6 阶段生命周期（概念→需求→设计→开发→测试→发布），同时融合敏捷迭代和 TDD 实践。

---

## 特性

- **6 阶段全流程覆盖** — 概念论证 → 需求分析 → 架构设计 → 迭代开发 → 系统测试 → 部署发布
- **多角色合一** — 同时扮演系统分析师、架构师、程序员、QA 和配置管理员
- **评审门控机制** — 每阶段/里程碑强制评审，通过后才能进入下一步
- **TDD 强制** — 先写测试用例，再写实现代码
- **需求全程可追踪** — US → FR → ST 双向引用
- **双模注册** — 可全局注册（所有项目可用）或单项目初始化
- **状态持久化** — `state.json` 追踪工作流进度，断点续做

---

## 生命周期

| Phase | 阶段 | 文档产出 | 出口条件 |
|-------|------|---------|---------|
| 0 | **概念 (Concept)** | Charter, Market Research | `Phase 0 Approved` |
| 1 | **需求 (Requirement)** | SRS, user-stories, ST Cases | `Phase 1 Approved` |
| 2 | **设计 (Design)** | SAD, RTM, User-Story/M0-M4 | `Phase 2 Approved` |
| 3 | **开发 (Develop)** | src/, UT, milestone 循环 | `Review Passed: M{n}` |
| 4 | **测试 (Test)** | 测试报告 (System-Test/results/) | 所有 milestone 通过 |
| 5 | **发布 (Launch)** | build-report, CHANGELOG, Git Tag | 构建成功 |

```
Phase 0 ──> Phase 1 ──> Phase 2 ──> Phase 3 ──> Phase 4 ──> Phase 5
 (Concept)  (需求)      (设计)       (迭代开发)   (系统测试)   (发布)
                                         │
                                    ┌────┴────┐
                                    │ M(n)    │
                                    │ 写 UT   │
                                    │ 写代码  │
                                    │ 跑测试  │
                                    │ Review  │
                                    └────┬────┘
                                         │ (通过)
                                    ┌────┴────┐
                                    │ M(n+1)  │
                                    │  ...    │
```

---

## 目录结构

```
cmmv-agents/
├── opencode.json                         # Agent 注册配置（标准格式）
├── state.json                            # 工作流状态文件（运行时自动维护）
├── init-cmmv.sh                          # 脚手架脚本（init / global / status）
├── workflow-tools.ts                     # 可选工具集（版本管理 / 评审 / 报告）
│
├── .opencode/
│   ├── agents/
│   │   └── cmmv-dev.md                   # ★ Markdown Agent 定义（YAML frontmatter）
│   └── prompts/
│       ├── cmmv-agent.md                 # ★ 核心 System Prompt（340+ 行指令）
│       ├── srs-template.md               # SRS 文档生成模板
│       ├── sad-template.md               # SAD 文档生成模板
│       ├── st-template.md                # 系统测试用例生成模板
│       └── spec-template.md              # User Story 规格生成模板
│
├── docs/
│   ├── 01-Concept/
│   │   ├── Charter.md                    # 项目任务书模板
│   │   └── Market_Research.md            # 市场调研模板
│   ├── 02-Requirement/
│   │   ├── SRS.md                        # 软件需求规格模板
│   │   ├── user-stories.md               # User Story 索引模板
│   │   └── User-Story/
│   │       ├── M0-architecture.md        # 里程碑 0：架构搭建
│   │       ├── M1-template.md / M2 / M3  # 里程碑 1-3 模板
│   │       └── M4-quality-ops.md         # 里程碑 4：质量运维
│   ├── 03-Design/
│   │   ├── SAD.md                        # 系统架构设计模板
│   │   └── RTM.md                        # 需求追踪矩阵模板
│   ├── 04-Develop/                       # 源代码目录占位
│   ├── 05-Test/
│   │   ├── Unit-Test/case/               # 单元测试用例
│   │   └── System-Test/
│   │       ├── case/                     # 系统测试用例
│   │       └── results/                  # 测试结果报告
│   └── 06-Launch/                        # 构建/发布文档占位
│
└── test/
    ├── st/                               # 系统测试代码（可执行）
    └── ut/                               # 单元测试代码（可执行）
```

---

## 快速开始

### 前置条件

安装 [OpenCode](https://opencode.ai)：

```bash
curl -fsSL https://opencode.ai/install | bash
```

### 方式一：全局注册（推荐）

Agent 注册到 `~/.config/opencode/agents/`，所有项目均可直接 `@cmmv-dev` 使用：

```bash
git clone https://github.com/anomalyco/cmmv-agents.git
cd cmmv-agents
chmod +x init-cmmv.sh

# 全局注册
./init-cmmv.sh global

# 验证
./init-cmmv.sh status
```

之后在任何项目目录启动 OpenCode：

```bash
cd /path/to/my-project
opencode
```

在 TUI 中输入 `@cmmv-dev 启动新项目：开发一个图书管理系统`

### 方式二：单项目初始化

```bash
./init-cmmv.sh init /path/to/my-project
```

或者简写（当前目录）：

```bash
./init-cmmv.sh init .
```

然后进入项目目录，启动 OpenCode。

---

## 使用示例

### 启动新项目

```
@cmmv-dev 启动新项目：开发一个基于 Node.js 的图书管理系统
```

Agent 会自动进入 Phase 0 并依次创建文档。

### 查看进度

```
@cmmv-dev 状态
```

### 阶段推进信号

| 信号 | 含义 |
|------|------|
| `Phase 0 Approved` | 概念阶段通过，进入需求分析 |
| `Phase 1 Approved` | 需求阶段通过，进入设计阶段 |
| `Phase 2 Approved` | 设计阶段通过，进入迭代开发 |
| `Review Passed: M1` | 里程碑 1 通过 |
| `Review Failed: 接口缺少异常处理` | 评审未通过，需修复后重新提交 |

### 继续中断的会话

```
@cmmv-dev 继续
```

Agent 会读取 `state.json`，获知上次进度并自动推进。

---

## 评审门控规则

1. 每个里程碑完成后，Agent **强制输出评审请求**并停止
2. 必须回复 `Review Passed: M{n}` 才能进入下一个里程碑
3. 回复 `Review Failed: [原因]` → Agent 修复代码 → 重新提交评审
4. 最多 3 次 `Review Failed` 后可强制通过，但需在报告中记录

---

## 文档模板

| 模板 | 路径 | 用途 |
|------|------|------|
| 任务书 | `docs/01-Concept/Charter.md` | 定义项目目标、范围、技术栈、预算 |
| 市场调研 | `docs/01-Concept/Market_Research.md` | 竞品分析、SWOT、用户画像 |
| SRS | `.opencode/prompts/srs-template.md` | 功能/非功能需求规格 |
| SAD | `.opencode/prompts/sad-template.md` | 系统架构设计 |
| ST | `.opencode/prompts/st-template.md` | 系统测试用例 |
| Spec | `.opencode/prompts/spec-template.md` | User Story 规格 |

---

## 许可证

MIT

---

## 相关链接

- [OpenCode](https://opencode.ai) — 开源 AI 编程 Agent 平台
- [OpenCode Agent 配置文档](https://opencode.ai/docs/agents/)
- [OpenCode 配置文档](https://opencode.ai/docs/config/)
