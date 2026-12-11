const pool = require("../db/db.js");
const bcrypt = require("bcryptjs");

async function main() {
    try {
        const account = "student001";
        const [rows] = await pool.execute(
            "SELECT id, password_hash FROM users WHERE account = ?",
            [account],
        );

        const user = rows[0];

        if (!user) {
            console.log("没有查到这个账号");
            return;
        }

        console.log(await bcrypt.compare("ExamTest-2026", user.password_hash));
        console.log(await bcrypt.compare("wrong-password", user.password_hash));
    } catch (error) {
        console.error(error.code, error.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}

main();
