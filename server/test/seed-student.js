const bcrypt = require("bcryptjs");
const pool = require("../db/db.js");

async function main() {
    try {
        const account = "student001";
        const password = "ExamTest-2026";
        const passwordHash = await bcrypt.hash(password, 10);

        await pool.execute(
            "INSERT INTO users (account, password_hash) VALUES (?, ?)",
            [account, passwordHash],
        );

        console.log("测试考生已创建");
    } catch (error) {
        console.error(error.code, error.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}

main();
