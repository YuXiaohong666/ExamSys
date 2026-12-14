function gradeAnswer(question, answer) {
    const { type, correctAnswer, points, options } = question;

    // 校验题目分值
    if (!Number.isFinite(points) || points <= 0) {
        throw new Error("题目分值配置错误");
    }

    // 获取所有有效选项ID
    const ids = new Set((options ?? []).map((item) => item.id));

    switch (type) {
        case "single_choice":
            if (!ids.has(correctAnswer)) {
                throw new Error("单选题标准答案无效");
            }
            return answer === correctAnswer ? points : 0;

        case "multiple_choice": {
            if (
                !Array.isArray(correctAnswer) ||
                correctAnswer.length < 2 ||
                new Set(correctAnswer).size !== correctAnswer.length ||
                !correctAnswer.every((id) => ids.has(id))
            ) {
                throw new Error("多选题标准答案无效");
            }

            if (!Array.isArray(answer)) return 0;

            const selected = new Set(answer);

            const matched =
                answer.length === correctAnswer.length &&
                correctAnswer.every((id) => selected.has(id));

            return matched ? points : 0;
        }

        case "true_false":
            if (typeof correctAnswer !== "boolean") {
                throw new Error("判断题标准答案无效");
            }

            return answer === correctAnswer ? points : 0;

        case "open_ended":
            return answer?.trim() ? null : 0;
        default:
            throw new Error("未知题型");
    }
}

module.exports = { gradeAnswer };
