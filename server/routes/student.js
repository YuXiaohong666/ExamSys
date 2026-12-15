const express = require("express");
const bcrypt = require("bcryptjs");
const { findByAccount } = require("../repositories/studentRepository");
const {
    listForStudent,
    startOrGetAttempt,
    listQuestionsForExam,
    getAttemptByExamId,
} = require("../repositories/examRepository");
const { submitAttempt } = require("../repositories/answerRepository");
const { getResultForStudent } = require("../repositories/resultRepository");
const router = express.Router();

/* GET users listing. */
router.get("/", function (req, res, next) {
    res.send("respond with a resource");
});

router.post("/login", async function (req, res, next) {
    const { account, password } = req.body ?? {};

    if (
        typeof account !== "string" ||
        !account.trim() ||
        typeof password !== "string" ||
        !password
    ) {
        return res.status(400).json({ message: "请输入账号和密码" });
    }

    try {
        const user = await findByAccount(account.trim());
        const isValid =
            user && (await bcrypt.compare(password, user.password_hash));

        if (!isValid) {
            return res.status(401).json({ message: "账号或密码错误" });
        }

        return req.session.regenerate((error) => {
            if (error) return next(error);

            const student = {
                id: user.id,
                account: user.account,
                name: user.name,
            };
            req.session.student = student;

            req.session.save((error) => {
                if (error) return next(error);

                res.json(req.session.student);
            });
        });
    } catch (error) {
        next(error);
    }
});

router.post("/logout", (req, res, next) => {
    req.session.destroy((error) => {
        if (error) return next(error);

        res.clearCookie("examsys.student.sid", { path: "/api/student" });
        return res.status(204).end();
    });
});

router.get("/me", (req, res) => {
    res.set("Cache-Control", "no-store");

    const student = req.session.student;

    if (!student) {
        return res.status(400).json({ message: "请先登录" });
    }

    return res.json(student);
});

router.get("/exams", async (req, res, next) => {
    const student = req.session.student;

    if (!student) {
        return res.status(401).json({ message: "请先登录" });
    }

    try {
        const exams = await listForStudent(student.id);

        return res.json({ exams });
    } catch (error) {
        return next(error);
    }
});

router.post("/exams/:examId/start", async (req, res, next) => {
    const student = req.session.student;
    if (!student) {
        return res.status(401).json({ message: "请先登录" });
    }

    const examId = Number(req.params.examId);
    if (!Number.isSafeInteger(examId) || examId <= 0) {
        return res.status(400).json({ message: "考试ID无效" });
    }

    try {
        const attempt = await startOrGetAttempt(examId, student.id);

        if (!attempt) {
            return res.status(409).json({ message: "该考试当前无法开始" });
        }

        if (attempt.status === "submitted") {
            return res.status(409).json({ message: "你已交卷" });
        }

        if (attempt.expired) {
            return res.status(409).json({ message: "答题时间已截止" });
        }

        const questions = await listQuestionsForExam(examId);

        return res.json({
            attemptId: attempt.id,
            deadlineAt: attempt.deadlineAt,
            submitDeadlineAt: attempt.submitDeadlineAt,
            questions,
        });
    } catch (error) {
        next(error);
    }
});

// 正式提交答卷
router.post("/attempts/:attemptId/submit", async (req, res) => {
    const student = req.session.student;

    // 校验登录状态
    if (!student) {
        return res.status(401).json({
            message: "请先登录",
        });
    }

    // 获取答卷ID
    const attemptId = Number(req.params.attemptId);

    // 校验答卷ID
    if (!Number.isSafeInteger(attemptId) || attemptId <= 0) {
        return res.status(400).json({
            message: "答卷ID无效",
        });
    }

    // 获取考生答案
    const { answers } = req.body ?? {};

    try {
        // 执行交卷操作
        const result = await submitAttempt(attemptId, student.id, answers);

        return res.status(200).json(result);
    } catch (error) {
        // 处理业务异常
        if (error.expose && error.status >= 400 && error.status < 500) {
            return res.status(error.status).json({
                message: error.message,
            });
        }

        // 处理服务器内部异常
        console.error("提交答卷失败", error);

        return res.status(500).json({
            message: "服务器内部错误",
        });
    }
});

router.get("/exams/:examId/attempt", async (req, res, next) => {
    // 它的作用是告诉浏览器不要缓存这次请求的响应，确保每次恢复答卷时都向服务器查询最新状态。
    res.set("Cache-Control", "no-store");

    // 校验登录状态
    const student = req.session.student;

    if (!student) {
        return res.status(401).json({
            message: "请先登录",
        });
    }

    // 校验考试ID
    const examId = Number(req.params.examId);

    if (!Number.isSafeInteger(examId) || examId <= 0) {
        return res.status(400).json({
            message: "考试ID无效",
        });
    }

    try {
        // 查询已有考卷
        const attempt = await getAttemptByExamId(examId, student.id);

        if (!attempt) {
            return res.status(404).json({
                message: "未找到答卷，请先开始考试",
            });
        }

        // 校验是否已经收卷
        if (attempt.status === "submitted") {
            return res.status(409).json({
                message: "你已交卷",
            });
        }

        // 校验是否超过交卷宽限期
        if (attempt.submitExpired) {
            return res.status(409).json({
                message: "交卷时间已经截止",
            });
        }

        // 已停止答题，但仍允许交卷
        if (attempt.expired) {
            return res.json({
                examId,
                attemptId: attempt.id,
                deadlineAt: attempt.deadlineAt,
                submitDeadlineAt: attempt.submitDeadlineAt,
                submitOnly: true,
                questions: [],
            });
        }

        // 获取试题
        const questions = await listQuestionsForExam(examId);

        return res.json({
            examId,
            attemptId: attempt.id,
            deadlineAt: attempt.deadlineAt,
            submitDeadlineAt: attempt.submitDeadlineAt,
            submitOnly: false,
            questions,
        });
    } catch (error) {
        next(error);
    }
});

router.get("/exams/:examId/result", async (req, res) => {
    // 禁止浏览器缓存成绩
    res.set("Cache-Control", "no-store");

    const student = req.session.student;

    // 校验登录状态
    if (!student) {
        return res.status(401).json({
            message: "请先登录",
        });
    }

    // 获取考试ID
    const examId = Number(req.params.examId);

    // 校验考试ID
    if (!Number.isSafeInteger(examId) || examId <= 0) {
        return res.status(400).json({
            message: "考试ID无效",
        });
    }

    try {
        // 查询当前考生的考试成绩
        const result = await getResultForStudent(examId, student.id);

        // 校验考试归属
        if (!result) {
            return res.status(404).json({
                message: "考试不存在或无权访问",
            });
        }

        // 校验是否已经交卷
        if (result.resultStatus === "absent") {
            return res.status(409).json({
                message: "本场考试缺考，无可查询的成绩",
            });
        }

        if (result.resultStatus === "not_submitted") {
            return res.status(409).json({
                message: "尚未提交答卷，无法查询成绩",
            });
        }

        // 返回成绩查询结果
        return res.status(200).json(result);
    } catch (error) {
        console.error("查询考试成绩失败", error);

        return res.status(500).json({
            message: "服务器内部错误",
        });
    }
});

module.exports = router;
