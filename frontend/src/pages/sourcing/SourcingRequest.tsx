import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import {
    Upload, Package, Plus, ChevronDown, CheckCircle2,
    FileText, ChevronRight, X,
} from "lucide-react";
import api from "@/api/axios";
import { useAuthStore } from "@/store/useAuthStore";

// ── 카테고리 (부모 카테고리만 사용 - company_handled_categories 자동배정 기준과 통일) ──
// 필드명은 백엔드 CategoryResponse record(domain/category/dto/response) 기준
interface CategoryOption {
    id: number;
    name: string;
    group: string;
}

async function fetchParentCategories(): Promise<CategoryOption[]> {
    return api.get<CategoryOption[]>("/categories/parents");
}

type SourcingType = "READY" | "CUSTOM";

const CUSTOM_DETAIL_PLACEHOLDER = `파일 외에 강조하고 싶은 사항을 자유롭게 적어주세요.
(예: 3페이지 컬러 샘플은 블랙을 우선 진행 부탁드립니다)`;

// ── 옵션 (READY/CUSTOM 공통 구조: 옵션명/옵션값 페어 + 수량) ──────────────
interface OptionPair {
    optionName: string;
    optionValue: string;
}

interface OptionRow {
    id: string;
    pairs: OptionPair[];
    quantity: string;
    sampleQuantity: string;
}

type OptionField = "readyOptions" | "customOptions";

const makeReadyOption = (): OptionRow => ({
    id: crypto.randomUUID(),
    pairs: [
        { optionName: "색상", optionValue: "" },
        { optionName: "사이즈", optionValue: "" },
    ],
    quantity: "",
    sampleQuantity: "",
});

const makeCustomOption = (): OptionRow => ({
    id: crypto.randomUUID(),
    pairs: [{ optionName: "", optionValue: "" }],
    quantity: "",
    sampleQuantity: "",
});

interface SourcingItem {
    id: string;
    type: SourcingType;
    productName: string;
    deliveryDate: string;
    expiryDate: string;
    needSample: "Y" | "N" | "";
    mainMaterial: string;
    brandName: string;
    categoryId: number | null;
    unitPrice: string;
    refUrl: string;
    readyOptions: OptionRow[];
    refImageFile: File | null;
    totalBudget: string;
    customOptions: OptionRow[];
    detail: string;
    workFiles: File[];
}

const makeItem = (): SourcingItem => ({
    id: crypto.randomUUID(),
    type: "READY",
    productName: "",
    deliveryDate: "",
    expiryDate: "",
    needSample: "",
    mainMaterial: "",
    brandName: "",
    categoryId: null,
    unitPrice: "",
    refUrl: "",
    readyOptions: [makeReadyOption()],
    refImageFile: null,
    totalBudget: "",
    customOptions: [makeCustomOption()],
    detail: "",
    workFiles: [],
});

const sumQty = (rows: OptionRow[]) =>
    rows.reduce((acc, r) => acc + (parseInt(r.quantity) || 0), 0);

const sumSampleQty = (rows: OptionRow[]) =>
    rows.reduce((acc, r) => acc + (parseInt(r.sampleQuantity) || 0), 0);

function buildOptionSummary(pairs: OptionPair[]) {
    return pairs
        .filter((p) => p.optionName.trim() || p.optionValue.trim())
        .map((p) => `${p.optionName.trim()}: ${p.optionValue.trim()}`)
        .join(" / ");
}

// ── API 호출 유틸 ─────────────────────────────────────────────────────
const BASE_URL = "/sourcing";

async function postSourcingRequest(item: SourcingItem): Promise<number> {
    const body = {
        items: [{
            type: item.type,
            productName: item.productName,
            brandName: item.brandName || null,
            categoryId: item.categoryId,
            needSample: item.needSample,
            mainMaterial: item.mainMaterial || null,
            unitPrice: item.unitPrice ? Number(item.unitPrice) : null,
            refUrl: item.refUrl || null,
            totalBudget: item.totalBudget ? Number(item.totalBudget) : null,
            detail: item.detail || null,
            deliveryDate: item.deliveryDate || null,
            expiryDate: item.expiryDate || null,
            options:
                item.type === "READY"
                    ? item.readyOptions.map((r) => ({
                        optionSummary: buildOptionSummary(r.pairs),
                        quantity: Number(r.quantity),
                        sampleQuantity: r.sampleQuantity ? Number(r.sampleQuantity) : null,
                    }))
                    : item.customOptions
                        .filter((r) => Number(r.quantity) > 0)
                        .map((r) => ({
                            optionSummary: buildOptionSummary(r.pairs),
                            quantity: Number(r.quantity) || 0,
                            sampleQuantity: r.sampleQuantity ? Number(r.sampleQuantity) : null,
                        })),
        }],
    };

    const data = await api.post<{ sourcingRequestIds: number[] }>(`${BASE_URL}/requests`, body);
    return data.sourcingRequestIds[0];
}

async function uploadFiles(
    sourcingRequestId: number,
    fileType: "REF_IMAGE" | "WORK_FILE",
    files: File[]
): Promise<void> {
    if (files.length === 0) return;

    const formData = new FormData();
    files.forEach((f) => formData.append("files", f));

    await api.post(
        `${BASE_URL}/requests/${sourcingRequestId}/files?fileType=${fileType}`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
    );
}

// ── 유효성 검사 ───────────────────────────────────────────────────────
const isItemValid = (item: SourcingItem): boolean => {
    if (item.type === "READY") {
        const hasOptions = item.readyOptions.some(
            (r) => r.pairs.some((p) => p.optionValue.trim()) && Number(r.quantity) > 0
        );
        return !!(
            item.productName &&
            item.categoryId &&
            item.unitPrice &&
            hasOptions &&
            item.needSample
        );
    }
    if (item.type === "CUSTOM") {
        return !!(
            item.productName &&
            item.categoryId &&
            item.totalBudget &&
            item.workFiles.length > 0 &&
            item.needSample
        );
    }
    return false;
};

// ── 메인 페이지 ───────────────────────────────────────────────────────
interface PrefillState {
    prefillItem?: Omit<SourcingItem, "id" | "refImageFile" | "workFiles">;
    isRerequest?: boolean;
    originalRequestId?: string;
}

export function SourcingRequest() {
    const navigate = useNavigate();
    const location = useLocation();
    const prefill = (location.state as PrefillState) ?? {};
    const user = useAuthStore((state) => state.user);

    const makeInitialItem = (): SourcingItem => {
        if (prefill.prefillItem) {
            return { ...makeItem(), ...prefill.prefillItem };
        }
        return makeItem();
    };

    const [item, setItem] = useState<SourcingItem>(makeInitialItem);
    const [showPreview, setShowPreview] = useState(false);
    const [activeSection, setActiveSection] = useState("product");
    const [attemptedSections, setAttemptedSections] = useState<Set<string>>(() => new Set());
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [categories, setCategories] = useState<CategoryOption[]>([]);
    const [categoriesLoading, setCategoriesLoading] = useState(true);

    useEffect(() => {
        fetchParentCategories()
            .then(setCategories)
            .catch((e) => {
                console.error(e);
                setError("카테고리 목록을 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.");
            })
            .finally(() => setCategoriesLoading(false));
    }, []);

    const productRequiredComplete = Boolean(item.productName.trim() && item.categoryId && (item.type === "READY" ? item.unitPrice : item.totalBudget));
    const productAutoComplete = productRequiredComplete && (item.type === "READY" ? Boolean(item.brandName.trim() && item.mainMaterial.trim()) : Boolean(item.mainMaterial.trim()));
    const readyOptionsComplete = item.readyOptions.some((row) => row.pairs.some((pair) => pair.optionValue.trim()) && Number(row.quantity) > 0);
    const purchaseComplete = Boolean(item.needSample && (item.type === "READY" ? readyOptionsComplete : true));
    const referenceComplete = item.type === "CUSTOM" ? item.workFiles.length > 0 : Boolean(item.refImageFile);
    const sectionState = (section: string) => {
        if (section === "product") return productAutoComplete ? "작성 완료" : attemptedSections.has(section) && !productRequiredComplete ? "필수 입력" : productRequiredComplete ? "선택 입력" : "작성 중";
        if (section === "purchase") return purchaseComplete ? "작성 완료" : attemptedSections.has(section) ? "필수 입력" : "작성 전";
        if (section === "reference") return referenceComplete ? "첨부 완료" : item.type === "CUSTOM" ? "필수 첨부" : "선택 사항";
        return item.deliveryDate || item.expiryDate ? "일정 입력" : "선택 사항";
    };
    const updateItem = (id: string, key: keyof SourcingItem, value: unknown) => {
        const next = { ...item, [key]: value };
        setItem(next);
        const nextProductRequired = Boolean(next.productName.trim() && next.categoryId && (next.type === "READY" ? next.unitPrice : next.totalBudget));
        const nextProductComplete = nextProductRequired && (next.type === "READY" ? Boolean(next.brandName.trim() && next.mainMaterial.trim()) : Boolean(next.mainMaterial.trim()));
        const nextReadyOptions = next.readyOptions.some((row) => row.pairs.some((pair) => pair.optionValue.trim()) && Number(row.quantity) > 0);
        const nextPurchaseComplete = Boolean(next.needSample && (next.type === "READY" ? nextReadyOptions : true));
        if (activeSection === "product" && nextProductComplete) setActiveSection("purchase");
        if (activeSection === "purchase" && nextPurchaseComplete) setActiveSection("reference");
    };

    const openSection = (section: string) => {
        const index = ["product", "purchase", "reference", "schedule"].indexOf(section);
        setAttemptedSections((current) => {
            const updated = new Set(current);
            if (index > 0 && !productRequiredComplete) updated.add("product");
            if (index > 1 && !purchaseComplete) updated.add("purchase");
            return updated;
        });
        setActiveSection((current) => current === section ? "" : section);
    };

    const canSubmit = isItemValid(item) && !isLoading;

    const handleSubmit = async () => {
        if (!user) {
            setError("로그인이 필요합니다.");
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            const sourcingRequestId = await postSourcingRequest(item);

            if (item.type === "READY" && item.refImageFile) {
                await uploadFiles(sourcingRequestId, "REF_IMAGE", [item.refImageFile]);
            }
            if (item.type === "CUSTOM" && item.workFiles.length > 0) {
                await uploadFiles(sourcingRequestId, "WORK_FILE", item.workFiles);
            }

            navigate(`/buyer/sourcing-detail/${sourcingRequestId}`);
        } catch (e) {
            setError(e instanceof Error ? e.message : "요청 중 오류가 발생했습니다.");
        } finally {
            setIsLoading(false);
        }
    };

    const imageRef = useRef<HTMLInputElement>(null);
    const workRef = useRef<HTMLInputElement>(null);

    const inputCls = "w-full border border-border rounded px-3 py-2 text-sm outline-none focus:border-primary transition-colors bg-white";

    const field = (label: string, required: boolean, children: React.ReactNode, sub?: string) => (
        <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
                {label} {required && <span className="text-primary">*</span>}
                {sub && <span className="text-muted-foreground font-normal text-xs ml-1">{sub}</span>}
            </label>
            {children}
        </div>
    );

    // 카테고리 선택: READY/CUSTOM 공통. 부모 카테고리 단일 선택만 지원 (자동배정 기준과 통일)
    const categoryField = field("카테고리", true,
        <select
            value={item.categoryId ?? ""}
            onChange={(e) => updateItem(item.id, "categoryId", e.target.value ? Number(e.target.value) : null)}
            className={inputCls}
            disabled={categoriesLoading}
        >
            <option value="">{categoriesLoading ? "불러오는 중..." : "선택하세요"}</option>
            {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
            ))}
        </select>
    );

    const handleWorkFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newFiles = Array.from(e.target.files ?? []);
        updateItem(item.id, "workFiles", [...(item.workFiles ?? []), ...newFiles]);
        e.target.value = "";
    };

    const removeWorkFile = (idx: number) => {
        updateItem(item.id, "workFiles", (item.workFiles ?? []).filter((_, i) => i !== idx));
    };

    // ── 옵션 행 조작 (READY/CUSTOM 공통, fieldKey로 대상 구분) ──────────────
    const addOptionRow = (fieldKey: OptionField) =>
        updateItem(item.id, fieldKey, [
            ...item[fieldKey],
            fieldKey === "readyOptions" ? makeReadyOption() : makeCustomOption(),
        ]);

    const removeOptionRow = (fieldKey: OptionField, rid: string) =>
        updateItem(item.id, fieldKey, item[fieldKey].filter((r) => r.id !== rid));

    const updateOptionRowField = (fieldKey: OptionField, rid: string, f: "quantity" | "sampleQuantity", val: string) =>
        updateItem(item.id, fieldKey,
            item[fieldKey].map((r) => r.id === rid ? { ...r, [f]: val } : r));

    const addOptionPair = (fieldKey: OptionField, rid: string) =>
        updateItem(item.id, fieldKey,
            item[fieldKey].map((r) =>
                r.id === rid ? { ...r, pairs: [...r.pairs, { optionName: "", optionValue: "" }] } : r));

    const removeOptionPair = (fieldKey: OptionField, rid: string, pairIndex: number) =>
        updateItem(item.id, fieldKey,
            item[fieldKey].map((r) =>
                r.id === rid ? { ...r, pairs: r.pairs.filter((_, i) => i !== pairIndex) } : r));

    const updateOptionPair = (fieldKey: OptionField, rid: string, pairIndex: number, key: keyof OptionPair, val: string) =>
        updateItem(item.id, fieldKey,
            item[fieldKey].map((r) =>
                r.id === rid
                    ? { ...r, pairs: r.pairs.map((p, i) => i === pairIndex ? { ...p, [key]: val } : p) }
                    : r));

    const totalReadyQty = sumQty(item.readyOptions);
    const totalReadySampleQty = sumSampleQty(item.readyOptions);
    const totalCustomQty = sumQty(item.customOptions);
    const totalCustomSampleQty = sumSampleQty(item.customOptions);

    const missingRequiredFields = [
        !item.productName.trim() && "상품명",
        !item.categoryId && "카테고리",
        item.type === "READY" && !item.unitPrice && "희망 단가",
        item.type === "CUSTOM" && !item.totalBudget && "전체 예산",
        !item.needSample && "샘플 필요 여부",
        item.type === "READY" && !readyOptionsComplete && "옵션별 수량",
        item.type === "CUSTOM" && item.workFiles.length === 0 && "작업지시서 첨부",
    ].filter(Boolean) as string[];

    const previewCategory = categories.find((category) => category.id === item.categoryId)?.name;
    const previewOptions = item.type === "READY" ? item.readyOptions : item.customOptions;
    const previewTotalQuantity = item.type === "READY" ? totalReadyQty : totalCustomQty;
    const previewSampleQuantity = item.type === "READY" ? totalReadySampleQty : totalCustomSampleQty;

    if (showPreview) {
        return (
            <div className="min-h-screen bg-slate-50 px-4 pb-28 pt-8 font-[Inter,sans-serif] text-slate-900 sm:px-6 lg:py-12">
                <main className="mx-auto max-w-4xl">
                    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
                        <div>
                            <p className="mb-2 text-xs font-bold tracking-[0.14em] text-blue-700">STYLEHUB · BUYER SOURCING</p>
                            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">요청 내용 미리보기</h1>
                        </div>
                        <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">제출 전 확인</span>
                    </header>

                    {missingRequiredFields.length > 0 && (
                        <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4">
                            <p className="text-sm font-bold text-amber-900">아직 작성이 필요한 항목이 있어요</p>
                            <p className="mt-1 text-sm text-amber-800">{missingRequiredFields.join(" · ")}</p>
                        </div>
                    )}
                    {error && <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

                    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                        <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
                            <div className="mb-3 flex flex-wrap gap-2">
                                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">{item.type === "READY" ? "기성품 찾기" : "주문 제작"}</span>
                                {previewCategory && <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{previewCategory}</span>}
                            </div>
                            <h2 className="text-xl font-bold text-slate-950">{item.productName || "상품명 미입력"}</h2>
                            <p className="mt-2 text-sm text-slate-500">{[item.brandName, item.mainMaterial].filter(Boolean).join(" · ") || "브랜드·소재 정보 없음"}</p>
                        </div>

                        <div className="grid gap-0 divide-y divide-slate-100 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                            <div className="p-5 sm:p-7">
                                <h3 className="mb-4 text-sm font-bold text-slate-900">구매 조건</h3>
                                <dl className="space-y-3 text-sm">
                                    <div className="flex justify-between gap-4"><dt className="text-slate-500">{item.type === "READY" ? "희망 단가" : "전체 예산"}</dt><dd className="font-semibold text-slate-900">{(item.type === "READY" ? item.unitPrice : item.totalBudget) ? `₩${Number(item.type === "READY" ? item.unitPrice : item.totalBudget).toLocaleString()}` : "미입력"}</dd></div>
                                    <div className="flex justify-between gap-4"><dt className="text-slate-500">샘플</dt><dd className="font-semibold text-slate-900">{item.needSample === "Y" ? "필요" : item.needSample === "N" ? "불필요" : "미선택"}</dd></div>
                                    <div className="flex justify-between gap-4"><dt className="text-slate-500">총 요청 수량</dt><dd className="font-semibold text-slate-900">{previewTotalQuantity.toLocaleString()}개</dd></div>
                                    {item.needSample === "Y" && <div className="flex justify-between gap-4"><dt className="text-slate-500">샘플 수량</dt><dd className="font-semibold text-slate-900">{previewSampleQuantity.toLocaleString()}개</dd></div>}
                                </dl>
                            </div>
                            <div className="p-5 sm:p-7">
                                <h3 className="mb-4 text-sm font-bold text-slate-900">옵션 구성</h3>
                                {previewOptions.some((row) => buildOptionSummary(row.pairs) || row.quantity) ? (
                                    <ul className="space-y-3">
                                        {previewOptions.filter((row) => buildOptionSummary(row.pairs) || row.quantity).map((row, index) => (
                                            <li key={row.id} className="flex items-start justify-between gap-4 rounded-xl bg-slate-50 px-3.5 py-3 text-sm">
                                                <span className="min-w-0"><span className="mr-2 text-xs font-semibold text-slate-400">{index + 1}</span>{buildOptionSummary(row.pairs) || "옵션 미입력"}</span>
                                                <span className="shrink-0 text-right"><span className="block font-semibold text-slate-900">{Number(row.quantity || 0).toLocaleString()}개</span>{item.needSample === "Y" && Number(row.sampleQuantity) > 0 && <span className="mt-0.5 block text-xs text-slate-500">샘플 {Number(row.sampleQuantity).toLocaleString()}개</span>}</span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : <p className="text-sm text-slate-400">옵션 정보가 아직 없습니다.</p>}
                            </div>
                        </div>

                        <div className="border-t border-slate-100 p-5 sm:p-7">
                            <h3 className="mb-4 text-sm font-bold text-slate-900">참고 자료 및 일정</h3>
                            <dl className="grid gap-4 text-sm sm:grid-cols-2">
                                <div><dt className="mb-1 text-slate-500">참고 자료</dt><dd className="break-words font-medium text-slate-800">{item.type === "READY" ? item.refImageFile?.name || item.refUrl || "첨부 자료 없음" : item.workFiles.map((file) => file.name).join(" · ") || "작업지시서 미첨부"}</dd></div>
                                <div><dt className="mb-1 text-slate-500">희망 납기일</dt><dd className="font-medium text-slate-800">{item.deliveryDate || "미지정"}</dd></div>
                                <div><dt className="mb-1 text-slate-500">요청 유효기간</dt><dd className="font-medium text-slate-800">{item.expiryDate || "미지정"}</dd></div>
                                {item.type === "CUSTOM" && <div className="sm:col-span-2"><dt className="mb-1 text-slate-500">세부 요구사항</dt><dd className="whitespace-pre-wrap font-medium leading-6 text-slate-800">{item.detail || "작성된 내용 없음"}</dd></div>}
                                {item.type === "READY" && item.refUrl && <div className="sm:col-span-2"><dt className="mb-1 text-slate-500">레퍼런스 링크</dt><dd className="break-all font-medium text-blue-700">{item.refUrl}</dd></div>}
                            </dl>
                        </div>
                    </section>
                </main>

                <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-6px_20px_rgba(35,49,74,0.06)] backdrop-blur">
                    <div className="mx-auto flex max-w-4xl justify-end gap-2 sm:gap-3">
                        <button type="button" onClick={() => setShowPreview(false)} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:border-blue-500 hover:text-blue-700">작성으로 돌아가기</button>
                        <button type="button" onClick={handleSubmit} disabled={!canSubmit} className={`rounded-xl px-5 py-3 text-sm font-bold ${canSubmit ? "bg-blue-600 text-white hover:bg-blue-700" : "cursor-not-allowed bg-slate-100 text-slate-400"}`}>
                            {isLoading ? "제출 중..." : "이 내용으로 소싱 요청"}
                        </button>
                    </div>
                </footer>
            </div>
        );
    }

    // 옵션별 수량 카드 UI (READY/CUSTOM 공통)
    const renderOptionRows = (
        fieldKey: OptionField,
        opts: {
            required: boolean;
            rowLabel: string;
            addRowLabel: string;
            pairPlaceholders: [string, string];
            helperText?: string;
        }
    ) => {
        const rows = item[fieldKey];
        const totalQty = fieldKey === "readyOptions" ? totalReadyQty : totalCustomQty;
        const totalSampleQty = fieldKey === "readyOptions" ? totalReadySampleQty : totalCustomSampleQty;

        return (
            <div>
                <div className="flex items-center justify-between mb-3">
                    <label className="text-sm font-medium text-foreground">
                        옵션별 수량 {opts.required && <span className="text-primary">*</span>}
                        {!opts.required && <span className="text-muted-foreground font-normal text-xs ml-1">(선택)</span>}
                    </label>
                    {totalQty > 0 && (
                        <span className="text-xs text-muted-foreground flex gap-3">
                            <span>총 <strong className="text-foreground">{totalQty.toLocaleString()}</strong>개</span>
                            {item.needSample === "Y" && totalSampleQty > 0 && (
                                <span className="text-primary">샘플 <strong>{totalSampleQty.toLocaleString()}</strong>개</span>
                            )}
                        </span>
                    )}
                </div>
                {opts.helperText && (
                    <p className="text-xs text-muted-foreground mb-2">{opts.helperText}</p>
                )}

                <div className="space-y-4">
                    {rows.map((row, rowIndex) => {
                        const summary = buildOptionSummary(row.pairs);
                        return (
                            <div key={row.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                                <div className="flex items-start justify-between gap-3 mb-4">
                                    <div>
                                        <p className="text-sm font-bold text-foreground">{opts.rowLabel} {rowIndex + 1}</p>
                                        <p className="mt-0.5 text-xs text-muted-foreground">옵션명과 옵션값을 입력하고 수량을 설정하세요.</p>
                                    </div>
                                    {rows.length > 1 && (
                                        <button
                                            onClick={() => removeOptionRow(fieldKey, row.id)}
                                            className="rounded-lg p-1.5 text-muted-foreground hover:bg-red-50 hover:text-red-500 transition-colors"
                                        >
                                            <X size={16} />
                                        </button>
                                    )}
                                </div>

                                <div className="space-y-2 mb-4">
                                    {row.pairs.map((pair, pairIndex) => (
                                        <div key={pairIndex} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                                            <input
                                                type="text"
                                                value={pair.optionName}
                                                onChange={(e) => updateOptionPair(fieldKey, row.id, pairIndex, "optionName", e.target.value)}
                                                placeholder={opts.pairPlaceholders[0]}
                                                className={inputCls}
                                            />
                                            <input
                                                type="text"
                                                value={pair.optionValue}
                                                onChange={(e) => updateOptionPair(fieldKey, row.id, pairIndex, "optionValue", e.target.value)}
                                                placeholder={opts.pairPlaceholders[1]}
                                                className={inputCls}
                                            />
                                            {row.pairs.length > 1 ? (
                                                <button
                                                    onClick={() => removeOptionPair(fieldKey, row.id, pairIndex)}
                                                    className="rounded-lg border border-border bg-white px-2 text-muted-foreground hover:border-red-200 hover:text-red-500 transition-colors"
                                                >
                                                    <X size={15} />
                                                </button>
                                            ) : (
                                                <div className="w-9" />
                                            )}
                                        </div>
                                    ))}
                                    <button
                                        onClick={() => addOptionPair(fieldKey, row.id)}
                                        className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors"
                                    >
                                        <Plus size={13} /> 옵션 추가
                                    </button>
                                </div>

                                <div className={`grid gap-3 ${item.needSample === "Y" ? "grid-cols-2" : "grid-cols-1"}`}>
                                    <div>
                                        <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                                            수량 {opts.required && <span className="text-primary">*</span>}
                                        </label>
                                        <div className="relative">
                                            <input
                                                value={row.quantity}
                                                onChange={(e) => updateOptionRowField(fieldKey, row.id, "quantity", e.target.value)}
                                                placeholder="0"
                                                type="number"
                                                min="0"
                                                className={`${inputCls} pr-6`}
                                            />
                                            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">개</span>
                                        </div>
                                    </div>
                                    {item.needSample === "Y" && (
                                        <div>
                                            <label className="block text-xs font-medium text-muted-foreground mb-1.5">샘플 수량</label>
                                            <div className="relative">
                                                <input
                                                    value={row.sampleQuantity}
                                                    onChange={(e) => updateOptionRowField(fieldKey, row.id, "sampleQuantity", e.target.value)}
                                                    placeholder="0"
                                                    type="number"
                                                    min="0"
                                                    className={`${inputCls} pr-6`}
                                                />
                                                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">개</span>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {summary && (
                                    <div className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-muted-foreground">
                                        옵션 요약 <span className="ml-2 font-semibold text-foreground">{summary}</span>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                <button
                    onClick={() => addOptionRow(fieldKey)}
                    className="mt-3 w-full border border-dashed border-border hover:border-primary text-muted-foreground hover:text-primary rounded-lg py-2.5 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
                >
                    <Plus size={13} /> {opts.addRowLabel}
                </button>
            </div>
        );
    };

    return (
        <div
            className="min-h-screen bg-slate-50 px-4 py-8 font-[Inter,sans-serif] text-slate-900 sm:px-6 lg:py-12"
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
            <div className="mx-auto max-w-5xl">
            <header className="mb-8 overflow-hidden rounded-3xl border border-blue-100 bg-gradient-to-br from-white via-white to-blue-50 shadow-sm">
                <div className="px-6 py-7 sm:px-9 sm:py-9">
                    <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold tracking-wide text-blue-700">
                        <Package size={14} /> STYLEHUB · BUYER SOURCING
                    </div>
                    <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                        <div>
                            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                                {prefill.isRerequest ? "소싱 재요청" : "원하는 상품을 소싱 요청하세요"}
                            </h1>
                            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
                                상품 조건과 참고 자료를 남기면 공급사에 전달할 요청서가 만들어집니다.
                                기성 상품을 찾거나, 원하는 사양으로 제작을 요청할 수 있어요.
                            </p>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-center text-xs sm:min-w-[330px]">
                            {["요청서 작성", "공급사 확인", "견적·협의"].map((step, index) => (
                                <div key={step} className="rounded-xl border border-blue-100 bg-white/80 px-2 py-3">
                                    <span className="mx-auto mb-1.5 grid size-6 place-items-center rounded-full bg-blue-600 text-[11px] font-bold text-white">{index + 1}</span>
                                    <span className="font-semibold text-slate-600">{step}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </header>

            {prefill.isRerequest && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-sm text-amber-700 mb-4 flex items-center gap-2">
                    <span className="font-semibold">재요청</span> 기존 요청 내용이 불러와졌습니다. 내용을 수정 후 제출하면 새 요청으로 등록됩니다.
                    {prefill.originalRequestId && (
                        <span className="ml-auto text-xs font-mono text-amber-500">원본: {prefill.originalRequestId}</span>
                    )}
                </div>
            )}
            {error && (
                <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    {error}
                </div>
            )}

            {/* 소싱 요청서 카드 */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-slate-100 bg-white px-5 py-4 sm:px-8">
                    <span className="text-base font-bold text-slate-900">요청 정보</span>
                    {item.productName && (
                        <span className="text-sm text-slate-500">· {item.productName}</span>
                    )}
                </div>

                <div className="space-y-3 p-4 sm:p-6">
                    <section className={`overflow-hidden rounded-2xl border transition ${activeSection === "product" ? "border-blue-300 shadow-sm" : "border-slate-200"}`}>
                        <button type="button" aria-expanded={activeSection === "product"} onClick={() => openSection("product")} className={`flex w-full items-center gap-3 px-4 py-4 text-left sm:px-5 ${sectionState("product") === "작성 완료" ? "bg-blue-50/70" : "bg-white"}`}>
                            <span className="grid size-9 place-items-center rounded-xl bg-blue-50 text-xs font-bold text-blue-700">01</span><span className="min-w-0 flex-1"><strong className="block text-sm text-slate-900">상품 정보</strong><small className="block truncate text-xs text-slate-500">{item.productName || (item.type === "READY" ? "기성품" : "주문제작")}{item.categoryId ? ` · ${categories.find((category) => category.id === item.categoryId)?.name ?? ""}` : ""}</small></span><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${sectionState("product") === "작성 완료" ? "bg-blue-100 text-blue-700" : sectionState("product") === "필수 입력" ? "bg-red-100 text-red-700" : "bg-slate-100 text-slate-600"}`}>{sectionState("product")}</span><ChevronDown size={16} className={`text-slate-400 transition ${activeSection === "product" ? "rotate-180" : ""}`} />
                        </button>
                        {activeSection === "product" && <div className="grid gap-4 border-t border-slate-100 p-4 sm:grid-cols-2 sm:p-6">
                            <div className="sm:col-span-2"><label className="mb-2 block text-sm font-semibold">소싱 유형 <span className="text-primary">*</span></label><div className="grid grid-cols-2 gap-2">{(["READY", "CUSTOM"] as SourcingType[]).map((type) => <label key={type} className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold ${item.type === type ? "border-blue-400 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-600"}`}><input type="radio" name="type" value={type} checked={item.type === type} onChange={() => updateItem(item.id, "type", type)} className="accent-blue-600" />{type === "READY" ? "기성품 찾기" : "주문 제작"}</label>)}</div></div>
                            {field("상품명", true, <input value={item.productName} onChange={(e) => updateItem(item.id, "productName", e.target.value)} placeholder="예: 여성 린넨 와이드 팬츠" className={inputCls} />)}
                            {categoryField}
                            {item.type === "READY" ? <>
                                {field("희망 단가", true, <div className="relative"><input value={item.unitPrice} onChange={(e) => updateItem(item.id, "unitPrice", e.target.value)} placeholder="예: 15,000" type="number" min="0" className={`${inputCls} pr-8`} /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">원</span></div>)}
                                {field("브랜드명", false, <input value={item.brandName} onChange={(e) => updateItem(item.id, "brandName", e.target.value)} placeholder="브랜드 무관" className={inputCls} />, "(선택)")}
                                {field("주소재", false, <input value={item.mainMaterial} onChange={(e) => updateItem(item.id, "mainMaterial", e.target.value)} placeholder="예: 린넨, 코튼 혼방" className={inputCls} />, "(선택)")}
                                {field("레퍼런스 URL", false, <input value={item.refUrl} onChange={(e) => updateItem(item.id, "refUrl", e.target.value)} placeholder="상품 참고 링크" type="url" className={inputCls} />, "(선택)")}
                            </> : <>
                                {field("전체 예산", true, <div className="relative"><input value={item.totalBudget} onChange={(e) => updateItem(item.id, "totalBudget", e.target.value)} placeholder="예: 3,000,000" type="number" min="0" className={`${inputCls} pr-8`} /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">원</span></div>)}
                                {field("주소재", false, <input value={item.mainMaterial} onChange={(e) => updateItem(item.id, "mainMaterial", e.target.value)} placeholder="예: 울 혼방" className={inputCls} />, "(선택)")}
                            </>}
                        </div>}
                    </section>

                    <section className={`overflow-hidden rounded-2xl border transition ${activeSection === "purchase" ? "border-blue-300 shadow-sm" : "border-slate-200"}`}>
                        <button type="button" aria-expanded={activeSection === "purchase"} onClick={() => openSection("purchase")} className={`flex w-full items-center gap-3 px-4 py-4 text-left sm:px-5 ${purchaseComplete ? "bg-blue-50/70" : "bg-white"}`}><span className="grid size-9 place-items-center rounded-xl bg-slate-100 text-xs font-bold text-slate-600">02</span><span className="min-w-0 flex-1"><strong className="block text-sm text-slate-900">구매 조건</strong><small className="block truncate text-xs text-slate-500">{item.type === "READY" ? `옵션 ${item.readyOptions.length}개 · 총 ${totalReadyQty.toLocaleString()}개` : `옵션 ${item.customOptions.length}개 · 총 ${totalCustomQty.toLocaleString()}개`}</small></span><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${purchaseComplete ? "bg-blue-100 text-blue-700" : attemptedSections.has("purchase") ? "bg-red-100 text-red-700" : "bg-slate-100 text-slate-600"}`}>{sectionState("purchase")}</span><ChevronDown size={16} className={`text-slate-400 transition ${activeSection === "purchase" ? "rotate-180" : ""}`} /></button>
                        {activeSection === "purchase" && <div className="space-y-5 border-t border-slate-100 p-4 sm:p-6"><div><label className="mb-2 block text-sm font-semibold">샘플 필요 여부 <span className="text-primary">*</span></label><div className="grid grid-cols-2 gap-2">{(["Y", "N"] as const).map((value) => <label key={value} className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold ${item.needSample === value ? "border-blue-400 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-600"}`}><input type="radio" name="sample" value={value} checked={item.needSample === value} onChange={() => updateItem(item.id, "needSample", value)} className="accent-blue-600" />{value === "Y" ? "필요" : "불필요"}</label>)}</div></div>{item.type === "READY" ? renderOptionRows("readyOptions", { required: true, rowLabel: "품목", addRowLabel: "품목 추가", pairPlaceholders: ["옵션명 예: 색상", "옵션값 예: 블랙"] }) : renderOptionRows("customOptions", { required: false, rowLabel: "아이템", addRowLabel: "아이템 추가", pairPlaceholders: ["옵션명 예: 소재", "옵션값 예: A"], helperText: "작업지시서에 포함된 경우 생략 가능합니다." })}</div>}
                    </section>

                    <section className={`overflow-hidden rounded-2xl border transition ${activeSection === "reference" ? "border-blue-300 shadow-sm" : "border-slate-200"}`}>
                        <button type="button" aria-expanded={activeSection === "reference"} onClick={() => openSection("reference")} className={`flex w-full items-center gap-3 px-4 py-4 text-left sm:px-5 ${referenceComplete ? "bg-blue-50/70" : "bg-white"}`}><span className="grid size-9 place-items-center rounded-xl bg-slate-100 text-xs font-bold text-slate-600">03</span><span className="min-w-0 flex-1"><strong className="block text-sm text-slate-900">참고 자료</strong><small className="block truncate text-xs text-slate-500">{item.type === "CUSTOM" ? item.workFiles.length ? `첨부 파일 ${item.workFiles.length}개` : "작업지시서 첨부" : item.refImageFile?.name ?? "이미지 또는 PDF"}</small></span><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${referenceComplete ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-600"}`}>{sectionState("reference")}</span><ChevronDown size={16} className={`text-slate-400 transition ${activeSection === "reference" ? "rotate-180" : ""}`} /></button>
                        {activeSection === "reference" && <div className="space-y-4 border-t border-slate-100 p-4 sm:p-6">{item.type === "READY" ? <div><label className="mb-1.5 block text-sm font-semibold">참고 이미지 <span className="text-xs font-normal text-slate-500">(선택 · PDF/이미지)</span></label><input ref={imageRef} type="file" accept=".pdf,image/*" className="hidden" onChange={(e) => updateItem(item.id, "refImageFile", e.target.files?.[0] ?? null)} />{item.refImageFile ? <div className="flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 p-3"><FileText size={16} className="text-blue-600" /><span className="flex-1 truncate text-sm">{item.refImageFile.name}</span><button type="button" onClick={() => updateItem(item.id, "refImageFile", null)} className="text-slate-500"><X size={14} /></button></div> : <button type="button" onClick={() => imageRef.current?.click()} className="w-full rounded-xl border-2 border-dashed border-slate-300 p-5 text-sm text-slate-600 hover:border-blue-400"><Upload size={18} className="mx-auto mb-2 text-slate-400" />파일 첨부</button>}</div> : <><div><label className="mb-1.5 block text-sm font-semibold">작업지시서 및 참고 파일 <span className="text-blue-600">*</span></label><input ref={workRef} type="file" accept=".pdf,image/*" multiple className="hidden" onChange={handleWorkFiles} />{item.workFiles.map((file, index) => <div key={`${file.name}-${index}`} className="mb-2 flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 p-3"><FileText size={15} className="text-blue-600" /><span className="flex-1 truncate text-sm">{file.name}</span><button type="button" onClick={() => removeWorkFile(index)} className="text-slate-500"><X size={14} /></button></div>)}<button type="button" onClick={() => workRef.current?.click()} className="w-full rounded-xl border-2 border-dashed border-slate-300 p-5 text-sm text-slate-600 hover:border-blue-400"><Upload size={18} className="mx-auto mb-2 text-slate-400" />파일 추가</button></div><div>{field("세부 요구사항", false, <textarea value={item.detail} onChange={(e) => updateItem(item.id, "detail", e.target.value)} rows={3} placeholder="원하는 사양을 입력해 주세요." className={`${inputCls} resize-none`} />)}</div></>}</div>}
                    </section>

                    <section className={`overflow-hidden rounded-2xl border transition ${activeSection === "schedule" ? "border-blue-300 shadow-sm" : "border-slate-200"}`}>
                        <button type="button" aria-expanded={activeSection === "schedule"} onClick={() => openSection("schedule")} className="flex w-full items-center gap-3 px-4 py-4 text-left sm:px-5"><span className="grid size-9 place-items-center rounded-xl bg-slate-100 text-xs font-bold text-slate-600">04</span><span className="min-w-0 flex-1"><strong className="block text-sm text-slate-900">납기 일정</strong><small className="block truncate text-xs text-slate-500">{item.deliveryDate || item.expiryDate ? [item.deliveryDate, item.expiryDate].filter(Boolean).join(" · ") : "희망 납기일 · 요청 유효기간"}</small></span><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">{sectionState("schedule")}</span><ChevronDown size={16} className={`text-slate-400 transition ${activeSection === "schedule" ? "rotate-180" : ""}`} /></button>
                        {activeSection === "schedule" && <div className="grid gap-4 border-t border-slate-100 p-4 sm:grid-cols-2 sm:p-6">{field("희망 납기일", false, <input value={item.deliveryDate} onChange={(e) => updateItem(item.id, "deliveryDate", e.target.value)} type="date" className={inputCls} />)}{field("요청 유효기간", false, <input value={item.expiryDate} onChange={(e) => updateItem(item.id, "expiryDate", e.target.value)} type="date" className={inputCls} />)}</div>}
                    </section>
                    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-600"><CheckCircle2 size={15} className="text-blue-600" /><span>{item.type === "READY" ? "기성품" : "주문제작"}</span><span>·</span><span>{item.productName || "상품명 미입력"}</span><span>·</span><span>필수 조건 {canSubmit ? "입력 완료" : "입력 중"}</span></div>
                </div>
            </div>

            <div className="mt-6 flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm sm:px-8">
                <p className="hidden text-sm text-slate-500 sm:block">필수 항목을 확인한 뒤 요청서를 제출해 주세요.</p>
                <button
                    type="button"
                    onClick={() => setShowPreview(true)}
                    className="ml-auto flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700"
                >
                    미리보기 <ChevronRight size={15} />
                </button>
            </div>
            </div>
        </div>
    );
}
