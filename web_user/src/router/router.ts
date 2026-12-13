import ExamListView from '@/views/ExamList.vue';
import ExamTaking from '@/views/ExamTaking.vue';
import Registry from '@/views/registry.vue';
import { createRouter, createWebHistory } from 'vue-router';
import LoginView from '../views/Login.vue';

const routes = [
    { path: '/', redirect: '/login' },
    { path: '/login', component: LoginView },
    { path: '/exams', name: 'ExamList', component: ExamListView },
    {
        path: '/registry',
        component: Registry,
    },
    { path: '/exams/:examId/taking', name: 'ExamTaking', component: ExamTaking },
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
