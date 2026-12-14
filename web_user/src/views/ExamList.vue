<template>
    <div class="exam-page">
        <header class="topbar">
            <div class="wrap nav">
                <div class="brand">
                    <el-icon><Reading /></el-icon>ExamSys
                </div>
                <div class="account">
                    <el-icon><User /></el-icon>
                    <span>{{ studentName || '考生' }}</span>
                    <el-button text @click="logout">注销</el-button>
                </div>
            </div>
        </header>

        <main class="wrap content">
            <section class="hero">
                <h1>我的考试</h1>
                <p v-if="loading">正在获取考试安排…</p>
                <p v-else-if="errorMessage">暂时无法获取考试安排</p>
                <p v-else>共 {{ exams.length }} 场考试，{{ actionableCount }} 场待处理</p>
                <svg class="art" viewBox="0 0 300 160" aria-hidden="true">
                    <circle cx="166" cy="97" r="90" fill="#ffffff" opacity=".09" />
                    <circle cx="166" cy="97" r="114" stroke="#fff" fill="none" opacity=".17" />
                    <g transform="rotate(12 173 100)">
                        <rect x="121" y="34" width="110" height="145" rx="10" fill="#9bbcff" />
                        <rect x="113" y="28" width="110" height="145" rx="10" fill="#f7faff" />
                        <rect x="141" y="21" width="54" height="17" rx="6" fill="#aecaff" />
                        <path
                            d="M135 58h63M158 81h39M158 105h39M158 129h26"
                            fill="none"
                            stroke="#b9cffc"
                            stroke-width="6"
                            stroke-linecap="round"
                        />
                        <path
                            d="M132 80l5 5 9-11M132 104l5 5 9-11M132 128l5 5 9-11"
                            fill="none"
                            stroke="#386ee2"
                            stroke-width="4"
                            stroke-linecap="round"
                        />
                    </g>
                    <g transform="rotate(37 226 92)">
                        <rect x="218" y="35" width="16" height="92" rx="4" fill="#ffd385" />
                        <path d="M218 127h16l-8 20z" fill="#fff0ce" />
                        <path d="M218 51h16" stroke="#fff" stroke-width="6" />
                    </g>
                </svg>
            </section>

            <div class="toolbar">
                <div class="filters" role="group" aria-label="筛选考试">
                    <button
                        v-for="option in filters"
                        :key="option.value"
                        :aria-pressed="filter === option.value"
                        @click="filter = option.value"
                    >
                        {{ option.label }}
                    </button>
                </div>
                <el-button link :loading="loading" aria-label="刷新考试列表" @click="loadExams">
                    <el-icon v-if="!loading"><Refresh /></el-icon>刷新
                </el-button>
            </div>

            <el-skeleton v-if="loading" class="panel" animated :rows="3" />
            <el-empty v-else-if="errorMessage" class="panel" :description="errorMessage">
                <el-button type="primary" @click="loadExams">重新加载</el-button>
            </el-empty>
            <el-empty
                v-else-if="!visibleExams.length"
                class="panel"
                :description="exams.length ? '该分类下暂无考试' : '暂无考试安排'"
            />
            <ul v-else class="list">
                <li v-for="exam in visibleExams" :key="exam.id" class="panel exam">
                    <div class="details">
                        <div class="title">
                            <h2>{{ exam.title }}</h2>

                            <!-- 考试状态 -->
                            <el-tag :type="examStatusMap[exam.status].type" round effect="light">
                                {{ examStatusMap[exam.status].label }}
                            </el-tag>

                            <!-- 成绩状态 -->
                            <el-tag
                                v-if="exam.status === 'submitted' && exam.resultStatus"
                                :type="resultStatusMap[exam.resultStatus].type"
                                round
                                effect="light"
                            >
                                {{ resultStatusMap[exam.resultStatus].label }}
                            </el-tag>
                        </div>
                        <div class="meta">
                            <span
                                ><el-icon><Clock /></el-icon>答题时长
                                {{ exam.durationMinutes }} 分钟</span
                            >
                            <span
                                v-if="exam.status === 'in_progress' && exam.deadlineAt"
                                class="urgent"
                            >
                                答题截止 {{ formatDateTime(exam.deadlineAt) }}
                            </span>
                            <span v-if="exam.status === 'submitted' && exam.submittedAt">
                                交卷时间 {{ formatDateTime(exam.submittedAt) }}
                            </span>
                        </div>
                        <div class="dates">
                            <span
                                ><el-icon><Calendar /></el-icon>开放时间</span
                            >
                            <div class="range">
                                <time :datetime="exam.startsAt">{{
                                    formatDateTime(exam.startsAt)
                                }}</time>
                                <span>至</span>
                                <time :datetime="exam.endsAt">{{
                                    formatDateTime(exam.endsAt)
                                }}</time>
                            </div>
                        </div>
                    </div>
                    <el-button
                        v-if="!examStatusMap[exam.status].disabled"
                        class="action"
                        size="large"
                        :type="examStatusMap[exam.status].type"
                        @click="handleExamAction(exam)"
                    >
                        {{ examStatusMap[exam.status].text }}
                        <el-icon class="el-icon--right"><ArrowRight /></el-icon>
                    </el-button>
                    <!-- 查看成绩 -->
                    <el-button
                        v-else-if="exam.status === 'submitted' && exam.resultStatus === 'published'"
                        class="action"
                        size="large"
                        type="success"
                        @click="viewResult(exam.id)"
                    >
                        查看成绩
                        <el-icon class="el-icon--right"><DataAnalysis /></el-icon>
                    </el-button>
                </li>
            </ul>
        </main>
    </div>
</template>

<script setup lang="ts">
import { currentExamQuestions } from '@/stores/currentExam';
import { getUserInfo } from '@/stores/userInfo';
import { ElMessage } from 'element-plus';
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();
const studentName = ref('');

// 考试状态
type ExamStatus =
    | 'upcoming'
    | 'open'
    | 'in_progress'
    | 'pending_submit'
    | 'submitted'
    | 'unsubmitted'
    | 'absent';

// 成绩状态
type ResultStatus = 'pending_grading' | 'pending_publish' | 'published';

// 考试信息
type Exam = {
    id: number;
    title: string;
    startsAt: string;
    endsAt: string;
    durationMinutes: number;
    attemptId: number | null;
    deadlineAt: string | null;
    submittedAt: string | null;
    status: ExamStatus;
    resultStatus: ResultStatus | null;
};

// 考试状态对应的按钮配置
const examStatusMap = {
    upcoming: {
        label: '未开始',
        text: '考试未开始',
        type: 'info',
        disabled: true,
    },
    open: {
        label: '可开考',
        text: '开始考试',
        type: 'primary',
        disabled: false,
    },
    in_progress: {
        label: '答题中',
        text: '继续考试',
        type: 'warning',
        disabled: false,
    },
    pending_submit: {
        label: '待交卷',
        text: '重新交卷',
        type: 'danger',
        disabled: false,
    },
    submitted: {
        label: '已交卷',
        text: '已交卷',
        type: 'success',
        disabled: true,
    },
    unsubmitted: {
        label: '未交卷',
        text: '未交卷',
        type: 'danger',
        disabled: true,
    },
    absent: {
        label: '缺考',
        text: '缺考',
        type: 'info',
        disabled: true,
    },
} as const;

// 成绩状态对应的标签配置
const resultStatusMap = {
    pending_grading: {
        label: '等待阅卷',
        type: 'warning',
    },
    pending_publish: {
        label: '成绩待发布',
        type: 'info',
    },
    published: {
        label: '成绩已发布',
        type: 'success',
    },
} as const;

const exams = ref<Exam[]>([]);
const filters = [
    { value: 'all', label: '全部' },
    { value: 'actionable', label: '待处理' },
    { value: 'upcoming', label: '未开始' },
    { value: 'finished', label: '已结束' },
] as const;

const filter = ref<(typeof filters)[number]['value']>('all');
const actionableCount = computed(
    () => exams.value.filter((exam) => !examStatusMap[exam.status].disabled).length
);

const visibleExams = computed(() =>
    exams.value.filter((exam) => {
        switch (filter.value) {
            case 'actionable':
                return !examStatusMap[exam.status].disabled;
            case 'upcoming':
                return exam.status === 'upcoming';
            case 'finished':
                return ['submitted', 'unsubmitted', 'absent'].includes(exam.status);
            default:
                return true;
        }
    })
);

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
                    submitDeadlineAt: data.submitDeadlineAt,
                    submitOnly: false,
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

// 处理考试按钮点击事件
function handleExamAction(exam: Exam) {
    switch (exam.status) {
        case 'open':
            beginExam(exam.id);
            break;

        case 'in_progress':
        case 'pending_submit':
            // 恢复已有答卷
            currentExamQuestions.value = null;

            void router.push({
                name: 'ExamTaking',
                params: {
                    examId: exam.id,
                },
            });
            break;

        default:
            break;
    }
}

// 查看考试成绩
function viewResult(examId: number) {
    void router.push({
        name: 'ExamResult',
        params: {
            examId,
        },
    });
}

// 格式化日期时间
function formatDateTime(dateStr: string) {
    const date = new Date(dateStr);

    if (Number.isNaN(date.getTime())) return '无效时间';

    // 不足两位数字时补零
    const pad = (num: number) => String(num).padStart(2, '0');

    const year = date.getFullYear();
    const month = pad(date.getMonth() + 1);
    const day = pad(date.getDate());
    const hour = pad(date.getHours());
    const minute = pad(date.getMinutes());
    const second = pad(date.getSeconds());

    return `${year}年${month}月${day}日${hour}时${minute}分${second}秒`;
}
</script>

<style scoped>
:global(#app:has(.exam-page)) {
    max-width: none;
    padding: 0;
}

.exam-page {
    min-height: 100dvh;
    color: #192940;
    background: #f4f7fc;
    --el-color-primary: #315fd6;
    --el-color-warning: #ae600b;
    --el-color-danger: #c03442;
    --el-color-success: #167452;
    --el-color-info: #54647c;
}

.wrap {
    width: min(1040px, 92%);
    margin: auto;
}

.topbar {
    position: sticky;
    top: 0;
    z-index: 10;
    background: white;
    border-bottom: 1px solid #e3e9f2;
}

.nav,
.brand,
.account,
.toolbar,
.filters,
.exam,
.title,
.meta,
.dates,
.range,
.meta span,
.dates > span {
    display: flex;
    align-items: center;
    gap: 10px;
}

.nav,
.toolbar,
.exam {
    justify-content: space-between;
}

.nav {
    height: 68px;
}
.brand {
    color: #244ba9;
    font-size: 21px;
    font-weight: 750;
}
.brand .el-icon {
    font-size: 26px;
}
.account {
    font-size: 14px;
    min-width: 0;
}
.account span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.account .el-button {
    border-left: 1px solid #dce3ed;
    border-radius: 0;
}
.content {
    padding: 30px 0 60px;
}

.hero {
    position: relative;
    overflow: hidden;
    padding: 34px 40px;
    border-radius: 18px;
    background: linear-gradient(110deg, #2049ae, #426fe2 68%, #608afa);
    color: white;
}

.hero h1 {
    font-size: 30px;
    font-weight: 700;
}
.hero p {
    margin-top: 6px;
    color: #eef4ff;
}
.art {
    position: absolute;
    height: 100%;
    bottom: 0;
    right: 4%;
}

.toolbar {
    margin: 22px 0 18px;
    border-bottom: 1px solid #dbe3ee;
}

.filters {
    gap: 26px;
}
.filters button {
    cursor: pointer;
    color: #57677f;
    background: transparent;
    border: 0;
    border-bottom: 3px solid transparent;
    padding: 12px 2px;
    font: inherit;
}

.filters button:hover,
.filters button[aria-pressed='true'] {
    color: #2453c7;
    border-color: currentColor;
}

.toolbar .el-icon {
    margin-right: 5px;
}
.list {
    list-style: none;
    padding: 0;
    display: grid;
    gap: 16px;
}

.panel {
    background: white;
    border: 1px solid #e1e8f3;
    border-radius: 14px;
    padding: 24px 28px;
    box-shadow: 0 3px 12px #24407507;
}

.details {
    min-width: 0;
}
.title,
.meta,
.dates,
.range {
    flex-wrap: wrap;
}
.title h2 {
    font-size: 19px;
    font-weight: 650;
    overflow-wrap: anywhere;
}
.meta,
.dates {
    margin-top: 10px;
    color: #53637a;
    font-size: 14px;
}
.meta {
    column-gap: 22px;
}
.meta .urgent {
    color: #994c07;
    font-weight: 600;
}
.meta .el-icon,
.dates .el-icon {
    color: #6480a8;
    font-size: 16px;
}
.range {
    font-variant-numeric: tabular-nums;
    gap: 8px;
}
.range span {
    color: #76869e;
}
.action {
    min-width: 128px;
    border-radius: 9px;
}

@media (max-width: 800px) {
    .exam {
        flex-direction: column;
        align-items: stretch;
        gap: 18px;
    }
    .action {
        align-self: flex-start;
    }
}

@media (max-width: 600px) {
    .nav {
        height: 58px;
    }
    .brand {
        font-size: 18px;
        gap: 5px;
    }
    .content {
        padding-top: 16px;
    }
    .hero {
        padding: 22px 18px;
    }
    .hero h1 {
        font-size: 24px;
    }
    .hero p {
        font-size: 13px;
    }
    .art {
        width: 36%;
        height: auto;
        right: 0;
    }
    .toolbar {
        margin: 12px 0;
    }
    .filters {
        gap: 12px;
        font-size: 14px;
    }
    .panel {
        padding: 18px;
    }
    .title h2 {
        font-size: 17px;
    }
    .dates,
    .range {
        align-items: flex-start;
        flex-direction: column;
        gap: 3px;
    }
    .range {
        padding-left: 26px;
    }
    .action {
        width: 100%;
    }
}
</style>
