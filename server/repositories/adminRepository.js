const pool = require("../db/db.js");

async function findAdminByAccount(account) {
    const [rows] = await pool.execute(
        `SELECT
            id,
            account,
            password_hash AS passwordHash,
            name,
            role,
            status
        FROM admins
        WHERE account = ?`,
        [account],
    );

    return rows[0] ?? null;
}

module.exports = { findAdminByAccount };
