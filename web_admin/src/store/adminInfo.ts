import { ref } from "vue";

interface AdminInfo {
    id: number;
    account: string;
    name: string;
}

export const adminInfo = ref<AdminInfo | null>(null);
