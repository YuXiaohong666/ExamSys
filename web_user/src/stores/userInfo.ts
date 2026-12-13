import { ref } from 'vue';

export const getUserInfo = ref<{
    account: number;
    name: number;
} | null>(null);
