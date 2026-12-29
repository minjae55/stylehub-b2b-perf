import {Link, Navigate} from "react-router";
import {useAuthStore} from "@/store/useAuthStore";
import {Support} from "./Support";

// 로그인 화면의 "고객센터"로 들어온 비로그인 사용자용. 사이트 헤더·푸터 없이 로그인 화면으로만 돌아갈 수 있다.
export function GuestSupport() {
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
    if (isAuthenticated) return <Navigate to="/support" replace/>;

    return (
        <div className="flex min-h-svh flex-col bg-[#f7f8fc] text-slate-900">
            <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
                <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">
                    <Link to="/auth" aria-label="로그인 화면으로" className="text-[22px] font-extrabold tracking-[-0.03em]">
                        Style<span className="text-blue-600">Hub</span>
                    </Link>
                    <nav aria-label="계정" className="flex items-center gap-5 text-sm font-medium text-slate-600">
                        <Link to="/auth" className="transition hover:text-slate-900">로그인</Link>
                        <Link to="/auth/register" className="font-semibold text-slate-900 transition hover:text-blue-700">회원가입</Link>
                    </nav>
                </div>
            </header>
            <Support guest/>
        </div>
    );
}
