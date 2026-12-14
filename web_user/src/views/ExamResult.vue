<template>
    <div class="result-page">
        <header class="topbar">
            <div class="nav">
                <div class="brand"><el-icon><Reading /></el-icon>ExamSys</div>
                <el-button text @click="router.replace({ name: 'ExamList' })">
                    <el-icon class="el-icon--left"><ArrowLeft /></el-icon>返回考试列表
                </el-button>
            </div>
        </header>

        <main class="content" :aria-busy="loading">
            <div class="heading">
                <h1>考试成绩</h1>
                <el-button link :loading="loading" @click="loadResult">
                    <el-icon v-if="!loading" class="el-icon--left"><Refresh /></el-icon>刷新
                </el-button>
            </div>

            <el-skeleton v-if="loading" class="report placeholder" animated :rows="6" />
            <el-result v-else-if="errorMessage" class="report" icon="warning"
                title="暂时无法查看成绩" :sub-title="errorMessage">
                <template #extra>
                    <el-button type="primary" @click="loadResult">重新加载</el-button>
                </template>
            </el-result>

            <article v-else-if="examResult" class="report">
                <div class="hero">
                    <div class="summary">
                        <h2>{{ examResult.title }}</h2>
                        <template v-if="examResult.resultStatus === 'published'">
                            <p class="score">
                                <strong>{{ examResult.score }}</strong> 分
                            </p>
                            <p class="caption">试卷满分 {{ examResult.totalPoints }} 分</p>
                        </template>
                        <div v-else class="pending" role="status">
                            <template v-if="examResult.resultStatus === 'pending_grading'">
                                <strong>等待阅卷</strong>
                                <p>答卷已提交，老师正在阅卷。</p>
                            </template>
                            <template v-else>
                                <strong>成绩待发布</strong>
                                <p>阅卷已完成，成绩发布后可在这里查看。</p>
                            </template>
                        </div>
                    </div>
                    <el-progress v-if="examResult.resultStatus === 'published'"
                        type="circle" :percentage="scorePercentage" :width="148"
                        :stroke-width="10" color="#ffffff" aria-label="得分率">
                        <span class="rate">{{ scorePercentage }}%</span>
                        <span class="rate-label">得分率</span>
                    </el-progress>
                    <el-icon v-else class="waiting"><Clock /></el-icon>
                </div>

                <dl class="details">
                    <div>
                        <dt><el-icon><User /></el-icon>考生姓名</dt>
                        <dd>{{ getUserInfo?.name || '—' }}</dd>
                    </div>
                    <div>
                        <dt><el-icon><Postcard /></el-icon>考生号</dt>
                        <dd>{{ getUserInfo?.account ?? '—' }}</dd>
                    </div>
                    <div>
                        <dt><el-icon><CircleCheck /></el-icon>交卷时间</dt>
                        <dd>{{ formatDateTime(examResult.submittedAt) }}</dd>
                    </div>
                    <div>
                        <dt><el-icon><Calendar /></el-icon>成绩发布时间</dt>
                        <dd>{{ examResult.resultStatus === 'published'
                            ? formatDateTime(examResult.publishedAt) : '尚未发布' }}</dd>
                    </div>
                </dl>
            </article>
        </main>
    </div>
</template>

<script setup lang="ts">
import { getUserInfo } from '@/stores/userInfo';
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();

// 当前考试ID
const examId = computed(() => {
    return Number(route.params.examId);
});

// 考试成绩
const examResult = ref<ExamResult | null>(null);

// 加载状态
const loading = ref(false);

// 错误提示
const errorMessage = ref('');

// 成绩状态
type ResultStatus = 'pending_grading' | 'pending_publish' | 'published';

// 考试成绩
type ExamResult = {
    examId: number;
    title: string;
    submittedAt: string;
    resultStatus: ResultStatus;
    score?: number;
    totalPoints?: number;
    publishedAt?: string;
};

const dateFormatter = new Intl.DateTimeFormat('zh-CN', {
    dateStyle: 'long',
    timeStyle: 'medium',
    hour12: false,
});

function formatDateTime(value?: string) {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date);
}

async function loadResult() {
    const id = examId.value;

    // 清空上一次查询结果
    examResult.value = null;
    errorMessage.value = '';

    // 校验考试ID
    if (!Number.isSafeInteger(id) || id <= 0) {
        errorMessage.value = '考试ID无效';
        return;
    }

    loading.value = true;

    try {
        const response = await fetch(`/api/student/exams/${id}/result`);

        const data = await response.json();

        // 防止切换考试后旧请求覆盖新数据
        if (id !== examId.value) return;

        // 登录状态失效
        if (response.status === 401) {
            await router.replace('/login');
            return;
        }

        // 查询失败
        if (!response.ok) {
            errorMessage.value = data.message || '成绩查询失败';
            return;
        }

        // 保存成绩数据
        examResult.value = data;
    } catch (error) {
        if (id !== examId.value) return;

        console.error('查询成绩失败', error);
        errorMessage.value = '网络异常，请稍后重试';
    } finally {
        if (id === examId.value) {
            loading.value = false;
        }
    }
}

// 计算得分率
const scorePercentage = computed(() => {
    const result = examResult.value;

    if (
        !result ||
        result.resultStatus !== 'published' ||
        result.score == null ||
        result.totalPoints == null ||
        result.totalPoints <= 0
    ) {
        return 0;
    }

    return Math.round((result.score / result.totalPoints) * 100);
});

watch(
    examId,
    () => {
        loading.value = false;
        void loadResult();
    },
    { immediate: true }
);
</script>

<style scoped>
:global(#app:has(.result-page)) {
    max-width: none;
    padding: 0;
}

.result-page {
    min-height: 100dvh;
    color: #192940;
    background: #f4f7fc;
    --el-color-primary: #315fd6;
}

.topbar {
    border-bottom: 1px solid #e1e8f3;
    background: white;
}

.nav, .brand, .heading, .hero, dt {
    display: flex;
    align-items: center;
    gap: 10px;
}

.nav, .heading, .hero { justify-content: space-between; }
.nav { width: min(1040px, 92%); height: 68px; margin: auto; }
.brand { color: #244ba9; font-size: 21px; font-weight: 750; }
.brand .el-icon { font-size: 26px; }
.content { width: min(840px, 92%); margin: auto; padding: 48px 0; }
.heading { margin-bottom: 20px; }
h1 { font-size: 26px; font-weight: 700; }
.report {
    overflow: hidden;
    background: white;
    border-radius: 20px;
    box-shadow: 0 12px 38px #193d7b0d, 0 1px 4px #193d7b09;
}
.placeholder { padding: 40px; }

.hero {
    padding: 36px 54px 36px 40px;
    gap: 24px;
    color: white;
    background:
        radial-gradient(circle at calc(100% - 128px) 50%, #ffffff0d 0 105px,
            transparent 106px 137px, #ffffff12 138px 139px, transparent 140px 182px,
            #ffffff12 183px 184px, transparent 185px),
        linear-gradient(115deg, #2049ae, #416de0 70%, #527ff1);
}
.summary { min-width: 0; overflow-wrap: anywhere; }
h2 { font-size: 22px; font-weight: 600; line-height: 1.5; }
.score { margin: 14px 0 5px; font-size: 19px; }
.score strong { font-size: 64px; font-weight: 750; line-height: 1.15; }
.caption, .pending p { font-size: 15px; color: #edf3ff; }
.hero :deep(.el-progress-circle__track) { stroke: #ffffff40; }
.rate, .rate-label { display: block; color: white; }
.rate { font-size: 30px; font-weight: 700; }
.rate-label { font-size: 14px; margin-top: 8px; }
.waiting { width: 148px; height: 148px; font-size: 72px; color: #e7efff; }
.pending { margin-top: 24px; }
.pending strong { font-size: 26px; font-weight: 700; }
.pending p { margin-top: 6px; }

.details {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    margin: 0;
    padding: 6px 40px;
}
.details div { padding: 23px 0; }
.details div:nth-child(-n+2) { border-bottom: 1px solid #e7edf6; }
dt { gap: 7px; font-size: 14px; color: #596b85; }
dt .el-icon { color: #5673af; font-size: 17px; }
dd {
    margin: 6px 12px 0 0;
    font-size: 17px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    overflow-wrap: anywhere;
}

@media (max-width: 680px) {
    .nav { height: 58px; }
    .brand { font-size: 18px; gap: 6px; }
    .brand .el-icon { font-size: 22px; }
    .content { padding: 24px 0; }
    .heading { margin-bottom: 14px; }
    h1 { font-size: 22px; }
    .report { border-radius: 16px; }
    .hero {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        gap: 8px;
        padding: 24px 20px;
    }
    .summary { display: contents; }
    h2, .pending { grid-column: 1 / -1; overflow-wrap: anywhere; }
    h2 { font-size: 17px; text-wrap: balance; }
    .score { align-self: end; margin: 0; }
    .caption { align-self: start; }
    .score strong { font-size: 44px; }
    .hero .el-progress { grid-area: 2 / 2 / 4 / 3; zoom: .72; }
    .waiting { display: none; }
    .pending strong { font-size: 22px; }
    .details { grid-template-columns: 1fr; padding: 4px 20px; }
    .details div { padding: 14px 0; }
    .details div + div { border-top: 1px solid #e7edf6; }
    .details div:nth-child(-n+2) { border-bottom: 0; }
    dd { font-size: 16px; margin: 3px 0 0; }
}
</style>
