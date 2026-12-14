# ExamSys 在线考试系统

![Vue](https://img.shields.io/badge/Vue-3-42b883)
![Node.js](https://img.shields.io/badge/Node.js-26-339933)
![Express](https://img.shields.io/badge/Express-4-black)
![MySQL](https://img.shields.io/badge/MySQL-8-4479A1)
![Status](https://img.shields.io/badge/Status-Developing-orange)

## 项目介绍

ExamSys 是一个基于 Vue 3、Express 和 MySQL 的前后端分离在线考试系统，包含服务端、考生端和管理端。

**v0.3.0 已实现考生从登录到交卷的流程。** 考生可以查看已分配的考试、继续作答、恢复本地草稿并提交答卷。管理端目前是开发骨架，自动判分、人工阅卷和成绩查询仍待开发。

## 答卷保存与交卷

- **开考**：每位考生每场考试只有一份答卷。答题截止时间取「开考时间 + 答题时长」和「考试结束时间」中的较早者。再次进入不会重新计时。
- **保存**：答案变化时按答卷 ID 写入浏览器的 `localStorage`。在同一浏览器刷新或重新进入，可恢复本地草稿。清除站点数据或更换设备后无法从服务器找回答题中的草稿。
- **交卷**：主动交卷前显示未答题号。页面保持打开时，倒计时归零会锁定答题区并自动提交一次。服务端在同一事务内保存全部答案并更新交卷状态，重复提交不会覆盖原答案。前端确认成功后清除对应草稿。
- **宽限期**：默认 10 分钟。提交失败后可手动重试，宽限期内重新进入时会尝试提交已有草稿。关闭浏览器后，服务器无法代交本地草稿。

例如，答题截止时间为 15:00，宽限期为 10 分钟。

| 时间 | 已开考且尚未交卷的考生 |
| --- | --- |
| 15:00 前 | 可以作答或主动交卷 |
| 15:00 至 15:10 前 | 页面停止答题，允许重新交卷 |
| 15:10 起 | 拒绝新提交，列表显示「未交卷」 |

已提交的答卷始终显示「已交卷」。考试结束时从未开考的考生显示「缺考」。服务端按数据库时间校验交卷期限。由于草稿只保存在本地，服务端无法核实宽限期内答案是否被修改。

## 技术栈

| 分类       | 技术               |
| ---------- | ------------------ |
| 前端框架   | Vue 3 + TypeScript |
| UI 组件库  | Element Plus       |
| 构建工具   | Vite               |
| 路由管理   | Vue Router         |
| 后端框架   | Node.js + Express  |
| 数据库     | MySQL              |
| 数据库驱动 | mysql2             |
| 身份认证   | Express Session    |
| 密码哈希   | bcryptjs           |

## 项目结构

```text
ExamSys/
├── server/       服务端
├── web_user/     考生端
└── web_admin/    管理端
```

## 本地运行

### 1. 准备环境

- Node.js 22.18+（22.x）或 24.12+
- npm
- MySQL 8

克隆仓库后，进入 `ExamSys` 根目录。服务端、考生端和管理端分别安装依赖、独立启动。

### 2. 初始化数据库

在 MySQL 中创建 `examsys` 数据库。当前数据库表需手动初始化，按依赖顺序创建：

1. `users`、`exams`、`questions`
2. `exam_students`、`exam_attempts`、`exam_questions`
3. 执行 [001_create_exam_answers.sql](server/db/migrations/001_create_exam_answers.sql) 创建 `exam_answers` 表。该脚本依赖前两步的表，不能单独初始化整个数据库。

如果只想测试登录，先准备 `users` 表和测试账号即可。如果要体验考试流程，还需要录入一场**已发布且正在开放时段内的考试**，将它分配给测试考生，并关联至少一道题。

### 3. 配置并启动服务端

在 `server` 目录下安装依赖：

```bash
cd server
npm ci
```

在 `server` 下新建 `.env`：

```dotenv
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=你的本地MySQL用户名
DB_PASSWORD=你的本地MySQL密码
DB_NAME=examsys
SESSION_SECRET=替换为随机字符串
EXAM_SUBMIT_GRACE_MINUTES=10
```

`EXAM_SUBMIT_GRACE_MINUTES` 为交卷宽限分钟数，默认值为 `10`，修改后重启服务端。

可以用下面的命令生成会话密钥。`.env` 只保存在本地。

```bash
node -p "require('node:crypto').randomBytes(32).toString('hex')"
```

如果数据库中还没有测试考生，可以运行一次种子脚本。账号和测试密码见 [`server/test/seed-student.js`](server/test/seed-student.js)。

```bash
node --env-file=.env test/seed-student.js
```

启动服务端：

```bash
npm start
```

服务端默认监听 `http://127.0.0.1:3000`。考生端的 Vite 代理也指向这个端口，修改端口时需同步调整 `web_user/vite.config.ts`。

### 4. 启动考生端

另开一个终端，从项目根目录运行：

```bash
cd web_user
npm ci
npm run dev
```

打开终端打印的 `Local` 地址。使用测试账号登录后，可以查看已分配的考试，并在开放时段内开考。

### 5. 启动管理端（可选）

另开一个终端，从项目根目录运行：

```bash
cd web_admin
npm ci
npm run dev
```

管理端目前是开发骨架。体验考生登录、考试列表和开考流程时，只需启动服务端和考生端。

## 开发进度

### 考生端

- [x] 考生登录与注销
- [x] 路由权限控制
- [x] 考试列表
- [x] 考试时间校验
- [x] 开始考试
- [x] 单选题
- [x] 多选题
- [x] 判断题
- [x] 开放题
- [x] 考试倒计时
- [x] 考生信息水印
- [x] 答题卡与未答题统计
- [x] 点击答题卡题号定位试题，动态显示答题进度
- [x] 答案变更时自动保存到本地 `localStorage`
- [x] 刷新或重新进入考试时，恢复原试题、截止时间和本地答案
- [x] 主动交卷时提交全部答案，确认成功后清除本地草稿
- [x] 倒计时归零时自动提交一次，失败后可在宽限期内手动重交
- [x] 考试列表展示已交卷、到期未交卷等状态
- [ ] 成绩查询

### 服务端

- [x] MySQL 数据库连接池
- [x] 考生身份认证
- [x] Session 会话管理
- [x] 考试列表查询
- [x] 开考资格校验
- [x] 答卷创建与重复开考处理
- [x] 试题查询
- [x] 创建答案表 `exam_answers`
- [x] 查询原答卷状态、试题及截止时间
- [x] 正式交卷时一次性写入全部答案，防止重复提交
- [x] 宽限期结束后拒绝新提交，区分未交卷与缺考
- [ ] 客观题自动判分
- [ ] 开放题人工阅卷接口
- [ ] 成绩统计与发布
- [ ] 管理端权限控制

### 管理端

- [ ] 管理员登录
- [ ] 考生管理
- [ ] 题库管理
- [ ] 试卷管理
- [ ] 考试发布
- [ ] 考生分配
- [ ] 考试进度管理
- [ ] 人工阅卷
- [ ] 成绩管理

## 版本规划

| 版本   | 开发目标             | 状态      |
| ------ | -------------------- | --------- |
| v0.1.0 | 基础架构与身份认证   | ✅ 已完成 |
| v0.2.0 | 在线考试与答题       | ✅ 已完成 |
| v0.3.0 | 本地草稿与正式交卷   | ✅ 已完成 |
| v0.4.0 | 自动判分与成绩查询   | ⏳ 待开发 |
| v0.5.0 | 管理端基础功能       | ⏳ 待开发 |
| v0.6.0 | 题库、组卷与考试管理 | ⏳ 待开发 |
| v0.7.0 | 人工阅卷与成绩发布   | ⏳ 待开发 |
| v1.0.0 | 正式版本             | ⏳ 待开发 |

## 项目进度跟踪

v0.3.0 按调整后的交卷规则记录进度。[#3](https://github.com/YuXiaohong666/ExamSys/issues/3) 中的定时上传改为本地保存，[#7](https://github.com/YuXiaohong666/ExamSys/issues/7) 中的服务端定时收卷改为考生端到点提交。

- [开发任务 Issues](https://github.com/YuXiaohong666/ExamSys/issues)
- [版本里程碑 Milestones](https://github.com/YuXiaohong666/ExamSys/milestones)
