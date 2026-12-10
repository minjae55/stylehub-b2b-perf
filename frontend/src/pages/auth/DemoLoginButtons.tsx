const DEMO_ACCOUNTS = [
    {label: "구매자로 둘러보기", email: "demo-buyer@stylehub-demo.com", password: "Demo1234!"},
    {label: "판매자로 둘러보기", email: "demo-seller@stylehub-demo.com", password: "Demo1234!"},
];

const LOCAL_ACCOUNTS = [
    {label: "구매자로 로그인", email: "user0@stylehub-test.com", password: "Password1234!"},
    {label: "판매자로 로그인", email: "user102@stylehub-test.com", password: "Password1234!"},
];

export const isDemoMode = import.meta.env.VITE_DEMO_MODE === "true";

const accounts = isDemoMode ? DEMO_ACCOUNTS : import.meta.env.DEV ? LOCAL_ACCOUNTS : [];

export const devLoginAccount = (as: "buyer" | "seller") =>
    (isDemoMode ? DEMO_ACCOUNTS : LOCAL_ACCOUNTS)[as === "seller" ? 1 : 0];

type Props = {
    disabled: boolean;
    onLogin: (email: string, password: string) => void;
};

export function DemoLoginButtons({disabled, onLogin}: Props) {
    if (accounts.length === 0) return null;

    return (
        <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
            <p className="text-sm font-bold text-slate-900">
                {isDemoMode ? "데모 계정으로 바로 체험하기" : "로컬 개발용 바로 로그인"}
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
                {isDemoMode ? "포트폴리오용 데모예요. 데이터는 매일 새벽 초기화돼요." : "개발 서버에서만 보여요. 로컬 시드 계정으로 로그인해요."}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
                {accounts.map((account) => (
                    <button
                        key={account.email}
                        type="button"
                        disabled={disabled}
                        onClick={() => onLogin(account.email, account.password)}
                        className="rounded-xl bg-blue-600 px-2 py-3 text-xs font-bold text-white transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                    >
                        {account.label}
                    </button>
                ))}
            </div>
            {isDemoMode && (
                <dl className="mt-3 space-y-1 text-xs text-muted-foreground">
                    {accounts.map((account) => (
                        <div key={account.email} className="flex flex-wrap gap-x-2">
                            <dt className="font-medium text-foreground">{account.label.replace("로 둘러보기", "")}</dt>
                            <dd className="select-all">{account.email}</dd>
                        </div>
                    ))}
                    <div className="flex gap-x-2">
                        <dt className="font-medium text-foreground">비밀번호</dt>
                        <dd className="select-all">{DEMO_ACCOUNTS[0].password}</dd>
                    </div>
                    <p className="pt-1">비밀번호 재확인 화면에서도 이 비밀번호를 쓰면 돼요.</p>
                </dl>
            )}
        </div>
    );
}
