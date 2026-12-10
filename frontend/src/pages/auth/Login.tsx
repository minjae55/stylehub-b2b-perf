import React, {useRef, useState} from "react";
import {Link} from "react-router";
import {AlertCircle, ArrowRight, Eye, EyeOff} from "lucide-react";
import {useAuthStore} from "@/store/useAuthStore";
import {getMe} from "@/api/user/user.service";
import {login} from "@/api/auth/auth.service";
import {DemoLoginButtons} from "./DemoLoginButtons";
import btn_apple from "@/assets/btn_apple.png";
import btn_kakao from "@/assets/btn_kakao.png";
import btn_naver from "@/assets/btn_naver.png";

export function Login() {
    const [showPassword, setShowPassword] = useState(false);
    const [form, setForm] = useState({email: "", password: "", remember: false});
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const emailInputRef = useRef<HTMLInputElement>(null);
    const passwordInputRef = useRef<HTMLInputElement>(null);
    const setUser = useAuthStore((state) => state.setUser);

    const isFormEmpty = !form.email.trim() || !form.password.trim();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const {name, value, type, checked} = e.target;
        const fieldName = name as keyof typeof form;
        const fieldValue = type === "checkbox" ? checked : value;
        setForm((prev) => ({...prev, [fieldName]: fieldValue}));
    };

    const handleLogin = async (e: React.SubmitEvent) => {
        e.preventDefault();
        setError(null);
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(form.email)) {
            setError("올바른 이메일 형식을 입력해 주세요.");
            emailInputRef.current?.focus();
            return;
        }
        if (!form.email.trim()) {
            setError("이메일을 입력해주세요.");
            emailInputRef.current?.focus();
            return;
        }
        if (!form.password.trim()) {
            setError("비밀번호를 입력해주세요.");
            passwordInputRef.current?.focus();
            return;
        }

        await submitLogin(form.email, form.password, form.remember);
    };

    const submitLogin = async (email: string, password: string, rememberMe: boolean) => {
        setError(null);
        setLoading(true);
        try {
            await login({email, password, rememberMe});
            const user = await getMe();
            setUser(user);

            if (user.role === "ADMIN") {
                window.location.href = "/admin";
            } else if (user.businessRole === "SELLER") {
                window.location.href = "/seller";
            } else {
                window.location.href = "/";
            }
        } catch (err: any) {
            const responseData = err.response?.data;
            if (responseData?.code === "COMMON_001" && responseData?.data) {
                const errorDetail = responseData.data;
                const firstErrorKey = Object.keys(errorDetail)[0];
                setError(errorDetail[firstErrorKey]);
            } else {
                setError(
                    responseData?.message
                        ?? (err.response?.status === 401
                            ? "이메일 또는 비밀번호를 확인해 주세요."
                            : !err.response
                                ? "로그인 서버에 연결할 수 없어요. 잠시 후 다시 시도해 주세요."
                                : "로그인을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.")
                );
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#f5f7fc] text-slate-900">
            <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
                <Link to="/auth" className="flex flex-col leading-none" aria-label="StyleHub 로그인">
                    <span className="text-[22px] font-extrabold tracking-[-0.06em] text-slate-950">Style<span className="text-blue-600">Hub</span></span>
                    <span className="mt-1.5 text-[9px] font-bold tracking-[0.18em] text-slate-400">WHOLESALE FASHION</span>
                </Link>
                <span className="hidden rounded-full border border-blue-100 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 sm:inline-flex">사업자 회원 전용</span>
            </header>

            <main className="mx-auto flex max-w-7xl items-center px-4 pb-8 sm:px-8 sm:pb-12 lg:min-h-[calc(100vh-88px)]">
                <div className="grid w-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_80px_rgba(24,45,84,0.10)] lg:min-h-[760px] lg:grid-cols-[1.05fr_0.95fr]">
                    <section className="relative flex min-h-[260px] flex-col justify-end overflow-hidden bg-slate-200 sm:min-h-[320px] lg:min-h-[760px] lg:justify-center">
                        <img src="/images/hero-fashion-business.webp" alt="스타일허브 패션 비즈니스 파트너" className="absolute inset-0 h-full w-full object-cover object-[62%_center]" />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-blue-950/5 lg:bg-gradient-to-r lg:from-slate-950/65 lg:via-slate-950/20 lg:to-transparent" />
                        <div className="relative z-10 max-w-xl px-6 pb-7 pt-24 text-white sm:px-9 sm:pb-9 lg:px-12 lg:py-14">
                            <p className="text-[10px] font-bold tracking-[0.2em] text-blue-100 sm:text-xs">STYLEHUB FOR FASHION BUSINESS</p>
                            <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl lg:text-[38px]">
                                좋은 상품을 찾는 일부터<br className="hidden sm:block" /> 거래를 시작하는 순간까지
                            </h1>
                            <p className="mt-3 max-w-md text-xs leading-6 text-white/85 sm:text-sm">
                                브랜드와 바이어를 잇는 패션 도매 플랫폼, StyleHub에서 소싱부터 거래까지 이어가세요.
                            </p>
                            <div className="mt-5 flex flex-wrap gap-2 text-[10px] font-semibold sm:text-xs">
                                {["도매 상품 탐색", "MOQ·단가 비교", "소싱·견적 관리"].map((item) => (
                                    <span key={item} className="rounded-full border border-white/30 bg-white/10 px-3 py-1.5 text-white backdrop-blur-sm">{item}</span>
                                ))}
                            </div>
                        </div>
                    </section>

                    <section className="flex flex-col justify-center px-6 py-8 sm:px-10 sm:py-10 lg:px-14">
                        <form onSubmit={handleLogin} className="mx-auto w-full max-w-[390px]">
                            <div className="mb-7">
                                <p className="text-xs font-bold tracking-[0.12em] text-blue-600">WELCOME BACK</p>
                                <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-[28px]">로그인</h2>
                                <p className="mt-2 text-sm text-slate-500">등록한 계정으로 StyleHub를 이용하세요.</p>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-slate-700">이메일</label>
                                    <input
                                        id="login-email"
                                        ref={emailInputRef}
                                        type="email"
                                        name="email"
                                        autoComplete="email"
                                        value={form.email}
                                        onChange={handleChange}
                                        placeholder="name@example.com"
                                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-50"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold text-slate-700">비밀번호</label>
                                    <div className="relative">
                                        <input
                                            id="login-password"
                                            ref={passwordInputRef}
                                            type={showPassword ? "text" : "password"}
                                            name="password"
                                            autoComplete="current-password"
                                            value={form.password}
                                            onChange={handleChange}
                                            placeholder="비밀번호를 입력하세요"
                                            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pr-11 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-50"
                                        />
                                        <button
                                            type="button"
                                            aria-label={showPassword ? "비밀번호 숨기기" : "비밀번호 표시"}
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:text-slate-700"
                                        >
                                            {showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}
                                        </button>
                                    </div>
                                </div>
                                {error && (
                                    <p role="alert" aria-live="polite" className="flex h-12 items-center gap-2 overflow-hidden rounded-xl border border-blue-100 bg-blue-50 px-3 text-xs font-medium leading-4 text-blue-800">
                                        <AlertCircle size={15} className="shrink-0 text-blue-600" />
                                        <span className="line-clamp-2">{error}</span>
                                    </p>
                                )}
                            </div>

                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                                <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">
                                    <input
                                        type="checkbox"
                                        checked={form.remember}
                                        onChange={(e) => setForm({...form, remember: e.target.checked})}
                                        className="h-4 w-4 rounded border-slate-300 accent-blue-600"
                                    />
                                    로그인 상태 유지
                                </label>
                                <div className="flex items-center gap-2 text-xs text-slate-500">
                                    <Link to="/auth/find-id" className="transition hover:text-blue-700">아이디 찾기</Link>
                                    <span className="text-slate-300">·</span>
                                    <Link to="/auth/find-pw" className="transition hover:text-blue-700">비밀번호 찾기</Link>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className={`mt-5 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${isFormEmpty ? "bg-blue-300 hover:bg-blue-400" : "bg-blue-600 hover:bg-blue-700"}`}
                            >
                                {loading ? "로그인 중..." : "로그인"}
                                {!loading && <ArrowRight size={16}/>}
                            </button>

                            <DemoLoginButtons
                                disabled={loading}
                                onLogin={(email, password) => submitLogin(email, password, false)}
                            />

                            <div className="mt-6 flex items-center gap-3 text-[11px] text-slate-400">
                                <span className="h-px flex-1 bg-slate-200"/><span>간편 로그인</span><span className="h-px flex-1 bg-slate-200"/>
                            </div>
                            <div className="mt-3 flex justify-center gap-4">
                                <a href="https://nid.naver.com/nidlogin.login?mode=form&url=https://www.naver.com/" title="네이버 로그인" aria-label="네이버 로그인" className="grid h-14 w-14 place-items-center rounded-full border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:shadow-md">
                                    <img src={btn_naver} alt="" width="34" height="34" className="object-contain"/>
                                </a>
                                <a href="https://accounts.kakao.com/login/simple/?continue=https%3A%2F%2Fcs.kakao.com%2F&talk_login=#simpleLogin" title="카카오 로그인" aria-label="카카오 로그인" className="grid h-14 w-14 place-items-center rounded-full border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:shadow-md">
                                    <img src={btn_kakao} alt="" width="34" height="34" className="object-contain"/>
                                </a>
                                <a href="https://account.apple.com/sign-in" title="애플 로그인" aria-label="애플 로그인" className="grid h-14 w-14 place-items-center rounded-full border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:shadow-md">
                                    <img src={btn_apple} alt="" width="40" height="40" className="object-contain"/>
                                </a>
                            </div>

                            <div className="mt-7 border-t border-slate-100 pt-5 text-center">
                                <p className="text-sm text-slate-500">아직 계정이 없으신가요?</p>
                                <Link to="/auth/register" className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-blue-700 transition hover:text-blue-800">
                                    회원가입 <ArrowRight size={14}/>
                                </Link>
                            </div>
                        </form>
                    </section>
                </div>
            </main>

            <footer className="px-5 pb-5 text-center text-[11px] text-slate-400 sm:px-8">
                © 2026 StyleHub · <a href="#" className="transition hover:text-slate-600">이용약관</a> · <a href="#" className="transition hover:text-slate-600">개인정보처리방침</a>
            </footer>
        </div>
    );
}
