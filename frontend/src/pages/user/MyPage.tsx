import {type JSX, useState} from "react";
import {Ban, Bell, Building2, ChevronRight, Clock, Heart, MapPin, ShieldCheck, User} from "lucide-react";
import {useAuthStore} from "@/store/useAuthStore";
import {ProfileTab} from "./ProfileTab";
import {SecurityTab} from "./SecurityTab";
import {LoginHistoryTab} from "./LoginHistoryTab";
import {NotificationTab} from "./NotificationTab";
import {BlockTab} from "./BlockTab";
import {ProductActivityTab} from "./ProductActivityTab";
import {AddressesTab} from "@/pages/company/AddressesTab";

// ── Types ─────────────────────────────────────────────────────────────────────

export type TabId =
    | "product-activity"
    | "address"
    | "profile"
    | "company"
    | "security"
    | "login-history"
    | "notifications"
    | "blocks";

interface NavGroup {
    label: string;
    items: { id: TabId; label: string; icon: JSX.Element }[];
}

// ── Nav config ────────────────────────────────────────────────────────────────
const NAV_GROUPS: NavGroup[] = [
    {
        label: "내 활동",
        items: [
            {id: "product-activity", label: "관심 · 최근 본 상품", icon: <Heart size={15}/>},
            {id: "blocks", label: "숨긴 브랜드", icon: <Ban size={15}/>}, // 브랜드/업체 숨김
        ],
    },
    {
        label: "계정",
        items: [
            {id: "profile", label: "내 프로필", icon: <User size={15}/>},
            {id: "security", label: "보안 설정", icon: <ShieldCheck size={15}/>},
            {id: "address", label: "기본 주소 관리", icon: <MapPin size={15}/>},
            {id: "login-history", label: "접속 기록", icon: <Clock size={15}/>}, // 보안용 모니터링
            {id: "notifications", label: "알림 설정", icon: <Bell size={15}/>},
        ],
    },
];

// ── Profile Card ──────────────────────────────────────────────────────────────

function ProfileCard() {
    const user = useAuthStore((state) => state.user);

    const name = user?.name ?? "사용자";
    const email = user?.email ?? "";
    const initials = name.slice(0, 2);

    const roleLabel =
        user?.businessRole === "BUYER" ? "고객사" :
            user?.businessRole === "SELLER" ? "공급사" :
                user?.businessRole === "BOTH" ? "통합" : null;

    return (
        <div className="mb-4 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 lg:mb-5 lg:flex-col lg:items-center lg:p-6">
            <div
                className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-2xl border border-blue-100 bg-blue-50 text-base font-extrabold text-blue-700 shadow-sm sm:size-14 lg:mb-4 lg:size-20 lg:rounded-3xl lg:text-2xl">
                {user?.profileImageUrl ? (
                    <img src={user.profileImageUrl} alt={name} className="w-full h-full object-cover"/>
                ) : (
                    initials
                )}
            </div>

            <div className="flex min-w-0 flex-1 flex-col items-start lg:items-center">
                <div className="flex w-full items-center gap-1.5 px-1 lg:justify-center">
                    <p className="truncate text-base font-bold text-slate-900 lg:text-lg">{name}</p>
                    {roleLabel && (
                        <span
                            className="shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                  {roleLabel}
                </span>
                    )}
                </div>

                <p className="mt-1 flex w-full items-center gap-1 truncate px-1 text-xs font-medium text-slate-500 lg:justify-center">
                    <Building2 size={12} className="shrink-0 text-slate-400"/>
                    <span className="truncate">{(user as any).companyName ?? "소속 회사"}</span>
                </p>
            </div>
        </div>
    );
}

// ── Component ─────────────────────────────────────────────────────────────────

export function MyPage() {
    const [activeTab, setActiveTab] = useState<TabId>("profile");

    const handleWithdraw = () => {
        if (confirm("정말 탈퇴하시겠습니까? 소속된 회사 정보 및 내역이 모두 삭제됩니다.")) {
            console.log("회원 탈퇴 프로세스 진행");
        }
    };

    return (
        <div
            className="min-h-[calc(100vh-4rem)] bg-slate-50 px-4 py-7 sm:px-6 lg:py-10"
            style={{
                "--primary": "#2868ff",
                "--primary-foreground": "#ffffff",
                "--secondary": "#eff6ff",
                "--secondary-foreground": "#17213d",
                "--muted": "#f1f5f9",
                "--muted-foreground": "#64748b",
                "--border": "#e2e8f0",
                "--ring": "#93c5fd",
            } as React.CSSProperties}
        >
          <div className="mx-auto max-w-6xl">
            <header className="mb-6 sm:mb-8">
                <p className="text-xs font-bold tracking-[0.16em] text-blue-700">STYLEHUB ACCOUNT</p>
                <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">내 정보</h1>
                <p className="mt-2 text-sm text-slate-500">프로필과 계정, 거래에 필요한 설정을 관리하세요.</p>
            </header>
            <div className="grid items-start gap-5 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-7">
                {/* ── Sidebar ── */}
                <nav className="min-w-0">
                    <div>
                        <ProfileCard/>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 lg:gap-5">
                            {NAV_GROUPS.map((group) => (
                                <div key={group.label} className="rounded-2xl border border-slate-200 bg-white p-2.5 shadow-sm sm:p-3">
                                    <p className="mb-2 px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                                        {group.label}
                                    </p>
                                    <div className="space-y-1">
                                        {group.items.map((item) => {
                                            const active = activeTab === item.id;
                                            return (
                                                <button
                                                    key={item.id}
                                                    onClick={() => setActiveTab(item.id)}
                                                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-3 text-left text-sm font-semibold transition-colors ${
                                                        active
                                                            ? "bg-blue-600 text-white shadow-sm shadow-blue-600/20"
                                                            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                                                    }`}
                                                >
                                <span className={active ? "text-white" : "text-slate-400"}>
                                  {item.icon}
                                </span>
                                                    <span className="flex-1 text-left">{item.label}</span>
                                                    {!active && (
                                                        <ChevronRight size={13} className="text-slate-300"/>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </nav>

                {/* ── Content ── */}
                <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 lg:min-h-[640px] lg:p-8">
                    {activeTab === "product-activity" && <ProductActivityTab/>}
                    {activeTab === "address" && <AddressesTab/>}
                    {activeTab === "profile" && <ProfileTab/>}
                    {activeTab === "security" && <SecurityTab/>}
                    {activeTab === "login-history" && <LoginHistoryTab/>}
                    {activeTab === "notifications" && <NotificationTab/>}
                    {activeTab === "blocks" && <BlockTab/>}
                </div>
            </div>
          </div>
        </div>
    );
}
