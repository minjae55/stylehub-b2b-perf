import {useEffect} from "react";
import {useAuthStore} from "./useAuthStore";

// 다른 탭의 로그인·로그아웃을 이 탭에 반영한다 (storage 이벤트는 값을 바꾼 탭이 아닌 다른 탭에서만 발생)
export function useAuthTabSync() {
    useEffect(() => {
        const onStorage = (e: StorageEvent) => {
            if (e.key !== "auth-storage") return;

            let isAuthenticated = false;
            try {
                isAuthenticated = JSON.parse(e.newValue ?? "")?.state?.isAuthenticated === true;
            } catch {
                isAuthenticated = false;
            }

            const onAuthPage = window.location.pathname.startsWith("/auth");
            if (!isAuthenticated && !onAuthPage) {
                useAuthStore.getState().clearUser();
                window.location.replace("/auth");
            } else if (isAuthenticated && onAuthPage) {
                window.location.replace("/");
            }
        };

        window.addEventListener("storage", onStorage);
        return () => window.removeEventListener("storage", onStorage);
    }, []);
}
