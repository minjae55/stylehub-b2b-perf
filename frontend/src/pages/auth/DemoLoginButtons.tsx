// 공개 데모 빌드(VITE_DEMO_MODE=true)에서만 보이는 원클릭 로그인. 계정은 데모 시드가 만든 공개용 계정이다.
const DEMO_ACCOUNTS = [
    {label: "구매자로 둘러보기", email: "demo-buyer@stylehub-demo.com"},
    {label: "판매자로 둘러보기", email: "demo-seller@stylehub-demo.com"},
];
const DEMO_PASSWORD = "Demo1234!";

export const isDemoMode = import.meta.env.VITE_DEMO_MODE === "true";

type Props = {
    disabled: boolean;
    onLogin: (email: string, password: string) => void;
};

export function DemoLoginButtons({disabled, onLogin}: Props) {
    if (!isDemoMode) return null;

    return (
        <div className="mt-5 rounded-lg border border-primary/30 bg-primary/5 p-4">
            <p className="text-sm font-semibold text-foreground">데모 계정으로 바로 체험하기</p>
            <p className="mt-1 text-xs text-muted-foreground">포트폴리오용 데모예요. 데이터는 매일 새벽 초기화돼요.</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((account) => (
                    <button
                        key={account.email}
                        type="button"
                        disabled={disabled}
                        onClick={() => onLogin(account.email, DEMO_PASSWORD)}
                        className="rounded-lg bg-primary py-2.5 text-sm font-semibold text-white transition-all hover:bg-primary/90 disabled:opacity-50 cursor-pointer"
                    >
                        {account.label}
                    </button>
                ))}
            </div>
        </div>
    );
}
