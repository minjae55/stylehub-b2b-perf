import { HomeHeroCarousel } from "./HomeHeroCarousel";
import { productModelImageUrl, productThumbnailUrl } from "@/utils/productImage";
import { QuickAddDialog, type QuickAddTarget } from "./home/QuickAddDialog";
import { useState, useEffect, useCallback, type ReactNode } from "react";
import { Link } from "react-router";
import api from "../api/axios";
import { useAuthStore } from "@/store/useAuthStore";
import {
  ArrowRight,
  Loader2,
  RefreshCw,
} from "lucide-react";

const categories = [
  { name: "상의", to: "/products?category=tops", image: "/images/categories/top.webp" },
  { name: "하의", to: "/products?category=bottoms", image: "/images/categories/bottom.webp" },
  { name: "원피스", to: "/products?category=dresses", image: "/images/categories/dress.webp" },
  { name: "아우터", to: "/products?category=outerwear", image: "/images/categories/outer.webp" },
  { name: "니트", to: `/products?category=tops&sub=${encodeURIComponent("니트/스웨터")}`, image: "/images/categories/knit.webp" },
  { name: "가방", to: `/products?category=accessories&sub=${encodeURIComponent("가방/백")}`, image: "/images/categories/bag.webp" },
  { name: "신발", to: "/products?category=shoes", image: "/images/categories/shoes.webp" },
  { name: "액세서리", to: "/products?category=accessories", image: "/images/categories/accessory.webp" },
];

interface ProductSummary {
  productId: number;
  productName: string;
  productEngName: string;
  brandId: number;
  brandName: string;
  categoryId: number;
  unitPrice: number;
  moq: number;
  oemAvailable: boolean;
  sampleAvailable: boolean;
  mainImageUrl: string | null;
  createdAt: string;
}

export function Home() {
  const user = useAuthStore((state) => state.user);
  const isSeller = user?.businessRole === "SELLER";
  const [quickAdd, setQuickAdd] = useState<QuickAddTarget | null>(null);
  const closeQuickAdd = useCallback(() => setQuickAdd(null), []);
  const [newProducts, setNewProducts] = useState<ProductSummary[]>([]);
  const [popularProducts, setPopularProducts] = useState<ProductSummary[]>([]);
  const [isLoadingNewProducts, setIsLoadingNewProducts] = useState(true);
  const [isLoadingPopularProducts, setIsLoadingPopularProducts] = useState(true);
  const [newProductsLoadError, setNewProductsLoadError] = useState(false);
  const [popularProductsLoadError, setPopularProductsLoadError] = useState(false);
  const [productsLoadAttempt, setProductsLoadAttempt] = useState(0);


  useEffect(() => {
    let cancelled = false;
    setIsLoadingNewProducts(true);
    setIsLoadingPopularProducts(true);
    setNewProductsLoadError(false);
    setPopularProductsLoadError(false);
    api.get<ProductSummary[]>("/products/new")
      .then(res => { if (!cancelled) setNewProducts(res); })
      .catch(() => { if (!cancelled) setNewProductsLoadError(true); })
      .finally(() => { if (!cancelled) setIsLoadingNewProducts(false); });
    api.get<ProductSummary[]>("/products/popular")
      .then(res => { if (!cancelled) setPopularProducts(res); })
      .catch(() => { if (!cancelled) setPopularProductsLoadError(true); })
      .finally(() => { if (!cancelled) setIsLoadingPopularProducts(false); });
    return () => { cancelled = true; };
  }, [productsLoadAttempt]);

  const formatPrice = (price: number) => `₩${price.toLocaleString()}`;
  const renderProductCard = (product: ProductSummary, badge: ReactNode, className = "") => {
    const thumb = productThumbnailUrl(product.mainImageUrl) ?? product.mainImageUrl;
    const model = productModelImageUrl(product.mainImageUrl);
    return <article key={product.productId} className={`group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:shadow-lg ${className}`}>
      <Link to={`/products/${product.productId}`} className="block">
        <div className="relative aspect-[4/5] overflow-hidden bg-slate-100">
          {thumb ? <img src={thumb} loading="lazy" width={400} height={500} alt={product.productName} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" /> : <div className="grid h-full place-items-center text-xs text-slate-400">이미지 없음</div>}
          {model && <img src={model} loading="lazy" width={400} height={500} alt="" className="absolute inset-0 h-full w-full scale-[1.04] object-cover opacity-0 transition duration-500 group-hover:scale-100 group-hover:opacity-100" />}
          {badge}
          <span className="absolute bottom-2.5 left-2.5 rounded-md bg-white/90 px-2 py-1 text-[10px] font-semibold text-slate-700 backdrop-blur">최소 {product.moq}개</span>
          {!isSeller && <button type="button" onClick={(e) => { e.preventDefault(); setQuickAdd(product); }} className="absolute inset-x-2.5 bottom-2.5 h-10 translate-y-2.5 rounded-[10px] bg-slate-900 text-sm font-semibold text-white opacity-0 transition duration-300 hover:bg-slate-800 focus-visible:translate-y-0 focus-visible:opacity-100 group-hover:translate-y-0 group-hover:opacity-100">장바구니 담기</button>}
        </div>
        <div className="p-3 sm:p-3.5"><p className="truncate text-xs font-medium text-slate-500">{product.brandName}</p><h3 className="mt-1 line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-slate-900">{product.productName}</h3><p className="mt-2 text-xs text-slate-500">도매 단가</p><strong className="text-base font-extrabold text-slate-950">{formatPrice(product.unitPrice)}</strong></div>
      </Link>
      <div className="flex items-center justify-between border-t border-slate-100 px-3 py-2.5 sm:px-3.5"><span className={`text-[11px] font-semibold ${product.sampleAvailable ? "text-emerald-700" : "text-slate-400"}`}>{product.sampleAvailable ? "샘플 가능" : "샘플 불가"}</span></div>
    </article>;
  };
  const renderProductSectionState = (loading: boolean, hasError: boolean, emptyText: string) => {
    if (loading) return <div className="flex min-h-36 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white text-center text-sm text-slate-500"><Loader2 size={22} className="mb-2 animate-spin text-blue-600" />상품을 불러오고 있어요.</div>;
    if (hasError) return <div className="flex min-h-36 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-4 text-center"><p className="text-sm font-semibold text-slate-700">상품을 불러오지 못했어요.</p><button type="button" onClick={() => setProductsLoadAttempt(attempt => attempt + 1)} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-blue-700 transition hover:border-blue-200 hover:bg-blue-50"><RefreshCw size={13} /> 다시 불러오기</button></div>;
    return <div className="rounded-2xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-500">{emptyText}</div>;
  };

  return (
      <div className="mx-auto w-full max-w-[1280px] px-4 py-5 sm:px-5">

        <HomeHeroCarousel />

        <nav aria-label="주요 거래 기능" className="mb-10 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200">
          {[
            {title: "소싱 요청", to: isSeller ? "/seller/sourcing-requests" : "/buyer/sourcing-request"},
            {title: "견적 관리", to: isSeller ? "/seller/quotes" : "/buyer/quotes?status=REVIEW"},
            {title: "협의 관리", to: "/negotiations"},
          ].map(({title, to}) => (
            <Link key={title} to={to} className="flex items-center justify-between gap-1 bg-white px-2.5 py-3.5 text-xs font-semibold text-slate-800 transition hover:bg-blue-50 sm:px-4 sm:text-sm">
              {title}<ArrowRight className="shrink-0 text-blue-700" size={14} aria-hidden="true"/>
            </Link>
          ))}
        </nav>

        {/* Categories */}
        <section className="mb-12">
          <div className="mb-4 flex items-center justify-between gap-4"><h2 className="text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">카테고리</h2><Link to="/products" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-blue-600 transition hover:text-blue-800 sm:text-sm">전체 카테고리 보기 <ArrowRight size={15} /></Link></div>
          <div className="grid grid-cols-4 gap-x-3 gap-y-5 sm:grid-cols-5 md:grid-cols-9">
            {categories.map((cat) => <Link key={cat.name} to={cat.to} className="group flex flex-col items-center gap-2.5 text-[13px] font-semibold text-slate-700 transition hover:text-blue-700">
              <span className="grid aspect-square w-full max-w-[112px] place-items-center overflow-hidden rounded-full bg-white transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_14px_30px_rgba(0,0,0,0.08)]">
                <img src={cat.image} alt="" className={`h-[76%] w-[76%] object-contain transition duration-500 group-hover:scale-[1.08] ${cat.name === "가방" ? "translate-x-[8%]" : ""}`} />
              </span>
              {cat.name}
            </Link>)}
            <Link to="/products" aria-label="더 많은 카테고리 보기" className="group flex flex-col items-center gap-2.5 text-[13px] font-semibold text-slate-500 transition hover:text-blue-700">
              <span className="grid aspect-square w-full max-w-[112px] place-items-center rounded-full border border-dashed border-slate-300 bg-white text-xl font-bold transition duration-300 group-hover:-translate-y-1">···</span>
              더보기
            </Link>
          </div>
        </section>

        {/* Popular products */}
        <section className="mb-12">
          <div className="mb-5 flex items-end justify-between gap-4"><div><h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">인기 상품</h2></div><Link to="/products" className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-slate-600 hover:text-blue-700">전체 보기 <ArrowRight size={15} /></Link></div>
          {isLoadingPopularProducts || popularProductsLoadError ? renderProductSectionState(isLoadingPopularProducts, popularProductsLoadError, "인기 상품이 아직 없습니다.") : popularProducts.length > 0 ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
            {popularProducts.slice(0, 5).map((product, i) => renderProductCard(product, i === 0 && <span className="absolute left-2.5 top-2.5 rounded-md bg-blue-600 px-2 py-1 text-[10px] font-bold tracking-wide text-white">인기</span>))}
          </div> : renderProductSectionState(false, false, "인기 상품이 아직 없습니다.")}
        </section>

        {/* New products */}
        <section className="mb-12">
          <div className="mb-5 flex items-end justify-between gap-4"><div><h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">새로 입고된 상품</h2></div><Link to="/products" className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-slate-600 hover:text-blue-700">전체 상품 <ArrowRight size={15} /></Link></div>
          {isLoadingNewProducts || newProductsLoadError ? renderProductSectionState(isLoadingNewProducts, newProductsLoadError, "새로 등록된 상품이 없습니다.") : newProducts.length > 0 ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
            {newProducts.slice(0, 15).map((product, index) => renderProductCard(product, <span className="absolute left-2.5 top-2.5 rounded-md bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white">신규</span>, index >= 9 ? "hidden lg:block" : index >= 6 ? "hidden sm:block" : ""))}
          </div> : renderProductSectionState(false, false, "새로 등록된 상품이 없습니다.")}
        </section>

        <section className="group relative mb-5 flex min-h-[280px] items-center overflow-hidden rounded-3xl text-white">
          <img src="/images/hero-sourcing-still-life.webp" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-[6000ms] ease-out group-hover:scale-[1.06]" />
          <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(90deg,rgba(17,18,20,0.85),rgba(17,18,20,0.15))]" />
          <div className="relative max-w-[560px] px-6 py-8 sm:px-[52px] sm:py-12">
            <p className="text-xs font-bold tracking-[0.14em] text-[#c6d2ff]">BUYER WORKSPACE</p>
            <h2 className="mb-2 mt-2.5 text-2xl font-extrabold tracking-tight sm:text-[30px]">찾는 상품이 없으신가요?</h2>
            <p className="text-[15px] leading-relaxed text-white/90">원하는 스타일과 수량을 알려주고 공급업체의 견적을 받아보세요.</p>
            <Link to="/buyer/sourcing-request" className="mt-[22px] inline-flex h-12 items-center gap-2 rounded-xl bg-white px-[22px] text-[15px] font-bold text-slate-950 transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              소싱 요청 작성 <ArrowRight size={16} />
            </Link>
          </div>
        </section>

        <section className="mb-4 rounded-3xl border border-slate-200 bg-white p-6 sm:p-9" aria-labelledby="trade-guide-title">
          <p className="text-xs font-bold tracking-[0.14em] text-blue-600">HOW IT WORKS</p>
          <h2 id="trade-guide-title" className="mt-2 text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">도매 거래는 이렇게 진행돼요</h2>
          <ol className="mt-7 grid border-t border-slate-200 sm:grid-cols-5">
            {[
              { title: "소싱 요청", description: "원하는 스타일·수량·납기를 적어 공급업체에 보내요." },
              { title: "견적 비교", description: "공급업체가 보낸 단가와 납기를 비교해요." },
              { title: "조건 협의", description: "단가·수량·납기를 주고받으며 조건을 맞춰요." },
              { title: "전자 계약", description: "합의한 조건으로 계약서를 만들고 양쪽이 서명해요." },
              { title: "주문·배송", description: "계약대로 결제하고 출고부터 거래 확정까지 확인해요." },
            ].map(({ title, description }, index) => (
              <li key={title} className="group relative py-5 pr-5 sm:pb-1 sm:not-first:border-l sm:not-first:border-slate-100 sm:not-first:pl-[22px]">
                <span aria-hidden="true" className="absolute inset-x-0 -top-px h-0.5 origin-left scale-x-0 bg-blue-600 transition-transform duration-300 group-hover:scale-x-100" />
                <span className="mb-[18px] block text-[44px] font-extrabold leading-none tracking-[-0.05em] text-[#e3e9f4] transition-colors duration-300 group-hover:text-blue-600">0{index + 1}</span>
                <h3 className="text-[17px] font-bold text-slate-900">{title}</h3>
                <p className="mt-1.5 break-keep text-[13.5px] leading-relaxed text-slate-500">{description}</p>
              </li>
            ))}
          </ol>
          <p className="mt-[26px] flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3.5 text-sm text-slate-600">
            <span><b className="text-slate-900">바로 구매할 상품은</b> 소싱 없이 옵션·수량을 골라 장바구니에 담고 바로 주문하면 돼요.</span>
            <Link to="/products" className="shrink-0 font-bold text-blue-600 hover:underline">상품 보기 →</Link>
          </p>
        </section>

        {quickAdd && <QuickAddDialog target={quickAdd} onClose={closeQuickAdd} />}
      </div>
  );
}
