import { ref } from 'vue';

type ExamQuestion = {
    id: number;
    type: 'single_choice' | 'multiple_choice' | 'true_false' | 'open_ended';
    stem: string;
    options: { id: string; text: string }[] | null;
    questionOrder: number;
    points: number;
};

export const currentExamQuestions = ref<{
    examId: number;
    attemptId: number;
    deadlineAt: string;
    submitDeadlineAt: string;
    submitOnly: boolean;
    questions: ExamQuestion[];
} | null>(null);
