import { HomeHeroCarousel } from "./HomeHeroCarousel";
import { productThumbnailUrl } from "@/utils/productImage";
import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router";
import api from "../api/axios";
import { useAuthStore } from "@/store/useAuthStore";
import {
  ArrowRight,
  ShoppingCart,
  MoreHorizontal,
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
  const [hoveredProduct, setHoveredProduct] = useState<number | null>(null);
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
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-5 sm:gap-2.5 md:grid-cols-9">
            {categories.map((cat) => <Link key={cat.name} to={cat.to} className="group flex min-h-[112px] flex-col items-center justify-between rounded-xl border border-slate-200 bg-[#f9faff] px-2 pb-2.5 pt-2 transition hover:bg-blue-50 sm:min-h-[124px] sm:rounded-2xl sm:px-2.5 sm:pb-3 sm:pt-2.5">
              <span className="flex h-[76px] w-full items-center justify-center overflow-hidden sm:h-[84px]">
                <img src={cat.image} alt="" className={`h-full w-full object-contain mix-blend-multiply transition duration-300 group-hover:scale-105 ${cat.name === "가방" ? "translate-x-[12%]" : ""}`} />
              </span>
              <span className="text-center text-[11px] font-semibold text-slate-700 group-hover:text-blue-700 sm:text-xs">{cat.name}</span>
            </Link>)}
            <Link to="/products" aria-label="더 많은 카테고리 보기" className="group flex min-h-[112px] flex-col items-center justify-between rounded-xl border border-slate-200 bg-[#f9faff] px-2 pb-2.5 pt-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-700 sm:min-h-[124px] sm:rounded-2xl sm:px-2.5 sm:pb-3 sm:pt-2.5">
              <span className="grid h-[76px] w-full place-items-center sm:h-[84px]"><MoreHorizontal size={28} strokeWidth={2.4} /></span>
              <span className="text-center text-[11px] font-semibold sm:text-xs">더보기 +</span>
            </Link>
          </div>
        </section>

        {/* Popular products */}
        <section className="mb-12">
          <div className="mb-5 flex items-end justify-between gap-4"><div><h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">인기 상품</h2></div><Link to="/products" className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-slate-600 hover:text-blue-700">전체 보기 <ArrowRight size={15} /></Link></div>
          {isLoadingPopularProducts || popularProductsLoadError ? renderProductSectionState(isLoadingPopularProducts, popularProductsLoadError, "인기 상품이 아직 없습니다.") : popularProducts.length > 0 ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
            {popularProducts.slice(0, 5).map((product, i) => <article key={product.productId} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:shadow-lg">
              <Link to={`/products/${product.productId}`} className="block"><div className="relative aspect-[4/5] overflow-hidden bg-slate-100">{product.mainImageUrl ? <img src={productThumbnailUrl(product.mainImageUrl) ?? product.mainImageUrl} loading="lazy" width={400} height={500} alt={product.productName} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : <div className="grid h-full place-items-center text-xs text-slate-400">이미지 없음</div>}{i === 0 && <span className="absolute left-2.5 top-2.5 rounded-md bg-blue-600 px-2 py-1 text-[10px] font-bold tracking-wide text-white">인기</span>}<span className="absolute bottom-2.5 left-2.5 rounded-md bg-white/90 px-2 py-1 text-[10px] font-semibold text-slate-700 backdrop-blur">최소 {product.moq}개</span></div><div className="p-3 sm:p-3.5"><p className="truncate text-xs font-medium text-slate-500">{product.brandName}</p><h3 className="mt-1 line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-slate-900">{product.productName}</h3><p className="mt-2 text-xs text-slate-500">도매 단가</p><strong className="text-base font-extrabold text-slate-950">{formatPrice(product.unitPrice)}</strong></div></Link>
              <div className="flex items-center justify-between border-t border-slate-100 px-3 py-2.5 sm:px-3.5"><span className={`text-[11px] font-semibold ${product.sampleAvailable ? "text-emerald-700" : "text-slate-400"}`}>{product.sampleAvailable ? "샘플 가능" : "샘플 불가"}</span></div>
            </article>)}
          </div> : renderProductSectionState(false, false, "인기 상품이 아직 없습니다.")}
        </section>

        {/* New products */}
        <section className="mb-12">
          <div className="mb-5 flex items-end justify-between gap-4"><div><h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">새로 입고된 상품</h2></div><Link to="/products" className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-slate-600 hover:text-blue-700">전체 상품 <ArrowRight size={15} /></Link></div>
          {isLoadingNewProducts || newProductsLoadError ? renderProductSectionState(isLoadingNewProducts, newProductsLoadError, "새로 등록된 상품이 없습니다.") : newProducts.length > 0 ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
            {newProducts.slice(0, 15).map((product, index) => <article key={product.productId} onMouseEnter={() => setHoveredProduct(product.productId)} onMouseLeave={() => setHoveredProduct(null)} className={`group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:shadow-lg ${index >= 9 ? "hidden lg:block" : index >= 6 ? "hidden sm:block" : ""}`}>
              <Link to={`/products/${product.productId}`} className="block"><div className="relative aspect-[4/5] overflow-hidden bg-slate-100">{product.mainImageUrl ? <img src={productThumbnailUrl(product.mainImageUrl) ?? product.mainImageUrl} loading="lazy" width={400} height={500} alt={product.productName} className={`h-full w-full object-cover transition duration-500 ${hoveredProduct === product.productId ? "scale-105" : ""}`} /> : <div className="grid h-full place-items-center text-xs text-slate-400">이미지 없음</div>}<span className="absolute left-2.5 top-2.5 rounded-md bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white">신규</span><span className="absolute bottom-2.5 left-2.5 rounded-md bg-white/90 px-2 py-1 text-[10px] font-semibold text-slate-700 backdrop-blur">최소 {product.moq}개</span></div><div className="p-3 sm:p-3.5"><p className="truncate text-xs font-medium text-slate-500">{product.brandName}</p><h3 className="mt-1 line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-slate-900">{product.productName}</h3><p className="mt-2 text-xs text-slate-500">도매 단가</p><strong className="text-base font-extrabold text-slate-950">{formatPrice(product.unitPrice)}</strong></div></Link>
              <div className="flex items-center justify-between border-t border-slate-100 px-3 py-2.5 sm:px-3.5"><span className={`text-[11px] font-semibold ${product.sampleAvailable ? "text-emerald-700" : "text-slate-400"}`}>{product.sampleAvailable ? "샘플 가능" : "샘플 불가"}</span><div className="flex items-center gap-1"><Link to="/cart" aria-label="장바구니 보기" className="rounded-full p-1.5 text-slate-500 transition hover:bg-blue-50 hover:text-blue-700"><ShoppingCart size={16} /></Link></div></div>
            </article>)}
          </div> : renderProductSectionState(false, false, "새로 등록된 상품이 없습니다.")}
        </section>

        <section className="mb-5 flex flex-col items-start justify-between gap-5 rounded-2xl bg-[#eaf1ff] p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <p className="text-xs font-bold tracking-[0.14em] text-blue-700">BUYER WORKSPACE</p>
            <h2 className="mt-2 text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">찾는 상품이 없으신가요?</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">원하는 스타일과 수량을 알려주고 공급업체의 견적을 받아보세요.</p>
          </div>
          <Link to="/buyer/sourcing-request" className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-blue-400 bg-white px-5 py-3 text-sm font-bold text-blue-700 transition hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
            소싱 요청 작성 <ArrowRight size={16} />
          </Link>
        </section>

        <section className="mb-4 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8" aria-labelledby="trade-guide-title">
          <p className="text-xs font-bold tracking-[0.14em] text-blue-600">HOW IT WORKS</p>
          <h2 id="trade-guide-title" className="mt-2 text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">도매 거래는 이렇게 진행돼요</h2>
          <ol className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              { title: "상품 탐색·소싱", description: "상품을 비교하고 원하는 상품이 없으면 소싱을 요청해요." },
              { title: "견적 협의", description: "공급업체와 납기와 거래 조건을 맞춰요." },
              { title: "주문 관리", description: "확정한 주문과 배송 현황을 확인해요." },
            ].map(({ title, description }, index) => (
              <li key={title} className="rounded-xl bg-slate-50 p-4">
                <span className="text-xs font-bold tracking-wider text-blue-600">0{index + 1}</span>
                <h3 className="mt-1.5 font-bold text-slate-900">{title}</h3>
                <p className="mt-1 text-sm leading-5 text-slate-600">{description}</p>
              </li>
            ))}
          </ol>
        </section>

      </div>
  );
}
