import {useEffect, useState} from "react";
import {useSearchParams} from "react-router";
import {login} from "@/api/auth/auth.service";
import {getMe} from "@/api/user/user.service";
import {useAuthStore} from "@/store/useAuthStore";
import {devLoginAccount} from "./DemoLoginButtons";

const LOCAL_ADMIN = {email: "admin@stylehub-test.com", password: "Password1234!"};

export function DevLogin() {
    const [params] = useSearchParams();
    const setUser = useAuthStore((state) => state.setUser);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const as = params.get("as");
        const rawNext = params.get("next") ?? (as === "admin" ? "/admin" : "/");
        const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";
        const account = as === "admin" ? LOCAL_ADMIN : devLoginAccount(as === "seller" ? "seller" : "buyer");

        login({email: account.email, password: account.password, rememberMe: false})
            .then(() => getMe())
            .then((user) => {
                setUser(user);
                window.location.replace(next);
            })
            .catch((err) => setError(err.response?.data?.message ?? "로그인에 실패했어요. 백엔드가 켜져 있는지 확인하세요."));
    }, [params, setUser]);

    return (
        <p className="p-8 text-sm text-muted-foreground">
            {error ?? "개발용 계정으로 로그인하는 중..."}
        </p>
    );
}
