const pool = require("../db/db.js");
const createError = require("http-errors");

async function findAttemptForUpdate(connection, attemptId, studentId) {
    const [rows] = await connection.execute(
        `SELECT
            id,
            exam_id AS examId,
            student_id AS studentId,
            status,
            deadline_at AS deadlineAt,
            NOW() >= deadline_at AS expired
        FROM exam_attempts
        WHERE id = ?
          AND student_id = ?
        FOR UPDATE`,
        [attemptId, studentId],
    );

    return rows[0] ?? null;
}

async function saveAnswers(attemptId, student_id, answers) {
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

        // 校验交卷转态
        if (attempt.status === "submitted") {
            throw createError(409, "试卷已经提交");
        }

        // 校验截止时间
        if (attempt.expired) {
            throw createError(409, "考试时间已经截止");
        }

        // 校验题目归属和答案格式
        if (!answers || typeof answers !== "object" || Array.isArray(answers)) {
            throw createError(400, "答案格式错误");
        }

        const questions = await getExamQuestions(connection, attempt.examId);

        const answerList = [];

        for (const [questionId, answer] of Object.entries(answers)) {
            const question = questions.find(
                (item) => String(item.id) === questionId,
            );

            if (!question) {
                throw createError(400, `题目 ${questionId} 不属于本场考试`);
            }

            if (!validateAnswer(question, answer)) {
                throw createError(400, `题目 ${questionId} 的答案格式错误`);
            }

            answerList.push([
                attemptId,
                question.id,
                answer === null ? null : JSON.stringify(answer),
            ]);
        }

        if (answerList.length === 0) {
            throw createError(400, "没有需要保存的答案");
        }
        // TODO 批量保存考生答案
        const placeholders = answerList.map(() => "(?,?,?)").join(", ");

        const sql = `INSERT INTO exam_answers (
            attempt_id,
            question_id,
            answer
        )
            VALUES ${placeholders}
            AS new_answers
            ON DUPLICATE KEY UPDATE
                answer = new_answers.answer`;

        await connection.execute(sql, answerList.flat());
        // 提交事务
        await connection.commit();
        return {
            saveCount: answerList.length,
            message: "答案保存成功",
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

// 校验考生提交的题目确实属于该场考试
async function getExamQuestions(connection, examId) {
    const [rows] = await connection.execute(
        `SELECT
            q.id,
            q.type,
            q.options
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

module.exports = { saveAnswers };
