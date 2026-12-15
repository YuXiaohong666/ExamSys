import { adminInfo } from "@/store/adminInfo";
import Home from "@/views/Home.vue";
import Login from "@/views/Login.vue";
import { createRouter, createWebHistory } from "vue-router";

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        {
            path: "/",
            name: "home",
            component: Home,
            redirect: "/dashboard",
            children: [
                {
                    path: "dashboard",
                    name: "dashboard",
                    component: () => import("@/views/Dashboard.vue"),
                },
                {
                    path: "students",
                    name: "students",
                    component: () => import("@/views/student/StudentList.vue"),
                },
                {
                    path: "questions",
                    name: "questions",
                    component: () =>
                        import("@/views/question/QuestionList.vue"),
                },
                {
                    path: "questions/categories",
                    name: "question-categories",
                    component: () =>
                        import("@/views/question/QuestionCategory.vue"),
                },
                {
                    path: "papers",
                    name: "papers",
                    component: () => import("@/views/paper/PaperList.vue"),
                },
                {
                    path: "exams",
                    name: "exams",
                    component: () => import("@/views/exam/ExamList.vue"),
                },
                {
                    path: "exams/monitor",
                    name: "exams-monitor",
                    component: () => import("@/views/exam/ExamMonitor.vue"),
                },
                {
                    path: "grading",
                    name: "grading",
                    component: () => import("@/views/grading/GradingList.vue"),
                },
                {
                    path: "results",
                    name: "results",
                    component: import("@/views/result/ResultList.vue"),
                },
                {
                    path: "system/admins",
                    name: "system-admins",
                    component: () => import("@/views/system/AdminList.vue"),
                },
                {
                    path: "system/logs",
                    name: "system-logs",
                    component: () => import("@/views/system/OperationLog.vue"),
                },
                {
                    path: "system/settings",
                    name: "system-settings",
                    component: () => import("@/views/system/Settings.vue"),
                },
            ],
        },
        {
            path: "/login",
            name: "login",
            component: Login,
        },
    ],
});

// 全局路由守卫
router.beforeEach(async (to) => {
    try {
        const response = await fetch("/api/admin/me");

        if (response.ok) {
            adminInfo.value = await response.json();
        } else {
            adminInfo.value = null;
        }
    } catch (error) {
        console.error(error);
        adminInfo.value = null;
    }

    // 已登录的情况下访问登录页面，跳转到主页
    if (to.path === "/login") {
        if (adminInfo.value) {
            return { path: "/", replace: true };
        }

        return true;
    }

    // 未登录情况下强制跳转登录界面
    if (!adminInfo.value) {
        return { path: "/login", replace: true };
    }
});

export default router;
