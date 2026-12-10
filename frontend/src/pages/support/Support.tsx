import {useState} from "react";
import {ArrowRight, ChevronDown, ChevronUp, CircleHelp, Headset, MessageCircle, ShieldCheck} from "lucide-react";
import {Link} from "react-router";

// ── 데이터 ────────────────────────────────────────────────────────────────────

const faqs = [
    // 공통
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
    // 셀러
    {
        category: "셀러",
        q: "셀러로 가입 시 어떤 서류가 필요한가요?",
        a: "사업자등록증 사본과 국세청 4종 진위확인(사업자번호·상호·대표자명·개업일자)이 필요합니다. 직원 가입 시 대표자 위임장과 재직증명서가 추가로 필요합니다.",
    },
    {
        category: "셀러",
        q: "정산은 어떻게 이루어지나요?",
        a: "바이어의 주문 확정 후 영업일 기준 3일 내에 등록된 정산 계좌로 입금됩니다. 정산 내역은 마이페이지 > 정산 관리에서 실시간으로 확인하실 수 있습니다.",
    },
    {
        category: "셀러",
        q: "상품 취급 카테고리는 가입 후 변경할 수 있나요?",
        a: "마이페이지 > 내 정보 > 취급 카테고리에서 언제든지 수정 가능합니다. 변경된 카테고리는 즉시 바이어 매칭에 반영됩니다.",
    },
    // 바이어
    {
        category: "바이어",
        q: "소싱 요청은 어떻게 하나요?",
        a: "마이페이지 > 소싱 요청에서 원하는 상품 카테고리, 수량, 희망 가격대를 입력하면 조건에 맞는 셀러에게 자동으로 알림이 발송됩니다. 셀러가 견적을 보내면 비교 후 거래를 진행하시면 됩니다.",
    },
    {
        category: "바이어",
        q: "주문 취소 또는 반품이 가능한가요?",
        a: "B2B 도매 거래 특성상 주문 확정 이후 취소·반품은 원칙적으로 불가합니다. 단, 상품 하자 또는 오배송의 경우에는 수령 후 24시간 이내에 고객센터로 사진과 함께 접수해 주시면 처리해 드립니다.",
    },
    // 거래·결제
    {
        category: "거래·결제",
        q: "거래 중 분쟁이 발생하면 어떻게 처리되나요?",
        a: "고객센터에 분쟁 접수 시 담당 매니저가 셀러·바이어 양측의 의견을 청취하고 중재합니다. 에스크로로 보관된 결제 대금은 분쟁이 해결될 때까지 보호됩니다.",
    },
    {
        category: "거래·결제",
        q: "세금계산서 발행은 어떻게 되나요?",
        a: "거래 완료 후 셀러가 등록된 사업자 정보로 세금계산서를 자동 발행합니다. 발행된 세금계산서는 마이페이지 > 거래 내역에서 확인 및 다운로드할 수 있습니다.",
    },
];

const CATEGORIES_FAQ = ["전체", "계정·가입", "셀러", "바이어", "거래·결제"] as const;
type FaqCategory = typeof CATEGORIES_FAQ[number];

// ── 컴포넌트 ──────────────────────────────────────────────────────────────────

export function Support() {
    const [openFaq, setOpenFaq] = useState<number | null>(null);
    const [faqCat, setFaqCat] = useState<FaqCategory>("전체");

    const filteredFaqs = faqCat === "전체"
        ? faqs
        : faqs.filter((f) => f.category === faqCat);

    return (
        <div className="min-h-[70vh] bg-[#f7f8fc] font-[Inter,sans-serif] text-slate-900">
            <section className="relative overflow-hidden border-b border-blue-100 bg-gradient-to-br from-[#eef4ff] via-white to-[#f8faff]">
                <div className="mx-auto grid max-w-[1240px] items-center gap-8 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1fr_auto] lg:py-20">
                    <div className="relative z-10">
                        <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/80 px-3 py-1.5 text-xs font-bold tracking-wide text-blue-700">
                            <Headset size={14}/> STYLEHUB SUPPORT
                        </span>
                        <h1 className="mt-5 max-w-2xl text-3xl font-bold leading-tight tracking-tight text-slate-950 sm:text-5xl">
                            거래에 필요한 답을<br className="hidden sm:block"/> 빠르게 찾아보세요.
                        </h1>
                        <p className="mt-4 max-w-xl text-sm leading-6 text-slate-600 sm:text-base">
                            가입부터 상품 소싱, 주문과 거래까지<br className="hidden sm:block"/> StyleHub 이용에 필요한 도움을 모았습니다.
                        </p>
                    </div>
                    <div className="relative z-10 hidden w-[260px] rounded-3xl border border-white bg-white/85 p-6 shadow-[0_20px_60px_rgba(37,82,160,0.10)] lg:block">
                        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-blue-700"><CircleHelp size={24}/></div>
                        <p className="mt-5 text-lg font-bold text-slate-950">필요한 안내를 한곳에서</p>
                        <p className="mt-2 text-sm leading-6 text-slate-500">FAQ에서 답을 찾거나 1:1 문의로 상담을 이어가세요.</p>
                        <Link to="/support/inquiry" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-blue-700 hover:text-blue-900">
                            문의 내역 보기 <ArrowRight size={15}/>
                        </Link>
                    </div>
                    <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-28 h-96 w-96 rounded-full bg-blue-200/30 blur-3xl" />
                </div>
            </section>

            <div className="mx-auto max-w-[1240px] px-5 py-8 sm:px-8 sm:py-12">
                <div className="mb-10 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
                    {[
                        {icon: <CircleHelp size={20}/>, label: "자주 묻는 질문", detail: "주제별 답변을 확인하세요", to: "#faq"},
                        {icon: <MessageCircle size={20}/>, label: "1:1 문의 작성", detail: "담당자에게 문의를 남기세요", to: "/support/inquiry"},
                        {icon: <ShieldCheck size={20}/>, label: "문의 내역 확인", detail: "진행 중인 상담을 이어가세요", to: "/support/inquiry"},
                    ].map((item) => (
                        <Link key={item.label} to={item.to} className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_8px_28px_rgba(24,45,84,0.035)] transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md sm:p-6">
                            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700 transition group-hover:bg-blue-700 group-hover:text-white">{item.icon}</span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-sm font-bold text-slate-900">{item.label}</span>
                                <span className="mt-1 block text-xs text-slate-500">{item.detail}</span>
                            </span>
                            <ArrowRight size={16} className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-blue-700"/>
                        </Link>
                    ))}
                </div>

                <div id="faq" className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10">
                    <section>
                        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                            <div>
                                <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Help center</p>
                                <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">자주 묻는 질문</h2>
                            </div>
                            <span className="text-xs text-slate-500">총 {filteredFaqs.length}개 안내</span>
                        </div>

                        <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
                            {CATEGORIES_FAQ.map((cat) => (
                                <button
                                    key={cat}
                                    type="button"
                                    onClick={() => { setFaqCat(cat); setOpenFaq(null); }}
                                    className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition ${faqCat === cat ? "bg-blue-700 text-white shadow-sm" : "border border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-700"}`}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>

                        <div className="space-y-3">
                            {filteredFaqs.map((faq, i) => (
                                <article key={faq.q} className={`overflow-hidden rounded-2xl border bg-white transition ${openFaq === i ? "border-blue-200 shadow-[0_10px_30px_rgba(37,82,160,0.06)]" : "border-slate-200"}`}>
                                    <button
                                        type="button"
                                        aria-expanded={openFaq === i}
                                        onClick={() => setOpenFaq(openFaq === i ? null : i)}
                                        className="flex w-full items-center justify-between gap-4 px-4 py-5 text-left transition hover:bg-slate-50/80 sm:px-6"
                                    >
                                        <span className="flex min-w-0 items-center gap-3">
                                            <span className="shrink-0 rounded-md bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-700">{faq.category}</span>
                                            <span className="text-sm font-semibold leading-6 text-slate-800">{faq.q}</span>
                                        </span>
                                        {openFaq === i ? <ChevronUp size={18} className="shrink-0 text-blue-700"/> : <ChevronDown size={18} className="shrink-0 text-slate-400"/>}
                                    </button>
                                    {openFaq === i && (
                                        <div className="border-t border-slate-100 px-4 pb-5 pt-4 text-sm leading-7 text-slate-600 sm:px-6 sm:pl-[5.5rem]">{faq.a}</div>
                                    )}
                                </article>
                            ))}
                        </div>
                    </section>

                    <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_8px_28px_rgba(24,45,84,0.035)] lg:sticky lg:top-6">
                        <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-700"><Headset size={21}/></span>
                        <h2 className="mt-4 text-lg font-bold text-slate-950">원하는 답을 찾지 못했나요?</h2>
                        <p className="mt-2 text-sm leading-6 text-slate-500">1:1 문의에서 상담을 시작하거나 이전 문의에 이어서 답변을 확인할 수 있어요.</p>
                        <Link to="/support/inquiry" className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-800">
                            1:1 문의로 이동 <ArrowRight size={16}/>
                        </Link>
                        <div className="mt-5 border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500">계정, 상품, 주문, 배송, 결제 관련 문의를 남길 수 있습니다.</div>
                    </aside>
                </div>
            </div>
        </div>
    );
}
