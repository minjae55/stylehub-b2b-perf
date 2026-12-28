import {type ReactNode, useEffect, useState} from "react";
import {Building2, Camera, ChevronRight, ClipboardList, FileText, LockKeyhole, Mail, MapPin, MessageCircle, Package, Smartphone, UserRound} from "lucide-react";
import {Link} from "react-router";
import {buyerService} from "@/api/buyer/buyer.service";
import {getAddressDefaults} from "@/api/user/user.service";
import {Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger} from "@/app/components/ui/dialog";
import {AddressesTab} from "@/pages/company/AddressesTab";
import {useAuthStore} from "@/store/useAuthStore";
import {ProfileTab} from "./ProfileTab";
import {PasswordSection} from "./SecurityTab";

const rowClass = "flex w-full min-w-0 items-center gap-3 px-4 py-4 text-left text-sm hover:bg-slate-50 focus-visible:bg-blue-50";

function SettingRow({icon, label, value}: {icon: ReactNode; label: string; value?: string}) {
    return <>
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">{icon}</span>
        <span className="shrink-0 font-semibold text-slate-900">{label}</span>
        {value && <span className="ml-auto min-w-0 truncate text-xs text-slate-500 sm:text-sm">{value}</span>}
        <ChevronRight size={16} className={value ? "shrink-0 text-slate-400" : "ml-auto shrink-0 text-slate-400"}/>
    </>;
}

function SettingsDialog({title, trigger, children, wide = false, onClose}: {
    title: string; trigger: ReactNode; children: ReactNode; wide?: boolean; onClose?: () => void;
}) {
    return (
        <Dialog onOpenChange={(open) => { if (!open) onClose?.(); }}>
            <DialogTrigger asChild>{trigger}</DialogTrigger>
            <DialogContent className={`max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white text-slate-900 ${wide ? "sm:max-w-3xl" : "sm:max-w-md"}`}>
                <DialogTitle className="pr-8">{title}</DialogTitle>
                <DialogDescription className="sr-only">{title} 설정</DialogDescription>
                {children}
            </DialogContent>
        </Dialog>
    );
}

function SettingGroup({title, children}: {title: string; children: ReactNode}) {
    return <section className="space-y-2">
        <h2 className="px-1 text-sm font-semibold text-slate-600">{title}</h2>
        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">{children}</div>
    </section>;
}

export function MyPage() {
    const user = useAuthStore((state) => state.user);
    const seller = user?.businessRole === "SELLER";
    const buyer = user?.businessRole === "BUYER" || user?.businessRole === "BOTH";
    const [failedImage, setFailedImage] = useState<string | null>(null);
    const [counts, setCounts] = useState<(number | undefined)[]>([]);
    const [addressConfigured, setAddressConfigured] = useState<boolean | undefined>();
    const [addressRevision, setAddressRevision] = useState(0);
    const userId = user?.userId;

    useEffect(() => {
        setCounts([]);
        if (!buyer || !userId) return;
        let active = true;
        void Promise.allSettled([
            buyerService.getSourcingRequests(),
            buyerService.getReceivedQuotes(),
            buyerService.getActiveOrders(),
        ]).then((results) => {
            if (active) setCounts(results.map((result) => result.status === "fulfilled" ? result.value.totalCount : undefined));
        });
        return () => { active = false; };
    }, [buyer, userId]);

    useEffect(() => {
        if (!userId) return;
        let active = true;
        void getAddressDefaults().then(({user: defaults}) => {
            if (active) setAddressConfigured(Boolean(seller ? defaults.shippingAddressId : defaults.receivingAddressId));
        }).catch(() => { if (active) setAddressConfigured(undefined); });
        return () => { active = false; };
    }, [userId, seller, addressRevision]);

    const shortcuts = seller ? [
        {label: "소싱 요청", to: "/seller/sourcing-requests", icon: ClipboardList},
        {label: "보낸 견적", to: "/seller/quotes", icon: FileText},
        {label: "주문 관리", to: "/seller/orders", icon: Package},
    ] : [
        {label: "진행 중인 소싱 요청", to: "/buyer/my-sourcing", icon: ClipboardList},
        {label: "받은 견적", to: "/buyer/quotes", icon: FileText},
        {label: "진행 중 주문", to: "/buyer/orders", icon: Package},
    ];
    const addressLabel = seller ? "기본 출고지" : "기본 수령지";
    const roleLabel = seller ? "공급사" : user?.businessRole === "BOTH" ? "통합" : "고객사";
    const addressValue = addressConfigured === undefined ? undefined : `${addressLabel} ${addressConfigured ? "등록됨" : "미등록"}`;

    return (
        <main className="min-h-[65vh] bg-slate-100/80 px-4 py-6 sm:px-6 sm:py-10">
            <div className="mx-auto max-w-3xl space-y-6 rounded-3xl border border-slate-200 bg-white px-4 py-6 shadow-sm sm:space-y-7 sm:px-9 sm:py-9">
                <header className="flex flex-col items-center gap-2 text-center">
                    <SettingsDialog title="프로필 사진 변경" trigger={
                        <button type="button" aria-label="프로필 사진 변경" className="relative grid size-20 place-items-center rounded-full bg-blue-50 text-blue-400">
                            {user?.profileImageUrl && failedImage !== user.profileImageUrl
                                ? <img src={user.profileImageUrl} alt="" className="size-full rounded-full object-cover" onError={() => setFailedImage(user.profileImageUrl ?? null)}/>
                                : <UserRound size={38} aria-hidden="true"/>}
                            <Camera size={16} className="absolute bottom-0 right-0 box-content rounded-full border border-slate-200 bg-white p-1.5 text-slate-600" aria-hidden="true"/>
                        </button>
                    }><ProfileTab section="photo"/></SettingsDialog>
                    <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">{user?.name || "마이페이지"}</h1>
                    <p className="text-sm text-slate-500">{[user?.companyName, (buyer || seller) && roleLabel].filter(Boolean).join(" · ")}</p>
                </header>

                {(buyer || seller) && <nav aria-label="거래 바로가기" className="grid grid-cols-3 divide-x divide-blue-100 rounded-2xl border border-blue-100 bg-blue-50/55">
                    {shortcuts.map(({label, to, icon: Icon}, index) => (
                        <Link key={to} to={to} className="flex min-w-0 flex-col items-center gap-2 px-2 py-4 text-center hover:bg-blue-100/60 focus-visible:bg-blue-100">
                            {buyer && counts[index] !== undefined
                                ? <strong className="text-xl text-blue-700">{counts[index]?.toLocaleString("ko-KR")}</strong>
                                : <Icon size={22} className="text-blue-700" aria-hidden="true"/>}
                            <span className="text-xs font-semibold text-slate-700 sm:text-sm">{label}</span>
                        </Link>
                    ))}
                </nav>}

                <SettingGroup title="계정">
                    <SettingsDialog title="이메일 변경" trigger={<button type="button" className={rowClass}><SettingRow icon={<Mail size={17}/>} label="이메일" value={user?.email}/></button>}>
                        <ProfileTab section="email"/>
                    </SettingsDialog>
                    <SettingsDialog title="휴대폰 번호 변경" trigger={<button type="button" className={rowClass}><SettingRow icon={<Smartphone size={17}/>} label="휴대폰" value={user?.phone || "미등록"}/></button>}>
                        <ProfileTab section="phone"/>
                    </SettingsDialog>
                    <SettingsDialog title="비밀번호 변경" trigger={<button type="button" className={rowClass}><SettingRow icon={<LockKeyhole size={17}/>} label="비밀번호" value="변경"/></button>}>
                        <PasswordSection compact/>
                    </SettingsDialog>
                </SettingGroup>

                <SettingGroup title="거래 설정">
                    <SettingsDialog title="주소 관리" wide onClose={() => setAddressRevision((revision) => revision + 1)} trigger={
                        <button type="button" className={rowClass}><SettingRow icon={<MapPin size={17}/>} label="주소 관리" value={addressValue}/></button>
                    }><AddressesTab/></SettingsDialog>
                    <SettingsDialog title="회사 정보" trigger={<button type="button" className={rowClass}><SettingRow icon={<Building2 size={17}/>} label="회사 정보" value={user?.companyName}/></button>}>
                        <dl className="divide-y divide-slate-100 rounded-xl bg-slate-50 px-4 text-sm">
                            <div className="flex justify-between gap-4 py-3"><dt>소속 회사</dt><dd>{user?.companyName || "미지정"}</dd></div>
                            <div className="flex justify-between gap-4 py-3"><dt>이름</dt><dd>{user?.name || "미등록"}</dd></div>
                            {(buyer || seller) && <div className="flex justify-between gap-4 py-3"><dt>거래 구분</dt><dd>{roleLabel}</dd></div>}
                        </dl>
                    </SettingsDialog>
                </SettingGroup>

                <SettingGroup title="도움">
                    <Link to="/support/inquiry" className={rowClass}><SettingRow icon={<MessageCircle size={17}/>} label="1:1 문의"/></Link>
                </SettingGroup>
            </div>
        </main>
    );
}
