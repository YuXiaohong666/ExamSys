<template>
    <div class="page">
        <el-page-header class="page-header">
            <template #content>
                <div class="flex items-center">
                    <span class="text-large font-600 mr-3"> {{ studentName }} 您好！</span>
                </div>
            </template>
            <template #extra>
                <div class="flex items-center">
                    <el-button @click="logout">注销</el-button>
                </div>
            </template>
        </el-page-header>
        <el-divider />
        <div class="content" v-loading="loading">
            <h1>当前考试</h1>
            <p v-if="loading">正在加载考试</p>

            <div v-else-if="errorMessage">
                <p>{{ errorMessage }}</p>
                <el-button @click="loadExams">重试</el-button>
            </div>

            <p v-else-if="exams.length === 0">未查询到考试信息</p>

            <ul v-else>
                <li v-for="exam in exams" :key="exam.id">
                    {{ exam.title }} - 答题时长 {{ exam.durationMinutes }} 分钟 考试开放日期：
                    {{ exam.startsAt }} - {{ exam.endsAt }}
                    <el-button v-if="exam.status === 'expired'" disabled>考试已结束</el-button>
                    <el-button v-else-if="exam.status === 'upcoming'" disabled
                        >考试未开始</el-button
                    >
                    <el-button
                        v-else-if="exam.status === 'open'"
                        type="primary"
                        @click="beginExam(exam.id)"
                        >开始考试</el-button
                    >
                </li>
            </ul>
        </div>
    </div>
</template>

<script setup lang="ts">
import { currentExamQuestions } from '@/stores/currentExam';
import { getUserInfo } from '@/stores/userInfo';
import { ElMessage } from 'element-plus';
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();
const studentName = ref('');

type Exam = {
    id: number;
    title: string;
    startsAt: string;
    endsAt: string;
    durationMinutes: number;
    status: 'expired' | 'upcoming' | 'open';
};

type examData = {
    examId: any;
    attemptedId: any;
    deadlineAt: any;
    questions: any;
};

const exams = ref<Exam[]>([]);
const loading = ref(true);
const errorMessage = ref('');

async function loadExams() {
    loading.value = true;
    errorMessage.value = '';

    try {
        const response = await fetch('/api/student/exams');
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const data: { exams: Exam[] } = await response.json();
        exams.value = data.exams;
    } catch (error) {
        errorMessage.value = '考试列表加载失败，请重试';
    } finally {
        loading.value = false;
    }
}

onMounted(async () => {
    try {
        const response = await fetch('/api/student/me');
        if (!response.ok) return;

        const student = await response.json();
        studentName.value = student.name || student.account;
        getUserInfo.value = {
            account: student.account,
            name: student.name,
        };
    } catch (error) {
        console.error('读取考生信息失败', error);
    }

    // 加载考试信息
    loadExams();
});

async function logout() {
    try {
        const response = await fetch('/api/student/logout', { method: 'POST' });
        if (!response.ok) throw new Error('注销请求失败');

        await router.replace('/login');
        ElMessage.success('注销成功');
    } catch (error) {
        console.error('注销失败', error);
        ElMessage.error('注销失败，请重试');
    }
}

function beginExam(examId: number) {
    // 测试一下接口
    const xhr = new XMLHttpRequest();

    xhr.open('POST', `/api/student/exams/${examId}/start`);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.onreadystatechange = () => {
        if (xhr.readyState === 4) {
            if (xhr.status === 200) {
                console.log('获取试题成功，进入试题界面');
                const data = JSON.parse(xhr.responseText);
                currentExamQuestions.value = {
                    examId,
                    attemptId: data.attemptId,
                    deadlineAt: data.deadlineAt,
                    questions: data.questions,
                };
                void router.push({
                    name: 'ExamTaking',
                    params: { examId },
                });
            } else {
                ElMessage.error('错误代码：' + xhr.status);
            }
        }
    };

    xhr.send();
}
</script>

<style scoped>
.page-header {
    position: sticky;
    top: 0;
    z-index: 10;
    padding: 12px 24px;
    background: var(--el-bg-color);
}

.page {
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
}

.content {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
}

.page-header :deep(.el-page-header__back),
.page-header :deep(.el-page-header__left > .el-divider--vertical) {
    display: none;
}
</style>
