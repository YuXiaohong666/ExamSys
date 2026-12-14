const test = require("node:test");
const assert = require("node:assert/strict");
const { gradeAnswer } = require("../services/gradingService.js");

// 模拟题目选项
const options = [{ id: "A" }, { id: "B" }, { id: "C" }];

// 测试单选题
test("单选题答对得满分，答错或未答得零分", () => {
    // 模拟题目数据
    const question = {
        type: "single_choice",
        correctAnswer: "A",
        points: 25,
        options,
    };

    // 测试正确答案
    assert.equal(gradeAnswer(question, "A"), 25);

    // 测试错误答案
    assert.equal(gradeAnswer(question, "B"), 0);

    // 测试未作答
    assert.equal(gradeAnswer(question, null), 0);
});

// 测试多选题
test("多选题必须全部选对，顺序不限", () => {
    // 模拟题目数据
    const question = {
        type: "multiple_choice",
        correctAnswer: ["A", "B"],
        points: 25,
        options,
    };

    // 测试正确答案
    assert.equal(gradeAnswer(question, ["A", "B"]), 25);

    // 测试乱序正确答案
    assert.equal(gradeAnswer(question, ["B", "A"]), 25);

    // 测试漏选错误答案
    assert.equal(gradeAnswer(question, ["A"]), 0);

    // 测试多选错误答案
    assert.equal(gradeAnswer(question, ["A", "B", "C"]), 0);
    assert.equal(gradeAnswer(question, ["A", "C"]), 0);

    // 测试未作答
    assert.equal(gradeAnswer(question, []), 0);
});

// 测试判断题
test("判断题能够区分 false 和未作答", () => {
    // 模拟题目数据
    const question = {
        type: "true_false",
        correctAnswer: true,
        points: 25,
        options,
    };

    // 测试正确答案
    assert.equal(gradeAnswer(question, true), 25);

    // 测试错误答案
    assert.equal(gradeAnswer(question, false), 0);
    assert.equal(gradeAnswer({ ...question, correctAnswer: false }, false), 25);

    // 测试未作答
    assert.equal(gradeAnswer(question, null), 0);
});

// 测试开放题
test("开放题有内容时待阅卷，空白时得零分", () => {
    const question = {
        type: "open_ended",
        points: 25,
    };

    // 正常作答，等待人工阅卷
    assert.equal(gradeAnswer(question, "答案"), null);

    // 仅输入空格
    assert.equal(gradeAnswer(question, "    "), 0);

    // 未作答
    assert.equal(gradeAnswer(question, null), 0);
});

// 测试标准答案配置错误
test("标准答案不存在于选项中时抛出异常", () => {
    const question = {
        type: "single_choice",
        correctAnswer: "D",
        points: 25,
        options,
    };

    assert.throws(() => gradeAnswer(question, "A"), /单选题标准答案无效/);
});

// 测试分值配置
test("支持小数分值，拒绝非法分值", () => {
    const question = {
        type: "true_false",
        correctAnswer: true,
        points: 2.5,
    };

    assert.equal(gradeAnswer(question, true), 2.5);

    assert.throws(
        () => gradeAnswer({ ...question, points: 0 }, true),
        /题目分值配置错误/,
    );
});
