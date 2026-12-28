import {useEffect, useState} from "react";
import {Link, useNavigate} from "react-router";
import {Loader2, Minus, Plus, X} from "lucide-react";
import toast from "react-hot-toast";
import api from "@/api/axios";
import {productThumbnailUrl} from "@/utils/productImage";

interface ProductOption {
  productOptionId: number;
  optionLabel: string;
  stockQuantity: number;
  additionalPrice: number;
  isActive: boolean;
}

interface ProductDetail {
  productId: number;
  productName: string;
  brandName: string;
  unitPrice: number;
  moq: number;
  isActive?: boolean;
  options: ProductOption[];
}

export interface QuickAddTarget {
  productId: number;
  productName: string;
  brandName: string;
  unitPrice: number;
  moq: number;
  mainImageUrl: string | null;
}

const won = (n: number) => `₩${n.toLocaleString()}`;

export function QuickAddDialog({target, onClose}: {target: QuickAddTarget; onClose: () => void}) {
  const navigate = useNavigate();
  const [detail, setDetail] = useState<ProductDetail | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [optionId, setOptionId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(target.moq);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api.get<ProductDetail>(`/products/${target.productId}`)
      .then(res => { if (!cancelled) { setDetail(res); setQuantity(res.moq ?? target.moq); } })
      .catch(() => { if (!cancelled) setLoadError(true); });
    return () => { cancelled = true; };
  }, [target.productId, target.moq]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const moq = detail?.moq ?? target.moq;
  const option = detail?.options.find(o => o.productOptionId === optionId) ?? null;
  const unitPrice = (detail?.unitPrice ?? target.unitPrice) + (option?.additionalPrice ?? 0);
  const soldOut = (o: ProductOption) => o.isActive === false || o.stockQuantity < moq;
  const orderable = !!option && detail?.isActive !== false && quantity >= moq && quantity <= option.stockQuantity;

  const add = async (buyNow: boolean) => {
    if (!option || !orderable || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const addedItemId = await api.post<number | null>("/carts", {
        productOptionId: option.productOptionId,
        quantity,
        cartType: "NORMAL",
      });
      if (buyNow) {
        // 현재 서버는 담기에 ID를 반환하지 않아 장바구니에서 선택한 옵션의 ID를 찾습니다.
        const cartItemId = typeof addedItemId === "number" ? addedItemId : await api
          .get<{cartItemId: number; cartType: string; productOptionId: number}[]>("/carts")
          .then(items => items.find(item => item.cartType === "NORMAL" && item.productOptionId === option.productOptionId)?.cartItemId)
          .catch(() => undefined);
        navigate(cartItemId != null ? "/checkout" : "/cart", cartItemId != null ? {state: {cartItemIds: [cartItemId], cartType: "NORMAL"}} : undefined);
        return;
      }
      onClose();
      toast.success(t => (
        <span className="flex items-center gap-3 text-sm">
          {target.productName} {quantity}개를 담았어요
          {/* 토스트는 라우터 바깥에 그려져 Link를 쓸 수 없다 */}
          <button type="button" onClick={() => { toast.dismiss(t.id); navigate("/cart"); }} className="shrink-0 whitespace-nowrap font-bold text-[#416fc6] hover:underline">장바구니 보기</button>
        </span>
      ));
    } catch {
      setError("장바구니에 담지 못했어요. 로그인 상태와 선택한 옵션을 확인해 주세요.");
    } finally {
      setSubmitting(false);
    }
  };

  const image = productThumbnailUrl(target.mainImageUrl) ?? target.mainImageUrl;

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-slate-900/40 p-4 animate-in fade-in duration-200" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="quick-add-title" onClick={e => e.stopPropagation()}
           className="w-full max-w-[440px] rounded-[20px] bg-white p-[22px] shadow-[0_30px_80px_rgba(0,0,0,0.25)] animate-in zoom-in-95 duration-200">
        <div className="flex items-center gap-3.5">
          {image ? <img src={image} alt="" className="h-[88px] w-[72px] shrink-0 rounded-xl bg-slate-100 object-cover"/> : <div className="h-[88px] w-[72px] shrink-0 rounded-xl bg-slate-100"/>}
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-slate-500">{target.brandName}</p>
            <h2 id="quick-add-title" className="mt-0.5 line-clamp-2 text-base font-bold text-slate-900">{target.productName}</h2>
            <p className="mt-1 text-[17px] font-extrabold text-slate-950">{won(unitPrice)}</p>
          </div>
          <button type="button" aria-label="닫기" onClick={onClose} className="ml-auto grid h-9 w-9 shrink-0 self-start place-items-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200">
            <X size={17}/>
          </button>
        </div>

        <p className="mb-2 mt-[18px] text-[13px] font-bold text-slate-700">옵션</p>
        {loadError ? (
          <p className="text-sm text-slate-500">옵션을 불러오지 못했어요. <Link to={`/products/${target.productId}`} className="font-semibold text-[#416fc6] hover:underline">상품 상세에서 고르기</Link></p>
        ) : !detail ? (
          <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={15} className="animate-spin"/> 옵션을 불러오고 있어요</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {detail.options.map(o => (
              <button key={o.productOptionId} type="button" disabled={soldOut(o)} title={soldOut(o) ? "품절" : undefined}
                      onClick={() => { setOptionId(o.productOptionId); setError(null); }}
                      className={`min-h-10 rounded-[10px] border px-3.5 text-sm transition disabled:cursor-not-allowed disabled:text-slate-300 disabled:line-through ${optionId === o.productOptionId ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-800 hover:border-slate-400"}`}>
                {o.optionLabel}
                {o.additionalPrice !== 0 && <span className="ml-1 opacity-70">({o.additionalPrice > 0 ? "+" : "-"}{won(Math.abs(o.additionalPrice))})</span>}
              </button>
            ))}
          </div>
        )}

        <p className="mb-2 mt-[18px] text-[13px] font-bold text-slate-700">수량</p>
        <div className="flex items-center justify-between rounded-xl border border-slate-200 p-1.5">
          <button type="button" aria-label="수량 줄이기" disabled={quantity <= moq} onClick={() => setQuantity(q => Math.max(moq, q - 1))}
                  className="grid h-[38px] w-[38px] place-items-center rounded-lg bg-slate-100 text-slate-700 disabled:text-slate-300"><Minus size={16}/></button>
          <b className="text-base">{quantity.toLocaleString()}개</b>
          <button type="button" aria-label="수량 늘리기" disabled={!!option && quantity >= option.stockQuantity} onClick={() => setQuantity(q => q + 1)}
                  className="grid h-[38px] w-[38px] place-items-center rounded-lg bg-slate-100 text-slate-700 disabled:text-slate-300"><Plus size={16}/></button>
        </div>
        <p className="mx-0.5 mt-1.5 text-xs text-slate-500">최소 주문 {moq.toLocaleString()}개부터 담을 수 있어요{option ? ` · 재고 ${option.stockQuantity.toLocaleString()}개` : ""}</p>

        <div className="mx-0.5 mb-3.5 mt-[18px] flex justify-between text-sm text-slate-600">
          <span>합계</span><b className="text-lg text-slate-950">{won(unitPrice * quantity)}</b>
        </div>
        {error && <p role="alert" className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">{error}</p>}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" disabled={!orderable || submitting} onClick={() => void add(false)}
                  className="h-[50px] rounded-xl border border-slate-300 bg-white text-[15px] font-bold text-slate-900 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45">장바구니 담기</button>
          <button type="button" disabled={!orderable || submitting} onClick={() => void add(true)}
                  className="h-[50px] rounded-xl bg-[#416fc6] text-[15px] font-bold text-white transition hover:bg-[#355ba5] disabled:cursor-not-allowed disabled:opacity-45">바로 주문</button>
        </div>
      </div>
    </div>
  );
}
