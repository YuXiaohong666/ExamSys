var express = require("express");
const bcrypt = require("bcryptjs");
const { findByAccount } = require("../repositories/studentRepository");
var router = express.Router();

/* GET users listing. */
router.get("/", function (req, res, next) {
    res.send("respond with a resource");
});

router.post("/login", async function (req, res, next) {
    const { account, password } = req.body ?? {};

    if (
        typeof account !== "string" ||
        !account.trim() ||
        typeof password !== "string" ||
        !password
    ) {
        return res.status(400).json({ message: "请输入账号和密码" });
    }

    try {
        const user = await findByAccount(account.trim());
        const isValid =
            user && (await bcrypt.compare(password, user.password_hash));

        if (!isValid) {
            return res.status(401).json({ message: "账号或密码错误" });
        }

        return req.session.regenerate((error) => {
            if (error) return next(error);

            const student = {
                id: user.id,
                account: user.account,
                name: user.name,
            };
            req.session.student = student;

            req.session.save((error) => {
                if (error) return next(error);

                res.json(req.session.student);
            });
        });
    } catch (error) {
        next(error);
    }
});

router.post("/logout", (req, res, next) => {
    req.session.destroy((error) => {
        if (error) return next(error);

        res.clearCookie("exemsys.sid", { path: "/" });
        return res.status(204).end();
    });
});

router.get("/me", (req, res) => {
    res.set("Cache-Control", "no-store");

    const student = req.session.student;

    if (!student) {
        return res.status(400).json({ message: "请先登录" });
    }

    return res.json(student);
});

module.exports = router;
