<template>
    <div
        class="inline-flex"
        h="30"
        w="30"
        m="2"
        :style="{
            boxShadow: `var(--el-box-shadow)`,
        }"
    >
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
                <el-input v-model="form.password" />
            </el-form-item>
            <el-form-item>
                <router-link to="/">回到首页</router-link>
                <el-button type="primary" @click="onSubmit">登录</el-button>
            </el-form-item>
        </el-form>
    </div>
</template>

<script lang="ts" setup>
import { reactive } from 'vue';
import { RouterLink } from 'vue-router';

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
    xhr.open('GET', `/api/student/login?${params}`);
    xhr.onreadystatechange = () => {
        if (xhr.readyState === 4) {
            if (xhr.status === 200) {
                // 登录成功，跳转到考试页面
                console.log('登录成功，进入考试界面');
            }
        }
    };
    xhr.send();
};
</script>
<style scoped>
.inline-flex {
    width: 300px;
    height: 300px;
    display: flex;
    justify-content: center;
    align-items: center;
}

.form-login {
    display: flex;
    flex-direction: column;
    align-items: center;
}
</style>
