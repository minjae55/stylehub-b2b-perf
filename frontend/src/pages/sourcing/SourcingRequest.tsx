import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import {
    Upload, Package, Plus,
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

    const updateItem = (id: string, key: keyof SourcingItem, value: unknown) =>
        setItem((prev) => ({ ...prev, [key]: value }));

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

                <div className="space-y-6 p-5 sm:p-8">
                    {/* 소싱 유형 */}
                    <div>
                        <label className="block text-sm font-medium text-foreground mb-2">소싱 유형 <span className="text-primary">*</span></label>
                        <div className="flex gap-3">
                            {(["READY", "CUSTOM"] as SourcingType[]).map((t) => (
                                <label
                                    key={t}
                                    className={`flex-1 flex items-center justify-center gap-2 border rounded py-2.5 cursor-pointer text-sm font-medium transition-colors ${
                                        item.type === t
                                            ? "border-primary bg-primary/5 text-primary"
                                            : "border-border text-muted-foreground hover:border-primary/50"
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="type"
                                        value={t}
                                        checked={item.type === t}
                                        onChange={() => updateItem(item.id, "type", t)}
                                        className="accent-primary"
                                    />
                                    {t === "READY" ? "기성품 (READY)" : "주문제작 (CUSTOM)"}
                                </label>
                            ))}
                        </div>
                    </div>

                    {field("상품명", true,
                        <input
                            value={item.productName}
                            onChange={(e) => updateItem(item.id, "productName", e.target.value)}
                            placeholder="예: 여성 린넨 와이드 팬츠"
                            className={inputCls}
                        />
                    )}

                    {item.type === "READY" && (
                        <>
                            {field("브랜드명", false,
                                <input
                                    value={item.brandName}
                                    onChange={(e) => updateItem(item.id, "brandName", e.target.value)}
                                    placeholder="예: 빈폴, 자체 브랜드 등 (없으면 비워두세요)"
                                    className={inputCls}
                                />,
                                "(선택)"
                            )}

                            {categoryField}

                            {field("희망 단가", true,
                                <div className="relative">
                                    <input
                                        value={item.unitPrice}
                                        onChange={(e) => updateItem(item.id, "unitPrice", e.target.value)}
                                        placeholder="예: 15,000"
                                        type="number"
                                        min="0"
                                        className={`${inputCls} pr-8`}
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">원</span>
                                </div>
                            )}

                            {field("주소재", false,
                                <input
                                    value={item.mainMaterial}
                                    onChange={(e) => updateItem(item.id, "mainMaterial", e.target.value)}
                                    placeholder="예: 린넨, 코튼 100%, 폴리에스터 혼방"
                                    className={inputCls}
                                />,
                                "(선택)"
                            )}

                            {field("레퍼런스 URL", false,
                                <input
                                    value={item.refUrl}
                                    onChange={(e) => updateItem(item.id, "refUrl", e.target.value)}
                                    placeholder="예: https://www.musinsa.com/..."
                                    type="url"
                                    className={inputCls}
                                />,
                                "(선택)"
                            )}

                            <div>
                                <label className="block text-sm font-medium text-foreground mb-2">
                                    샘플 필요 여부 <span className="text-primary">*</span>
                                </label>
                                <div className="flex gap-3">
                                    {(["Y", "N"] as const).map((v) => (
                                        <label
                                            key={v}
                                            className={`flex-1 flex items-center justify-center gap-2 border rounded py-2.5 cursor-pointer text-sm font-medium transition-colors ${
                                                item.needSample === v
                                                    ? "border-primary bg-primary/5 text-primary"
                                                    : "border-border text-muted-foreground hover:border-primary/50"
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="sample"
                                                value={v}
                                                checked={item.needSample === v}
                                                onChange={() => updateItem(item.id, "needSample", v)}
                                                className="accent-primary"
                                            />
                                            {v === "Y" ? "필요" : "불필요"}
                                        </label>
                                    ))}
                                </div>
                                {item.needSample === "Y" && (
                                    <p className="text-xs text-muted-foreground mt-2">
                                        샘플비는 바이어 부담이며 환불되지 않습니다.
                                    </p>
                                )}
                            </div>

                            {renderOptionRows("readyOptions", {
                                required: true,
                                rowLabel: "품목",
                                addRowLabel: "품목 추가",
                                pairPlaceholders: ["옵션명 예: 색상", "옵션값 예: 블랙"],
                            })}

                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1.5">
                                    참고 이미지 <span className="text-muted-foreground font-normal text-xs">(선택 · PDF/이미지)</span>
                                </label>
                                <input
                                    ref={imageRef}
                                    type="file"
                                    accept=".pdf,image/*"
                                    className="hidden"
                                    onChange={(e) => updateItem(item.id, "refImageFile", e.target.files?.[0] ?? null)}
                                />
                                {item.refImageFile ? (
                                    <div className="flex items-center gap-3 border border-primary/40 bg-primary/5 rounded px-3 py-2">
                                        <FileText size={16} className="text-primary flex-shrink-0" />
                                        <span className="text-sm flex-1 truncate">{item.refImageFile.name}</span>
                                        <button onClick={() => updateItem(item.id, "refImageFile", null)} className="text-muted-foreground hover:text-red-500 transition-colors">
                                            <X size={14} />
                                        </button>
                                    </div>
                                ) : (
                                    <div
                                        onClick={() => imageRef.current?.click()}
                                        className="border-2 border-dashed border-border rounded-lg p-4 text-center hover:border-primary/50 transition-colors cursor-pointer group"
                                    >
                                        <Upload size={18} className="mx-auto text-muted-foreground mb-1 group-hover:text-primary transition-colors" />
                                        <div className="text-xs text-muted-foreground">클릭하여 파일 첨부 <span className="text-primary font-medium">파일 선택</span></div>
                                    </div>
                                )}
                            </div>
                        </>
                    )}

                    {item.type === "CUSTOM" && (
                        <>
                            {categoryField}

                            {field("전체 예산", true,
                                <div className="relative">
                                    <input
                                        value={item.totalBudget}
                                        onChange={(e) => updateItem(item.id, "totalBudget", e.target.value)}
                                        placeholder="예: 3,000,000"
                                        type="number"
                                        min="0"
                                        className={`${inputCls} pr-8`}
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">원</span>
                                </div>
                            )}

                            {field("주소재", false,
                                <input
                                    value={item.mainMaterial}
                                    onChange={(e) => updateItem(item.id, "mainMaterial", e.target.value)}
                                    placeholder="예: 울 혼방, 친환경 소재 선호 등 (작업지시서에 포함 시 생략 가능)"
                                    className={inputCls}
                                />,
                                "(선택)"
                            )}

                            <div>
                                <label className="block text-sm font-medium text-foreground mb-2">
                                    샘플 필요 여부 <span className="text-primary">*</span>
                                </label>
                                <div className="flex gap-3">
                                    {(["Y", "N"] as const).map((v) => (
                                        <label
                                            key={v}
                                            className={`flex-1 flex items-center justify-center gap-2 border rounded py-2.5 cursor-pointer text-sm font-medium transition-colors ${
                                                item.needSample === v
                                                    ? "border-primary bg-primary/5 text-primary"
                                                    : "border-border text-muted-foreground hover:border-primary/50"
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="sample"
                                                value={v}
                                                checked={item.needSample === v}
                                                onChange={() => updateItem(item.id, "needSample", v)}
                                                className="accent-primary"
                                            />
                                            {v === "Y" ? "필요" : "불필요"}
                                        </label>
                                    ))}
                                </div>
                                {item.needSample === "Y" && (
                                    <p className="text-xs text-muted-foreground mt-2">
                                        샘플비는 바이어 부담이며 환불되지 않습니다.
                                    </p>
                                )}
                            </div>

                            {renderOptionRows("customOptions", {
                                required: false,
                                rowLabel: "아이템",
                                addRowLabel: "아이템 추가",
                                pairPlaceholders: ["옵션명 예: 소재", "옵션값 예: A"],
                                helperText: "작업지시서에 포함된 경우 생략 가능합니다.",
                            })}

                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1.5">
                                    작업지시서 및 참고 파일 <span className="text-primary">*</span>
                                    <span className="text-muted-foreground font-normal text-xs ml-1">(PDF/이미지 · 다중 첨부 가능)</span>
                                </label>
                                <p className="text-xs text-muted-foreground mb-2">
                                    희망 소재·원단, 라벨/택 요구사항은 작업지시서에 포함해 주세요.
                                </p>
                                <input ref={workRef} type="file" accept=".pdf,image/*" multiple className="hidden" onChange={handleWorkFiles} />
                                {item.workFiles.length > 0 && (
                                    <div className="space-y-1.5 mb-2">
                                        {item.workFiles.map((f, i) => (
                                            <div key={i} className="flex items-center gap-3 border border-primary/40 bg-primary/5 rounded px-3 py-2">
                                                <FileText size={14} className="text-primary flex-shrink-0" />
                                                <span className="text-sm flex-1 truncate">{f.name}</span>
                                                <button onClick={() => removeWorkFile(i)} className="text-muted-foreground hover:text-red-500 transition-colors">
                                                    <X size={14} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                <div
                                    onClick={() => workRef.current?.click()}
                                    className={`border-2 border-dashed rounded-lg p-4 text-center transition-colors cursor-pointer group ${
                                        item.workFiles.length === 0 ? "border-red-300 hover:border-primary/50" : "border-border hover:border-primary/50"
                                    }`}
                                >
                                    <Upload size={18} className="mx-auto text-muted-foreground mb-1 group-hover:text-primary transition-colors" />
                                    <div className="text-xs text-muted-foreground">클릭하여 파일 추가 <span className="text-primary font-medium">파일 선택</span></div>
                                </div>
                                {item.workFiles.length === 0 && (
                                    <p className="text-xs text-red-500 mt-1.5">작업지시서는 필수 첨부 항목입니다.</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1.5">
                                    세부 요구사항 <span className="text-muted-foreground font-normal text-xs">(선택)</span>
                                </label>
                                <textarea
                                    value={item.detail}
                                    onChange={(e) => updateItem(item.id, "detail", e.target.value)}
                                    rows={3}
                                    placeholder={CUSTOM_DETAIL_PLACEHOLDER}
                                    className={`${inputCls} resize-none`}
                                />
                            </div>
                        </>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                        {field("희망 납기일", false,
                            <input
                                value={item.deliveryDate}
                                onChange={(e) => updateItem(item.id, "deliveryDate", e.target.value)}
                                type="date"
                                className={inputCls}
                            />
                        )}
                        {field("요청 유효기간", false,
                            <input
                                value={item.expiryDate}
                                onChange={(e) => updateItem(item.id, "expiryDate", e.target.value)}
                                type="date"
                                className={inputCls}
                            />
                        )}
                    </div>
                </div>
            </div>

            <div className="mt-6 flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm sm:px-8">
                <p className="hidden text-sm text-slate-500 sm:block">필수 항목을 확인한 뒤 요청서를 제출해 주세요.</p>
                <button
                    onClick={handleSubmit}
                    disabled={!canSubmit}
                    className={`ml-auto flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold transition-colors ${
                        canSubmit ? "bg-blue-600 text-white shadow-sm hover:bg-blue-700" : "cursor-not-allowed bg-slate-100 text-slate-400"
                    }`}
                >
                    {isLoading ? "제출 중..." : <>제출하기 <ChevronRight size={15} /></>}
                </button>
            </div>
            </div>
        </div>
    );
}
