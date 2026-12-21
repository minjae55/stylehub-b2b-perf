import React, {useRef, useState} from "react";
import {Link} from "react-router";
import {AlertCircle, ArrowRight, Eye, EyeOff} from "lucide-react";
import {useAuthStore} from "@/store/useAuthStore";
import {getMe} from "@/api/user/user.service";
import {login} from "@/api/auth/auth.service";
import {DemoLoginButtons, hasQuickLogin} from "./DemoLoginButtons";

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
        <div className="flex min-h-svh flex-col bg-[#f4f6f9] text-slate-900">
            <header className="border-b border-slate-200 bg-white">
                <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">
                    <Link to="/" aria-label="StyleHub 홈" className="text-2xl font-extrabold tracking-tighter">
                        Style<span className="text-blue-600">Hub</span>
                    </Link>
                    <nav aria-label="서비스 메뉴" className="flex flex-wrap justify-end gap-x-4 gap-y-1 text-xs font-semibold text-slate-600 sm:gap-x-6 sm:text-sm">
                        <Link to="/products" className="hover:text-blue-700">도매 상품</Link>
                        <Link to="/suppliers" className="hover:text-blue-700">공급업체</Link>
                        <Link to="/support" className="hover:text-blue-700">고객 지원</Link>
                    </nav>
                </div>
            </header>

            <main className="mx-auto w-full max-w-7xl grow px-4 py-6 sm:px-8 sm:py-9">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    <section className="relative isolate flex min-h-[245px] items-center overflow-hidden bg-[#e9eef6] sm:min-h-[290px] lg:min-h-[345px]">
                        <img
                            src="/images/hero-fashion-business.webp"
                            alt=""
                            fetchPriority="high"
                            className="absolute inset-0 -z-10 h-full w-full object-cover object-[63%_center] sm:object-[68%_24%]"
                        />
                        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#edf2fc_0%,#edf2fce8_31%,#edf2fc55_59%,transparent_82%)] sm:bg-[linear-gradient(90deg,#eef2fd9c_0%,#eef2fd45_34%,transparent_57%)]"/>
                        <div className="max-w-[64%] px-5 py-9 sm:max-w-[52%] sm:px-10 lg:px-16">
                            <p className="mb-3 text-[10px] font-bold tracking-[0.14em] text-blue-800 sm:text-xs">STYLEHUB FOR FASHION BUSINESS</p>
                            <h1 className="text-[28px] break-keep font-extrabold leading-tight tracking-tight text-slate-950 sm:text-3xl lg:text-[42px]">
                                좋은 상품을 찾는 일부터 거래를 시작하는 순간까지
                            </h1>
                            <p className="mt-3 break-keep text-xs leading-relaxed text-slate-700 sm:max-w-sm sm:text-sm">
                                브랜드와 바이어를 잇는 패션 도매 플랫폼, StyleHub에서 소싱부터 거래까지 이어가세요.
                            </p>
                        </div>
                    </section>

                    <div className={hasQuickLogin ? "grid lg:grid-cols-2" : "grid"}>
                        <section aria-labelledby="login-heading" className="flex items-center px-5 py-7 sm:px-10 lg:px-16">
                            <form onSubmit={handleLogin} className={hasQuickLogin ? "w-full" : "mx-auto w-full max-w-[460px]"}>
                                <h2 id="login-heading" className="mb-5 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-[28px]">로그인</h2>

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
                                            placeholder="이메일을 입력하세요"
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

                                <div className="mt-4 text-center text-sm">
                                    <Link to="/auth/register" className="font-semibold text-slate-600 transition hover:text-blue-700">
                                        회원가입
                                    </Link>
                                </div>
                            </form>
                        </section>
                        <DemoLoginButtons
                            disabled={loading}
                            onLogin={(email, password) => submitLogin(email, password, false)}
                        />
                    </div>
                </div>
            </main>

            <footer className="mx-auto w-full max-w-7xl px-4 pb-5 text-xs text-slate-500 sm:px-8">
                <div className="flex flex-wrap justify-between gap-3 border-t border-slate-200 pt-4">
                    <span>© StyleHub</span>
                    <span><a href="#" className="hover:text-slate-700">이용약관</a> · <a href="#" className="hover:text-slate-700">개인정보처리방침</a></span>
                </div>
            </footer>
        </div>
    );
}
