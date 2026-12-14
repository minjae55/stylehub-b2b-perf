import {useState} from "react";
import {AlertTriangle, ChevronRight, ShieldCheck} from "lucide-react";
import type {ActiveTab} from "./types";
import {SIDEBAR_NAV} from "./shared";
import {BankAccountTab} from "./BankAccountTab";
import {CompanyTab} from "./CompanyTab";
import {MembersTab} from "./MembersTab";
import {BrandsTab} from "./BrandsTab";
import {AddressesTab} from "./AddressesTab";
import {useAuthStore} from "@/store/useAuthStore";

// ── Company Card Component ──────────────────────────────
function CompanyCard() {
    const user = useAuthStore((state) => state.user);

    const companyName = user?.companyName || "소속 회사 없음";
    const initials = companyName.slice(0, 2);

    const getSellerBadge = () => {
        const companyStatus = user?.companyStatus?.toUpperCase();
        const sellerStatus = user?.sellerStatus?.toUpperCase();

        if (companyStatus === "SUSPENDED") return {label: "계정 정지", className: "text-red-600 bg-red-50 border-red-200"};
        if (sellerStatus === "PENDING") return {
            label: "승인 대기",
            className: "text-amber-600 bg-amber-50 border-amber-200"
        };
        if (sellerStatus === "APPROVED") return {
            label: "셀러 승인",
            className: "text-emerald-600 bg-emerald-50 border-emerald-200"
        };

        return {label: "미인증", className: "text-muted-foreground bg-muted border-border"};
    };
    const badge = getSellerBadge();

    return (
        <div
            className="mb-4 flex flex-row items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left sm:p-5 lg:mb-5 lg:flex-col lg:items-center lg:p-6 lg:text-center">
            {/* 회사 로고 영역 */}
            <div
                className="grid size-14 shrink-0 select-none place-items-center overflow-hidden rounded-2xl border border-blue-100 bg-blue-50 text-xl font-black text-blue-700 sm:size-16 lg:mb-4 lg:size-20 lg:text-2xl">
                {user?.logoUrl ? (
                    <img src={user.logoUrl || ""} alt={companyName} className="w-full h-full object-cover"/>
                ) : (
                    initials
                )}
            </div>

            {/* 회사 이름 및 상태 배지 */}
            <div className="flex min-w-0 flex-1 flex-col items-start lg:w-full lg:items-center">
                <div className="flex w-full flex-col items-start gap-1.5 px-1 lg:items-center">
                    <p className="w-full break-words text-base font-bold leading-tight tracking-tight text-slate-900 lg:text-center">
                        {companyName}
                    </p>

                    <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-0.5 border transition-all shrink-0 ${badge.className}`}>
            {user?.companyStatus === "SUSPENDED" ? <AlertTriangle size={9}/> : <ShieldCheck size={9}/>}
                        {badge.label}
          </span>
                </div>
            </div>
        </div>
    );
}

// ── Main Settings Component ───────────────────────────────────────────────────
export function CompanySettings() {
    const [activeTab, setActiveTab] = useState<ActiveTab>("company");

    const currentNav = SIDEBAR_NAV.find((n) => n.key === activeTab) || SIDEBAR_NAV[0];

    return (
        <div className="min-h-[calc(100vh-4rem)] bg-slate-50 px-4 py-7 sm:px-6 lg:py-9">
            <div className="mx-auto flex max-w-7xl flex-col items-stretch gap-5 lg:flex-row lg:items-start lg:gap-7">

                {/* ── 사이드바 영역 ── */}
                <aside className="w-full shrink-0 lg:w-64">
                    {/* 단순 시각 노출용 회사 프로필 카드 */}
                    <CompanyCard/>

                    <nav className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                        <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3">
                            <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                                회사 설정 메뉴
                            </p>
                        </div>

                        <div className="grid grid-cols-2 gap-1 p-2 sm:grid-cols-3 lg:grid-cols-1">
                            {SIDEBAR_NAV.map((item) => {
                                const active = activeTab === item.key;
                                return (
                                    <button
                                        key={item.key}
                                        onClick={() => setActiveTab(item.key)}
                                        className={`group mb-0.5 flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left transition-colors last:mb-0 ${
                                            active
                                                ? "bg-primary text-white shadow-sm"
                                                : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                                        }`}
                                    >
                    <span className={`mt-0.5 shrink-0 ${active ? "text-white" : "text-muted-foreground group-hover:text-foreground"}`}>
                      {item.icon}
                    </span>
                                        <div className="min-w-0 flex-1">
                                            <p className={`text-sm font-semibold leading-tight ${active ? "text-white" : ""}`}>
                                                {item.label}
                                            </p>
                                            <p className={`text-[11px] mt-0.5 leading-tight ${active ? "text-white/60" : "text-muted-foreground/60"}`}>
                                                {item.desc}
                                            </p>
                                        </div>
                                        {active &&
                                            <ChevronRight size={14} className="ml-auto mt-0.5 text-white/70 shrink-0"/>}
                                    </button>
                                );
                            })}
                        </div>
                    </nav>
                </aside>

                {/* ── 우측 콘텐츠 영역 ── */}
                <main className="flex-1 min-w-0">
                    {/* Breadcrumb */}
                    <div className="mb-3 flex items-center gap-1.5 px-1 text-xs text-slate-500">
                        <span>회사 관리</span>
                        <ChevronRight size={11}/>
                        <span className="text-foreground font-medium">{currentNav.label}</span>
                    </div>

                    {/* 메인 탭 컴포넌트 출력 패널 */}
                    <div className="min-h-[600px] rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 lg:p-7">
                        {activeTab === "company" && <CompanyTab/>}
                        {activeTab === "members" && <MembersTab/>}
                        {activeTab === "brands" && <BrandsTab/>}
                        {activeTab === "addresses" && <AddressesTab/>}
                        {activeTab === "bank" && <BankAccountTab/>}
                    </div>
                </main>

            </div>
        </div>
    );
}
