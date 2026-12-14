const pool = require("../db/db.js");
const createError = require("http-errors");
const { gradeAnswer } = require("../services/gradingService.js");

async function findAttemptForUpdate(connection, attemptId, studentId) {
    const [rows] = await connection.execute(
        `SELECT
            id,
            exam_id AS examId,
            student_id AS studentId,
            status,
            deadline_at AS deadlineAt,
            NOW() >= deadline_at AS expired,
            DATE_ADD(deadline_at, INTERVAL ? MINUTE) AS submitDeadlineAt,
            NOW() >= DATE_ADD(deadline_at, INTERVAL ? MINUTE) AS submitExpired
        FROM exam_attempts
        WHERE id = ?
          AND student_id = ?
        FOR UPDATE`,
        [graceMinutes, graceMinutes, attemptId, studentId],
    );

    return rows[0] ?? null;
}

async function submitAttempt(attemptId, student_id, answers) {
    const connection = await pool.getConnection();

    try {
        // 开启事务
        await connection.beginTransaction();

        // 查询并锁定试卷
        const attempt = await findAttemptForUpdate(
            connection,
            attemptId,
            student_id,
        );

        // 校验答卷归属
        if (!attempt) {
            throw createError(404, "答卷不存在或无权访问");
        }

        // 校验交卷状态
        if (attempt.status === "submitted") {
            await connection.commit();

            return {
                attemptId,
                status: "submitted",
                message: "试卷已提交",
            };
        }

        // 校验截止时间
        if (attempt.submitExpired) {
            throw createError(409, "考试时间已经截止");
        }

        // 校验题目归属和答案格式
        if (!answers || typeof answers !== "object" || Array.isArray(answers)) {
            throw createError(400, "答案格式错误");
        }

        const questions = await getExamQuestions(connection, attempt.examId);

        // 校验收到的答卷是否完整
        if (Object.keys(answers).length !== questions.length) {
            throw createError(400, "提交的题目数据不完整");
        }

        const answerList = [];

        for (const [questionId, answer] of Object.entries(answers)) {
            const question = questions.find(
                (item) => String(item.id) === questionId,
            );

            if (!question) {
                throw createError(400, `题目 ${questionId} 不属于本场考试`);
            }

            // 校验考生答案格式
            if (!validateAnswer(question, answer)) {
                throw createError(400, `题目 ${questionId} 的答案格式错误`);
            }

            // 自动判分
            const score = gradeAnswer(question, answer);

            // 将答案和得分存入数组
            answerList.push([
                attemptId,
                question.id,
                answer === null ? null : JSON.stringify(answer),
                score,
            ]);
        }

        if (answerList.length === 0) {
            throw createError(400, "没有需要保存的答案");
        }
        // 构建批量插入占位符
        const placeholders = answerList.map(() => "(?,?,?,?)").join(", ");

        // 批量保存考生答案及得分
        const sql = `
            INSERT INTO exam_answers (attempt_id, question_id, answer, score)
            VALUES ${placeholders} AS new_answers
            ON DUPLICATE KEY UPDATE
                answer = new_answers.answer,
                score = new_answers.score`;

        // 执行批量插入
        await connection.execute(sql, answerList.flat());

        // 更新答卷状态
        const affectedRows = await markAttemptSubmitted(connection, attemptId);

        // 判断是否成功更新
        if (affectedRows !== 1) {
            throw createError(409, "交卷失败，考试已截止或已交卷");
        }

        // 提交事务
        await connection.commit();

        return {
            attemptId,
            status: "submitted",
            message: "交卷成功",
        };
    } catch (error) {
        // 回滚事务
        await connection.rollback();
        throw error;
    } finally {
        // 归还数据库连接
        connection.release();
    }
}

// 查询考试题目及判分所需数据
async function getExamQuestions(connection, examId) {
    const [rows] = await connection.execute(
        `SELECT
            q.id,
            q.type,
            q.options,
            q.correct_answer AS correctAnswer,
            eq.points
        FROM exam_questions AS eq
        JOIN questions AS q ON eq.question_id = q.id
        WHERE eq.exam_id = ?`,
        [examId],
    );

    return rows;
}

// 校验考生答案格式
function validateAnswer(question, answer) {
    // 允许考生清空答案
    if (answer === null) {
        return true;
    }

    const optionIds = (question.options ?? []).map((option) => option.id);

    switch (question.type) {
        case "single_choice":
            return typeof answer === "string" && optionIds.includes(answer);
        case "multiple_choice":
            return (
                Array.isArray(answer) &&
                new Set(answer).size === answer.length &&
                answer.every((item) => optionIds.includes(item))
            );
        case "true_false":
            return typeof answer === "boolean";
        case "open_ended":
            return typeof answer === "string";

        default:
            return false;
    }
}

// 更新交卷状态
async function markAttemptSubmitted(connection, attemptId) {
    const [result] = await connection.execute(
        `UPDATE exam_attempts
         SET
            status = 'submitted',
            submitted_at = NOW()
         WHERE id = ?
            AND status = 'in_progress'
            AND NOW() < DATE_ADD(deadline_at, INTERVAL ? MINUTE)`,
        [attemptId, graceMinutes],
    );

    return result.affectedRows;
}

const graceMinutes = Number(process.env.EXAM_SUBMIT_GRACE_MINUTES ?? 10);
module.exports = { submitAttempt };
