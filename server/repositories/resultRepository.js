const pool = require("../db/db.js");

// 查询考生个人考试成绩
async function getResultForStudent(examId, studentId) {
    const [rows] = await pool.execute(
        `SELECT
            e.id AS examId,
            e.title,
            a.submitted_at AS submittedAt,
            e.results_published_at AS publishedAt,

            -- 试题总数
            COUNT(eq.question_id) AS questionCount,

            -- 缺失答案记录也视为待判分
            COUNT(eq.question_id) - COUNT(ea.score) AS pendingCount,

            -- 试卷满分
            SUM(eq.points) AS totalPoints,

            -- 成绩状态
            CASE
                WHEN a.id IS NULL AND NOW() >= e.ends_at
                    THEN 'absent'
                WHEN a.id IS NULL OR a.status <> 'submitted'
                    THEN 'not_submitted'

                WHEN COUNT(eq.question_id) = 0
                    OR COUNT(ea.score) < COUNT(eq.question_id)
                    THEN 'pending_grading'

                WHEN e.results_published_at IS NULL
                    OR e.results_published_at > NOW()
                    THEN 'pending_publish'

                ELSE 'published'
            END AS resultStatus,

            -- 最终成绩
            CASE
                WHEN a.status = 'submitted'
                    AND COUNT(eq.question_id) > 0
                    AND COUNT(ea.score) = COUNT(eq.question_id)
                    AND e.results_published_at <= NOW()
                    THEN SUM(ea.score)
                ELSE NULL
            END AS score

        FROM exam_students AS es

        JOIN exams AS e
            ON e.id = es.exam_id

        LEFT JOIN exam_attempts AS a
            ON a.exam_id = es.exam_id
            AND a.student_id = es.student_id

        LEFT JOIN exam_questions AS eq
            ON eq.exam_id = e.id

        LEFT JOIN exam_answers AS ea
            ON ea.attempt_id = a.id
            AND ea.question_id = eq.question_id

        WHERE es.exam_id = ?
            AND es.student_id = ?
            AND e.published_at <= NOW()

        GROUP BY
            e.id,
            e.title,
            e.ends_at,
            a.id,
            a.status,
            a.submitted_at,
            e.results_published_at`,
        [examId, studentId],
    );

    const row = rows[0];

    // 考试不存在或未分配给当前考生
    if (!row) return null;

    // 基础返回信息
    const result = {
        examId: row.examId,
        title: row.title,
        submittedAt: row.submittedAt,
        resultStatus: row.resultStatus,
    };

    // 只有成绩已经发布，才返回具体分数
    if (row.resultStatus === "published") {
        result.score = Number(row.score);
        result.totalPoints = Number(row.totalPoints);
        result.publishedAt = row.publishedAt;
    }

    return result;
}

module.exports = { getResultForStudent };
