const pool = require("../db/db.js");
const graceMinutes = Number(process.env.EXAM_SUBMIT_GRACE_MINUTES ?? 10);

// 查询当前考生的考试列表
async function listForStudent(studentId) {
    const [rows] = await pool.execute(
        `SELECT
            e.id,
            e.title,
            e.starts_at AS startsAt,
            e.ends_at AS endsAt,
            e.duration_minutes AS durationMinutes,
            a.id AS attemptId,
            a.deadline_at AS deadlineAt,
            a.submitted_at AS submittedAt,

            -- 考试状态
            CASE
                WHEN a.status = 'submitted'
                    THEN 'submitted'

                WHEN a.id IS NOT NULL
                    AND NOW() >= DATE_ADD(
                        a.deadline_at,
                        INTERVAL ? MINUTE
                    )
                    THEN 'unsubmitted'

                WHEN a.id IS NOT NULL
                    AND NOW() >= a.deadline_at
                    THEN 'pending_submit'

                WHEN a.id IS NOT NULL
                    THEN 'in_progress'

                WHEN NOW() < e.starts_at
                    THEN 'upcoming'

                WHEN NOW() >= e.ends_at
                    THEN 'absent'

                ELSE 'open'
            END AS status,

            -- 成绩状态
            CASE
                WHEN a.id IS NULL OR a.status <> 'submitted'
                    THEN NULL

                WHEN COUNT(eq.question_id) = 0
                    OR COUNT(ea.score) < COUNT(eq.question_id)
                    THEN 'pending_grading'

                WHEN e.results_published_at IS NULL
                    OR e.results_published_at > NOW()
                    THEN 'pending_publish'

                ELSE 'published'
            END AS resultStatus

        FROM exam_students AS es

        JOIN exams AS e
            ON es.exam_id = e.id

        LEFT JOIN exam_attempts AS a
            ON a.exam_id = e.id
            AND a.student_id = es.student_id

        LEFT JOIN exam_questions AS eq
            ON eq.exam_id = e.id

        LEFT JOIN exam_answers AS ea
            ON ea.attempt_id = a.id
            AND ea.question_id = eq.question_id

        WHERE es.student_id = ?
            AND e.published_at <= NOW()

        GROUP BY
            e.id,
            e.title,
            e.starts_at,
            e.ends_at,
            e.duration_minutes,
            e.results_published_at,
            a.id,
            a.deadline_at,
            a.submitted_at,
            a.status

        ORDER BY e.starts_at DESC, e.id DESC`,
        [graceMinutes, studentId],
    );

    return rows;
}

async function startOrGetAttempt(examId, studentId) {
    await pool.execute(
        `INSERT INTO exam_attempts
            (exam_id, student_id, started_at, deadline_at)
         SELECT
            e.id,
            es.student_id,
            NOW(),
            LEAST(
                DATE_ADD(NOW(), INTERVAL e.duration_minutes MINUTE),
                e.ends_at
            )
         FROM exams AS e
         JOIN exam_students AS es ON es.exam_id = e.id
         WHERE e.id = ?
            AND es.student_id = ?
            AND e.published_at <= NOW()
            AND NOW() >= e.starts_at
            AND NOW() < e.ends_at
         ON DUPLICATE KEY UPDATE
            deadline_at = exam_attempts.deadline_at`,
        [examId, studentId],
    );

    return getAttemptByExamId(examId, studentId);
}

async function listQuestionsForExam(examId) {
    const [rows] = await pool.execute(
        `SELECT
            q.id,
            q.type,
            q.stem,
            q.options,
            eq.question_order AS questionOrder,
            eq.points
        FROM exam_questions AS eq
        JOIN questions AS q ON q.id = eq.question_id
        WHERE eq.exam_id = ?
        ORDER BY eq.question_order;`,
        [examId],
    );

    return rows;
}

// 查询考生已有的答卷
async function getAttemptByExamId(examId, studentId) {
    const [rows] = await pool.execute(
        `SELECT
            a.id,
            a.deadline_at AS deadlineAt,
            a.status,
            NOW() >= a.deadline_at AS expired,
            DATE_ADD(a.deadline_at, INTERVAL ? MINUTE) AS submitDeadlineAt,
            NOW() >= DATE_ADD(a.deadline_at, INTERVAL ? MINUTE) AS submitExpired
        FROM exam_attempts AS a
        JOIN exams AS e ON e.id = a.exam_id
        JOIN exam_students AS es
            ON es.exam_id = a.exam_id
            AND es.student_id = a.student_id
        WHERE a.exam_id = ?
            AND a.student_id = ?
            AND e.published_at <= NOW()`,
        [graceMinutes, graceMinutes, examId, studentId],
    );

    return rows[0] ?? null;
}

module.exports = {
    listForStudent,
    startOrGetAttempt,
    listQuestionsForExam,
    getAttemptByExamId,
};
