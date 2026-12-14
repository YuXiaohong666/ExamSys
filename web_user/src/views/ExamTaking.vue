<template>
    <!-- 交卷宽限期已结束 -->
    <el-result
        v-if="isSubmitExpired && !isSubmitting && !isSubmitted"
        icon="error"
        title="交卷时间已截止"
        sub-title="请返回考试列表查看最终交卷状态"
    >
        <template #extra>
            <el-button type="primary" @click="router.replace({ name: 'ExamList' })">
                返回考试列表
            </el-button>
        </template>
    </el-result>

    <!-- 答题时间已经结束 -->
    <el-result
        v-else-if="submitOnly"
        icon="warning"
        title="答题时间已结束"
        :sub-title="isSubmitting ? '正在提交答卷，请勿关闭页面' : '请确认交卷结果'"
    >
        <template #extra>
            <el-button
                type="primary"
                :loading="isSubmitting"
                :disabled="isSubmitted || isSubmitExpired || !Object.keys(answers).length"
                @click="submit"
                >{{ isSubmitting ? '正在交卷' : '重新交卷' }}</el-button
            >
        </template>
    </el-result>

    <!-- 获取试题失败 -->
    <p v-else-if="questions.length <= 0">获取试题失败，请从考试列表重新进入</p>

    <!-- 正常答题 -->
    <div v-else class="taking">
        <header class="exam-header">
            <div class="exam-width nav">
                <div class="brand"><el-icon><Reading /></el-icon>ExamSys</div>
                <span class="identity">{{ getUserInfo?.name || getUserInfo?.account || '在线考试' }}</span>
                <div class="timer" :class="{ urgent: remainSeconds !== null && remainSeconds <= 60 }">
                    <el-icon><AlarmClock /></el-icon>
                    <span>剩余时间</span>
                    <strong role="timer" aria-label="剩余时间">{{ countdownText }}</strong>
                </div>
                <el-button class="submit-btn" type="primary" :loading="isSubmitting"
                    :disabled="isSubmitted" @click="dialogVisible = true">交卷</el-button>
            </div>
        </header>

        <div class="exam-width workspace">
            <aside class="sheet">
                <div class="sheet-title">
                    <h2>答题卡</h2>
                    <span>已答 <b>{{ answeredCount }}</b> / {{ questions.length }}</span>
                </div>
                <div class="answer-progress" role="progressbar" aria-label="答题进度"
                    :aria-valuenow="answeredCount" :aria-valuemax="questions.length"
                    :aria-valuetext="`已答 ${answeredCount} 题，共 ${questions.length} 题`">
                    <div :style="{ transform: `scaleX(${answeredCount / questions.length})` }"></div>
                </div>
                <div class="legend">
                    <span>已答</span><span>未答 {{ remainUndoQuestion.length }}</span>
                </div>
                <el-anchor container="#exam-main" :offset="18" :duration="250"
                    :marker="false" :select-scroll-top="true" @click.prevent>
                    <el-anchor-link v-for="question in questions" :key="question.id"
                        :href="`#question-${question.id}`">
                        <span class="number"
                            :class="{ answered: !remainUndoQuestion.includes(question.questionOrder) }">
                            {{ question.questionOrder }}
                        </span>
                    </el-anchor-link>
                </el-anchor>
            </aside>

            <main id="exam-main" aria-label="试题">
                <el-watermark :font="font" :gap="[130, 110]"
                    :content="[String(getUserInfo?.name ?? 'ExamSys'), String(getUserInfo?.account ?? '')]">
                    <section v-for="question in questions" :key="question.id"
                        :id="`question-${question.id}`" class="question">
                        <div class="question-meta">
                            <span class="index">{{ String(question.questionOrder).padStart(2, '0') }}</span>
                            <span class="kind">{{ typeLabels[question.type] }}</span>
                            <span class="points">{{ Number(question.points) }} 分</span>
                            <span v-if="!remainUndoQuestion.includes(question.questionOrder)" class="done">
                                <el-icon><CircleCheckFilled /></el-icon>已答
                            </span>
                        </div>
                        <h3>{{ question.stem }}</h3>
                        <el-radio-group v-if="question.type === 'single_choice'"
                            v-model="answers[question.id]" :name="`question-${question.id}`"
                            :aria-label="question.stem" class="choices">
                            <el-radio v-for="option in question.options" :key="option.id" :value="option.id">
                                <b>{{ option.id }}.</b> {{ option.text }}
                            </el-radio>
                        </el-radio-group>
                        <el-checkbox-group v-else-if="question.type === 'multiple_choice'"
                            :model-value="getSelectedOptions(question.id)" :aria-label="question.stem"
                            @update:model-value="answers[question.id] = $event.map(String)" class="choices">
                            <el-checkbox v-for="option in question.options ?? []"
                                :key="option.id" :value="option.id">
                                <b>{{ option.id }}.</b> {{ option.text }}
                            </el-checkbox>
                        </el-checkbox-group>
                        <el-radio-group v-else-if="question.type === 'true_false'"
                            v-model="answers[question.id]" :name="`question-${question.id}`"
                            :aria-label="question.stem" class="choices judgment">
                            <el-radio :value="true">正确</el-radio>
                            <el-radio :value="false">错误</el-radio>
                        </el-radio-group>
                        <textarea v-else-if="question.type === 'open_ended'"
                            :value="String(answers[question.id] ?? '')"
                            @input="answers[question.id] = ($event.target as HTMLTextAreaElement).value"
                            :aria-label="`第${question.questionOrder}题答案`"
                            rows="6" placeholder="请在此输入你的答案"></textarea>
                    </section>
                </el-watermark>
                <footer class="paper-end">
                    <span>共 {{ questions.length }} 题 · 剩余 {{ remainUndoQuestion.length }} 题未答</span>
                    <el-button v-if="isDev" text @click="testAnswerViable = true">测试数据</el-button>
                    <el-button type="primary" :loading="isSubmitting" :disabled="isSubmitted"
                        @click="dialogVisible = true">提交答卷</el-button>
                </footer>
                <el-backtop target="#exam-main" :right="18" :bottom="24" />
            </main>
        </div>
        <el-dialog v-model="dialogVisible" title="确认交卷" width="min(440px, 92vw)" align-center>
            <div class="confirm">
                <p>共 {{ questions.length }} 题，已作答 {{ answeredCount }} 题。</p>
                <p v-if="remainUndoQuestion.length" class="missing">未答题号：{{ remainUndoQuestion.join('、') }}</p>
                <p>交卷后无法修改答案，确定提交吗？</p>
            </div>
            <template #footer>
                <div class="dialog-footer">
                    <el-button @click="dialogVisible = false" :disabled="isSubmitting"
                        >取消</el-button
                    >
                    <el-button
                        type="primary"
                        @click="submit"
                        :loading="isSubmitting"
                        :disabled="isSubmitted"
                    >
                        确认提交
                    </el-button>
                </div>
            </template>
        </el-dialog>

        <el-dialog v-model="testAnswerViable" title="数据测试" width="min(500px, 94vw)" align-center>
            <span>{{ answers }}</span>
            <template #footer>
                <div class="dialog-footer">
                    <el-button type="primary" @click="testAnswerViable = false"> 确认 </el-button>
                </div>
            </template>
        </el-dialog>
    </div>

</template>

<script setup lang="ts">
import { currentExamQuestions } from '@/stores/currentExam';
import { getUserInfo } from '@/stores/userInfo';
import { ElIcon, ElMessage, ElNotification } from 'element-plus';
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

const dialogVisible = ref(false);
const isDev = import.meta.env.DEV;
const typeLabels = {
    single_choice: '单选题',
    multiple_choice: '多选题',
    true_false: '判断题',
    open_ended: '开放题',
};
const testAnswerViable = ref(false);
const router = useRouter();
// 是否正在交卷
const isSubmitting = ref(false);
// 是否交卷成功
const isSubmitted = ref(false);
// 是否只能交卷
const submitOnly = ref(currentExamQuestions.value?.submitOnly ?? false);

// 交卷截止时间
const submitDeadlineAt = currentExamQuestions.value?.submitDeadlineAt;

// 是否已经超过交卷宽限期
const isSubmitExpired = ref(false);

// 获取试题
const questions = currentExamQuestions.value?.questions ?? [];

type Answer = string | string[] | boolean | null;

const answers = reactive<Record<number, Answer>>({});
const attemptId = currentExamQuestions.value?.attemptId;
const draftKey = `exam_answers_${attemptId}`;

// 获取本地保存的答案
function getLocalAnswers(): Record<number, Answer> {
    if (!attemptId) return {};

    try {
        const draft = localStorage.getItem(draftKey);

        if (!draft) return {};

        const data = JSON.parse(draft);

        if (!data || typeof data !== 'object' || Array.isArray(data)) {
            return {};
        }

        return data;
    } catch (error) {
        console.error('本地答案读取失败', error);
        return {};
    }
}

const font = reactive({
    color: 'rgba(40, 62, 102, .10)',
});

// 读取本地答案
const localAnswers = getLocalAnswers();

// 初始化或恢复答案
if (submitOnly.value) {
    // 宽限期内直接恢复本地保存的全部答案
    Object.assign(answers, localAnswers);
} else {
    // 正常答题期间
    for (const question of questions) {
        answers[question.id] =
            localAnswers[question.id] ?? (question.type === 'multiple_choice' ? [] : null);
    }
}

async function submit() {
    // 防止重复提交
    if (isSubmitted.value || isSubmitting.value) {
        return;
    }

    // 校验答卷ID
    if (!attemptId) {
        ElMessage.error('答卷信息异常');
        return;
    }

    isSubmitting.value = true;

    try {
        const response = await fetch(`/api/student/attempts/${attemptId}/submit`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                answers: answers,
            }),
        });

        const data = await response.json();

        // 交卷失败
        if (!response.ok || data.status !== 'submitted') {
            ElMessage.error(data.message || '交卷失败');
            return;
        }

        // 标记交卷成功
        isSubmitted.value = true;
        // 关闭确认弹窗
        dialogVisible.value = false;
        // 清除本地草稿
        try {
            localStorage.removeItem(draftKey);
        } catch (error) {
            console.error('清除本地草稿失败', error);
        }

        // 提示交卷成功
        ElMessage.success(data.message);

        // 返回考试列表
        void router.replace({ name: 'ExamList' });
    } catch (error) {
        console.error('提交答卷失败', error);
        ElNotification({
            title: '交卷失败',
            message: '暂时无法确认交卷结果，请检查网络后重新提交，切勿关闭页面',
            type: 'error',
            duration: 0,
        });
    } finally {
        isSubmitting.value = false;
    }
}

const now = ref(Date.now());
let timerId: number | undefined;

const remainSeconds = computed(() => {
    const deadlineAt = currentExamQuestions.value?.deadlineAt;
    if (!deadlineAt) return null;

    const deadlineMs = Date.parse(deadlineAt);
    if (Number.isNaN(deadlineMs)) return null;

    return Math.max(0, Math.ceil((deadlineMs - now.value) / 1000));
});

// 距离最终交卷截止时间的剩余秒数
const submitRemainSeconds = computed(() => {
    if (!submitDeadlineAt) return null;

    const deadlineMs = Date.parse(submitDeadlineAt);

    if (Number.isNaN(deadlineMs)) return null;

    return Math.max(0, Math.ceil((deadlineMs - now.value) / 1000));
});

// 监听答题以及交卷剩余时间
watch(
    [remainSeconds, submitRemainSeconds],
    ([seconds, submitSeconds], previous) => {
        if (isSubmitted.value) return;

        if (seconds === null || submitSeconds === null) return;

        // 已经超过了交卷宽限期
        if (submitSeconds <= 0) {
            submitOnly.value = true;
            isSubmitExpired.value = true;
            dialogVisible.value = false;
            return;
        }

        // 剩余一分钟提醒
        if (seconds === 60) {
            ElNotification({
                title: '提示',
                message: '考试还剩1分钟结束，请尽快完成作答！',
                type: 'warning',
            });
        }

        // 正常答题期间
        if (seconds > 0 && !submitOnly.value) return;

        // 仅在首次进入宽限期或刷新恢复时触发
        if (previous[0] === 0) return;

        // 禁止继续答题
        submitOnly.value = true;
        dialogVisible.value = false;

        // 防止没有本地答案时提交空对象
        if (Object.keys(answers).length === 0) {
            ElMessage.error('未找到本地答卷数据');
            return;
        }

        // 自动交卷
        void submit();
    },
    { immediate: true }
);

const countdownText = computed(() => {
    const total = remainSeconds.value;
    if (total === null) {
        return '--:--:--';
    }

    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;

    return [hours, minutes, seconds].map((value) => String(value).padStart(2, '0')).join(':');
});

onMounted(() => {
    timerId = window.setInterval(() => {
        now.value = Date.now();
    }, 1000);
});

onUnmounted(() => {
    if (timerId !== undefined) {
        window.clearInterval(timerId);
    }

    // 清除内存中的考试数据
    currentExamQuestions.value = null;
});

function getSelectedOptions(question_id: number) {
    const answer = answers[question_id];
    return Array.isArray(answer) ? answer : [];
}

const remainUndoQuestion = computed(() => {
    const undoQuestions: Array<number> = [];

    for (const question of questions) {
        const answer = answers[question.id];

        if (
            answer == null ||
            (Array.isArray(answer) && answer.length <= 0) ||
            (typeof answer === 'string' && answer === '')
        ) {
            undoQuestions.push(question.questionOrder);
        }
    }

    return undoQuestions;
});

const answeredCount = computed(() => questions.length - remainUndoQuestion.value.length);

/* ------------------------------- 本地自动保存已作答答案 ------------------------------ */
watch(answers, (newAnswers) => {
    if (!attemptId || isSubmitted.value) return;

    try {
        localStorage.setItem(draftKey, JSON.stringify(newAnswers));
    } catch (error) {
        console.error('本地草稿保存失败', error);
    }
});
</script>

<style scoped>
:global(#app:has(.taking)) {
    padding: 0;
    max-width: none;
}

.taking {
    --blue: #315fd6;
    --muted: #596b85;
    --line: #dfe6f1;
    --el-color-primary: var(--blue);
    height: 100dvh;
    background: #f4f7fc;
    color: #192940;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
}

.exam-width { width: min(1152px, 94%); margin-inline: auto; }
.exam-header { background: white; border-bottom: 1px solid var(--line); }
.nav, .brand, .timer, .sheet-title, .legend, .legend span, .question-meta, .done, .paper-end {
    display: flex;
    align-items: center;
    gap: 10px;
}
.nav { height: 72px; gap: 22px; }
.brand { font-size: 21px; font-weight: 750; color: #244ba9; }
.brand .el-icon { font-size: 26px; }
.identity {
    border-left: 1px solid var(--line);
    padding-left: 20px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
.timer {
    margin-left: auto;
    background: #eff4ff;
    color: #214dbb;
    padding: 7px 16px;
    border-radius: 10px;
    font-size: 14px;
    white-space: nowrap;
}
.timer.urgent { background: #fff0ed; color: #bd3327; }
.timer .el-icon { font-size: 21px; }
.timer strong { font-size: 20px; font-weight: 700; font-variant-numeric: tabular-nums; }
.submit-btn { width: 104px; height: 40px; border-radius: 9px; font-size: 16px; }

.workspace {
    display: grid;
    grid-template-columns: 266px minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
    gap: 22px;
    min-height: 0;
}
.sheet, .question {
    background: #fff;
    border: 1px solid var(--line);
    box-shadow: 0 3px 12px #24407506;
    border-radius: 16px;
}
.sheet {
    align-self: start;
    margin-top: 22px;
    max-height: calc(100% - 44px);
    padding: 22px;
    display: flex;
    flex-direction: column;
}
.sheet-title { justify-content: space-between; font-size: 14px; color: var(--muted); }
.sheet-title h2 { color: #192940; font-size: 18px; font-weight: 650; }
.sheet-title b { font-size: 17px; color: var(--blue); font-weight: 700; }
.answer-progress {
    width: 100%;
    height: 7px;
    flex-shrink: 0;
    background: #e9eef8;
    border: none;
    border-radius: 8px;
    margin: 14px 0;
    overflow: hidden;
}
.answer-progress > div {
    height: 100%;
    background: linear-gradient(90deg, var(--blue), #508cff);
    transform-origin: left;
    transition: transform 420ms ease-out;
}
@media (prefers-reduced-motion: reduce) {
    .answer-progress > div { transition: none; }
}
.legend { gap: 20px; font-size: 13px; color: var(--muted); margin-bottom: 18px; }
.legend span { gap: 6px; }
.legend span::before {
    content: '';
    border: 1px solid #bac8de;
    width: 10px;
    height: 10px;
    border-radius: 3px;
}
.legend span:first-child::before { background: var(--blue); border-color: var(--blue); }
.sheet :deep(.el-anchor) { overflow: auto; scrollbar-width: thin; --el-anchor-padding-indent: 0; }
.sheet :deep(.el-anchor__list) {
    display: grid;
    grid-template-columns: repeat(auto-fit, 36px);
    gap: 9px;
    padding: 2px;
}
.sheet :deep(.el-anchor__link) { display: block; padding: 0; border-radius: 8px; }
.number {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    color: #405370;
    font-size: 14px;
    font-weight: 600;
    border: 1px solid #d2dced;
    border-radius: 8px;
}
.number.answered { background: var(--blue); color: white; border-color: var(--blue); }
.number:hover, .sheet :deep(.is-active) .number { outline: 2px solid #94b4ff; }

#exam-main {
    min-height: 0;
    overflow-y: auto;
    padding: 22px 8px 32px 0;
    scrollbar-width: thin;
    scrollbar-color: #c9d5e9 transparent;
}
.question { padding: 24px 28px; margin-bottom: 16px; overflow-wrap: anywhere; }
.question-meta { color: var(--muted); font-size: 14px; }
.index { color: var(--blue); font-weight: 750; font-size: 21px; }
.kind { background: #edf3ff; color: #2452bf; border-radius: 6px; padding: 2px 9px; font-size: 13px; }
.done { margin-left: auto; gap: 5px; color: #13765a; font-size: 13px; }
.question h3 { margin: 12px 0 18px; font-size: 17px; line-height: 1.7; font-weight: 600; white-space: pre-wrap; }
.choices { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; }
.judgment { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.choices :is(.el-radio, .el-checkbox), textarea {
    margin: 0;
    width: 100%;
    min-height: 46px;
    height: auto;
    padding: 11px 16px;
    border-radius: 10px;
    border: 1px solid var(--line);
    color: #314461;
    transition: background-color .15s, border-color .15s;
}
.choices :deep(.el-radio__label), .choices :deep(.el-checkbox__label) {
    white-space: pre-wrap;
    line-height: 1.6;
    font-size: 15px;
    min-width: 0;
}
.choices b { font-weight: 600; margin-right: 4px; }
.choices :is(.el-radio, .el-checkbox):hover { background: #f6f9ff; border-color: #9ebaff; }
.choices :is(.el-radio, .el-checkbox).is-checked { border-color: var(--blue); background: #eff5ff; }
textarea { font: inherit; resize: vertical; display: block; line-height: 1.8; background: #fafcff; }
textarea:focus, .choices label:focus-within { outline: 2px solid #9ebaff; }
.paper-end { justify-content: flex-end; color: var(--muted); font-size: 14px; flex-wrap: wrap; }
.paper-end span { margin-right: auto; }
.confirm { line-height: 2; }
.missing { color: #bd3327; max-height: 24dvh; overflow: auto; }

@media (max-width: 820px) {
    .workspace { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); gap: 0; }
    .sheet { padding: 10px 14px; margin-top: 10px; max-height: none; border-radius: 12px; }
    .sheet-title h2 { font-size: 15px; }
    .legend, .identity { display: none; }
    .answer-progress { margin: 6px 0; height: 4px; }
    .sheet :deep(.el-anchor__list) { display: flex; width: max-content; }
    #exam-main { padding: 12px 0 24px; }
    .nav { height: 58px; gap: 12px; }
    .question { padding: 16px; border-radius: 12px; }
}
@media (max-width: 560px) {
    .timer span { display: none; }
    .timer { padding: 5px 8px; gap: 5px; }
    .timer strong { font-size: 16px; }
    .brand { font-size: 16px; gap: 4px; }
    .brand .el-icon, .timer .el-icon { font-size: 18px; }
    .submit-btn { width: 60px; height: 34px; font-size: 14px; }
    .nav { gap: 6px; }
    .question h3 { font-size: 16px; }
    .choices :is(.el-radio, .el-checkbox) { padding: 10px 12px; }
    .paper-end { padding-right: 52px; }
}
@media (max-height: 460px) and (max-width: 820px) {
    .sheet-title, .answer-progress { display: none; }
}
</style>
