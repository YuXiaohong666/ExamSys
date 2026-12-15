<template>
    <div class="container">
        <div class="title"><h1>ExamSys后台管理系统</h1></div>
        <div class="form">
            <n-input
                v-model:value="loginInfo.account"
                type="text"
                placeholder="请输入账号"
            />
            <n-input
                v-model:value="loginInfo.password"
                type="password"
                show-password-on="mousedown"
                placeholder="请输入密码"
            />

            <n-button type="primary" class="btn" @click="login">
                登录
            </n-button>
        </div>
    </div>
</template>

<script setup lang="ts">
import { adminInfo } from "@/store/adminInfo";
import { useMessage } from "naive-ui";
import { reactive } from "vue";
const loginInfo = reactive({ account: "", password: "" });
const message = useMessage();
import { useRouter } from "vue-router";

const router = useRouter();

async function login() {
    try {
        const response = await fetch("/api/admin/login", {
            method: "post",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(loginInfo),
        });

        const data = await response.json();

        if (!response.ok) {
            message.error(data.message || "登录失败");
            return;
        }
        message.success("登录成功");
        router.replace({ name: "home" });

        console.log(data);
    } catch (error) {
        console.error(error);
        message.error("请求失败或服务器响应异常");
    }
}
</script>
<style scoped>
.container {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    min-height: 100vh;
    gap: 30px;
}

.form {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 350px;
    gap: 20px;
}

.btn {
    width: 150px;
}
</style>
