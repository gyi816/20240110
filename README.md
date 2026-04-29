# MeetingFlow AI

面向小团队的会议 / 任务 AI 助手。

这个项目的目标不是只做一个“会议摘要工具”，而是把会议内容继续沉淀成团队可执行、可追踪的任务流，适合校园创业团队、学生项目组和 3-20 人的小型协作团队。

## 项目定位

MeetingFlow AI 想解决 3 个常见问题：

- 会议结束后没有统一纪要，信息散落在聊天记录和个人笔记中
- 会议里提到的任务没有结构化记录，负责人和截止时间不明确
- 会后缺少持续追踪，任务容易拖延或被遗忘

第一版只验证最小闭环：

`会议记录导入 -> AI 纪要生成 -> AI 任务抽取 -> 任务管理 -> 周报生成`

## 当前进度

已完成：

- 模块 A：用户注册 / 登录
- 模块 A：团队创建与基础 Dashboard
- 模块 B：会议记录创建与导入
- 模块 B：会议详情页与原始内容查看
- 模块 C：结构化会议纪要生成
- 模块 C：纪要人工编辑与保存
- 模块 D：AI 任务抽取
- 模块 D：任务编辑、状态流转与任务看板
- 模块 E：周报生成、人工修改与复制导出
- 本地 PostgreSQL 接入与 Prisma 建表

待完成：
- 接入真实 LLM 替换当前启发式生成逻辑

## 技术栈

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS
- Prisma
- PostgreSQL

## 当前页面

- `/`
  项目首页
- `/auth`
  注册 / 登录
- `/dashboard`
  团队空间首页
- `/meetings/new`
  新建会议
- `/meetings/[meetingId]`
  会议详情页、纪要编辑与任务抽取
- `/tasks`
  任务看板页
- `/reports`
  周报页

## 数据模型

当前 Prisma 模型包括：

- `User`
- `Team`
- `TeamMember`
- `Meeting`
- `Task`
- `WeeklyReport`

数据库 Schema 见 [schema.prisma](/Users/machao/Downloads/my_app/prisma/schema.prisma)。

## 本地运行

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

参考 [.env.example](/Users/machao/Downloads/my_app/.env.example) 创建 `.env.local`：

```env
DATABASE_URL="postgresql://postgres@localhost:5432/meetingflow_ai?schema=public"
OPENAI_API_KEY="your_api_key_here"
SESSION_SECRET="replace_with_a_long_random_secret"
```

说明：

- 当前本地开发主要依赖 `DATABASE_URL`
- `OPENAI_API_KEY` 会在后续模块 C / D 接入 AI 时使用
- `SESSION_SECRET` 建议在正式使用前替换为更长的随机字符串

### 3. 准备数据库

如果你本地已经装好了 PostgreSQL，并且数据库名为 `meetingflow_ai`，可以直接执行：

```bash
npm run prisma:generate
npx prisma db push
```

### 4. 启动项目

```bash
npm run dev
```

默认访问：

```bash
http://localhost:3000
```

如果 `3000` 被占用，Next.js 会自动切到 `3001`、`3002` 等端口。

注意：

- 端口不同不代表数据库不同
- 只要读取的是同一份 `.env.local`，连的就是同一个 `meetingflow_ai` 数据库

## 常用命令

```bash
npm run dev
npm run lint
npm run typecheck
npm run build
npm run prisma:generate
npm run prisma:validate
```

## 当前使用流程

1. 打开 `/auth`
2. 注册账号或登录已有账号
3. 首次进入后创建团队
4. 进入 `/dashboard`
5. 点击“新建会议”进入 `/meetings/new`
6. 输入会议标题、时间、参会人、会议原文
7. 保存后进入会议详情页查看原始记录
8. 点击“生成 AI 纪要”
9. 人工修改纪要后保存
10. 点击“抽取 AI 任务”
11. 人工修正负责人、截止时间、优先级与状态
12. 进入 `/tasks` 看板统一查看任务
13. 进入 `/reports` 选择时间范围并生成周报
14. 人工调整周报内容后保存或复制导出

## 第一版范围

第一版聚焦以下 5 个模块：

1. 用户登录与团队空间
2. 会议记录创建与导入
3. AI 纪要生成
4. AI 任务抽取与任务管理
5. 周报生成

完整执行文档见 [meeting-task-ai-assistant-v1.md](/Users/machao/Downloads/my_app/docs/meeting-task-ai-assistant-v1.md)。

## 适合展示的亮点

- 有明确业务闭环，不是单纯聊天框套壳
- 涵盖前端、后端、数据库建模与鉴权流程
- 后续可以自然扩展到 LLM 结构化输出
- 非常适合用于校招 / 实习作品集展示

## 当前已知限制

- 暂不支持音频上传和附件解析
- 当前纪要生成为本地启发式摘要引擎，后续可替换为真实 LLM
- 当前任务抽取同样采用本地启发式规则，后续可替换为真实 LLM
- 当前周报生成为本地规则汇总，后续可替换为真实 LLM 优化表达
- 当前第一版只支持邮箱 + 密码登录
- 当前简化为一个用户只加入一个团队
