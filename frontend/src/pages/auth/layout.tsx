import {Navigate, Outlet, useLocation} from "react-router";
import {useAuthStore} from "@/store/useAuthStore";
import {type CSSProperties, useEffect} from "react";

export function AuthLayout() {
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
    const user = useAuthStore((state) => state.user);
    const isLoading = useAuthStore((state) => state.isLoading);
    const setLoading = useAuthStore((state) => state.setLoading);
    const location = useLocation();

    // ───────────────────────────────────────────
    // [추가] /auth 하위 페이지에 진입하면 전역 로딩 상태를 강제로 끕니다.
    // ───────────────────────────────────────────
    useEffect(() => {
        if (isLoading) {
            setLoading(false);
        }
    }, [isLoading, setLoading]);

    // 로딩 상태가 true인 동안만 잠깐 렌더링을 방류합니다. (위 Effect에 의해 즉시 false로 바뀜)
    if (isLoading) {
        return null;
    }

    // 이미 로그인된 상태라면 메인 페이지('/')로 리다이렉트
    if (isAuthenticated) {
        if (user?.role === "ADMIN") {
            return <Navigate to="/admin" replace/>;
        }
        if (user?.businessRole === "SELLER") {
            return <Navigate to="/seller" replace/>;
        }
        return <Navigate to="/" replace/>;
    }

    const isLoginPage = location.pathname === "/auth";
    const isRecoveryPage = location.pathname === "/auth/find-id" || location.pathname === "/auth/find-pw";
    const maxWidth = isRecoveryPage ? "max-w-[980px]" : "max-w-[1120px]";

    if (isLoginPage) {
        return <Outlet/>;
    }

    return (
        <div
            className="min-h-screen bg-[#f5f7fc] px-4 py-8 sm:px-6 sm:py-12"
            style={{
                "--primary": "#2868ff",
                "--primary-foreground": "#ffffff",
                "--secondary": "#eff6ff",
                "--secondary-foreground": "#17213d",
                "--muted": "#f1f5f9",
                "--muted-foreground": "#64748b",
                "--border": "#e2e8f0",
                "--ring": "#93c5fd",
            } as CSSProperties}
        >
            <div className={`${maxWidth} mx-auto flex min-h-[calc(100vh-4rem)] items-center py-2`}>
                <div className="grid w-full items-stretch gap-4 lg:grid-cols-[0.78fr_1.22fr] lg:gap-6">
                    <aside className="relative flex min-h-44 flex-col justify-between overflow-hidden rounded-[28px] bg-[#10234d] p-6 text-white shadow-[0_24px_60px_rgba(16,35,77,0.18)] sm:p-8 lg:p-9">
                        <div className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full border border-white/10" />
                        <div className="pointer-events-none absolute -bottom-24 -left-16 size-56 rounded-full bg-blue-500/20 blur-2xl" />
                        <div className="relative z-10">
                            <p className="text-[10px] font-bold tracking-[0.2em] text-blue-200">{isRecoveryPage ? "계정 도움" : "STYLEHUB BUSINESS"}</p>
                            <h1 className="mt-5 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl lg:mt-10">
                                {isRecoveryPage ? <>로그인 정보를<br className="hidden lg:block"/> 확인할까요?</> : <>패션 비즈니스를<br className="hidden lg:block"/> 시작할 준비를 해요.</>}
                            </h1>
                            <p className="mt-3 max-w-sm text-xs leading-6 text-blue-100/75 sm:text-sm">
                                {isRecoveryPage
                                    ? <>아이디를 찾거나 비밀번호를<br className="hidden lg:block"/> 다시 설정할 수 있어요.</>
                                    : "바이어와 브랜드에 맞는 계정으로 가입하고 도매 거래를 시작하세요."}
                            </p>
                        </div>
                        {!isRecoveryPage && <div className="relative z-10 mt-5 flex flex-wrap gap-2 lg:mt-auto lg:pt-10">
                            {["바이어", "브랜드·공급사", "사업자 회원"].map((label) => (
                                <span key={label} className="rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-[10px] font-semibold tracking-wide text-blue-50 sm:text-xs">{label}</span>
                            ))}
                        </div>}
                        {!isRecoveryPage && <p className="relative z-10 mt-5 hidden text-[10px] font-medium tracking-[0.12em] text-blue-200/60 lg:block">WHOLESALE BUSINESS, CONNECTED.</p>}
                    </aside>
                    <main className="flex min-w-0 flex-col justify-center rounded-[28px] border border-slate-200/80 bg-white px-5 py-6 shadow-[0_24px_80px_rgba(24,45,84,0.08)] sm:px-8 sm:py-9 lg:px-10 lg:py-10">
                        <Outlet />
                    </main>
                </div>
            </div>
        </div>
    );
}
