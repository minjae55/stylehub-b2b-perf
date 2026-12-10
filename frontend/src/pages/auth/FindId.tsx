import {useState} from "react";
import {Link} from "react-router";
import {ArrowLeft, CheckCircle} from "lucide-react";
import {sendFindIdOtp, verifyFindIdOtp} from "@/api/auth/auth.service";
import {OtpVerificationPanel} from "@/app/components/ui/otp-vertification-panel";
import {formatPhoneNumber} from "@/pages/auth/register/shared"; // 💡 방금 만든 패널 가져오기

const inputCls =
    "w-full rounded-xl border border-border bg-white px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-4 focus:ring-blue-100 placeholder:text-slate-400 disabled:bg-muted/40 disabled:text-muted-foreground/60";

export function FindId() {
    const [name, setName]             = useState("");
    const [phone, setPhone]           = useState("");

    const [otpSent, setOtpSent]       = useState(false);
    const [sendingOtp, setSendingOtp] = useState(false);
    const [verifying, setVerifying]   = useState(false);
    const [error, setError]           = useState("");
    const [step, setStep]             = useState<"form" | "result">("form");

    const [result, setResult] = useState<{ maskedEmail: string; createdAt: string } | null>(null);

    const phoneDigits = phone.replace(/\D/g, "");
    const phoneValid  = phoneDigits.length >= 10;
    const [phoneError, setPhoneError] = useState("");
    const [nameError, setNameError] = useState("");

    const canSendOtp = name.trim().length > 0 && phoneValid && !phoneError && !sendingOtp && !otpSent && !nameError;
    const handlePhoneChange = (v: string) => {
        const formatted = formatPhoneNumber(v);   // ← 포맷 적용
        setPhone(formatted);
        setPhoneError("");                         // 입력 중엔 에러 숨김
        if (otpSent) {
            setOtpSent(false);
            setError("");
        }
    };

    const handleNameBlur = () => {
        if (name && name.trim().length < 2) {
            setNameError("이름은 2자 이상 입력해 주세요.");
        }
    };

    const handlePhoneBlur = () => {
        if (phone && phoneDigits.length < 10) {
            setPhoneError("올바른 휴대폰 번호를 입력해 주세요.");
        }
    };

    const handleSendOtp = async () => {
        if (!canSendOtp) return;
        setError("");
        setSendingOtp(true);
        try {
            await sendFindIdOtp({ name: name.trim(), phone: phoneDigits });
            setOtpSent(true);
        } catch (e: any) {
            setError(e.message ?? "인증번호 발송에 실패했습니다.");
        } finally {
            setSendingOtp(false);
        }
    };

    const handleVerify = async (code: string) => {
        setError("");
        setVerifying(true);
        try {
            const res = await verifyFindIdOtp({ name: name.trim(), phone: phoneDigits, code });
            setResult(res);
            setStep("result");
        } catch (e: any) {
            setError(e.message ?? "인증번호가 일치하지 않습니다. 다시 확인해 주세요.");
        } finally {
            setVerifying(false);
        }
    };

    return (
        <>
            <Link to="/auth"
                  className="mb-7 inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-primary">
                <ArrowLeft size={14}/> 로그인
            </Link>

            <p className="mb-2 text-[10px] font-bold tracking-[0.16em] text-blue-600">계정 찾기</p>
            <h2 className="text-2xl font-extrabold tracking-tight text-foreground mb-2">아이디 찾기</h2>
            <p className="text-sm leading-6 text-muted-foreground mb-6">가입 시 등록한 이름과 휴대폰 번호로 아이디를 찾을 수 있습니다.</p>

            {step === "result" && result ? (
                <div className="text-center py-4 px-2">
                    <div className="w-14 h-14 bg-secondary rounded-full flex items-center justify-center mx-auto mb-4">
                        <CheckCircle size={28} className="text-primary" />
                    </div>
                    <h3 className="font-bold text-foreground mb-2">본인 인증이 완료되었습니다</h3>
                    <div className="bg-secondary border border-primary/20 rounded-xl p-4 mb-4 text-left">
                        <div className="text-xs text-muted-foreground mb-1">등록된 이메일 (아이디)</div>
                        <div className="font-mono font-semibold text-foreground">{result.maskedEmail}</div>
                        <div className="text-xs text-muted-foreground mt-2">
                            가입일: {new Date(result.createdAt).toLocaleDateString("ko-KR")}
                        </div>
                    </div>
                    <Link to="/auth"
                          className="bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-xl text-sm font-semibold inline-block">
                        로그인하기
                    </Link>
                </div>
            ) : (
                <div className="space-y-4">
                    <div>
                        <label className="mb-2 block text-xs font-bold text-slate-700">이름</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => {
                                setName(e.target.value);
                                setNameError("");
                            }}
                            onBlur={handleNameBlur}
                            placeholder="가입 시 등록한 이름"
                            disabled={otpSent}
                            className={`${inputCls} ${nameError ? "border-red-400 focus:border-red-400" : ""}`}
                        />
                        {nameError && (
                            <p className="text-xs text-red-500 mt-1.5">{nameError}</p>
                        )}
                    </div>

                    <div>
                        <label className="mb-2 block text-xs font-bold text-slate-700">휴대폰 번호</label>
                        <div className="flex flex-col gap-2 sm:flex-row">
                            <input
                                type="tel"
                                value={phone}
                                onChange={(e) => handlePhoneChange(e.target.value)}
                                onBlur={handlePhoneBlur}
                                placeholder="010-0000-0000"
                                className={`${inputCls} min-w-0 flex-1 ${phoneError ? "border-red-400 focus:border-red-400 focus:ring-red-100" : ""}`}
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
                        {phoneError && (
                            <p className="text-xs text-red-500 mt-1.5">{phoneError}</p>
                        )}
                        {!otpSent && error && <p role="alert" className="mt-2 rounded-xl border border-rose-100 bg-rose-50 px-3.5 py-3 text-xs leading-5 text-rose-700">{error}</p>}
                    </div>

                    {/* 공통 패널 호출 및 데이터 주입 */}
                    {otpSent && (
                        <OtpVerificationPanel
                            targetValue={phoneDigits.replace(/(\d{3})(\d{3,4})(\d{4})/, "$1-$2-$3")}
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
            <div className="mt-6 flex flex-wrap items-center justify-center gap-1.5 border-t border-slate-100 pt-5 text-xs text-slate-500">
                <span>비밀번호를 찾으시나요?</span>
                <Link to="/auth/find-pw" className="font-bold text-blue-700 hover:text-blue-800">비밀번호 찾기</Link>
            </div>
        </>
    );
}
