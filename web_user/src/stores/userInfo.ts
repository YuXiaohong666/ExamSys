import { ref } from 'vue';

export const getUserInfo = ref<{
    account: string;
    name: string;
} | null>(null);
