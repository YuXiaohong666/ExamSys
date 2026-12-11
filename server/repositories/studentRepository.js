const pool = require("../db/db.js");

async function findByAccount(account) {
    const [rows] = await pool.execute(
        "SELECT id, account, password_hash, name FROM users WHERE account = ?",
        [account],
    );
    return rows[0] ?? null;
}

module.exports = { findByAccount };
