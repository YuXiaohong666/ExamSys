<template>
    <main class="login-page">
        <div class="login-panel">
            <div class="intro">
                <div class="brand"><el-icon><Reading /></el-icon>ExamSys</div>
                <p>在线考试系统</p>
                <svg viewBox="0 0 420 306" class="illustration" aria-hidden="true">
                    <defs>
                        <linearGradient id="paper" x2="0.3" y2="1">
                            <stop stop-color="#fff" />
                            <stop offset="1" stop-color="#dceaff" />
                        </linearGradient>
                        <linearGradient id="pencil" x2="1" y2="0">
                            <stop stop-color="#ffe597" />
                            <stop offset="1" stop-color="#ffb54b" />
                        </linearGradient>
                    </defs>
                    <circle cx="211" cy="164" r="140" fill="#fff" opacity=".07" />
                    <ellipse cx="210" cy="164" rx="203" ry="80" transform="rotate(-23 210 164)"
                        fill="none" stroke="#c2dbff" opacity=".5" stroke-dasharray="4 6" />
                    <g fill="#cde4ff">
                        <path d="M66 52l4 12 12 4-12 4-4 12-4-12-12-4 12-4zM347 180l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" />
                        <circle cx="97" cy="254" r="4" />
                        <circle cx="327" cy="34" r="5" />
                    </g>
                    <ellipse cx="212" cy="274" rx="136" ry="14" fill="#143fa4" opacity=".3" />
                    <g transform="rotate(-12 202 160)">
                        <rect x="121" y="49" width="169" height="219" rx="16" fill="#1949b8" />
                        <rect x="116" y="42" width="169" height="219" rx="16" fill="#96baff" />
                        <rect x="126" y="48" width="151" height="204" rx="10" fill="url(#paper)" />
                        <rect x="164" y="34" width="76" height="24" rx="8" fill="#567fec" />
                        <rect x="173" y="39" width="58" height="9" rx="4" fill="#b4d2ff" />
                        <path d="M151 85h97" stroke="#3768d7" stroke-width="10" stroke-linecap="round" />
                        <path d="M181 119h66m-66 35h50m-50 35h63m-63 35h39"
                            stroke="#b4ccfa" stroke-width="8" stroke-linecap="round" />
                        <g stroke="#668fe6" fill="none" stroke-width="2">
                            <rect x="145" y="109" width="20" height="20" rx="5" />
                            <rect x="145" y="144" width="20" height="20" rx="5" />
                            <rect x="145" y="179" width="20" height="20" rx="5" />
                            <rect x="145" y="214" width="20" height="20" rx="5" />
                        </g>
                        <path d="M150 117l6 6 13-15m-19 44 6 6 13-15m-19 44 6 6 13-15"
                            stroke="#285add" stroke-width="4" stroke-linecap="round" fill="none" />
                    </g>
                    <g transform="rotate(32 299 148)">
                        <rect x="286" y="52" width="29" height="160" rx="5" fill="url(#pencil)" />
                        <rect x="286" y="52" width="29" height="24" rx="6" fill="#ff9588" />
                        <path d="M286 78h29" stroke="#f0f5ff" stroke-width="10" />
                        <path d="M294 84v123" stroke="#ffedac" stroke-width="5" />
                        <path d="M286 209h29l-14.5 34z" fill="#ffeac1" />
                        <path d="M295 230h11l-5.5 13z" fill="#274480" />
                    </g>
                    <g transform="translate(102 203)">
                        <circle cx="3" cy="6" r="44" fill="#1849ad" opacity=".45" />
                        <circle r="43" fill="#b6d5ff" />
                        <circle r="36" fill="#f5faff" />
                        <path d="M0-20V0l16 9" fill="none" stroke="#305dc6" stroke-width="6" stroke-linecap="round" />
                        <circle r="5" fill="#ffb447" />
                    </g>
                </svg>
            </div>

            <section class="login-form" aria-labelledby="login-title">
                <h1 id="login-title">考生登录</h1>
                <p>请使用管理员分配的考生号和密码登录</p>
                <el-form :model="form" label-position="top" size="large" @submit.prevent="onSubmit">
                    <el-form-item label="考生号">
                        <el-input v-model="form.account" name="account" autocomplete="username"
                            placeholder="请输入考生号" clearable>
                            <template #prefix><el-icon><User /></el-icon></template>
                        </el-input>
                    </el-form-item>
                    <el-form-item label="密码">
                        <el-input v-model="form.password" name="password" type="password"
                            autocomplete="current-password" placeholder="请输入密码" show-password>
                            <template #prefix><el-icon><Lock /></el-icon></template>
                        </el-input>
                    </el-form-item>
                    <el-button type="primary" native-type="submit" :loading="loading">
                        {{ loading ? '正在登录…' : '登录' }}
                    </el-button>
                </el-form>
            </section>
        </div>
    </main>
</template>

<script lang="ts" setup>
import { ElMessage } from 'element-plus';
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();
const loading = ref(false);
const form = reactive({ account: '', password: '' });

function onSubmit() {
    if (loading.value) return;
    if (!form.account.trim() || !form.password) {
        ElMessage.warning('请输入考生号和密码');
        return;
    }

    loading.value = true;
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/student/login');
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.onload = () => {
        if (xhr.status === 200) {
            ElMessage.success('登录成功');
            void router.replace({ name: 'ExamList' });
        } else {
            ElMessage.error(xhr.status === 401 ? '账号或密码错误' : '登录失败，请稍后重试');
        }
    };
    xhr.onerror = () => ElMessage.error('无法连接服务器，请检查网络后重试');
    xhr.onloadend = () => {
        loading.value = false;
    };
    xhr.send(JSON.stringify({ account: form.account, password: form.password }));
}
</script>

<style scoped>
:global(#app:has(.login-page)) {
    max-width: none;
    padding: 0;
}

.login-page {
    min-height: 100dvh;
    display: grid;
    place-items: center;
    padding: 32px 24px;
    background:
        radial-gradient(ellipse at top left, #e1edff, transparent 58%),
        radial-gradient(ellipse at bottom right, #e3ebff, transparent 55%),
        #f5f8fe;
    color: #192940;
}

.login-panel {
    width: min(940px, 100%);
    display: grid;
    grid-template-columns: 46% 54%;
    background: white;
    border-radius: 24px;
    overflow: hidden;
    box-shadow: 0 24px 70px #24468a1a, 0 3px 12px #24468a08;
}

.intro {
    position: relative;
    min-height: 510px;
    padding: 44px;
    color: white;
    background: linear-gradient(140deg, #2049ae 0%, #3869de 55%, #598bf9 100%);
}
.brand {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 24px;
    font-weight: 750;
}
.brand .el-icon { font-size: 30px; }
.intro p { margin-top: 24px; font-size: 30px; font-weight: 650; letter-spacing: .06em; }
.illustration { position: absolute; width: 96%; left: 2%; bottom: 24px; }
.login-form {
    align-self: center;
    padding: 52px clamp(36px, 5vw, 72px);
    min-width: 0;
}
.login-form h1 { font-size: 29px; font-weight: 700; }
.login-form p { color: #60728d; margin: 6px 0 30px; font-size: 14px; }
.login-form :deep(.el-form-item) { margin-bottom: 22px; }
.login-form :deep(.el-form-item__label) { color: #30425e; font-weight: 600; }
.login-form :deep(.el-input__wrapper) { border-radius: 10px; min-height: 48px; }
.login-form :deep(.el-input__wrapper.is-focus) {
    box-shadow: inset 0 0 0 1px #315fd6, 0 0 0 3px #eaf1ff;
}
.login-form :deep(.el-input__prefix) { font-size: 18px; color: #7287a6; }
.login-form .el-button {
    --el-button-bg-color: #315fd6;
    --el-button-hover-bg-color: #254fc1;
    --el-button-active-bg-color: #2049ae;
    width: 100%;
    margin-top: 10px;
    border: none;
    height: 48px;
    border-radius: 10px;
    font-weight: 600;
    font-size: 16px;
    box-shadow: 0 6px 16px #315fd632;
}

@media (max-width: 730px) {
    .login-page { padding: 18px; }
    .login-panel { grid-template-columns: minmax(0, 1fr); max-width: 440px; border-radius: 18px; }
    .intro { min-height: 0; padding: 22px 26px; }
    .brand { font-size: 20px; gap: 6px; }
    .brand .el-icon { font-size: 24px; }
    .intro p { font-size: 16px; margin-top: 4px; }
    .illustration { width: 136px; left: auto; right: 4%; bottom: 0; }
    .login-form { padding: 28px 26px 36px; }
    .login-form h1 { font-size: 24px; }
    .login-form p { margin-bottom: 22px; }
}
@media (max-width: 355px) {
    .illustration { width: 100px; }
    .intro, .login-form { padding-inline: 18px; }
}
</style>
