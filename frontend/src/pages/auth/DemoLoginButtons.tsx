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
        <section aria-labelledby="quick-login-heading" className="flex items-center border-t border-slate-200 px-5 py-7 sm:px-10 lg:border-l lg:border-t-0 lg:px-14">
            <div className="w-full">
                <h2 id="quick-login-heading" className={`${isDemoMode ? "mb-2" : "mb-4"} text-xl font-extrabold tracking-tight text-slate-950`}>
                    {isDemoMode ? "처음이신가요?" : "로컬 개발용 바로 로그인"}
                </h2>
                {isDemoMode && (
                    <p className="mb-4 text-sm leading-6 text-slate-600">
                        견적을 주고받고, 거래 조건을 협의해 계약까지 진행해 보세요.
                    </p>
                )}
                <div className="grid gap-2.5">
                    {accounts.map((account, index) => {
                        const RoleIcon = roleEntries[index].icon;
                        return (
                        <button
                            key={account.email}
                            type="button"
                            disabled={disabled}
                            onClick={() => onLogin(account.email, account.password)}
                            className="flex min-h-16 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#f5f8fd] px-4 py-3 text-left text-sm font-bold text-slate-800 transition hover:border-blue-200 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <span className="flex items-center gap-3">
                                <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-blue-600 ring-1 ring-blue-100">
                                    <RoleIcon size={21} strokeWidth={1.8}/>
                                </span>
                                <span>
                                    <span className="block">{isDemoMode ? roleEntries[index].label : account.label}</span>
                                    <span className="mt-0.5 block text-xs font-normal text-slate-600">{roleEntries[index].description}</span>
                                </span>
                            </span>
                            <ArrowRight aria-hidden="true" size={16} className="shrink-0 text-slate-600"/>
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
        </section>
    );
}
