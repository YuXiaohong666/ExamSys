<template>
    <main class="login-page">
        <div class="login-panel">
            <el-form
                class="form-login"
                :model="form"
                label-position="top"
                label-width="250px"
                style="max-width: 250px"
            >
                <el-form-item label="考生号">
                    <el-input v-model="form.account" />
                </el-form-item>
                <el-form-item label="密码">
                    <el-input v-model="form.password" type="password" />
                </el-form-item>
                <el-form-item>
                    <el-button type="primary" @click="onSubmit">登录</el-button>
                </el-form-item>
            </el-form>
        </div>
    </main>
</template>

<script lang="ts" setup>
import { ElMessage } from 'element-plus';
import { reactive } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();

// do not use same name with ref
const form = reactive({
    account: '',
    password: '',
});

const onSubmit = () => {
    // 向服务器发送登录请求
    const params = new URLSearchParams({
        account: form.account,
        password: form.password,
    });
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `/api/student/login`);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.onreadystatechange = () => {
        if (xhr.readyState === 4) {
            if (xhr.status === 200) {
                // 登录成功，跳转到考试页面
                console.log('登录成功，进入考试界面');
                ElMessage.success('登录成功');
                void router.replace({ name: 'ExamList' });
            } else {
                ElMessage.error('账号或密码错误');
            }
        }
    };
    xhr.send(
        JSON.stringify({
            account: form.account,
            password: form.password,
        })
    );
};
</script>
<style scoped>
.login-page {
    min-height: calc(100dvh - 2 * var(--app-padding));
    display: grid;
    place-items: center;
}

.login-panel {
    width: min(300px, 100%);
    min-height: 300px;
    padding: 16px;
    display: flex;
    justify-content: center;
    align-items: center;
    box-shadow: var(--el-box-shadow);
}

.form-login {
    display: flex;
    flex-direction: column;
    align-items: center;
}
</style>
