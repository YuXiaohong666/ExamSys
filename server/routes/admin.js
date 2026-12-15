const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const { findAdminByAccount } = require("../repositories/adminRepository.js");

router.post("/login", async (req, res, next) => {
    const { account, password } = req.body ?? {};

    if (
        typeof account !== "string" ||
        !account.trim() ||
        typeof password !== "string" ||
        !password.trim()
    ) {
        return res.status(400).json({
            message: "请输入账号和密码",
        });
    }

    try {
        const user = await findAdminByAccount(account.trim());

        const flag =
            user && (await bcrypt.compare(password, user.passwordHash));

        if (flag && user.status === 1) {
            return req.session.regenerate((error) => {
                if (error) return next(error);

                const admin = {
                    id: user.id,
                    account: user.account,
                    name: user.name,
                };

                req.session.admin = admin;

                req.session.save((error) => {
                    if (error) return next(error);

                    res.json(req.session.admin);
                });
            });
        } else {
            res.status(401).json({
                message: "账号或密码错误",
            });
        }
    } catch (error) {
        next(error);
    }
});

router.post("/logout", (req, res, next) => {
    req.session.destroy((error) => {
        if (error) return next(error);

        res.clearCookie("examsys.admin.sid", {
            path: "/api/admin",
        });

        return res.status(204).end();
    });
});

router.get("/me", (req, res, next) => {
    res.set("Cache-Control", "no-store");

    const admin = req.session.admin;
    if (!admin) {
        return res.status(401).json({
            message: "请先登录",
        });
    }
    return res.json(admin);
});

module.exports = router;
