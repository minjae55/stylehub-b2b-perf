import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router";
import api from "../api/axios";
import {
  ChevronRight,
  ArrowRight,
  ShoppingCart,
  Heart,
  FolderOpen,
  Check,
  Plus,
  X,
  Package,
  Store,
  MessagesSquare,
  BadgeCheck,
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

type Folder = { id: string; name: string; productIds: number[] };

function loadFolderData(): Folder[] {
  try {
    const raw = localStorage.getItem("wishlistFolders");
    if (raw) return JSON.parse(raw);
  } catch {}
  return [{ id: "default", name: "전체 찜", productIds: [] }];
}

function saveFolderData(folders: Folder[]) {
  localStorage.setItem("wishlistFolders", JSON.stringify(folders));
}

export function Home() {
  const [hoveredProduct, setHoveredProduct] = useState<number | null>(null);
  const [newProducts, setNewProducts] = useState<ProductSummary[]>([]);
  const [popularProducts, setPopularProducts] = useState<ProductSummary[]>([]);
  const [isLoadingNewProducts, setIsLoadingNewProducts] = useState(true);
  const [isLoadingPopularProducts, setIsLoadingPopularProducts] = useState(true);
  const [newProductsLoadError, setNewProductsLoadError] = useState(false);
  const [popularProductsLoadError, setPopularProductsLoadError] = useState(false);
  const [productsLoadAttempt, setProductsLoadAttempt] = useState(0);

  const [folders, setFolders] = useState<Folder[]>(loadFolderData);
  const [folderModalProductId, setFolderModalProductId] = useState<number | null>(null);
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const newFolderInputRef = useRef<HTMLInputElement>(null);

  const favorites = [...new Set(folders.flatMap(f => f.productIds))];
  const allKnownProducts = [...newProducts, ...popularProducts];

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

  useEffect(() => {
    if (creatingFolder) {
      newFolderInputRef.current?.focus();
    }
  }, [creatingFolder]);

  const handleHeartClick = (productId: number) => {
    if (favorites.includes(productId)) {
      const next = folders.map(f => ({ ...f, productIds: f.productIds.filter(id => id !== productId) }));
      setFolders(next);
      saveFolderData(next);
    } else {
      setFolderModalProductId(productId);
    }
  };

  const addToFolder = (folderId: string) => {
    const productId = folderModalProductId;
    if (productId === null) return;
    const next = folders.map(f =>
        f.id === folderId && !f.productIds.includes(productId)
            ? { ...f, productIds: [...f.productIds, productId] }
            : f
    );
    setFolders(next);
    saveFolderData(next);
    setFolderModalProductId(null);
  };

  const addFolder = () => {
    const trimmed = newFolderName.trim();
    if (!trimmed) {
      setCreatingFolder(false);
      return;
    }
    const newFolder: Folder = {
      id: `folder_${Date.now()}`,
      name: trimmed,
      productIds: [],
    };
    const next = [...folders, newFolder];
    setFolders(next);
    saveFolderData(next);
    setNewFolderName("");
    setCreatingFolder(false);
  };

  const formatPrice = (price: number) => `₩${price.toLocaleString()}`;
  const renderProductSectionState = (loading: boolean, hasError: boolean, emptyText: string) => {
    if (loading) return <div className="flex min-h-36 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white text-center text-sm text-slate-500"><Loader2 size={22} className="mb-2 animate-spin text-blue-600" />상품을 불러오고 있어요.</div>;
    if (hasError) return <div className="flex min-h-36 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-4 text-center"><p className="text-sm font-semibold text-slate-700">상품을 불러오지 못했어요.</p><button type="button" onClick={() => setProductsLoadAttempt(attempt => attempt + 1)} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-blue-700 transition hover:border-blue-200 hover:bg-blue-50"><RefreshCw size={13} /> 다시 불러오기</button></div>;
    return <div className="rounded-2xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-500">{emptyText}</div>;
  };

  return (
      <div className="max-w-[1280px] mx-auto px-4 py-5">

        {/* 폴더 선택 모달 */}
        {folderModalProductId !== null && (
            <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center" onClick={() => { setFolderModalProductId(null); setCreatingFolder(false); setNewFolderName(""); }}>
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6" onClick={e => e.stopPropagation()}>
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
                    <Heart size={20} className="text-primary" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-foreground">폴더에 저장</h2>
                    <p className="text-xs text-muted-foreground">저장할 폴더를 선택하세요</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 max-h-72 overflow-y-auto mb-5">
                  {folders.map(folder => {
                    const isAdded = folder.productIds.includes(folderModalProductId);
                    const allFavIds = [...new Set(folders.flatMap(f => f.productIds))];
                    const ids = folder.id === "default" ? allFavIds : folder.productIds;
                    const needed = ids.length === 0 ? 0 : ids.length === 1 ? 1 : ids.length < 4 ? 2 : 4;
                    const thumbImgs = ids.slice(0, needed).map(id => allKnownProducts.find(p => p.productId === id)?.mainImageUrl ?? null);
                    return (
                        <button
                            key={folder.id}
                            onClick={() => !isAdded && addToFolder(folder.id)}
                            className={`flex flex-col rounded-xl border-2 overflow-hidden transition-all text-left ${isAdded ? "border-primary" : "border-border hover:border-primary"} ${isAdded ? "cursor-default" : "cursor-pointer"}`}
                        >
                          {/* 썸네일 */}
                          <div className="w-full aspect-square bg-muted relative overflow-hidden">
                            {thumbImgs.length === 0 ? (
                                <div className="w-full h-full flex items-center justify-center">
                                  <Heart size={24} className="text-muted-foreground opacity-30" />
                                </div>
                            ) : thumbImgs.length === 1 ? (
                                <img src={thumbImgs[0]!} alt="" className="w-full h-full object-cover" />
                            ) : thumbImgs.length < 4 ? (
                                <div className="w-full h-full grid grid-cols-2 gap-0.5">
                                  {thumbImgs.slice(0, 2).map((img, i) =>
                                      img ? <img key={i} src={img} alt="" className="w-full h-full object-cover" />
                                          : <div key={i} className="w-full h-full bg-muted" />
                                  )}
                                </div>
                            ) : (
                                <div className="w-full h-full grid grid-cols-2 grid-rows-2 gap-0.5">
                                  {thumbImgs.slice(0, 4).map((img, i) =>
                                      img ? <img key={i} src={img} alt="" className="w-full h-full object-cover" />
                                          : <div key={i} className="w-full h-full bg-muted" />
                                  )}
                                </div>
                            )}
                            {isAdded && (
                                <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                                  <Check size={24} className="text-primary" />
                                </div>
                            )}
                          </div>
                          {/* 폴더명 */}
                          <div className="px-2 py-1.5">
                            <p className={`text-xs font-medium truncate ${isAdded ? "text-primary" : "text-foreground"}`}>{folder.name}</p>
                            <p className="text-[10px] text-muted-foreground">{ids.length}개</p>
                          </div>
                        </button>
                    );
                  })}

                  {/* 새 폴더 만들기 타일 */}
                  {creatingFolder ? (
                      <div className="flex flex-col rounded-xl border-2 border-primary overflow-hidden">
                        <div className="w-full aspect-square bg-primary/5 flex items-center justify-center">
                          <FolderOpen size={24} className="text-primary opacity-50" />
                        </div>
                        <div className="px-2 py-1.5 flex items-center gap-1">
                          <input
                              ref={newFolderInputRef}
                              type="text"
                              value={newFolderName}
                              onChange={(e) => setNewFolderName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") { e.preventDefault(); addFolder(); }
                                if (e.key === "Escape") { setCreatingFolder(false); setNewFolderName(""); }
                              }}
                              placeholder="폴더명"
                              maxLength={20}
                              className="w-full min-w-0 text-xs outline-none border-b border-primary/40 focus:border-primary bg-transparent"
                          />
                          <button onClick={addFolder} className="text-primary flex-shrink-0" title="추가">
                            <Check size={14} />
                          </button>
                          <button onClick={() => { setCreatingFolder(false); setNewFolderName(""); }} className="text-muted-foreground flex-shrink-0" title="취소">
                            <X size={14} />
                          </button>
                        </div>
                      </div>
                  ) : (
                      <button
                          onClick={() => setCreatingFolder(true)}
                          className="flex flex-col rounded-xl border-2 border-dashed border-border hover:border-primary transition-all text-left"
                      >
                        <div className="w-full aspect-square bg-muted/30 flex items-center justify-center">
                          <Plus size={24} className="text-muted-foreground" />
                        </div>
                        <div className="px-2 py-1.5">
                          <p className="text-xs font-medium text-muted-foreground">새 폴더</p>
                        </div>
                      </button>
                  )}
                </div>
                <button onClick={() => { setFolderModalProductId(null); setCreatingFolder(false); setNewFolderName(""); }} className="w-full py-2.5 rounded-lg border border-border text-sm font-semibold text-foreground hover:bg-muted transition-colors">닫기</button>
              </div>
            </div>
        )}

        {/* Hero */}
        <section className="relative isolate mb-8 min-h-[520px] overflow-hidden rounded-[28px] bg-[#edf3ff] md:min-h-[430px]">
          <img src="/images/hero-fashion-business.webp" alt="스타일허브 패션 비즈니스 파트너" className="absolute inset-0 hidden h-full w-full object-cover object-center md:block" />
          <img src="/images/hero-fashion-business.webp" alt="" aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[48%] w-full object-cover object-[66%_center] md:hidden" />
          <div className="relative z-10 flex min-h-[520px] flex-col justify-start px-6 pt-8 sm:px-10 md:min-h-[430px] md:max-w-[58%] md:justify-center md:px-10 md:py-10 lg:px-16">
            <h1 className="text-[29px] font-extrabold leading-[1.27] tracking-tight text-slate-950 sm:text-4xl lg:text-[40px]">패션 비즈니스의<br />시작과 성장을 함께하는<br /><span className="text-blue-600 sm:text-[48px]">StyleHub</span></h1>
            <p className="mt-4 max-w-md text-sm leading-6 text-slate-700 sm:text-base">도매 상품을 찾고 MOQ와 단가를 비교해,<br className="hidden sm:block" /> 소싱부터 거래까지 한 곳에서 이어가세요.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/products" className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700">지금 바로 시작하기 <ArrowRight size={16} /></Link>
              <Link to="/buyer/sourcing-request" className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/90 px-5 py-3 text-sm font-bold text-slate-800 transition hover:border-blue-300 hover:text-blue-700">소싱 요청 <ChevronRight size={16} /></Link>
            </div>
          </div>
          <div className="pointer-events-none absolute right-[5%] top-[53%] z-10 hidden -translate-y-1/2 -rotate-6 text-right font-serif text-2xl italic leading-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.55)] md:block lg:text-[32px]">Your Fashion<br />Business Partner<span className="ml-auto mt-2 block h-px w-32 rotate-[-8deg] bg-white shadow" /></div>
        </section>

        {/* B2B 거래 바로가기 */}
        <section aria-label="주요 거래 기능" className="mb-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { title: "도매 상품 찾기", description: "MOQ와 단가를 비교해요", to: "/products", Icon: Package },
            { title: "파트너 플랜", description: "판매사 상위 노출 안내", to: "/partner", Icon: Store },
            { title: "소싱 요청", description: "원하는 상품을 요청해요", to: "/buyer/sourcing-request", Icon: MessagesSquare },
            { title: "견적·협의 관리", description: "거래 진행 상황 확인", to: "/negotiations", Icon: BadgeCheck },
          ].map(({ title, description, to, Icon }) => <Link key={title} to={to} className="group flex min-h-[92px] items-center gap-3 rounded-2xl border border-blue-100 bg-[#f8faff] px-4 py-4 transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md sm:px-5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white"><Icon size={21} /></span>
            <span className="min-w-0"><strong className="block text-sm font-bold text-slate-900">{title}</strong><span className="mt-1 block text-xs text-slate-500">{description}</span></span><ChevronRight size={16} className="ml-auto shrink-0 text-slate-400 group-hover:text-blue-600" />
          </Link>)}
        </section>

        {/* Categories */}
        <section className="mb-12">
          <div className="mb-4 flex items-center justify-between gap-4"><h2 className="text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">카테고리</h2><Link to="/products" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-blue-600 transition hover:text-blue-800 sm:text-sm">전체 카테고리 보기 <ArrowRight size={15} /></Link></div>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-5 sm:gap-2.5 md:grid-cols-9">
            {categories.map((cat) => <Link key={cat.name} to={cat.to} className="group flex min-h-[112px] flex-col items-center justify-between rounded-xl bg-[#f4f5fa] px-2 pb-2.5 pt-2 transition hover:bg-blue-50 sm:min-h-[124px] sm:rounded-2xl sm:px-2.5 sm:pb-3 sm:pt-2.5">
              <img src={cat.image} alt="" className="h-[76px] w-full object-contain mix-blend-multiply transition duration-300 group-hover:scale-105 sm:h-[84px]" />
              <span className="text-center text-[11px] font-semibold text-slate-700 group-hover:text-blue-700 sm:text-xs">{cat.name}</span>
            </Link>)}
            <Link to="/products" aria-label="더 많은 카테고리 보기" className="group flex min-h-[112px] flex-col items-center justify-between rounded-xl bg-[#f4f5fa] px-2 pb-2.5 pt-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-700 sm:min-h-[124px] sm:rounded-2xl sm:px-2.5 sm:pb-3 sm:pt-2.5">
              <span className="grid h-[76px] w-full place-items-center sm:h-[84px]"><MoreHorizontal size={28} strokeWidth={2.4} /></span>
              <span className="text-center text-[11px] font-semibold sm:text-xs">더보기 +</span>
            </Link>
          </div>
        </section>

        {/* Popular products */}
        <section className="mb-12">
          <div className="mb-5 flex items-end justify-between gap-4"><div><p className="text-xs font-bold tracking-[0.14em] text-blue-600">POPULAR WHOLESALE</p><h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">지금 주목받는 도매 상품</h2><p className="mt-1 text-sm text-slate-500">바이어들이 살펴보는 상품을 확인해 보세요.</p></div><Link to="/products" className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-slate-600 hover:text-blue-700">전체 보기 <ArrowRight size={15} /></Link></div>
          {isLoadingPopularProducts || popularProductsLoadError ? renderProductSectionState(isLoadingPopularProducts, popularProductsLoadError, "인기 상품이 아직 없습니다.") : popularProducts.length > 0 ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
            {popularProducts.slice(0, 5).map((product, i) => <article key={product.productId} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:shadow-lg">
              <Link to={`/products/${product.productId}`} className="block"><div className="relative aspect-[4/5] overflow-hidden bg-slate-100">{product.mainImageUrl ? <img src={product.mainImageUrl} alt={product.productName} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : <div className="grid h-full place-items-center text-xs text-slate-400">이미지 없음</div>}{i === 0 && <span className="absolute left-2.5 top-2.5 rounded-md bg-blue-600 px-2 py-1 text-[10px] font-bold tracking-wide text-white">인기</span>}<span className="absolute bottom-2.5 left-2.5 rounded-md bg-white/90 px-2 py-1 text-[10px] font-semibold text-slate-700 backdrop-blur">최소 {product.moq}개</span></div><div className="p-3 sm:p-3.5"><p className="truncate text-xs font-medium text-slate-500">{product.brandName}</p><h3 className="mt-1 line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-slate-900">{product.productName}</h3><p className="mt-2 text-xs text-slate-500">도매 단가</p><strong className="text-base font-extrabold text-slate-950">{formatPrice(product.unitPrice)}</strong></div></Link>
              <div className="flex items-center justify-between border-t border-slate-100 px-3 py-2.5 sm:px-3.5"><span className={`text-[11px] font-semibold ${product.sampleAvailable ? "text-emerald-700" : "text-slate-400"}`}>{product.sampleAvailable ? "샘플 가능" : "샘플 정보 없음"}</span><button onClick={() => handleHeartClick(product.productId)} aria-label={favorites.includes(product.productId) ? "찜 해제" : "관심 상품 찜하기"} className="rounded-full p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-500"><Heart size={17} className={favorites.includes(product.productId) ? "fill-rose-500 text-rose-500" : ""} /></button></div>
            </article>)}
          </div> : renderProductSectionState(false, false, "인기 상품이 아직 없습니다.")}
        </section>

        {/* New products */}
        <section className="mb-12">
          <div className="mb-5 flex items-end justify-between gap-4"><div><p className="text-xs font-bold tracking-[0.14em] text-blue-600">JUST ARRIVED</p><h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">새로 입고된 상품</h2></div><Link to="/products" className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-slate-600 hover:text-blue-700">전체 상품 <ArrowRight size={15} /></Link></div>
          {isLoadingNewProducts || newProductsLoadError ? renderProductSectionState(isLoadingNewProducts, newProductsLoadError, "새로 등록된 상품이 없습니다.") : newProducts.length > 0 ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
            {newProducts.map((product) => <article key={product.productId} onMouseEnter={() => setHoveredProduct(product.productId)} onMouseLeave={() => setHoveredProduct(null)} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:shadow-lg">
              <Link to={`/products/${product.productId}`} className="block"><div className="relative aspect-[4/5] overflow-hidden bg-slate-100">{product.mainImageUrl ? <img src={product.mainImageUrl} alt={product.productName} className={`h-full w-full object-cover transition duration-500 ${hoveredProduct === product.productId ? "scale-105" : ""}`} /> : <div className="grid h-full place-items-center text-xs text-slate-400">이미지 없음</div>}<span className="absolute left-2.5 top-2.5 rounded-md bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white">신규</span><span className="absolute bottom-2.5 left-2.5 rounded-md bg-white/90 px-2 py-1 text-[10px] font-semibold text-slate-700 backdrop-blur">최소 {product.moq}개</span></div><div className="p-3 sm:p-3.5"><p className="truncate text-xs font-medium text-slate-500">{product.brandName}</p><h3 className="mt-1 line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-slate-900">{product.productName}</h3><p className="mt-2 text-xs text-slate-500">도매 단가</p><strong className="text-base font-extrabold text-slate-950">{formatPrice(product.unitPrice)}</strong></div></Link>
              <div className="flex items-center justify-between border-t border-slate-100 px-3 py-2.5 sm:px-3.5"><span className={`text-[11px] font-semibold ${product.sampleAvailable ? "text-emerald-700" : "text-slate-400"}`}>{product.sampleAvailable ? "샘플 가능" : "샘플 정보 없음"}</span><div className="flex items-center gap-1"><button onClick={() => handleHeartClick(product.productId)} aria-label={favorites.includes(product.productId) ? "찜 해제" : "관심 상품 찜하기"} className="rounded-full p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-500"><Heart size={16} className={favorites.includes(product.productId) ? "fill-rose-500 text-rose-500" : ""} /></button><Link to="/cart" aria-label="장바구니 보기" className="rounded-full p-1.5 text-slate-500 transition hover:bg-blue-50 hover:text-blue-700"><ShoppingCart size={16} /></Link></div></div>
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
