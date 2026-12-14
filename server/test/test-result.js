const pool = require("../db/db.js");
const { getResultForStudent } = require("../repositories/resultRepository.js");

async function testResult() {
    try {
        // 替换为你的实际考试ID及考生ID
        const examId = 1;
        const studentId = 1;

        const result = await getResultForStudent(examId, studentId);

        console.log("成绩查询结果：");
        console.log(result);
    } catch (error) {
        console.error("成绩查询失败：", error);
    } finally {
        await pool.end();
    }
}

testResult();
