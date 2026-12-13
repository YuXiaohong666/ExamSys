const pool = require("../db/db.js");

async function listForStudent(studentId) {
    const [rows] = await pool.execute(
        `SELECT
            e.id,
            e.title,
            e.starts_at AS startsAt,
            e.ends_at AS endsAt,
            e.duration_minutes AS durationMinutes,
            CASE
                WHEN NOW() >= e.ends_at THEN 'expired'
                WHEN NOW() < e.starts_at THEN 'upcoming'
            ELSE 'open'
    END AS status
    FROM exam_students AS es
    JOIN exams AS e ON es.exam_id = e.id
    WHERE es.student_id = ?
        AND e.published_at <= NOW()
    ORDER BY e.starts_at DESC, e.id DESC;`,
        [studentId],
    );

    return rows;
}

async function startOrGetAttempt(examId, studentId) {
    await pool.execute(
        `INSERT INTO exam_attempts (exam_id, student_id, started_at, deadline_at)
         SELECT e.id, es.student_id, NOW(),
                LEAST(DATE_ADD(NOW(), INTERVAL e.duration_minutes MINUTE), e.ends_at)
         FROM exams AS e
         JOIN exam_students AS es ON es.exam_id = e.id
         WHERE e.id = ?
           AND es.student_id = ?
           AND e.published_at <= NOW()
           AND NOW() >= e.starts_at
           AND NOW() < e.ends_at
         ON DUPLICATE KEY UPDATE deadline_at = exam_attempts.deadline_at
        `,
        [examId, studentId],
    );

    const [rows] = await pool.execute(
        `SELECT a.id, a.deadline_at AS deadlineAt, a.status,
                NOW() >= a.deadline_at AS expired
         FROM exam_attempts AS a
         JOIN exams AS e ON e.id = a.exam_id
         WHERE a.exam_id = ?
           AND a.student_id = ?
           AND e.published_at <= NOW()`,
        [examId, studentId],
    );

    return rows[0] ?? null;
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

module.exports = { listForStudent, startOrGetAttempt, listQuestionsForExam };
