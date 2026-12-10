import {useState} from "react";
import {Link} from "react-router";
import {ArrowLeft, CheckCircle} from "lucide-react";
import {resetPassword, sendFindPwOtp, verifyFindPwOtp} from "@/api/auth/auth.service";
import {OtpVerificationPanel} from "@/app/components/ui/otp-vertification-panel"; // 💡 공통 패널 사용
import {PasswordStrengthBar} from "@/pages/auth/register/shared";

const inputCls =
    "w-full rounded-xl border border-border bg-white px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-4 focus:ring-blue-100 placeholder:text-slate-400 disabled:bg-muted/40 disabled:text-muted-foreground/60 disabled:cursor-not-allowed";

function isValidEmail(v: string) {
    return /\S+@\S+\.\S+/.test(v);
}

export function FindPw() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [step, setStep] = useState<"form" | "reset" | "success">("form");
    const [otpSent, setOtpSent] = useState(false);
    const [sendingOtp, setSendingOtp] = useState(false);
    const [verifying, setVerifying] = useState(false);
    const [resetting, setResetting] = useState(false);
    const [error, setError] = useState("");

    const [resetToken, setResetToken] = useState("");

    const isPasswordValid =
        newPassword.length >= 8 &&
        /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*#?&])[A-Za-z\d@$!%*#?&]{8,}$/.test(newPassword);

    const pwMismatch = !!confirmPassword && newPassword !== confirmPassword;

    const canSendOtp = name.trim().length > 0 && isValidEmail(email) && !sendingOtp && !otpSent;

    const handleEmailChange = (v: string) => {
        setEmail(v);
        if (otpSent) {
            setOtpSent(false);
            setError("");
        }
    };

    const handleSendOtp = async () => {
        if (!canSendOtp) return;
        setError("");
        setSendingOtp(true);
        try {
            await sendFindPwOtp({name: name.trim(), email: email.trim()});
            setOtpSent(true);
        } catch (e: any) {
            setError(e.response?.data?.message || "인증번호 발송에 실패했습니다.");
        } finally {
            setSendingOtp(false);
        }
    };

    const handleVerify = async (code: string) => {
        setError("");
        setVerifying(true);
        try {
            const res = await verifyFindPwOtp({email: email.trim(), code});
            setResetToken(res.resetToken);
            setStep("reset"); // 검증 성공 시 새 비밀번호 설정 단계로 탈출!
        } catch (e: any) {
            setError(e.response?.data?.message || "인증번호가 일치하지 않습니다.");
        } finally {
            setVerifying(false);
        }
    };

    const handleResetPassword = async () => {
        if (!isPasswordValid || resetting) return;
        setError("");
        setResetting(true);
        try {
            await resetPassword({resetToken, newPassword});
            setStep("success");
        } catch (e: any) {
            setError(e.response?.data?.message || "비밀번호 변경에 실패했습니다.");
        } finally {
            setResetting(false);
        }
    };

    return (
        <>
            <Link to="/auth"
                  className="mb-7 inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-primary">
                <ArrowLeft size={14}/> 로그인
            </Link>

            <p className="mb-2 text-[10px] font-bold tracking-[0.16em] text-blue-600">계정 찾기</p>
            <h2 className="text-2xl font-extrabold tracking-tight text-foreground mb-2">비밀번호 찾기</h2>

            {/* ── [단계 1 & 2] 이름, 이메일 입력 및 본인인증 ── */}
            {step === "form" && (
                <div className="space-y-4">
                    <p className="mb-6 text-sm leading-6 text-muted-foreground">가입 시 등록한 이름과 이메일 주소로 본인 인증 후 비밀번호를 재설정할 수
                        있습니다.</p>
                    <div>
                        <label className="mb-2 block text-xs font-bold text-slate-700">이름</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="가입 시 등록한 이름"
                            disabled={otpSent}
                            className={`${inputCls} ${otpSent ? "bg-muted/30 text-muted-foreground/60" : ""}`}
                        />
                    </div>

                    <div>
                        <label className="mb-2 block text-xs font-bold text-slate-700">가입 이메일 (아이디)</label>
                        <div className="flex flex-col gap-2 sm:flex-row">
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => handleEmailChange(e.target.value)}
                                placeholder="your@company.com"
                                disabled={otpSent}
                                className={`${inputCls} ${otpSent ? "bg-muted/30 text-muted-foreground/60" : ""}`}
                            />
                            <button
                                type="button"
                                onClick={handleSendOtp}
                                disabled={!canSendOtp}
                                className={`min-h-11 w-full rounded-xl px-5 text-sm font-bold transition-colors text-white sm:w-auto sm:min-w-[96px] ${
                                    canSendOtp
                                        ? "bg-primary hover:bg-primary/90"
                                        : "bg-muted-foreground/30 cursor-not-allowed"
                                }`}
                            >
                                {sendingOtp ? "발송 중" : otpSent ? "발송완료" : "인증"}
                            </button>
                        </div>
                        {!otpSent && error &&
                            <p role="alert" className="mt-2 rounded-xl border border-rose-100 bg-rose-50 px-3.5 py-3 text-xs leading-5 text-rose-700">{error}</p>}
                    </div>

                    {/* 공통 패널 호출 및 데이터 주입 */}
                    {otpSent && (
                        <OtpVerificationPanel
                            targetValue={email}
                            timerResetTrigger={otpSent}
                            onVerify={handleVerify}
                            onResend={handleSendOtp}
                            verifying={verifying}
                            sendingOtp={sendingOtp}
                            error={error}
                        />
                    )}
                </div>
            )}

            {/* ── [단계 3] 새 비밀번호 설정 입력 폼 ── */}
            {step === "reset" && (
                <div className="space-y-4 animate-in fade-in duration-200">
                    <p className="text-sm text-muted-foreground mb-4">안전한 비밀번호로 새롭게 변경해 주세요. (영문, 숫자, 특수문자 조합 8자 이상)</p>
                    <div>
                        <label className="mb-2 block text-xs font-bold text-slate-700">새 비밀번호</label>
                        <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
                               placeholder="새 비밀번호 입력" className={inputCls}/>
                        <PasswordStrengthBar password={newPassword}/>
                        {newPassword && !isPasswordValid && (
                            <p className="text-xs text-amber-600 mt-1">
                                영문자, 숫자, 특수문자(@$!%*#?&)를 각각 최소 1자 이상 포함해야 합니다.
                            </p>
                        )}
                    </div>
                    <div>
                        <label className="mb-2 block text-xs font-bold text-slate-700">새 비밀번호 확인</label>
                        <input
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="새 비밀번호 재입력"
                            disabled={!isPasswordValid}
                            className={`${inputCls} ${pwMismatch ? "border-red-400" : ""} disabled:opacity-50`}
                        />
                        {pwMismatch && <p className="text-xs text-red-500 mt-1">비밀번호가 일치하지 않습니다.</p>}
                    </div>
                    <button type="button" onClick={handleResetPassword}
                            disabled={!isPasswordValid || !confirmPassword || pwMismatch || resetting}
                            className="mt-2 w-full rounded-xl bg-primary py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50">
                        {resetting ? "변경 처리 중..." : "비밀번호 변경 완료"}
                    </button>
                </div>
            )}

            {/* ── [단계 4] 최종 성공 화면 ── */}
            {step === "success" && (
                <div className="text-center py-6 px-2 animate-in fade-in duration-200">
                    <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-secondary">
                        <CheckCircle size={28} className="text-primary"/>
                    </div>
                    <h3 className="font-bold text-foreground mb-2">비밀번호 변경 완료</h3>
                    <p className="text-sm text-muted-foreground mb-6">비밀번호가 정상적으로 변경되었습니다.<br/>새로운 비밀번호로 다시 로그인해 주세요.
                    </p>
                    <Link to="/auth"
                          className="inline-block bg-primary text-white px-6 py-2.5 rounded-xl text-sm font-semibold w-full text-center">
                        로그인하러 가기
                    </Link>
                </div>
            )}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-1.5 border-t border-slate-100 pt-5 text-xs text-slate-500">
                <span>아이디가 기억나지 않으세요?</span>
                <Link to="/auth/find-id" className="font-bold text-blue-700 hover:text-blue-800">아이디 찾기</Link>
            </div>
        </>
    );
}
