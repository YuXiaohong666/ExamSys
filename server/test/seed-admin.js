const bcrypt = require("bcryptjs");

const pool = require("../db/db.js");

async function main() {
    try {
        // 管理员基本信息

        const account = "admin001";
        const password = process.env.ADMIN_INITIAL_PASSWORD;
        const name = "超级管理员";
        const role = "super_admin";

        if (!password) {
            throw new Error("请设置管理员初始密码");
        }

        // 生成密码哈希
        const passwordHash = await bcrypt.hash(password, 10);

        // 插入管理员信息
        const [result] = await pool.execute(
            `INSERT INTO admins
                (account, password_hash, name, role)
            VALUES (?,?,?,?)`,
            [account, passwordHash, name, role],
        );

        console.log("超级管理员创建成功");
        console.log("管理员ID:", result.insertId);
        console.log("管理员账号:", account);
    } catch (error) {
        console.error(error.code, error.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}

main();
