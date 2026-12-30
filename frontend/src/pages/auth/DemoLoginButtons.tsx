import {useState} from "react";
import {ArrowRight, Play, ShoppingBag, Store} from "lucide-react";
import {Dialog, DialogContent, DialogDescription, DialogTitle} from "@/app/components/ui/dialog";

const FLOW_VIDEO = "/demo/video/sourcing-flow.mp4";
const FLOW_POSTER = "/demo/video/sourcing-flow-poster.jpg";

const DEMO_ACCOUNTS = [
    {label: "구매자 로그인", email: "jisu.han@stylehub-b2b.duckdns.org", password: "demo1234"},
    {label: "판매자 로그인", email: "seoyeon.kim@stylehub-b2b.duckdns.org", password: "demo1234"},
];

const LOCAL_ACCOUNTS = [
    {label: "구매자로 로그인", email: "user0@stylehub-test.com", password: "Password1234!"},
    {label: "판매자로 로그인", email: "user102@stylehub-test.com", password: "Password1234!"},
];

export const isDemoMode = import.meta.env.VITE_DEMO_MODE === "true";

const accounts = isDemoMode ? DEMO_ACCOUNTS : import.meta.env.DEV ? LOCAL_ACCOUNTS : [];
export const hasQuickLogin = accounts.length > 0;

const roleEntries = [
    {label: "구매자로 둘러보기", description: "상품 소싱 · 견적 비교 · 주문 확인", icon: ShoppingBag},
    {label: "판매자로 둘러보기", description: "견적 제출 · 상품 관리 · 출고 관리", icon: Store},
];

export const devLoginAccount = (as: "buyer" | "seller") =>
    (isDemoMode ? DEMO_ACCOUNTS : LOCAL_ACCOUNTS)[as === "seller" ? 1 : 0];

type Props = {
    disabled: boolean;
    onLogin: (email: string, password: string) => void;
};

export function DemoLoginButtons({disabled, onLogin}: Props) {
    const [videoOpen, setVideoOpen] = useState(false);
    if (!hasQuickLogin) return null;

    return (
        <div>
            {isDemoMode && (
                <button
                    type="button"
                    onClick={() => setVideoOpen(true)}
                    className="mb-3 flex min-h-[68px] w-full items-center justify-between gap-3 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-5 text-left text-white shadow-[0_8px_20px_rgba(99,102,241,0.25)] transition hover:from-indigo-600 hover:to-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
                >
                    <span className="flex items-center gap-3">
                        <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/15">
                            <Play size={16} strokeWidth={2.2} className="translate-x-px" fill="currentColor"/>
                        </span>
                        <span>
                            <span className="block text-[15px] font-bold">거래 흐름 영상 보기</span>
                            <span className="mt-0.5 block text-xs text-indigo-100">소싱 요청부터 협의 · 계약 · 결제까지</span>
                        </span>
                    </span>
                    <ArrowRight aria-hidden="true" size={16} className="shrink-0"/>
                </button>
            )}
            <div className="grid gap-3">
                {accounts.map((account, index) => {
                    const RoleIcon = roleEntries[index].icon;
                    const isBuyer = index === 0;
                    return (
                        <button
                            key={account.email}
                            type="button"
                            disabled={disabled}
                            onClick={() => onLogin(account.email, account.password)}
                            className={`flex min-h-[68px] items-center justify-between gap-3 rounded-xl px-5 text-left text-white transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50 ${isBuyer ? "bg-blue-600 shadow-[0_8px_20px_rgba(37,99,235,0.25)] hover:bg-blue-700" : "bg-slate-900 hover:bg-slate-800"}`}
                        >
                            <span className="flex items-center gap-3">
                                <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/15">
                                    <RoleIcon size={20} strokeWidth={1.8}/>
                                </span>
                                <span>
                                    <span className="block text-[15px] font-bold">{isDemoMode ? roleEntries[index].label : account.label}</span>
                                    <span className={`mt-0.5 block text-xs ${isBuyer ? "text-blue-100" : "text-slate-300"}`}>{roleEntries[index].description}</span>
                                </span>
                            </span>
                            <ArrowRight aria-hidden="true" size={16} className="shrink-0"/>
                        </button>
                    );
                })}
            </div>
            {isDemoMode && (
                <>
                    <Dialog open={videoOpen} onOpenChange={setVideoOpen}>
                        <DialogContent className="gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-4xl">
                            <div className="px-6 pb-4 pt-5 pr-12">
                                <DialogTitle className="text-lg font-extrabold tracking-tight text-slate-950">소싱 요청부터 결제까지</DialogTitle>
                                <DialogDescription className="mt-1 text-sm text-slate-500">
                                    견적 비교, 판매자와의 협의, 전자계약, 결제까지 실제 화면으로 확인하세요.
                                </DialogDescription>
                            </div>
                            {/* 창을 열 때만 영상을 불러와 로그인 화면이 무거워지지 않게 한다 */}
                            {videoOpen && (
                                <video
                                    src={FLOW_VIDEO}
                                    poster={FLOW_POSTER}
                                    controls
                                    autoPlay
                                    muted
                                    playsInline
                                    className="aspect-[8/5] w-full bg-slate-950"
                                />
                            )}
                            <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-6 py-4">
                                <p className="text-xs text-slate-500">영상 속 화면은 체험 계정에서 그대로 써 볼 수 있어요.</p>
                                <button
                                    type="button"
                                    disabled={disabled}
                                    onClick={() => {
                                        setVideoOpen(false);
                                        onLogin(accounts[0].email, accounts[0].password);
                                    }}
                                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                                >
                                    구매자로 직접 둘러보기 <ArrowRight aria-hidden="true" size={15}/>
                                </button>
                            </div>
                        </DialogContent>
                    </Dialog>
                </>
            )}
            {isDemoMode && (
                <div className="mt-3 text-xs leading-5 text-slate-500">
                    <p>체험 계정의 데이터는 매일 초기화됩니다.</p>
                    <details className="mt-1.5">
                        <summary className="w-fit cursor-pointer hover:text-blue-700">체험 계정 비밀번호</summary>
                        <p className="mt-1">비밀번호가 필요한 화면에서는 <code className="select-all font-semibold text-slate-700">{DEMO_ACCOUNTS[0].password}</code>를 사용하세요.</p>
                    </details>
                </div>
            )}
        </div>
    );
}
