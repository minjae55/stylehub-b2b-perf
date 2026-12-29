import React, {useRef, useState} from "react";
import {Link} from "react-router";
import {AlertCircle, ArrowRight, Check, Eye, EyeOff} from "lucide-react";
import {useAuthStore} from "@/store/useAuthStore";
import {getMe} from "@/api/user/user.service";
import {login} from "@/api/auth/auth.service";
import {DemoLoginButtons, hasQuickLogin, isDemoMode} from "./DemoLoginButtons";

export function Login() {
    const [showPassword, setShowPassword] = useState(false);
    const [form, setForm] = useState({email: "", password: "", remember: false});
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [tab, setTab] = useState<"demo" | "login">(hasQuickLogin ? "demo" : "login");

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
        <div className="flex min-h-svh flex-col bg-[#f4f6f9] text-slate-900">
            <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
                <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">
                    <Link to="/" aria-label="StyleHub 홈" className="text-[22px] font-extrabold tracking-[-0.03em]">
                        Style<span className="text-blue-600">Hub</span>
                    </Link>
                    <nav aria-label="로그인 도움" className="flex items-center gap-5 text-sm font-medium text-slate-600">
                        <Link to="/support" className="transition hover:text-slate-900">고객센터</Link>
                        <Link to="/auth/register" className="font-semibold text-slate-900 transition hover:text-blue-700">회원가입</Link>
                    </nav>
                </div>
            </header>

            <main className="mx-auto w-full max-w-7xl grow px-4 py-6 sm:px-8 sm:py-9">
                <div className="grid overflow-hidden rounded-2xl border border-slate-200 bg-white lg:min-h-[640px] lg:grid-cols-[1.05fr_1fr]">
                    <section className="relative isolate flex min-h-[260px] items-end overflow-hidden bg-[#eef1f5]">
                        <img
                            src="/images/hero-fashion-business.webp"
                            alt=""
                            fetchPriority="high"
                            className="absolute inset-0 -z-10 h-full w-full object-cover object-[64%_center]"
                        />
                        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,transparent_42%,rgba(15,23,42,0.72)_100%)]"/>
                        <div className="px-6 py-8 text-white sm:px-10 sm:py-10">
                            <p className="mb-2.5 text-[10px] font-bold tracking-[0.14em] text-blue-200 sm:text-xs">STYLEHUB FOR FASHION BUSINESS</p>
                            <h1 className="break-keep text-[26px] font-extrabold leading-tight tracking-tight sm:text-3xl lg:text-[34px]">
                                좋은 상품을 찾는 일부터<br/>거래를 시작하는 순간까지
                            </h1>
                            <p className="mt-3 max-w-sm break-keep text-xs leading-relaxed text-slate-200 sm:text-sm">
                                브랜드와 바이어를 잇는 패션 도매 플랫폼, StyleHub에서 소싱부터 거래까지 이어가세요.
                            </p>
                        </div>
                    </section>

                    <section aria-labelledby="login-heading" className="flex items-center px-5 py-8 sm:px-10 lg:px-14">
                        <div className="mx-auto w-full max-w-[440px]">
                            {hasQuickLogin && (
                                <div role="tablist" aria-label="시작 방법" className="mb-7 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-sm font-bold">
                                    {(["demo", "login"] as const).map((key) => (
                                        <button
                                            key={key}
                                            type="button"
                                            role="tab"
                                            aria-selected={tab === key}
                                            onClick={() => setTab(key)}
                                            className={`h-10 rounded-lg transition ${tab === key ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
                                        >
                                            {key === "demo" ? "체험하기" : "로그인"}
                                        </button>
                                    ))}
                                </div>
                            )}
                            {tab === "demo" ? (
                                <div>
                                    <h2 id="login-heading" className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-[28px]">
                                        {isDemoMode ? "어떤 쪽으로 둘러볼까요?" : "로컬 개발용 바로 로그인"}
                                    </h2>
                                    <p className="mb-5 mt-1.5 text-sm text-slate-500">회원가입 없이 체험 계정으로 바로 들어가요.</p>
                                    <DemoLoginButtons
                                        disabled={loading}
                                        onLogin={(email, password) => submitLogin(email, password, false)}
                                    />
                                    {error && (
                                        <p role="alert" aria-live="polite" className="mt-4 flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-3 py-3 text-xs font-medium text-blue-800">
                                            <AlertCircle size={15} className="shrink-0 text-blue-600"/>
                                            <span>{error}</span>
                                        </p>
                                    )}
                                    <p className="mt-8 border-t border-slate-100 pt-5 text-sm text-slate-500">
                                        이미 계정이 있나요?{" "}
                                        <button type="button" onClick={() => setTab("login")} className="font-bold text-blue-600 hover:text-blue-700">로그인</button>
                                    </p>
                                </div>
                            ) : (
                            <form onSubmit={handleLogin} className="w-full">
                                <h2 id="login-heading" className="mb-1.5 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-[28px]">로그인</h2>
                                <p className="mb-[22px] text-sm text-slate-500">StyleHub 계정으로 거래를 이어가세요.</p>

                                <div className="space-y-4">
                                    <div>
                                        <label htmlFor="login-email" className="mb-[7px] block text-[13px] font-semibold text-slate-700">이메일</label>
                                        <input
                                            id="login-email"
                                            ref={emailInputRef}
                                            type="email"
                                            name="email"
                                            autoComplete="email"
                                            value={form.email}
                                            onChange={handleChange}
                                            placeholder="이메일을 입력하세요"
                                            className="h-[52px] w-full rounded-[14px] border-[1.5px] border-transparent bg-[#f1f4f9] px-4 text-[15px] text-slate-900 outline-none transition placeholder:text-slate-400 hover:bg-[#eaeef5] focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-600/12"
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor="login-password" className="mb-[7px] block text-[13px] font-semibold text-slate-700">비밀번호</label>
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
                                                className="h-[52px] w-full rounded-[14px] border-[1.5px] border-transparent bg-[#f1f4f9] px-4 pr-11 text-[15px] text-slate-900 outline-none transition placeholder:text-slate-400 hover:bg-[#eaeef5] focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-600/12"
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
                                    <label className="flex cursor-pointer select-none items-center gap-2 text-[13px] text-slate-600">
                                        <input
                                            type="checkbox"
                                            checked={form.remember}
                                            onChange={(e) => setForm({...form, remember: e.target.checked})}
                                            className="peer sr-only"
                                        />
                                        <span aria-hidden="true" className="grid h-[18px] w-[18px] place-items-center rounded-md border-[1.5px] border-slate-300 bg-white text-white transition peer-checked:border-blue-600 peer-checked:bg-blue-600 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-600/30">
                                            <Check size={12} strokeWidth={3}/>
                                        </span>
                                        로그인 상태 유지
                                    </label>
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className={`group mt-5 flex h-[52px] w-full items-center justify-center gap-2 rounded-[14px] text-[15px] font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${isFormEmpty ? "bg-slate-200 text-slate-400" : "bg-blue-600 text-white shadow-[0_10px_24px_rgba(37,99,235,0.28)] hover:-translate-y-px hover:bg-blue-700"}`}
                                >
                                    {loading ? "로그인 중..." : "로그인"}
                                    {!loading && <ArrowRight size={16} className={isFormEmpty ? "" : "transition-transform group-hover:translate-x-1"}/>}
                                </button>

                                <nav aria-label="계정 도움" className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm font-medium text-slate-600">
                                    <Link to="/auth/find-id" className="transition hover:text-blue-700">아이디 찾기</Link>
                                    <span aria-hidden="true" className="text-slate-300">·</span>
                                    <Link to="/auth/find-pw" className="transition hover:text-blue-700">비밀번호 찾기</Link>
                                    <span aria-hidden="true" className="text-slate-300">·</span>
                                    <Link to="/auth/register" className="transition hover:text-blue-700">회원가입</Link>
                                </nav>
                            </form>
                            )}
                        </div>
                    </section>
                </div>
            </main>
        </div>
    );
}
