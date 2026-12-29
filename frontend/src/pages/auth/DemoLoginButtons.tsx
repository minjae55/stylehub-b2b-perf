import {ArrowRight, ShoppingBag, Store} from "lucide-react";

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
    if (!hasQuickLogin) return null;

    return (
        <div>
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
