var express = require("express");
const bcrypt = require("bcryptjs");
const { findByAccount } = require("../repositories/studentRepository");
const {
    listForStudent,
    startOrGetAttempt,
    listQuestionsForExam,
} = require("../repositories/examRepository");
const { setTimeout: delay } = require("node:timers/promises");
const { saveAnswers } = require("../repositories/answerRepository");
var router = express.Router();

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

        res.clearCookie("exemsys.sid", { path: "/" });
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

        await delay(2000);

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
            questions,
        });
    } catch (error) {
        next(error);
    }
});

router.patch("/attempts/:attemptId/answers", async (req, res, next) => {
    const student = req.session.student;

    // 校验登录状态
    if (!student) {
        return res.status(401).json({
            message: "请先登录",
        });
    }

    // 获取答卷ID
    const attemptId = Number(req.params.attemptId);

    if (!Number.isSafeInteger(attemptId) || attemptId < 0) {
        return res.status(400).json({
            message: "答卷ID无效",
        });
    }

    // 获取考生答案
    const { answers } = req.body ?? {};

    try {
        const result = await saveAnswers(attemptId, student.id, answers);

        return res.status(200).json(result);
    } catch (error) {
        if (error.expose && error.status >= 400 && error.status < 500) {
            return res.status(error.status).json({
                message: error.message,
            });
        }

        console.error("保存答案失败", error);

        return res.status(500).json({
            message: "服务器内部错误",
        });
    }
});

module.exports = router;
