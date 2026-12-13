<template>
    <p v-if="questions.length <= 0">获取试题失败，请从考试列表重新进入</p>

    <div v-else>
        <!-- 水印 -->
        <el-watermark :font="font" :content="[`${getUserInfo?.name}`, `${getUserInfo?.account}`]">
            <div class="common-layout">
                <el-container>
                    <el-header class="header">
                        <el-icon><AlarmClock /></el-icon>考试倒计时：{{ countdownText }}
                    </el-header>
                    <el-container class="container">
                        <el-aside width="200px" class="aside">
                            <el-anchor
                                container="#exam-main"
                                :offset="20"
                                :duration="300"
                                :marker="false"
                                :select-scroll-top="true"
                                @click.prevent
                            >
                                <el-anchor-link
                                    v-for="question in questions"
                                    :key="question.id"
                                    :href="`#question-${question.id}`"
                                >
                                    <div
                                        class="block"
                                        :class="{
                                            answered: !remainUndoQuestion.includes(
                                                question.questionOrder
                                            ),
                                        }"
                                    >
                                        {{ question.questionOrder }}
                                    </div></el-anchor-link
                                >
                            </el-anchor>
                        </el-aside>
                        <el-main id="exam-main">
                            <section
                                v-for="question in questions"
                                :key="question.id"
                                :id="`question-${question.id}`"
                            >
                                <h3>
                                    {{ question.questionOrder }}. {{ question.stem }} ({{
                                        question.points
                                    }}
                                    分)
                                </h3>
                                <div v-if="question.type === 'single_choice'">
                                    <el-radio-group
                                        v-model="answers[question.id]"
                                        :name="`question-${question.id}`"
                                    >
                                        <el-radio
                                            v-for="option in question.options"
                                            :key="option.id"
                                            :value="option.id"
                                            size="large"
                                            >{{ option.id }}. {{ option.text }}</el-radio
                                        >
                                    </el-radio-group>
                                </div>
                                <div v-else-if="question.type === 'multiple_choice'">
                                    <el-checkbox-group
                                        :model-value="getSelectedOptions(question.id)"
                                        @update:model-value="
                                            answers[question.id] = $event.map(String)
                                        "
                                    >
                                        <el-checkbox
                                            v-for="option in question.options ?? []"
                                            :key="option.id"
                                            :label="`${option.id}. ${option.text}`"
                                            :value="option.id"
                                        />
                                    </el-checkbox-group>
                                </div>
                                <div v-else-if="question.type === 'true_false'">
                                    <label>
                                        <input
                                            type="radio"
                                            v-model="answers[question.id]"
                                            :name="`question-${question.id}`"
                                            :value="true"
                                        />
                                        正确
                                    </label>
                                    <label>
                                        <input
                                            type="radio"
                                            v-model="answers[question.id]"
                                            :name="`question-${question.id}`"
                                            :value="false"
                                        />
                                        错误
                                    </label>
                                </div>
                                <textarea
                                    v-else-if="question.type === 'open_ended'"
                                    :value="String(answers[question.id] ?? ``)"
                                    @input="
                                        answers[question.id] = (
                                            $event.target as HTMLTextAreaElement
                                        ).value
                                    "
                                    :aria-label="`第${question.questionOrder} 题答案`"
                                    rows="4"
                                    placeholder="请在此进行作答"
                                >
                                </textarea>
                            </section>
                            <el-button type="primary" @click="dialogVisible = true"
                                >提交答案</el-button
                            >

                            <el-button type="primary" @click="testAnswerViable = true"
                                >测试数据</el-button
                            >
                        </el-main>
                    </el-container>
                </el-container>
            </div>
        </el-watermark>
        <el-dialog v-model="dialogVisible" title="提交答案" width="500" align-center>
            <div v-if="remainUndoQuestion.length > 0">
                <p>你还有{{ remainUndoQuestion.length }}题目未作答</p>
                <p style="color: red">未作答题号：{{ remainUndoQuestion.join('、') }}</p>
                <p>一旦交卷则不能继续进行答题。</p>
            </div>
            <div v-else>
                <p>你已经作答完所有题目，确定要交卷吗？</p>
                <p>一旦交卷则不能继续进行答题。</p>
            </div>
            <template #footer>
                <div class="dialog-footer">
                    <el-button @click="dialogVisible = false">取消</el-button>
                    <el-button type="primary" @click="submit"> 确认提交 </el-button>
                </div>
            </template>
        </el-dialog>

        <el-dialog v-model="testAnswerViable" title="数据测试" width="500" align-center>
            <span>{{ answers }}</span>
            <template #footer>
                <div class="dialog-footer">
                    <el-button type="primary" @click="testAnswerViable = false"> 确认 </el-button>
                </div>
            </template>
        </el-dialog>
    </div>

    <!-- 回到顶部锚点 -->
    <el-backtop :right="100" :bottom="100" />
</template>

<script setup lang="ts">
import { currentExamQuestions } from '@/stores/currentExam';
import { getUserInfo } from '@/stores/userInfo';
import { ElIcon } from 'element-plus';
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue';

const dialogVisible = ref(false);
const testAnswerViable = ref(false);

// 获取试题
const questions = currentExamQuestions.value?.questions ?? [];

type Answer = string | string[] | boolean | null;

const answers = reactive<Record<number, Answer>>({});

const font = reactive({
    color: 'rgba(0, 0, 0, .15)',
});

for (const question of questions) {
    answers[question.id] = question.type === 'multiple_choice' ? [] : null;
}

function submit() {
    dialogVisible.value = false;

    // 向后台提交数据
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
</script>

<style scoped>
.header {
    width: 100%;
    position: sticky;
    top: 0;
    background-color: white;
    z-index: 100;
    text-align: right;
    padding-top: 16px;
    border-bottom: 1px solid var(--el-border-color);
}

.common-layout {
    margin-top: calc(-1 * var(--app-padding));
}

.container {
    width: 100%;
    min-height: calc(100dvh - 60px);
}

.el-main {
    overflow-y: auto;
}

.aside {
    position: sticky;
    top: 72px;
    align-self: flex-start;
    max-height: calc(100dvh - 84px);
    overflow-y: auto;
    border: 1px solid var(--el-border-color);
    padding: 8px;
    background-color: white;
    z-index: 10;
}

.aside :deep(.el-anchor__list) {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 0;
}

.aside :deep(.el-anchor__link) {
    padding: 0;
}

.block {
    width: 40px;
    height: 40px;
    border: 1px solid var(--el-border-color);
    border-radius: 5px;
    display: flex;
    justify-content: center;
    align-items: center;
    cursor: pointer;
}

.block:hover {
    border-color: #409eff;
}

.answered {
    background-color: #409eff;
    color: white;
    border-color: #409eff;
}

section {
    height: 1000px;
}
</style>
