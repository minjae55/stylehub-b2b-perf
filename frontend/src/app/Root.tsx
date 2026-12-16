import {Link, Outlet, useNavigate} from "react-router";
import {
    Bell,
    CheckCircle,
    ChevronDown,
    Heart,
    MapPin,
    Package,
    Search,
    ShieldAlert,
    ShoppingCart,
    Truck,
    X,
    MessageCircle,
    FlaskConical,
    XCircle,
    FileSignature,
    FileText,
    UserPlus,
    UserRound,
    Building2,
    AlertTriangle,
} from "lucide-react";
import {useCallback, useEffect, useRef, useState} from "react";
import {useAuthStore} from "@/store/useAuthStore";
import {logout as apiLogout} from "@/api/auth/auth.service";
import {useNotification} from "@/api/notification/useNotification";
import {
    getNotifications,
    getUnreadCount,
    markAsRead as apiMarkAsRead,
    markAllAsRead as apiMarkAllAsRead,
    type NotificationResponse,
} from "@/api/notification/notification.service";


// 백엔드 NotificationType 기준 아이콘/라벨/색상 매핑
const NOTIFICATION_TYPE_META: Record<string, { icon: React.ElementType; color: string; label: string }> = {
    SOURCING_ASSIGNED:          { icon: Package,        color: "text-primary",     label: "소싱 요청 배정" },
    QUOTE_RECEIVED:             { icon: FileText,       color: "text-[#416fc6]",    label: "새 견적 도착" },
    QUOTE_APPROVED:             { icon: CheckCircle,    color: "text-green-500",   label: "견적 채택" },
    QUOTE_REJECTED:             { icon: XCircle,        color: "text-red-500",     label: "견적 거절" },
    QUOTE_NEGOTIATING:          { icon: MessageCircle,  color: "text-purple-500",  label: "협의 요청" },
    SAMPLE_REQUESTED:           { icon: FlaskConical,   color: "text-amber-500",   label: "샘플 결제 요청" },
    ORDER_CONFIRMED:            { icon: ShoppingCart,   color: "text-[#416fc6]",    label: "주문 확정" },
    ORDER_SHIPPED:              { icon: Truck,          color: "text-[#416fc6]",    label: "배송 출발" },
    ORDER_DELIVERED:            { icon: Package,        color: "text-green-500",   label: "배송 완료" },
    CONTRACT_CREATED:           { icon: FileSignature,  color: "text-primary",     label: "계약서 도착" },
    CONTRACT_SIGNED:            { icon: FileSignature,  color: "text-green-500",   label: "계약서 서명 완료" },
    USER_JOINED:                { icon: UserPlus,       color: "text-primary",     label: "신규 회원 가입" },
    COMPANY_APPROVAL_REQUESTED: { icon: Building2,      color: "text-amber-500",   label: "업체 승인 요청" },
    SOURCING_CREATED:           { icon: FileText,       color: "text-primary",     label: "새 소싱 요청" },
    DISPUTE_RAISED:             { icon: ShieldAlert,    color: "text-red-500",     label: "이의제기 접수" },
};

function getNotificationMeta(type: string) {
    return NOTIFICATION_TYPE_META[type] ?? { icon: Bell, color: "text-primary", label: "알림" };
}

function formatRelativeTime(isoStr: string): string {
    try {
        const diffMs = Date.now() - new Date(isoStr).getTime();
        const diffMin = Math.floor(diffMs / 60000);
        if (diffMin < 1) return "방금 전";
        if (diffMin < 60) return `${diffMin}분 전`;
        const diffHour = Math.floor(diffMin / 60);
        if (diffHour < 24) return `${diffHour}시간 전`;
        return new Date(isoStr).toLocaleDateString("ko-KR", { month: "2-digit", day: "2-digit" });
    } catch {
        return isoStr;
    }
}

// [추가] 검색용 더미데이터
const searchDummyProducts = [
    {
        id: 1,
        categoryName: "블라우스/셔츠",
        parentCategoryName: "상의",
        name: "여성 린넨 블라우스 (7컬러)",
        supplier: "동대문패션(주)",
        price: "₩8,900",
        image: "https://images.unsplash.com/photo-1594938298603-c8148c4b2e8e?w=40&h=40&fit=crop"
    },
    {
        id: 2,
        categoryName: "팬츠/슬랙스",
        parentCategoryName: "하의",
        name: "와이드 슬랙스 스트레이트",
        supplier: "스타일컴퍼니",
        price: "₩15,800",
        image: "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=40&h=40&fit=crop"
    },
    {
        id: 3,
        categoryName: "원피스",
        parentCategoryName: "원피스/세트",
        name: "플로럴 랩 원피스 (5컬러)",
        supplier: "트렌드하우스",
        price: "₩22,000",
        image: "https://images.unsplash.com/photo-1572804013427-4d7ca7268217?w=40&h=40&fit=crop"
    },
    {
        id: 4,
        categoryName: "코트",
        parentCategoryName: "아우터",
        name: "울 혼방 오버핏 롱코트",
        supplier: "프리미엄어패럴",
        price: "₩58,000",
        image: "https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=40&h=40&fit=crop"
    },
    {
        id: 5,
        categoryName: "스포츠레깅스",
        parentCategoryName: "스포츠/애슬레저",
        name: "하이웨이스트 요가 레깅스",
        supplier: "액티브웨어코리아",
        price: "₩22,000",
        image: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=40&h=40&fit=crop"
    },
    {
        id: 6,
        categoryName: "가방/백",
        parentCategoryName: "액세서리",
        name: "체인 미니 숄더백 (4컬러)",
        supplier: "패션액세서리몰",
        price: "₩35,000",
        image: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=40&h=40&fit=crop"
    },
    {
        id: 11,
        categoryName: "블라우스/셔츠",
        parentCategoryName: "상의",
        name: "루즈핏 린넨 셔츠 (3컬러)",
        supplier: "내추럴보이",
        price: "₩12,000",
        image: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=40&h=40&fit=crop"
    },
    {
        id: 12,
        categoryName: "니트/스웨터",
        parentCategoryName: "상의",
        name: "스트라이프 니트 가디건",
        supplier: "코지니트",
        price: "₩19,500",
        image: "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=40&h=40&fit=crop"
    },
    {
        id: 13,
        categoryName: "스커트",
        parentCategoryName: "하의",
        name: "플리츠 미디 스커트 (5컬러)",
        supplier: "엘레강스모드",
        price: "₩14,000",
        image: "https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?w=40&h=40&fit=crop"
    },
    {
        id: 14,
        categoryName: "후드/맨투맨",
        parentCategoryName: "상의",
        name: "오버핏 크롭 후드집업",
        supplier: "캐주얼하우스",
        price: "₩22,000",
        image: "https://images.unsplash.com/photo-1509631179647-0177331693ae?w=40&h=40&fit=crop"
    },
    {
        id: 15,
        categoryName: "원피스",
        parentCategoryName: "원피스/세트",
        name: "실크 새틴 슬립 드레스",
        supplier: "페미닌스타일",
        price: "₩28,000",
        image: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=40&h=40&fit=crop"
    },
    {
        id: 16,
        categoryName: "모자",
        parentCategoryName: "액세서리",
        name: "버킷햇 코튼 (4컬러)",
        supplier: "패션액세서리몰",
        price: "₩8,500",
        image: "https://images.unsplash.com/photo-1520975861611-9272f9c2a78c?w=40&h=40&fit=crop"
    },
];

// [수정] iconImg, alias 추가
const searchDummyCategories = [
    {id: "tops", name: "상의", icon: "👕", iconImg: "/images/top.png", sub: ["티셔츠/탑", "블라우스/셔츠", "니트/스웨터", "후드/맨투맨"]},
    {
        id: "bottoms",
        name: "하의",
        icon: "👖",
        iconImg: "/images/bottom.png",
        alias: ["치마", "바지"],
        sub: ["팬츠/슬랙스", "스커트", "진/데님", "레깅스"]
    },
    {id: "dresses", name: "원피스/세트", icon: "👗", iconImg: "/images/one_piece.png", sub: ["원피스", "투피스세트", "점프수트", "코디세트"]},
    {
        id: "outerwear",
        name: "아우터",
        icon: "🧥",
        iconImg: "/images/outer.png",
        alias: ["겉옷", "잠바", "코트", "재킷", "가디건"],
        sub: ["코트", "재킷/점퍼", "가디건", "패딩/베스트"]
    },
    {
        id: "innerwear",
        name: "이너/언더웨어",
        icon: "🩱",
        iconImg: "/images/inner.png",
        alias: ["속옷", "잠옷"],
        sub: ["이너웨어", "브라/속옷", "잠옷/홈웨어"]
    },
    {
        id: "sports",
        name: "스포츠/애슬레저",
        icon: "🏃",
        iconImg: "/images/sports.png",
        alias: ["스포츠", "운동복", "수영복", "요가복", "필라테스"],
        sub: ["스포츠탑", "스포츠레깅스", "트레이닝복", "요가복", "수영복"]
    },
    {
        id: "accessories",
        name: "액세서리",
        icon: "👜",
        iconImg: "/images/accessory.png",
        alias: ["악세서리", "악세사리"],
        sub: ["가방/백", "스카프/모자", "벨트/양말", "쥬얼리"]
    },
    {
        id: "shoes",
        name: "신발",
        icon: "👠",
        iconImg: "/images/shoes.png",
        alias: ["구두", "운동화"],
        sub: ["스니커즈", "힐/구두", "부츠/앵클부츠", "샌들/슬리퍼"]
    },
];

const visibleSearchDummyCategories = searchDummyCategories.map((category) => ({
    ...category,
    sub: category.sub.filter((subCategory) =>
        searchDummyProducts.some((product) => product.categoryName === subCategory)
    ),
    hasProducts: searchDummyProducts.some((product) =>
        product.categoryName === category.name || product.parentCategoryName === category.name
    ),
})).filter((category) => category.hasProducts);

// [수정] string 배열 → 객체 배열로 변경 (logo 추가, 이미지 없어도 빈 박스로 표시)
const searchDummyBrands = [
    {name: "동대문패션", logo: "/images/brands/ddm.png"},
    {name: "스타일컴퍼니", logo: "/images/brands/style.png"},
    {name: "엘레강스모드", logo: "/images/brands/elegance.png"},
    {name: "트렌드하우스", logo: "/images/brands/trend.png"},
    {name: "페미닌스타일", logo: "/images/brands/feminine.png"},
    {name: "내추럴보이", logo: "/images/brands/natural.png"},
    {name: "세트스타일", logo: "/images/brands/set.png"},
    {name: "코지니트", logo: "/images/brands/cozy.png"},
    {name: "캐주얼하우스", logo: "/images/brands/casual.png"},
    {name: "진워크스", logo: "/images/brands/jean.png"},
    {name: "프리미엄어패럴", logo: "/images/brands/premium.png"},
    {name: "액티브웨어코리아", logo: "/images/brands/active.png"},
    {name: "스포츠라이프", logo: "/images/brands/sportslife.png"},
    {name: "베이직이너", logo: "/images/brands/basic.png"},
    {name: "코지홈", logo: "/images/brands/cozyhome.png"},
    {name: "패션액세서리몰", logo: "/images/brands/acc.png"},
    {name: "슈즈마켓", logo: "/images/brands/shoes.png"},
];

export function Root() {
    const [searchQuery, setSearchQuery] = useState("");
    const [notifOpen, setNotifOpen] = useState(false);
    const [accountOpen, setAccountOpen] = useState(false);
    const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);

    // 무한 스크롤용 커서 페이지네이션 상태
    const [notifCursor, setNotifCursor] = useState<number | null>(null);
    const [notifHasNext, setNotifHasNext] = useState(false);
    const [isLoadingMore, setIsLoadingMore] = useState(false);

    const notifRef = useRef<HTMLDivElement>(null);
    const accountRef = useRef<HTMLDivElement>(null);
    const [searchTab, setSearchTab] = useState<"product" | "category" | "brand">("product");
    const [tabDropOpen, setTabDropOpen] = useState(false);
    const [resultDropOpen, setResultDropOpen] = useState(false);
    const tabDropRef = useRef<HTMLDivElement>(null);
    const resultDropRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();

    const user = useAuthStore((state) => state.user);
    const clearUser = useAuthStore((state) => state.clearUser);

    useNotification(!!user);  // 로그인 상태일 때만 SSE 연결

    // 마운트 시 알림 첫 페이지 + 안읽음 개수 조회
    useEffect(() => {
        if (!user) return;
        getUnreadCount()
            .then(setUnreadCount)
            .catch((e) => console.error("안읽음 개수 조회 실패:", e));
        getNotifications()
            .then((page) => {
                setNotifications(page.items);
                setNotifCursor(page.nextCursor);
                setNotifHasNext(page.hasNext);
            })
            .catch((e) => console.error("알림 목록 조회 실패:", e));
    }, [user]);

    let dashboardPath = "/";

    if (user?.businessRole === "BUYER") {
        dashboardPath = "/buyer";
    } else if (user?.businessRole === "SELLER") {
        dashboardPath = "/seller";
    } else if (user?.businessRole === "BOTH") {
        dashboardPath = "/buyer";
    }

    const handleLogout = async () => {
        try {
            await apiLogout();
        } catch (error) {
            console.error("로그아웃 API 요청 실패:", error);
        } finally {
            clearUser();
            navigate("/auth");
        }
    };

    // 알림 벨 클릭 → 드롭다운 열기/닫기만 수행 (읽음 처리는 별도 버튼)
    const handleBellClick = () => {
        setNotifOpen((prev) => !prev);
    };

    // 전체 읽음 버튼 클릭 → 화면 즉시 반영 + 서버 반영
    const handleMarkAllRead = async () => {
        if (unreadCount === 0) return;
        setUnreadCount(0);
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        try {
            await apiMarkAllAsRead();
        } catch (e) {
            console.error("알림 읽음 처리 실패:", e);
        }
    };

    // 개별 알림 클릭 → 그 알림만 읽음 처리
    const handleNotificationItemClick = async (n: NotificationResponse) => {
        if (n.isRead) return;
        setNotifications((prev) =>
            prev.map((item) => item.notificationId === n.notificationId ? { ...item, isRead: true } : item)
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
        try {
            await apiMarkAsRead(n.notificationId);
        } catch (e) {
            console.error("알림 읽음 처리 실패:", e);
        }
    };

    // 다음 페이지 알림 로드 (무한 스크롤)
    const loadMoreNotifications = useCallback(async () => {
        if (!notifHasNext || isLoadingMore || notifCursor == null) return;
        setIsLoadingMore(true);
        try {
            const page = await getNotifications(notifCursor);
            setNotifications((prev) => [...prev, ...page.items]);
            setNotifCursor(page.nextCursor);
            setNotifHasNext(page.hasNext);
        } catch (e) {
            console.error("추가 알림 조회 실패:", e);
        } finally {
            setIsLoadingMore(false);
        }
    }, [notifCursor, notifHasNext, isLoadingMore]);

    // 알림 드롭다운 스크롤이 바닥 근처에 닿으면 다음 페이지 로드
    const handleNotifScroll = (e: React.UIEvent<HTMLDivElement>) => {
        const el = e.currentTarget;
        if (el.scrollHeight - el.scrollTop - el.clientHeight < 80) {
            loadMoreNotifications();
        }
    };

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
                setNotifOpen(false);
            }
            if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
                setAccountOpen(false);
            }
            if (tabDropRef.current && !tabDropRef.current.contains(e.target as Node)) {
                setTabDropOpen(false);
            }
            if (resultDropRef.current && !resultDropRef.current.contains(e.target as Node)) {
                setResultDropOpen(false);
            }
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    const searchResults = searchQuery.trim().length < 1 ? [] : (() => {
        const q = searchQuery.trim().toLowerCase();
        if (searchTab === "product") {
            return searchDummyProducts.filter(p => p.name.toLowerCase().includes(q)).slice(0, 6);
        }
        if (searchTab === "category") {
            return visibleSearchDummyCategories.filter(c =>
                c.name.toLowerCase().includes(q) ||
                c.sub.some(s => s.toLowerCase().includes(q)) ||
                (c.alias ?? []).some(a => a.toLowerCase().includes(q))
            ).slice(0, 6);
        }
        if (searchTab === "brand") {
            return searchDummyBrands.filter(b => b.name.toLowerCase().includes(q)).slice(0, 6);
        }
        return [];
    })();

    return (
        <div className="min-h-screen flex flex-col bg-slate-50 font-sans text-slate-900">
            <header className="sticky top-0 z-50 flex-shrink-0 border-b border-slate-200 bg-white/95 py-3 backdrop-blur-xl lg:py-3.5">
                <div className="mx-auto grid max-w-[1320px] grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 px-4 sm:px-6 lg:grid-cols-[minmax(220px,1fr)_minmax(0,2.4fr)_minmax(220px,1fr)] lg:gap-x-5">
                    <Link to="/" className="group col-start-1 row-start-1 flex shrink-0 items-center" aria-label="StyleHub 홈">
                        <span className="text-[22px] font-extrabold leading-none tracking-[-0.065em] text-slate-950 sm:text-[26px]">Style<span className="text-[#416fc6]">Hub</span></span>
                    </Link>
                    <div className="relative col-span-2 col-start-1 row-start-2 w-full min-w-0 lg:col-span-1 lg:col-start-2 lg:row-start-1">
                        <div className="flex min-w-0 items-center rounded-full border border-slate-200 bg-[#f0f4fa] p-1.5 pl-3 transition focus-within:border-[#416fc6]/50 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#416fc6]/10">
                            <div className="relative" ref={tabDropRef}>
                                <button
                                    onClick={() => setTabDropOpen((v) => !v)}
                                    className="flex h-9 w-[92px] items-center justify-between gap-1 rounded-full px-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-200/70"
                                >
                                    {searchTab === "product" ? "상품명" : searchTab === "category" ? "카테고리" : "브랜드"}
                                    <ChevronDown size={14}/>
                                </button>
                                {tabDropOpen && (
                                    <div
                                        className="absolute left-0 top-full mt-1 bg-white border border-border rounded shadow-lg z-[100] w-28">
                                        {(["product", "category", "brand"] as const).map((tab) => (
                                            <button
                                                key={tab}
                                                onClick={() => {
                                                    setSearchTab(tab);
                                                    setTabDropOpen(false);
                                                    setSearchQuery("");
                                                    setResultDropOpen(false);
                                                }}
                                                className={`w-full text-left px-3 py-2 text-sm hover:bg-[#416fc6]/5 transition-colors ${searchTab === tab ? "text-[#416fc6] font-semibold" : "text-foreground"}`}
                                            >
                                                {tab === "product" ? "상품명" : tab === "category" ? "카테고리" : "브랜드"}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <span className="mx-1 h-5 w-px shrink-0 bg-slate-200" aria-hidden="true"/>
                            <Search size={17} className="ml-2 shrink-0 text-slate-400" aria-hidden="true"/>
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    setResultDropOpen(true);
                                    setTabDropOpen(false);
                                }}
                                onFocus={() => {
                                    if (searchQuery.trim().length > 0) setResultDropOpen(true);
                                }}
                                placeholder={
                                    searchTab === "product" ? "상품명으로 검색" :
                                        searchTab === "category" ? "카테고리명으로 검색" : "브랜드명으로 검색"
                                }
                                className="min-w-0 flex-1 bg-transparent px-2.5 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400"
                            />
                            <button
                                onClick={() => setResultDropOpen(searchQuery.trim().length > 0)}
                                className="flex h-9 items-center gap-2 rounded-full bg-[#416fc6] px-4 text-sm font-semibold text-white transition hover:bg-[#355ba5] sm:px-5">
                                검색
                            </button>
                        </div>

                        {resultDropOpen && searchQuery.trim().length > 0 && (
                            <div ref={resultDropRef}
                                 className="absolute z-[100] mt-2 max-h-72 w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/10">
                                {searchResults.length === 0 ? (
                                    <div className="px-4 py-3 text-sm text-muted-foreground">검색 결과가 없습니다.</div>
                                ) : searchTab === "product" ? (
                                    (searchResults as typeof searchDummyProducts).map((p) => (
                                        <Link
                                            key={p.id}
                                            to={`/products/${p.id}`}
                                            onClick={() => {
                                                setResultDropOpen(false);
                                                setSearchQuery("");
                                            }}
                                            className="flex items-center gap-3 px-4 py-2.5 hover:bg-secondary transition-colors border-b border-border last:border-0"
                                        >
                                            <img src={p.image} alt={p.name}
                                                 className="w-9 h-9 rounded object-cover flex-shrink-0"/>
                                            <div className="flex-1 min-w-0">
                                                <div
                                                    className="text-sm font-medium text-foreground truncate">{p.name}</div>
                                                <div className="text-xs text-muted-foreground">{p.supplier}</div>
                                            </div>
                                            <div
                                                className="text-primary text-sm font-bold flex-shrink-0">{p.price}</div>
                                        </Link>
                                    ))
                                ) : searchTab === "category" ? (
                                    (searchResults as typeof searchDummyCategories).map((c) => (
                                        <Link
                                            key={c.id}
                                            to={`/products?category=${c.id}`}
                                            onClick={() => {
                                                setResultDropOpen(false);
                                                setSearchQuery("");
                                            }}
                                            className="flex items-center gap-3 px-4 py-2.5 hover:bg-secondary transition-colors border-b border-border last:border-0"
                                        >
                                            <img src={c.iconImg} alt={c.name}
                                                 className="w-7 h-7 object-contain flex-shrink-0"/>
                                            <div className="flex-1 min-w-0">
                                                <div className="text-sm font-medium text-foreground">{c.name}</div>
                                                <div
                                                    className="text-xs text-muted-foreground truncate">{c.sub.join(" · ")}</div>
                                            </div>
                                        </Link>
                                    ))
                                ) : (
                                    (searchResults as typeof searchDummyBrands).map((b) => (
                                        <Link
                                            key={b.name}
                                            to="/suppliers"
                                            onClick={() => {
                                                setResultDropOpen(false);
                                                setSearchQuery("");
                                            }}
                                            className="flex items-center gap-3 px-4 py-2.5 hover:bg-secondary transition-colors border-b border-border last:border-0"
                                        >
                                            <div
                                                className="w-7 h-7 rounded bg-white border border-border flex items-center justify-center flex-shrink-0 overflow-hidden">
                                                <img
                                                    src={b.logo}
                                                    alt={b.name}
                                                    className="w-full h-full object-contain"
                                                    onError={(e) => {
                                                        (e.target as HTMLImageElement).style.display = "none";
                                                    }}
                                                />
                                            </div>
                                            <span className="text-sm text-foreground">{b.name}</span>
                                        </Link>
                                    ))
                                )}
                            </div>
                        )}

                    </div>

                    <div className="col-start-2 row-start-1 ml-auto flex flex-shrink-0 items-center gap-1.5 text-sm lg:col-start-3 lg:ml-0 lg:justify-self-end sm:gap-2">
                        <div className="relative" ref={notifRef}>
                            <button
                                onClick={handleBellClick}
                                aria-label="알림" title="알림"
                                className="group relative grid h-9 w-9 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 sm:h-10 sm:w-10"
                            >
                                <Bell size={18} strokeWidth={1.8}/>
                                {unreadCount > 0 && (
                                    <span
                                        className="absolute right-0.5 top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-rose-500"
                                        aria-label={`${unreadCount}개 안 읽은 알림`}
                                    />
                                )}
                            </button>

                            {notifOpen && (
                                <div
                                    className="absolute right-0 top-full z-50 mt-3 w-[min(24rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_20px_60px_-20px_rgba(15,23,42,0.28)]">
                                    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-bold text-slate-900">알림</span>
                                                {unreadCount > 0 && <span className="rounded-full bg-[#416fc6]/10 px-2 py-0.5 text-[11px] font-bold text-[#416fc6]">안 읽음 {unreadCount}</span>}
                                            </div>
                                            <p className="mt-1 text-xs text-slate-500">주문과 거래 진행 소식을 모아봤어요.</p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={handleMarkAllRead}
                                                disabled={unreadCount === 0}
                                                className="rounded-lg px-2.5 py-2 text-xs font-semibold text-[#416fc6] transition hover:bg-[#416fc6]/5 disabled:cursor-default disabled:text-slate-400 disabled:hover:bg-transparent"
                                            >
                                                전체 읽음
                                            </button>
                                            <button onClick={() => setNotifOpen(false)}
                                                    aria-label="알림 닫기"
                                                    className="grid size-8 place-items-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
                                                <X size={14}/>
                                            </button>
                                        </div>
                                    </div>
                                    <div
                                        className="max-h-[min(24rem,65vh)] divide-y divide-slate-100 overflow-y-auto"
                                        onScroll={handleNotifScroll}
                                    >
                                        {notifications.length === 0 ? (
                                            <div className="px-5 py-12 text-center">
                                                <span className="mx-auto mb-3 grid size-11 place-items-center rounded-full bg-slate-100 text-slate-400"><Bell size={19}/></span>
                                                <p className="text-sm font-semibold text-slate-700">새 알림이 없어요</p>
                                                <p className="mt-1 text-xs text-slate-500">새로운 거래 소식이 도착하면 여기에 표시됩니다.</p>
                                            </div>
                                        ) : (
                                            <>
                                                {notifications.map((n) => {
                                                    const meta = getNotificationMeta(n.type);
                                                    const Icon = meta.icon;
                                                    const isUnread = !n.isRead;
                                                    return (
                                                        <div
                                                            key={n.notificationId}
                                                            onClick={() => handleNotificationItemClick(n)}
                                                            className={`flex w-full cursor-pointer items-start gap-3 px-5 py-4 text-left transition-colors hover:bg-slate-50 ${isUnread ? "bg-[#416fc6]/5" : "bg-white"}`}
                                                        >
                                                            <div className={`mt-0.5 grid size-9 flex-shrink-0 place-items-center rounded-xl bg-white shadow-sm ring-1 ring-slate-100 ${meta.color}`}>
                                                                <Icon size={17}/>
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <div className="flex items-center justify-between gap-2">
                                                                    <span
                                                                        className={`text-sm font-semibold ${isUnread ? "text-slate-900" : "text-slate-600"}`}>
                                                                        {meta.label}
                                                                    </span>
                                                                    {isUnread && <span
                                                                        className="size-2 rounded-full bg-[#416fc6] flex-shrink-0"/>}
                                                                </div>
                                                                <p className="mt-1 text-xs leading-5 text-slate-600">{n.message}</p>
                                                                <span
                                                                    className="mt-1.5 block text-[11px] text-slate-400">{formatRelativeTime(n.createdAt)}</span>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                                {isLoadingMore && (
                                                    <div className="px-4 py-3 text-center text-xs text-slate-500">
                                                        불러오는 중...
                                                    </div>
                                                )}
                                            </>
                                        )}
                                    </div>
                                    <div className="border-t border-slate-100 px-5 py-3">
                                        <Link
                                            to="/buyer/orders"
                                            onClick={() => setNotifOpen(false)}
                                            className="text-xs font-semibold text-[#416fc6] hover:underline"
                                        >
                                            주문내역에서 전체 보기 →
                                        </Link>
                                    </div>
                                </div>
                            )}
                        </div>

                        <Link to="/products/wishlist"
                              aria-label="관심 상품" title="관심 상품"
                              className="group grid h-9 w-9 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-rose-500 sm:h-10 sm:w-10">
                            <Heart size={18} strokeWidth={1.8}/>
                        </Link>

                        <Link to="/cart"
                              aria-label="장바구니" title="장바구니"
                              className="group relative grid h-9 w-9 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 sm:h-10 sm:w-10">
                            <ShoppingCart size={18} strokeWidth={1.8}/>
                        </Link>

                        <span className="mx-1 h-5 w-px bg-slate-200" aria-hidden="true"/>
                        <div className="relative" ref={accountRef}>
                            <button
                                onClick={() => setAccountOpen((open) => !open)}
                                aria-label="내 정보 메뉴"
                                aria-expanded={accountOpen}
                                title={user?.name ?? "내 정보"}
                                className="flex h-9 items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-2.5 text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 sm:h-10 sm:pl-1.5 sm:pr-3"
                            >
                                <span className="grid h-7 w-7 place-items-center rounded-full bg-slate-100 text-slate-600">
                                    <UserRound size={16} strokeWidth={1.8}/>
                                </span>
                                <span className="hidden text-xs font-semibold sm:block">내 정보</span>
                                <ChevronDown size={13} className="hidden text-slate-400 sm:block"/>
                            </button>
                            {accountOpen && (
                                <div className="absolute right-0 top-full z-[100] mt-2 w-52 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl shadow-slate-900/10">
                                    <div className="border-b border-slate-100 px-4 py-3">
                                        <p className="text-xs text-slate-500">로그인 계정</p>
                                        <p className="mt-1 truncate text-sm font-semibold text-slate-900">{user?.name ?? "내 정보"}</p>
                                    </div>
                                    <Link to={dashboardPath} onClick={() => setAccountOpen(false)} className="block px-4 py-2.5 text-sm text-slate-700 transition hover:bg-slate-50">대시보드</Link>
                                    {user?.businessRole === "BUYER" || user?.businessRole === "BOTH" ? (
                                        <Link to="/buyer/orders" onClick={() => setAccountOpen(false)} className="block px-4 py-2.5 text-sm text-slate-700 transition hover:bg-slate-50">주문 내역</Link>
                                    ) : null}
                                    {user?.businessRole === "SELLER" ? (
                                        <Link to="/seller/orders" onClick={() => setAccountOpen(false)} className="block px-4 py-2.5 text-sm text-slate-700 transition hover:bg-slate-50">주문 관리</Link>
                                    ) : null}
                                    <Link to="/mypage" onClick={() => setAccountOpen(false)} className="block px-4 py-2.5 text-sm text-slate-700 transition hover:bg-slate-50">내 정보</Link>
                                    <Link to="/support" onClick={() => setAccountOpen(false)} className="block px-4 py-2.5 text-sm text-slate-700 transition hover:bg-slate-50">고객센터</Link>
                                    <button onClick={handleLogout} className="block w-full border-t border-slate-100 px-4 py-2.5 text-left text-sm text-slate-500 transition hover:bg-slate-50 hover:text-slate-900">로그아웃</button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </header>

            <main className="flex-1">
                <Outlet/>
            </main>

            <footer className="mt-16 flex-shrink-0 bg-[#0b1220] text-slate-300">
                <div className="mx-auto max-w-[1440px] px-5 py-12 sm:px-8 sm:py-14">
                    <div className="grid gap-10 border-b border-white/10 pb-10 md:grid-cols-[1.1fr_2fr] md:gap-16">
                        <div className="max-w-sm">
                            <Link to="/" className="inline-flex items-center gap-2.5" aria-label="StyleHub 홈">
                                <span className="text-2xl font-extrabold tracking-[-0.06em] text-white">Style<span className="text-blue-400">Hub</span></span>
                            </Link>
                            <p className="mt-4 text-[10px] font-bold tracking-[0.2em] text-blue-300">WHOLESALE FASHION PLATFORM</p>
                            <p className="mt-3 text-sm leading-6 text-slate-400">
                                패션 브랜드와 바이어를 연결해 상품 소싱부터 거래 협의까지 돕는 B2B 플랫폼입니다.
                            </p>
                        </div>
                        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
                        {[
                            {
                                title: "서비스",
                                links: [
                                    {label: "전체상품", path: "/products"},
                                    {label: "공급업체", path: "/suppliers"},
                                    {label: "셀러 등록", path: "/supplier-register"},
                                    {label: "가입 불가 업태/업종", path: "/restricted-businesses"},
                                ],
                            },
                            {
                                title: "고객 지원",
                                links: [
                                    {label: "공지사항", path: "/support"},
                                    {label: "자주 묻는 질문", path: "/support"},
                                    {label: "1:1 문의", path: "/support"},
                                    {label: "이용 가이드", path: "/support"},
                                ],
                            },
                            {
                                title: "회사 정보",
                                links: [
                                    {label: "회사 소개", path: "/"},
                                    {label: "파트너십", path: "/partner"},
                                    {label: "셀러 파트너 등록", path: "/auth?tab=signup&role=seller"},
                                    {label: "채용 공고", path: "/"},
                                ],
                            },
                        ].map((col) => (
                            <div key={col.title}>
                                <h4 className="mb-4 text-xs font-bold tracking-[0.12em] text-slate-200">{col.title}</h4>
                                <ul className="space-y-3">
                                    {col.links.map((link) => (
                                        <li key={link.label}>
                                            <Link
                                                to={link.path}
                                                className="text-sm text-slate-400 transition-colors hover:text-white"
                                            >
                                                {link.label}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                    </div>
                    <div className="flex flex-col gap-3 pt-6 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
                        <span>© 2026 StyleHub. All rights reserved.</span>
                        <span className="flex items-center gap-2"><MapPin size={12}/> 서울특별시 중구 동대문로 123 스타일허브빌딩</span>
                        <span>사업자등록번호 123-45-67890</span>
                    </div>
                </div>
            </footer>
        </div>
    );
}
