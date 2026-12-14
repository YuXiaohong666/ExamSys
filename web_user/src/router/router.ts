import { currentExamQuestions } from '@/stores/currentExam';
import { getUserInfo } from '@/stores/userInfo';
import ExamListView from '@/views/ExamList.vue';
import ExamTaking from '@/views/ExamTaking.vue';
import Registry from '@/views/registry.vue';
import { ElMessage } from 'element-plus';
import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import LoginView from '../views/Login.vue';

const routes: RouteRecordRaw[] = [
    { path: '/', redirect: '/login' },
    { path: '/login', component: LoginView },
    { path: '/exams', name: 'ExamList', component: ExamListView },
    {
        path: '/registry',
        component: Registry,
    },
    {
        path: '/exams/:examId/taking',
        name: 'ExamTaking',
        component: ExamTaking,
        beforeEnter: async (to) => {
            const examId = Number(to.params.examId);

            // 校验考试ID
            if (!Number.isSafeInteger(examId) || examId <= 0) {
                return { name: 'ExamList' };
            }

            // 使用刚刚开始考试时获取的试题
            if (currentExamQuestions.value?.examId === examId) {
                return true;
            }

            try {
                // 刷新页面后重新获取试题
                const response = await fetch(`/api/student/exams/${examId}/attempt`);

                const data = await response.json();

                if (!response.ok) {
                    ElMessage.error(data.message || '获取试题失败');

                    return {
                        name: 'ExamList',
                        replace: true,
                    };
                }

                // 恢复考试数据
                currentExamQuestions.value = {
                    examId,
                    attemptId: data.attemptId,
                    deadlineAt: data.deadlineAt,
                    submitDeadlineAt: data.submitDeadlineAt,
                    submitOnly: data.submitOnly,
                    questions: data.questions,
                };

                return true;
            } catch (error) {
                console.error('恢复试题失败', error);
                ElMessage.error('网络异常，恢复试题失败');

                return {
                    name: 'ExamList',
                    replace: true,
                };
            }
        },
    },
    {
        path: '/exams/:examId/result',
        name: 'ExamResult',
        component: () => import('@/views/ExamResult.vue'),
    },
];

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes,
});

router.beforeEach(async (to) => {
    let isLoggedIn = false;

    try {
        const response = await fetch('/api/student/me');
        isLoggedIn = response.ok;
        if (isLoggedIn && (to.name === 'ExamTaking' || to.name === 'ExamResult')) {
            const { name, account } = await response.json();

            getUserInfo.value = {
                name,
                account,
            };
        }
    } catch (error) {
        console.error('检查登录状态失败', error);
    }

    if (to.path === '/login') {
        if (isLoggedIn) {
            return { name: 'ExamList', replace: true };
        }
        return true;
    }

    if (!isLoggedIn) {
        return { path: '/login', replace: true };
    }

    return true;
});

export default router;
