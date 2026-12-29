import {useState, type ReactNode} from "react";
import {ArrowRight, ChevronDown, ChevronUp, CreditCard, Search, ShoppingBag, Store, UserRound} from "lucide-react";
import {Link} from "react-router";

const CATEGORIES_FAQ = ["전체", "계정·가입", "셀러", "바이어", "거래·결제"] as const;
type FaqCategory = typeof CATEGORIES_FAQ[number];
type Faq = { category: Exclude<FaqCategory, "전체">; q: string; a: string };

const faqs: Faq[] = [
    {
        category: "계정·가입",
        q: "가입 후 계정이 바로 활성화되지 않는 이유가 무엇인가요?",
        a: "StyleHub는 신뢰할 수 있는 B2B 거래 환경을 위해 담당자 검토 후 계정을 활성화합니다. 사업자등록증 및 국세청 인증 완료 후 영업일 기준 1~2일 내에 활성화 안내 메일을 발송해 드립니다.",
    },
    {
        category: "계정·가입",
        q: "직원으로 가입했는데 로그인이 안 됩니다.",
        a: "직원 계정은 소속 기업 대표자의 승인이 완료되어야 로그인할 수 있습니다. 대표자에게 마이페이지 > 직원 관리에서 승인을 요청해 주세요.",
    },
    {
        category: "계정·가입",
        q: "아이디나 비밀번호를 잊어버렸어요.",
        a: "로그인 화면의 아이디 찾기·비밀번호 찾기에서 가입 시 등록한 정보로 확인할 수 있습니다.",
    },
    {
        category: "계정·가입",
        q: "하나의 사업자로 셀러와 바이어를 모두 이용할 수 있나요?",
        a: "가입할 때 셀러 또는 바이어 중 하나를 선택합니다. 두 역할이 모두 필요하다면 1:1 문의로 사업자 정보를 남겨 주시면 안내해 드립니다.",
    },
    {
        category: "계정·가입",
        q: "사업자 정보(상호, 대표자, 주소)가 바뀌었어요.",
        a: "변경된 사업자등록증을 첨부해 1:1 문의(계정 분류)로 접수해 주세요. 담당자 확인 후 정보를 수정해 드립니다.",
    },
    {
        category: "셀러",
        q: "셀러로 가입 시 어떤 서류가 필요한가요?",
        a: "사업자등록증 사본과 국세청 4종 진위확인(사업자번호·상호·대표자명·개업일자)이 필요합니다. 직원 가입 시 대표자 위임장과 재직증명서가 추가로 필요합니다.",
    },
    {
        category: "셀러",
        q: "상품은 어떻게 등록하나요?",
        a: "셀러 메뉴의 상품 관리에서 상품 등록을 누르고 상품 정보, 옵션(색상·사이즈), 가격, 재고를 입력하면 됩니다. 등록한 상품은 상품 관리에서 수정할 수 있습니다.",
    },
    {
        category: "셀러",
        q: "바이어의 소싱 요청에 견적을 보내려면 어떻게 하나요?",
        a: "셀러 메뉴의 소싱 요청 목록에서 조건이 맞는 요청을 열고 견적 작성을 눌러 단가, 수량, 납기를 입력해 보내면 됩니다. 보낸 견적은 견적 관리에서 확인할 수 있습니다.",
    },
    {
        category: "셀러",
        q: "바이어가 견적 변경을 요청하면 어떻게 하나요?",
        a: "견적 관리에서 변경 요청이 온 견적을 열면 바이어가 요청한 내용과 기존 견적을 비교해 볼 수 있습니다. 수정한 견적을 다시 보내거나 협의를 이어가 주세요.",
    },
    {
        category: "셀러",
        q: "정산은 어떻게 이루어지나요?",
        a: "바이어의 주문 확정 후 영업일 기준 3일 내에 등록된 정산 계좌로 입금됩니다. 정산 내역은 마이페이지 > 정산 관리에서 확인하실 수 있습니다.",
    },
    {
        category: "셀러",
        q: "상품 취급 카테고리는 가입 후 변경할 수 있나요?",
        a: "마이페이지 > 내 정보 > 취급 카테고리에서 언제든지 수정 가능합니다. 변경된 카테고리는 즉시 바이어 매칭에 반영됩니다.",
    },
    {
        category: "바이어",
        q: "소싱 요청은 어떻게 하나요?",
        a: "소싱 요청 메뉴에서 원하는 상품 카테고리, 수량, 희망 가격대를 입력하면 조건에 맞는 셀러에게 알림이 발송됩니다. 셀러가 견적을 보내면 비교 후 거래를 진행하시면 됩니다.",
    },
    {
        category: "바이어",
        q: "받은 견적을 비교하고 수정을 요청할 수 있나요?",
        a: "견적 목록에서 여러 셀러의 단가·수량·납기를 비교할 수 있습니다. 조건을 바꾸고 싶다면 견적 상세에서 변경을 요청하면 셀러가 수정 견적을 다시 보냅니다.",
    },
    {
        category: "바이어",
        q: "가격 협의는 어디서 하나요?",
        a: "협의 메뉴에서 셀러와 진행 중인 가격·수량 협의를 확인하고 이어갈 수 있습니다.",
    },
    {
        category: "바이어",
        q: "주문 취소 또는 반품이 가능한가요?",
        a: "B2B 도매 거래 특성상 주문 확정 이후 취소·반품은 원칙적으로 불가합니다. 단, 상품 하자 또는 오배송의 경우에는 수령 후 24시간 이내에 고객센터로 사진과 함께 접수해 주시면 처리해 드립니다.",
    },
    {
        category: "바이어",
        q: "주문한 상품의 배송 상황은 어디서 보나요?",
        a: "주문 내역에서 주문을 열면 배송 상태와 송장 정보를 확인할 수 있습니다.",
    },
    {
        category: "거래·결제",
        q: "어떤 결제 방법을 쓸 수 있나요?",
        a: "카드 등 온라인 결제와 계좌이체를 지원합니다. 주문서의 결제 단계에서 원하는 방법을 선택해 주세요.",
    },
    {
        category: "거래·결제",
        q: "거래 중 분쟁이 발생하면 어떻게 처리되나요?",
        a: "주문 상세에서 분쟁을 접수하면 담당 매니저가 셀러·바이어 양측의 의견을 청취하고 중재합니다. 에스크로로 보관된 결제 대금은 분쟁이 해결될 때까지 보호됩니다.",
    },
    {
        category: "거래·결제",
        q: "계약서는 어떻게 작성하고 서명하나요?",
        a: "견적이 확정되면 셀러가 계약서를 작성하고, 바이어는 계약 메뉴에서 내용을 확인한 뒤 서명합니다. 서명한 계약서는 계약 메뉴에서 다시 볼 수 있습니다.",
    },
    {
        category: "거래·결제",
        q: "세금계산서 발행은 어떻게 되나요?",
        a: "거래 완료 후 셀러가 등록된 사업자 정보로 세금계산서를 자동 발행합니다. 발행된 세금계산서는 마이페이지 > 거래 내역에서 확인 및 다운로드할 수 있습니다.",
    },
];

const TOPICS: { category: Exclude<FaqCategory, "전체">; icon: ReactNode; detail: string }[] = [
    {category: "계정·가입", icon: <UserRound size={20}/>, detail: "활성화, 직원 승인, 정보 변경"},
    {category: "셀러", icon: <Store size={20}/>, detail: "상품 등록, 견적, 정산"},
    {category: "바이어", icon: <ShoppingBag size={20}/>, detail: "소싱 요청, 견적 비교, 반품"},
    {category: "거래·결제", icon: <CreditCard size={20}/>, detail: "결제, 계약, 분쟁, 세금계산서"},
];

const POPULAR_KEYWORDS = ["계정 활성화", "정산", "견적", "반품", "세금계산서"];

type SupportProps = {
    // 로그인 전 /help로 들어온 경우: 문의는 로그인 후에만 할 수 있다
    guest?: boolean;
};

export function Support({guest = false}: SupportProps) {
    const [openFaq, setOpenFaq] = useState<string | null>(null);
    const [faqCat, setFaqCat] = useState<FaqCategory>("전체");
    const [query, setQuery] = useState("");
    const [openGroup, setOpenGroup] = useState<FaqCategory | null>(null);

    const keyword = query.trim();
    const terms = keyword.split(/\s+/).filter(Boolean);
    const filteredFaqs = faqs.filter((f) =>
        (faqCat === "전체" || f.category === faqCat)
        && terms.every((term) => f.q.includes(term) || f.a.includes(term)),
    );

    // 전체 + 검색어 없음일 때는 분류만 접어서 보여 준다.
    const grouped = faqCat === "전체" && !keyword;

    const renderFaq = (faq: Faq, showCategory: boolean, flat = false) => {
        const open = openFaq === faq.q;
        return (
            <article key={faq.q} className={flat ? "bg-white" : `overflow-hidden rounded-xl border bg-white transition ${open ? "border-blue-200 shadow-[0_10px_30px_rgba(37,82,160,0.06)]" : "border-slate-200"}`}>
                <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenFaq(open ? null : faq.q)}
                    className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition hover:bg-slate-50/80 sm:px-5"
                >
                    <span className="flex min-w-0 items-center gap-3">
                        {showCategory && <span className="shrink-0 rounded-md bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-700">{faq.category}</span>}
                        <span className="text-sm font-semibold leading-6 text-slate-800">{faq.q}</span>
                    </span>
                    {open ? <ChevronUp size={18} className="shrink-0 text-blue-700"/> : <ChevronDown size={18} className="shrink-0 text-slate-400"/>}
                </button>
                {open && (
                    <div className="border-t border-slate-100 px-4 pb-5 pt-4 text-sm leading-7 text-slate-600 sm:px-5">{faq.a}</div>
                )}
            </article>
        );
    };

    // 검색은 항상 전체 분류에서 찾는다. 분류가 남아 있으면 다른 분류의 답이 0건으로 보인다.
    const search = (value: string) => {
        setQuery(value);
        setFaqCat("전체");
        setOpenFaq(null);
    };

    const selectCategory = (cat: FaqCategory) => {
        setFaqCat(cat);
        setOpenFaq(null);
        setQuery("");
    };

    const selectTopic = (cat: FaqCategory) => {
        selectCategory(faqCat === cat ? "전체" : cat);
        document.getElementById("faq")?.scrollIntoView({behavior: "smooth", block: "start"});
    };

    return (
        <div className="min-h-[70vh] bg-[#f7f8fc] font-sans text-slate-900">
            <section className="relative isolate overflow-hidden">
                <img src="/images/hero-collection-rack.webp" alt="" className="absolute inset-0 -z-10 h-full w-full object-cover"/>
                <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[rgba(15,23,42,0.58)]"/>
                <div className="mx-auto max-w-[1240px] px-5 py-12 text-center sm:px-8 sm:py-16">
                    <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">무엇을 도와드릴까요?</h1>
                    <p className="mt-3 text-sm text-slate-200">가입, 소싱, 견적, 주문, 정산까지 궁금한 내용을 검색해 보세요.</p>

                    <form
                        className="mx-auto mt-7 flex max-w-[640px] items-center gap-2 rounded-2xl border-2 border-blue-200 bg-white py-2 pl-5 pr-2 shadow-[0_14px_40px_rgba(40,104,255,0.08)]"
                        onSubmit={(e) => {
                            e.preventDefault();
                            document.getElementById("faq")?.scrollIntoView({behavior: "smooth", block: "start"});
                        }}
                    >
                        <Search size={18} className="shrink-0 text-slate-400"/>
                        <input
                            value={query}
                            onChange={(e) => search(e.target.value)}
                            placeholder="예: 세금계산서, 반품, 직원 승인"
                            className="min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
                        />
                        <button type="submit" className="shrink-0 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800">검색</button>
                    </form>

                    <div className="mt-5 flex flex-wrap items-center justify-center gap-x-1 gap-y-2 text-[13px]">
                        <span className="mr-2 font-semibold text-slate-300">많이 찾는 검색어</span>
                        {POPULAR_KEYWORDS.map((word, i) => (
                            <span key={word} className="flex items-center">
                                {i > 0 && <span className="mx-1 h-3 w-px bg-white/25"/>}
                                <button
                                    type="button"
                                    onClick={() => search(word)}
                                    className={`rounded-md px-2 py-1 transition hover:bg-white/10 ${keyword === word ? "font-bold text-white" : "text-slate-200"}`}
                                >
                                    {word}
                                </button>
                            </span>
                        ))}
                    </div>
                </div>
            </section>

            <div className="mx-auto max-w-[1240px] px-5 py-8 sm:px-8 sm:py-10">
                <div className="mb-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {TOPICS.map((topic) => {
                        const active = faqCat === topic.category;
                        const count = faqs.filter((f) => f.category === topic.category).length;
                        return (
                            <button
                                key={topic.category}
                                type="button"
                                aria-pressed={active}
                                onClick={() => selectTopic(topic.category)}
                                className={`rounded-2xl border bg-white p-5 text-left transition hover:-translate-y-0.5 hover:shadow-md ${active ? "border-blue-600 ring-4 ring-blue-600/10" : "border-slate-200 hover:border-blue-200"}`}
                            >
                                <span className={`grid h-10 w-10 place-items-center rounded-xl ${active ? "bg-blue-700 text-white" : "bg-blue-50 text-blue-700"}`}>{topic.icon}</span>
                                <span className="mt-3 block text-sm font-bold text-slate-900">{topic.category}</span>
                                <span className="mt-1 block text-xs text-slate-500">{topic.detail}</span>
                                <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-blue-700">안내 {count}개 <ArrowRight size={13}/></span>
                            </button>
                        );
                    })}
                </div>

                <div id="faq" className="scroll-mt-6">
                    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                        <h2 className="text-xl font-bold tracking-tight text-slate-950">자주 묻는 질문</h2>
                        <span className="text-xs text-slate-500">
                            {keyword ? <>“{keyword}” 검색 결과 </> : null}총 {filteredFaqs.length}개
                        </span>
                    </div>

                    <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
                        {CATEGORIES_FAQ.map((cat) => (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => selectCategory(cat)}
                                className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition ${faqCat === cat ? "bg-blue-700 text-white shadow-sm" : "border border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-700"}`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>

                <div className="grid items-start gap-8 lg:grid-cols-4 lg:gap-3">
                    <section className="lg:col-span-3">
                        {filteredFaqs.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
                                <p className="text-sm font-bold text-slate-900">맞는 안내를 찾지 못했어요</p>
                                <p className="mt-1 text-xs text-slate-500">다른 검색어를 입력하거나 1:1 문의로 담당자에게 물어보세요.</p>
                                <Link to={guest ? "/auth" : "/support/inquiry"} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800">
                                    {guest ? "로그인하고 문의하기" : "1:1 문의하기"} <ArrowRight size={15}/>
                                </Link>
                            </div>
                        ) : (
                            grouped ? (
                                <div className="space-y-2.5">
                                    {TOPICS.map(({category, icon, detail}) => {
                                        const items = faqs.filter((f) => f.category === category);
                                        const expanded = openGroup === category;
                                        return (
                                            <div key={category} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                                                <button
                                                    type="button"
                                                    aria-expanded={expanded}
                                                    onClick={() => { setOpenGroup(expanded ? null : category); setOpenFaq(null); }}
                                                    className="flex w-full items-center gap-4 px-5 py-4 text-left transition hover:bg-slate-50/80"
                                                >
                                                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">{icon}</span>
                                                    <span className="min-w-0">
                                                        <span className="block text-[15px] font-bold text-slate-900">{category}</span>
                                                        <span className="block text-xs text-slate-500">{detail}</span>
                                                    </span>
                                                    <span className="ml-auto text-xs font-semibold text-slate-500">{items.length}개</span>
                                                    {expanded ? <ChevronUp size={18} className="shrink-0 text-blue-700"/> : <ChevronDown size={18} className="shrink-0 text-slate-400"/>}
                                                </button>
                                                {expanded && (
                                                    <div className="divide-y divide-slate-100 border-t border-slate-100 bg-slate-50/40">
                                                        {items.map((faq) => renderFaq(faq, false, true))}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="space-y-2.5">
                                    {filteredFaqs.map((faq) => renderFaq(faq, true))}
                                </div>
                            )
                        )}
                    </section>

                    <aside className="rounded-2xl border border-slate-200 bg-white p-6 lg:sticky lg:top-6">
                        <h2 className="text-base font-bold text-slate-950">답을 찾지 못했나요?</h2>
                        <p className="mt-2 text-sm leading-6 text-slate-500">{guest ? "1:1 문의는 로그인 후 남길 수 있어요. 담당자가 순서대로 답변해 드려요." : "1:1 문의를 남기면 담당자가 순서대로 답변해 드려요."}</p>
                        {guest ? (
                            <Link to="/auth" className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-800">
                                로그인하고 문의하기
                            </Link>
                        ) : (
                            <>
                                <Link to="/support/inquiry" className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-800">
                                    1:1 문의하기
                                </Link>
                                <Link to="/support/inquiry" className="mt-2 flex w-full items-center justify-center rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 transition hover:border-blue-200 hover:text-blue-700">
                                    내 문의 내역
                                </Link>
                            </>
                        )}
                        <div className="mt-5 border-t border-slate-100 pt-4 text-xs leading-6 text-slate-500">
                            상담 시간 평일 10:00 ~ 18:00<br/>주말·공휴일 휴무
                        </div>
                    </aside>
                </div>
                </div>
            </div>
        </div>
    );
}
