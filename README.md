# ExamSys 在线考试系统

![Vue](https://img.shields.io/badge/Vue-3-42b883)
![Node.js](https://img.shields.io/badge/Node.js-26-339933)
![Express](https://img.shields.io/badge/Express-4-black)
![MySQL](https://img.shields.io/badge/MySQL-8-4479A1)
![Status](https://img.shields.io/badge/Status-Developing-orange)

## 项目介绍

ExamSys 是一个基于 Vue 3、Express 和 MySQL 开发的
前后端分离在线考试系统。

项目包含考生端、管理端和教师端，旨在实现考试管理、
在线答题、自动判分、人工阅卷及成绩查询等功能。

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
```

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
- [ ] 答题卡锚点跳转完善
- [ ] 答案自动保存
- [ ] 刷新恢复答卷
- [ ] 主动交卷
- [ ] 到期自动交卷
- [ ] 成绩查询

### 服务端

- [x] MySQL 数据库连接池
- [x] 考生身份认证
- [x] Session 会话管理
- [x] 考试列表查询
- [x] 开考资格校验
- [x] 答卷创建与重复开考处理
- [x] 试题查询
- [ ] 答案保存
- [ ] 答卷恢复
- [ ] 提交答卷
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
| v0.2.0 | 在线考试与答题       | 🚧 开发中 |
| v0.3.0 | 答卷保存与提交       | ⏳ 待开发 |
| v0.4.0 | 自动判分与成绩查询   | ⏳ 待开发 |
| v0.5.0 | 管理端基础功能       | ⏳ 待开发 |
| v0.6.0 | 题库、组卷与考试管理 | ⏳ 待开发 |
| v0.7.0 | 人工阅卷与成绩发布   | ⏳ 待开发 |
| v1.0.0 | 正式版本             | ⏳ 待开发 |

## 项目进度跟踪

- [开发任务 Issues](https://github.com/YuXiaohong666/ExamSys/issues)
- [版本里程碑 Milestones](https://github.com/YuXiaohong666/ExamSys/milestones)
