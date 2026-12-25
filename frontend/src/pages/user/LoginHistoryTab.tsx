import { useCallback, useEffect, useState } from "react";
import { Clock, Shield, ShieldAlert, Monitor, Smartphone, Globe, CheckCircle, XCircle, Loader2, RefreshCw } from "lucide-react";
import { getMyLoginHistory } from "@/api/user/user.service";
import type { LoginHistoryRecord, LoginHistoryResponse } from "@/api/user/user.types";

// ── Helpers ───────────────────────────────────────────────────────────────────

function DeviceIcon({ device }: { device: LoginHistoryRecord["device"] }) {
    if (device === "mobile") return <Smartphone size={14} className="text-muted-foreground" />;
    if (device === "desktop") return <Monitor size={14} className="text-muted-foreground" />;
    return <Globe size={14} className="text-muted-foreground" />;
}

function formatDateTime(value: string | null) {
    if (!value) return "-";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// 가장 최근 성공 이후에 쌓인 실패 횟수
function failuresSinceLastSuccess(records: LoginHistoryRecord[]) {
    let count = 0;
    for (const r of records) {
        if (r.success) break;
        count++;
    }
    return count;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function LoginHistoryTab() {
    const [history, setHistory] = useState<LoginHistoryResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [showAll, setShowAll] = useState(false);

    const load = useCallback(() => {
        setLoading(true);
        setError(false);
        getMyLoginHistory()
            .then(setHistory)
            .catch(() => setError(true))
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => { load(); }, [load]);

    const records = history?.records ?? [];
    const recentFailures = failuresSinceLastSuccess(records);
    const hasFailedRecord = records.some((r) => !r.success);
    const visible = showAll ? records : records.slice(0, 5);

    return (
        <div className="space-y-6">
            <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-foreground mb-1">
                    <Clock size={16} className="text-primary" /> 로그인 기록
                </h2>
                <p className="text-xs text-muted-foreground">
                    최근 20건의 로그인 기록을 확인할 수 있습니다. IP 주소는 앞 두 자리만 표시합니다.
                </p>
            </div>

            {loading ? (
                <div className="flex flex-col items-center justify-center py-16 border border-border rounded-xl text-sm text-muted-foreground">
                    <Loader2 size={22} className="mb-2 animate-spin text-primary" />
                    로그인 기록을 불러오고 있어요.
                </div>
            ) : error ? (
                <div className="flex flex-col items-center justify-center py-16 border border-border rounded-xl text-center">
                    <p className="text-sm font-semibold text-foreground">로그인 기록을 불러오지 못했어요.</p>
                    <button
                        type="button"
                        onClick={load}
                        className="mt-3 inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-bold text-primary hover:bg-primary/5"
                    >
                        <RefreshCw size={13} /> 다시 불러오기
                    </button>
                </div>
            ) : (
                <>
                    {/* Summary cards */}
                    <div className="grid grid-cols-3 gap-3">
                        <div className="border border-border rounded-lg px-4 py-3">
                            <p className="text-[11px] text-muted-foreground font-semibold uppercase tracking-wide mb-1">최근 로그인</p>
                            <p className="text-sm font-bold text-foreground">{formatDateTime(history?.lastLoginAt ?? null)}</p>
                        </div>
                        <div className="border border-border rounded-lg px-4 py-3">
                            <p className="text-[11px] text-muted-foreground font-semibold uppercase tracking-wide mb-1">최근 IP</p>
                            <p className="text-sm font-bold text-foreground font-mono">{history?.lastLoginIp ?? "-"}</p>
                        </div>
                        <div className={`border rounded-lg px-4 py-3 ${recentFailures > 0 ? "border-red-200 bg-red-50" : "border-border"}`}>
                            <p className={`text-[11px] font-semibold uppercase tracking-wide mb-1 ${recentFailures > 0 ? "text-red-500" : "text-muted-foreground"}`}>
                                최근 실패
                            </p>
                            <p className={`text-sm font-bold ${recentFailures > 0 ? "text-red-600" : "text-foreground"}`}>
                                {recentFailures}회
                            </p>
                        </div>
                    </div>

                    {/* Warning if failed login exists */}
                    {hasFailedRecord && (
                        <div className="flex items-start gap-3.5 rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50 to-white px-4 py-4 shadow-sm sm:px-5">
                            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700">
                                <ShieldAlert size={20} strokeWidth={1.9} />
                            </span>
                            <div className="min-w-0">
                                <p className="text-sm font-bold tracking-tight text-slate-900">확인이 필요한 로그인 기록이 있어요</p>
                                <p className="mt-1 text-xs leading-5 text-slate-600 sm:text-sm">
                                    비밀번호가 틀린 로그인 시도가 있었습니다. 본인이 아니라면 비밀번호를 변경해 주세요.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* History table */}
                    {records.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-16 border border-dashed border-border rounded-xl text-center">
                            <Clock size={28} className="text-muted-foreground/20 mb-3" />
                            <p className="text-sm font-medium text-muted-foreground">아직 로그인 기록이 없습니다.</p>
                        </div>
                    ) : (
                        <div className="border border-border rounded-xl overflow-hidden">
                            <div className="grid grid-cols-[1fr_120px_140px_80px] gap-4 px-5 py-2.5 bg-muted/30 border-b border-border">
                                {["기기", "IP 주소", "일시", "결과"].map((h) => (
                                    <span key={h} className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{h}</span>
                                ))}
                            </div>

                            <div className="divide-y divide-border">
                                {visible.map((rec) => (
                                    <div
                                        key={rec.id}
                                        className={`grid grid-cols-[1fr_120px_140px_80px] gap-4 px-5 py-3.5 items-center text-sm ${
                                            rec.success ? "hover:bg-muted/[0.04]" : "bg-red-50/50"
                                        } transition-colors`}
                                    >
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <DeviceIcon device={rec.device} />
                                            <p className="text-xs font-semibold text-foreground truncate">{rec.client}</p>
                                        </div>

                                        <span className="text-xs font-mono text-muted-foreground">{rec.ip}</span>

                                        <span className="text-xs text-muted-foreground">{formatDateTime(rec.loginAt)}</span>

                                        <div>
                                            {rec.success ? (
                                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                                                    <CheckCircle size={12} /> 성공
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
                                                    <XCircle size={12} strokeWidth={2.2} /> 실패
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {records.length > 5 && (
                        <button
                            onClick={() => setShowAll((v) => !v)}
                            className="w-full py-2.5 text-sm text-muted-foreground hover:text-primary border border-border rounded-lg hover:border-primary/30 transition-colors"
                        >
                            {showAll ? "접기" : `전체 기록 보기 (${records.length}건)`}
                        </button>
                    )}
                </>
            )}

            {/* Security tip */}
            <div className="flex items-start gap-2.5 bg-muted/30 border border-border rounded-lg px-4 py-3.5">
                <Shield size={14} className="text-primary shrink-0 mt-0.5" />
                <p className="text-xs text-muted-foreground leading-relaxed">
                    알 수 없는 기기나 IP에서 로그인이 확인되면 즉시 비밀번호를 변경하고
                    연결된 소셜 계정의 비밀번호도 함께 변경하세요.
                </p>
            </div>
        </div>
    );
}
