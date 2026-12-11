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
        <div class="content">
            <h1>当前考试</h1>
            <p>未查询到考试信息</p>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus';
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();
const studentName = ref('');

onMounted(async () => {
    try {
        const response = await fetch('/api/student/me');
        if (!response.ok) return;

        const student = await response.json();
        studentName.value = student.name || student.account;
    } catch (error) {
        console.error('读取考生信息失败', error);
    }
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
