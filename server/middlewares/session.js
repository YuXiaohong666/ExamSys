const session = require("express-session");

function createSession(name, path) {
    return session({
        name,
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        cookie: {
            path,
            httpOnly: true,
            sameSite: "lax",
            secure: false,
            maxAge: 2 * 60 * 60 * 1000,
        },
    });
}

const studentSession = createSession("examsys.student.sid", "/api/student");
const adminSession = createSession("examsys.admin.sid", "/api/admin");

module.exports = {
    studentSession,
    adminSession,
};
