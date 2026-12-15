<template>
    <n-layout has-sider class="admin-layout">
        <!-- 左侧导航栏 -->
        <n-layout-sider
            bordered
            :width="220"
            :collapsed="collapsed"
            :collapsed-width="64"
            collapse-mode="width"
        >
            <div class="logo">{{ collapsed ? "ES" : "ExamSys管理系统" }}</div>
            <n-menu
                :collapsed="collapsed"
                :collapsed-width="64"
                :collapsed-icon-size="22"
                :options="menuOption"
                :value="String(route.name)"
                @update:value="handleMenuSelect"
            ></n-menu>
        </n-layout-sider>
        <!-- 右侧布局 -->
        <n-layout class="main-layout">
            <!-- 顶部导航栏 -->
            <n-layout-header bordered class="header">
                <!-- 折叠按钮 -->
                <n-button
                    quaternary
                    :aria-label="collapsed ? '展开侧边栏' : '折叠侧边栏'"
                    @click="collapsed = !collapsed"
                >
                    <template #icon>
                        <n-icon size="22">
                            <MenuOutline />
                        </n-icon>
                    </template>
                </n-button>
                <!-- 面包屑导航 -->
                <n-breadcrumb>
                    <n-breadcrumb-item
                        @click="router.push({ name: 'dashboard' })"
                        >首页</n-breadcrumb-item
                    >
                    <n-breadcrumb-item
                        v-for="(item, index) in breadcrumbs"
                        :key="index"
                        >{{ item }}</n-breadcrumb-item
                    >
                </n-breadcrumb>

                <!-- 管理员信息 -->
                <div class="admin-info">
                    <n-dropdown
                        trigger="click"
                        :options="adminOptions"
                        @select="handleAdminSelect"
                    >
                        <n-button quaternary>
                            <n-avatar round :size="34" color="#18a058">
                                {{
                                    (
                                        adminInfo?.name || adminInfo?.account
                                    )?.charAt(0)
                                }}
                            </n-avatar>
                            <span class="admin-name">
                                {{ adminInfo?.name || adminInfo?.account }}
                            </span>
                            <span>▼</span>
                        </n-button></n-dropdown
                    >
                </div>
            </n-layout-header>
            <!-- 主体内容区域 -->
            <n-layout-content content-style="padding: 24px;">
                <RouterView />
            </n-layout-content>

            <!-- 底部版权信息 -->
            <n-layout-footer>Copyright ®️ 2026 ExamSys</n-layout-footer>
        </n-layout>
    </n-layout>
</template>

<script setup lang="ts">
import { NIcon, useMessage } from "naive-ui";
import { computed, h, ref, type Component } from "vue";

import { adminInfo } from "@/store/adminInfo";
import {
    BarChartOutline,
    ClipboardOutline,
    CreateOutline,
    DocumentTextOutline,
    HomeOutline,
    LibraryOutline,
    MenuOutline,
    PeopleOutline,
    SettingsOutline,
} from "@vicons/ionicons5";
import type { DropdownOption, MenuOption } from "naive-ui";
import { RouterView, useRoute, useRouter } from "vue-router";
const router = useRouter();
const route = useRoute();
const message = useMessage();
const collapsed = ref(false);

function renderIcon(icon: Component) {
    return () =>
        h(NIcon, null, {
            default: () => h(icon),
        });
}

const menuOption: MenuOption[] = [
    {
        label: "工作台",
        key: "dashboard",
        icon: renderIcon(HomeOutline),
    },
    {
        label: "考生管理",
        key: "students",
        icon: renderIcon(PeopleOutline),
    },
    {
        label: "题库管理",
        key: "question-management",
        icon: renderIcon(LibraryOutline),
        children: [
            {
                label: "试题列表",
                key: "questions",
            },
            {
                label: "试题分类",
                key: "question-categories",
            },
        ],
    },
    {
        label: "试卷管理",
        key: "papers",
        icon: renderIcon(DocumentTextOutline),
    },
    {
        label: "考试管理",
        key: "exam-monitor",
        icon: renderIcon(ClipboardOutline),
        children: [
            {
                label: "考试列表",
                key: "exams",
            },
            {
                label: "考试监控",
                key: "exams-monitor",
            },
        ],
    },
    {
        label: "阅卷管理",
        key: "grading",
        icon: renderIcon(CreateOutline),
    },
    {
        label: "成绩管理",
        key: "results",
        icon: renderIcon(BarChartOutline),
    },
    {
        label: "系统管理",
        key: "system-management",
        icon: renderIcon(SettingsOutline),
        children: [
            {
                label: "管理员管理",
                key: "system-admins",
            },
            {
                label: "操作日志",
                key: "system-logs",
            },
            {
                label: "系统设置",
                key: "system-settings",
            },
        ],
    },
];

const breadcrumbs = computed(() => {
    const currentKey = route.name;

    for (const item of menuOption) {
        // 匹配一级菜单
        if (item.key === currentKey) {
            return [item.label];
        }

        // 匹配二级菜单
        if (item.children) {
            const child = item.children.find(
                (child) => child.key === currentKey,
            );

            if (child) {
                return [item.label, child.label];
            }
        }
    }
    return [];
});

const adminOptions: DropdownOption[] = [
    {
        label: "个人中心",
        key: "profile",
    },
    {
        label: "修改密码",
        key: "password",
    },
    {
        type: "divider",
        key: "divider",
    },
    {
        label: "退出登录",
        key: "logout",
    },
];

function handleMenuSelect(key: string) {
    router.push({ name: key });
}

function handleAdminSelect(key: string) {
    switch (key) {
        case "profile":
            console.log("个人中心");
            break;
        case "password":
            console.log("修改密码");
            break;

        case "logout":
            logout();
            break;
    }
}

async function logout() {
    try {
        const response = await fetch("/api/admin/logout", { method: "post" });
        if (!response.ok) {
            message.error("退出登录失败");
            return;
        }

        adminInfo.value = null;

        message.success("退出登录成功");

        await router.replace({ name: "login" });
    } catch (error) {
        console.error(error);
        message.error("网络异常，请稍后重试");
    }
}
</script>

<style scoped>
.admin-layout {
    height: 100vh;
}

.main-layout :deep(> .n-layout-scroll-container) {
    display: flex;
    flex-direction: column;
}

.header {
    height: 64px;
    display: flex;
    align-items: center;
    padding: 0 24px;
    gap: 16px;
}

.n-layout-content {
    flex: 1;
    min-height: 0;
    background-color: #f5f6fa;
}

.footer {
    height: 48px;
    display: flex;
    align-items: center;
    justify-self: center;
}

.logo {
    height: 64px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
    font-weight: bold;
    white-space: nowrap;
    overflow: hidden;
    border-bottom: 1px solid #efeff5;
    box-sizing: border-box;
}

.admin-info {
    margin-left: auto;
    display: flex;
    align-items: center;
}

.admin-name {
    margin: 0 10px;
    font-size: 14px;
    font-weight: 500;
}
</style>
