import { useState, useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router";
import api from "../../api/axios";
import { Search, Heart, ShoppingCart, Grid3x3, List, ChevronDown, X, FolderOpen, Check, Plus } from "lucide-react";

interface ProductSummary {
  productId: number;
  productName: string;
  productEngName: string;
  brandId: number;
  brandName: string;
  categoryId: number;
  categoryName: string;
  parentCategoryId: number | null;
  parentCategoryName: string | null;
  unitPrice: number;
  moq: number;
  oemAvailable: boolean;
  sampleAvailable: boolean;
  mainImageUrl: string | null;
  createdAt: string;
}

// 대분류 id 매핑
const mainCategoryIdMap: Record<string, number> = {
  tops: 1, bottoms: 2, dresses: 3, outerwear: 4,
  innerwear: 5, sports: 6, accessories: 7, shoes: 8,
};

// 대분류 이름 매핑
const mainCategoryNameMap: Record<number, string> = {
  1: "상의", 2: "하의", 3: "원피스/세트", 4: "아우터",
  5: "이너/언더웨어", 6: "스포츠/애슬레저", 7: "액세서리", 8: "신발",
};

const categories = [
  { id: "all", name: "전체", subCategories: [] as string[] },
  { id: "tops", name: "상의", subCategories: ["티셔츠/탑", "블라우스/셔츠", "니트/스웨터", "후드/맨투맨", "재킷/블레이저"] },
  { id: "bottoms", name: "하의", subCategories: ["팬츠/슬랙스", "스커트", "진/데님", "레깅스", "반바지"] },
  { id: "dresses", name: "원피스/세트", subCategories: ["원피스", "점프수트", "투피스세트"] },
  { id: "outerwear", name: "아우터", subCategories: ["코트", "재킷/점퍼", "가디건", "패딩"] },
  { id: "innerwear", name: "이너/언더웨어", subCategories: ["이너웨어", "속옷", "잠옷/홈웨어"] },
  { id: "sports", name: "스포츠/애슬레저", subCategories: ["스포츠탑", "스포츠레깅스", "트레이닝복", "스포츠세트"] },
  { id: "accessories", name: "액세서리", subCategories: ["가방/백", "모자", "스카프/머플러", "벨트", "양말/타이즈"] },
  { id: "shoes", name: "신발", subCategories: ["스니커즈", "부츠/앵클부츠", "플랫/로퍼", "힐/롬프스"] },
];

const allBrands = [
  { name: "내추럴보이", logo: "/images/brands/natural.png" },
  { name: "동대문패션", logo: "/images/brands/ddm.png" },
  { name: "베이직이너", logo: "/images/brands/basic.png" },
  { name: "세트스타일", logo: "/images/brands/set.png" },
  { name: "스타일컴퍼니", logo: "/images/brands/style.png" },
  { name: "스포츠라이프", logo: "/images/brands/sportslife.png" },
  { name: "슈즈마켓", logo: "/images/brands/shoes.png" },
  { name: "액티브웨어코리아", logo: "/images/brands/active.png" },
  { name: "엘레강스모드", logo: "/images/brands/elegance.png" },
  { name: "진워크스", logo: "/images/brands/jean.png" },
  { name: "캐주얼하우스", logo: "/images/brands/casual.png" },
  { name: "코지니트", logo: "/images/brands/cozy.png" },
  { name: "코지홈", logo: "/images/brands/cozyhome.png" },
  { name: "트렌드하우스", logo: "/images/brands/trend.png" },
  { name: "패션액세서리몰", logo: "/images/brands/acc.png" },
  { name: "페미닌스타일", logo: "/images/brands/feminine.png" },
  { name: "프리미엄어패럴", logo: "/images/brands/premium.png" },
];

const CHOSUNG = ["전체", "ㄱ", "ㄴ", "ㄷ", "ㄹ", "ㅁ", "ㅂ", "ㅅ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];

const searchCategories = [
  { id: "tops", name: "상의", iconImg: "/images/top.png", alias: [] as string[], subCategories: ["티셔츠/탑", "블라우스/셔츠", "니트/스웨터", "후드/맨투맨", "재킷/블레이저"] },
  { id: "bottoms", name: "하의", iconImg: "/images/bottom.png", alias: ["치마", "바지"], subCategories: ["팬츠/슬랙스", "스커트", "진/데님", "레깅스", "반바지"] },
  { id: "dresses", name: "원피스/세트", iconImg: "/images/one_piece.png", alias: [] as string[], subCategories: ["원피스", "점프수트", "투피스세트"] },
  { id: "outerwear", name: "아우터", iconImg: "/images/outer.png", alias: ["겉옷", "잠바", "코트", "재킷", "가디건"], subCategories: ["코트", "재킷/점퍼", "가디건", "패딩"] },
  { id: "innerwear", name: "이너/언더웨어", iconImg: "/images/inner.png", alias: ["속옷", "잠옷"], subCategories: ["이너웨어", "속옷", "잠옷/홈웨어"] },
  { id: "sports", name: "스포츠/애슬레저", iconImg: "/images/sports.png", alias: ["스포츠", "운동복"], subCategories: ["스포츠탑", "스포츠레깅스", "트레이닝복", "스포츠세트"] },
  { id: "accessories", name: "액세서리", iconImg: "/images/accessory.png", alias: ["악세서리"], subCategories: ["가방/백", "모자", "스카프/머플러", "벨트", "양말/타이즈"] },
  { id: "shoes", name: "신발", iconImg: "/images/shoes.png", alias: ["구두", "운동화"], subCategories: ["스니커즈", "부츠/앵클부츠", "플랫/로퍼", "힐/롬프스"] },
];

function getChosung(str: string): string {
  const code = str.charCodeAt(0) - 0xAC00;
  if (code < 0) return str[0];
  return ["ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"][Math.floor(code / (21 * 28))];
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

const PAGE_SIZE = 20;

export function AllProducts() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get("category") || "all");
  const [selectedSubCategory, setSelectedSubCategory] = useState(searchParams.get("sub") || "");
  const [expandedCategory, setExpandedCategory] = useState<string | null>(searchParams.get("category") || null);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [selectedBrand, setSelectedBrand] = useState("");
  const [brandPanelOpen, setBrandPanelOpen] = useState(false);
  const [brandChosung, setBrandChosung] = useState("전체");
  const [brandVisibleCount, setBrandVisibleCount] = useState(10);
  const brandPanelRef = useRef<HTMLDivElement>(null);
  const brandScrollRef = useRef<HTMLDivElement>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchTab, setSearchTab] = useState<"product" | "category" | "brand">("product");
  const [tabDropOpen, setTabDropOpen] = useState(false);
  const [resultDropOpen, setResultDropOpen] = useState(false);
  const tabDropRef = useRef<HTMLDivElement>(null);
  const resultDropRef = useRef<HTMLDivElement>(null);
  const [folders, setFolders] = useState<Folder[]>(loadFolderData);
  const [folderModalProductId, setFolderModalProductId] = useState<number | null>(null);
  const [apiProducts, setApiProducts] = useState<ProductSummary[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const newFolderInputRef = useRef<HTMLInputElement>(null);

  const favorites = [...new Set(folders.flatMap(f => f.productIds))];

  useEffect(() => {
    api.get("/products").then(res => setApiProducts(res)).catch(() => {});
  }, []);

  useEffect(() => {
    const cat = searchParams.get("category") || "all";
    const sub = searchParams.get("sub") || "";
    setSelectedCategory(cat);
    setSelectedSubCategory(sub);
  }, [searchParams]);

  useEffect(() => {
    const mousedownHandler = (e: MouseEvent) => {
      if (tabDropRef.current && !tabDropRef.current.contains(e.target as Node)) setTabDropOpen(false);
      if (resultDropRef.current && !resultDropRef.current.contains(e.target as Node)) setResultDropOpen(false);
    };
    const clickHandler = (e: MouseEvent) => {
      if (brandPanelRef.current && !brandPanelRef.current.contains(e.target as Node)) setBrandPanelOpen(false);
    };
    document.addEventListener("mousedown", mousedownHandler);
    document.addEventListener("click", clickHandler);
    return () => {
      document.removeEventListener("mousedown", mousedownHandler);
      document.removeEventListener("click", clickHandler);
    };
  }, []);

  useEffect(() => {
    if (creatingFolder) {
      newFolderInputRef.current?.focus();
    }
  }, [creatingFolder]);

  const handleCategoryChange = (catId: string) => {
    if (catId === "all") {
      setExpandedCategory(null); setSelectedSubCategory(""); setSelectedCategory("all"); setSearchParams({});
      setCurrentPage(1);
      return;
    }
    if (expandedCategory === catId) setExpandedCategory(null);
    else setExpandedCategory(catId);
    setSelectedCategory(catId);
    setSelectedSubCategory("");
    setSearchParams({ category: catId });
    setCurrentPage(1);
  };

  const handleSubCategoryChange = (subCat: string) => {
    setSelectedSubCategory(subCat);
    setSearchParams({ category: selectedCategory, sub: subCat });
    setCurrentPage(1);
  };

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

  const filteredProducts = apiProducts
      .filter((p) => {
        const mainCatId = mainCategoryIdMap[selectedCategory];

        // 대분류 필터
        // parentCategoryId가 있으면 중분류 상품 → parentCategoryId로 대분류 비교
        // parentCategoryId가 없으면 대분류 상품 → categoryId로 비교
        const matchMainCategory = selectedCategory === "all" || (
            p.parentCategoryId !== null
                ? p.parentCategoryId === mainCatId
                : p.categoryId === mainCatId
        );

        // 중분류 필터: categoryName이 선택된 중분류와 일치
        const matchSubCategory = !selectedSubCategory || p.categoryName === selectedSubCategory;

        const matchBrand = !selectedBrand || p.brandName === selectedBrand;
        const matchSearch = !searchQuery ||
            p.productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.brandName.toLowerCase().includes(searchQuery.toLowerCase());

        return matchMainCategory && matchSubCategory && matchBrand && matchSearch;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const totalPages = Math.ceil(filteredProducts.length / PAGE_SIZE);
  const pagedProducts = filteredProducts.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const searchResults = searchQuery.trim().length < 1 ? [] : (() => {
    const q = searchQuery.trim().toLowerCase();
    if (searchTab === "product") return apiProducts.filter(p => p.productName.toLowerCase().includes(q) || p.brandName.toLowerCase().includes(q)).slice(0, 6);
    if (searchTab === "category") return searchCategories.filter(c => c.name.toLowerCase().includes(q) || c.subCategories.some(s => s.toLowerCase().includes(q)) || c.alias.some(a => a.toLowerCase().includes(q))).slice(0, 6);
    if (searchTab === "brand") return allBrands.filter(b => b.name.toLowerCase().includes(q)).slice(0, 6);
    return [];
  })();

  const brandFiltered = brandChosung === "전체" ? allBrands : allBrands.filter(b => getChosung(b.name) === brandChosung);
  const brandVisible = brandFiltered.slice(0, brandVisibleCount);

  // 상품의 카테고리 표시명 (대분류 or 중분류)
  const getCategoryDisplayName = (p: ProductSummary) => {
    if (p.parentCategoryId !== null) {
      return `${mainCategoryNameMap[p.parentCategoryId] ?? ""} > ${p.categoryName}`;
    }
    return p.categoryName;
  };

  const Pagination = () => {
    if (totalPages <= 1) return null;
    const pages = Array.from({ length: totalPages }, (_, i) => i + 1)
        .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 2)
        .reduce<(number | "...")[]>((acc, p, idx, arr) => {
          if (idx > 0 && p - (arr[idx - 1] as number) > 1) acc.push("...");
          acc.push(p);
          return acc;
        }, []);

    return (
        <div className="flex items-center justify-center gap-1 mt-8">
          <button
              onClick={() => { setCurrentPage(p => Math.max(1, p - 1)); window.scrollTo({ top: 0, behavior: "smooth" }); }}
              disabled={currentPage === 1}
              className="px-3 py-2 rounded-lg text-sm border border-border hover:border-primary hover:text-primary disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            이전
          </button>
          {pages.map((p, i) =>
              p === "..." ? (
                  <span key={`ellipsis-${i}`} className="px-2 text-muted-foreground">…</span>
              ) : (
                  <button
                      key={p}
                      onClick={() => { setCurrentPage(p as number); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                      className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${currentPage === p ? "bg-primary text-white" : "border border-border hover:border-primary hover:text-primary"}`}
                  >
                    {p}
                  </button>
              )
          )}
          <button
              onClick={() => { setCurrentPage(p => Math.min(totalPages, p + 1)); window.scrollTo({ top: 0, behavior: "smooth" }); }}
              disabled={currentPage === totalPages}
              className="px-3 py-2 rounded-lg text-sm border border-border hover:border-primary hover:text-primary disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            다음
          </button>
        </div>
    );
  };

  return (
      <div className="min-h-screen bg-[#f7f8fc] px-4 py-8 font-[Inter,sans-serif] text-slate-900 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1440px]">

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
                    const thumbImgs = ids.slice(0, needed).map(id => apiProducts.find(p => p.productId === id)?.mainImageUrl ?? null);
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

        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-[11px] font-bold tracking-[0.18em] text-blue-600">WHOLESALE CATALOG</p>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">도매 상품</h1>
            <p className="mt-2 text-sm text-slate-500">브랜드별 상품과 MOQ, 도매 단가를 한눈에 비교해 보세요.</p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-semibold text-slate-600">
            <span className="rounded-full border border-blue-100 bg-white px-3 py-2">MOQ 확인</span>
            <span className="rounded-full border border-blue-100 bg-white px-3 py-2">브랜드 비교</span>
            <span className="rounded-full border border-blue-100 bg-white px-3 py-2">샘플 가능 여부</span>
          </div>
        </div>

        {/* 검색바 */}
        <div className="mb-6 flex flex-col items-stretch gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-[0_8px_28px_rgba(24,45,84,0.04)] sm:flex-row sm:items-center sm:p-4">
          <div className="flex-1 relative">
            <div className="flex min-h-12 rounded-xl border border-slate-200 bg-slate-50 focus-within:border-blue-300 focus-within:ring-4 focus-within:ring-blue-50">
              <div className="relative" ref={tabDropRef}>
                <button
                    onClick={() => setTabDropOpen(v => !v)}
                    className="flex h-full w-24 items-center justify-between gap-1 whitespace-nowrap rounded-l-xl border-r border-slate-200 bg-slate-100 px-3 text-sm text-slate-700 transition-colors hover:bg-slate-200"
                >
                  {searchTab === "product" ? "상품명" : searchTab === "category" ? "카테고리" : "브랜드"}
                  <ChevronDown size={14} />
                </button>
                {tabDropOpen && (
                    <div className="absolute left-0 top-full z-[100] mt-1 w-32 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                      {(["product", "category", "brand"] as const).map((tab) => (
                          <button key={tab} onClick={() => { setSearchTab(tab); setTabDropOpen(false); setSearchQuery(""); setResultDropOpen(false); }}
                                  className={`w-full px-3 py-2.5 text-left text-sm transition-colors hover:bg-blue-50 ${searchTab === tab ? "font-semibold text-blue-700" : "text-slate-700"}`}>
                            {tab === "product" ? "상품명" : tab === "category" ? "카테고리" : "브랜드"}
                          </button>
                      ))}
                    </div>
                )}
              </div>
              <div className="flex-1 relative">
                <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                    type="text"
                    placeholder={searchTab === "product" ? "상품명으로 검색" : searchTab === "category" ? "카테고리명으로 검색" : "브랜드명으로 검색"}
                    value={searchQuery}
                    onChange={(e) => { setSearchQuery(e.target.value); setResultDropOpen(true); setTabDropOpen(false); setCurrentPage(1); }}
                    onFocus={() => { if (searchQuery.trim().length > 0) setResultDropOpen(true); }}
                    className="w-full rounded-r-xl bg-transparent py-3 pl-10 pr-4 text-sm outline-none placeholder:text-slate-400"
                />
              </div>
            </div>
            {resultDropOpen && searchQuery.trim().length > 0 && (
                <div ref={resultDropRef} className="absolute left-0 right-0 z-[100] mt-2 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
                  {searchResults.length === 0 ? (
                      <div className="px-4 py-3 text-sm text-muted-foreground">검색 결과가 없습니다.</div>
                  ) : searchTab === "product" ? (
                      (searchResults as ProductSummary[]).map((p) => (
                          <Link key={p.productId} to={`/products/${p.productId}`} onClick={() => { setResultDropOpen(false); setSearchQuery(""); }}
                                className="flex items-center gap-3 px-4 py-2.5 hover:bg-secondary transition-colors border-b border-border last:border-0">
                            <div className="w-9 h-9 rounded overflow-hidden bg-muted flex-shrink-0">
                              {p.mainImageUrl ? <img src={p.mainImageUrl} alt={p.productName} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-muted" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium text-foreground truncate">{p.productName}</div>
                              <div className="text-xs text-muted-foreground">{p.brandName}</div>
                            </div>
                            <div className="text-primary text-sm font-bold flex-shrink-0">₩{p.unitPrice.toLocaleString()}</div>
                          </Link>
                      ))
                  ) : searchTab === "category" ? (
                      (searchResults as typeof searchCategories).map((c) => (
                          <button key={c.id} onClick={() => { handleCategoryChange(c.id); setResultDropOpen(false); setSearchQuery(""); }}
                                  className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-secondary transition-colors border-b border-border last:border-0 text-left">
                            <img src={c.iconImg} alt={c.name} className="w-7 h-7 object-contain flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium text-foreground">{c.name}</div>
                              <div className="text-xs text-muted-foreground truncate">{c.subCategories.join(" · ")}</div>
                            </div>
                          </button>
                      ))
                  ) : (
                      (searchResults as typeof allBrands).map((b) => (
                          <button key={b.name} onClick={() => { setSelectedBrand(b.name); setResultDropOpen(false); setSearchQuery(""); setCurrentPage(1); }}
                                  className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-secondary transition-colors border-b border-border last:border-0 text-left">
                            <div className="w-7 h-7 rounded bg-white border border-border flex items-center justify-center flex-shrink-0 overflow-hidden">
                              <img src={b.logo} alt={b.name} className="w-full h-full object-contain" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                            </div>
                            <span className="text-sm text-foreground">{b.name}</span>
                          </button>
                      ))
                  )}
                </div>
            )}
          </div>
          <div className="flex items-center justify-end gap-1 self-end rounded-xl border border-slate-200 bg-slate-50 p-1 sm:self-auto">
            <button aria-label="그리드 보기" onClick={() => setViewMode("grid")} className={`rounded-lg p-2.5 transition-colors ${viewMode === "grid" ? "bg-white text-blue-700 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}>
              <Grid3x3 size={18} />
            </button>
            <button aria-label="목록 보기" onClick={() => setViewMode("list")} className={`rounded-lg p-2.5 transition-colors ${viewMode === "list" ? "bg-white text-blue-700 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}>
              <List size={18} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-6">
          {/* 사이드바 */}
          <div className="space-y-5">
            {/* 카테고리 */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_28px_rgba(24,45,84,0.04)]">
              <p className="mb-3 px-1 text-xs font-bold tracking-wide text-slate-900">카테고리</p>
              <div className="space-y-1">
                {categories.map((cat) => (
                    <div key={cat.id}>
                      <button
                          onClick={() => handleCategoryChange(cat.id)}
                          className={`w-full rounded-xl px-3.5 py-2.5 text-left text-sm transition-all ${selectedCategory === cat.id && !selectedSubCategory ? "bg-blue-600 font-semibold text-white shadow-sm shadow-blue-600/20" : selectedCategory === cat.id ? "bg-blue-50 font-semibold text-blue-700" : "border border-transparent text-slate-600 hover:border-blue-100 hover:bg-blue-50 hover:text-blue-700"}`}
                      >
                        <div className="flex items-center justify-between">
                          <span>{cat.name}</span>
                          {cat.subCategories.length > 0 && (
                              <ChevronDown size={13} className={`transition-transform ${expandedCategory === cat.id ? "rotate-180" : ""} ${selectedCategory === cat.id && !selectedSubCategory ? "text-white/80" : "text-muted-foreground"}`} />
                          )}
                        </div>
                      </button>
                      {expandedCategory === cat.id && cat.subCategories.length > 0 && (
                          <div className="ml-3 mt-1 space-y-0.5 border-l-2 border-blue-100 pl-3">
                            {cat.subCategories.map((sub) => (
                                <button key={sub} onClick={() => handleSubCategoryChange(sub)}
                                        className={`w-full rounded-lg px-3 py-2 text-left text-xs transition-colors ${selectedSubCategory === sub ? "bg-blue-600 font-semibold text-white" : "text-slate-500 hover:bg-blue-50 hover:text-blue-700"}`}>
                                  {sub}
                                </button>
                            ))}
                          </div>
                      )}
                    </div>
                ))}
              </div>
            </div>

            {/* 브랜드 */}
            <div className="relative rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_28px_rgba(24,45,84,0.04)]" ref={brandPanelRef}>
              <p className="mb-3 px-1 text-xs font-bold tracking-wide text-slate-900">브랜드</p>
              <button
                  onClick={() => { if (selectedBrand) { setSelectedBrand(""); setCurrentPage(1); } else setBrandPanelOpen(v => !v); }}
                  className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-sm font-semibold transition-all ${selectedBrand ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:text-blue-700"}`}
              >
                <span>{selectedBrand || "브랜드 선택"}</span>
                {selectedBrand ? <X size={14} /> : <ChevronDown size={14} className={`transition-transform ${brandPanelOpen ? "rotate-180" : ""}`} />}
              </button>
              {brandPanelOpen && (
                  <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                    <div className="flex flex-wrap gap-1 p-2.5 border-b border-border">
                      {CHOSUNG.map((c) => (
                          <button key={c} onClick={() => { setBrandChosung(c); setBrandVisibleCount(10); }}
                                  className={`text-xs px-1.5 py-0.5 rounded transition-colors ${brandChosung === c ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:text-primary"}`}>
                            {c}
                          </button>
                      ))}
                    </div>
                    <div ref={brandScrollRef} onScroll={() => { const el = brandScrollRef.current; if (el && el.scrollTop + el.clientHeight >= el.scrollHeight - 10) setBrandVisibleCount(v => v + 10); }} className="max-h-56 overflow-y-auto">
                      {brandVisible.length === 0 ? (
                          <div className="text-center py-6 text-xs text-muted-foreground">해당 브랜드가 없습니다</div>
                      ) : brandVisible.map((brand) => (
                          <button key={brand.name} onClick={() => { setSelectedBrand(brand.name); setBrandPanelOpen(false); setCurrentPage(1); }}
                                  className={`w-full flex items-center gap-2.5 px-3 py-2 border-b border-border last:border-0 transition-colors text-left ${selectedBrand === brand.name ? "bg-primary/10 text-primary" : "hover:bg-secondary text-foreground"}`}>
                            <div className="w-7 h-7 rounded bg-white border border-border flex items-center justify-center flex-shrink-0 overflow-hidden">
                              <img src={brand.logo} alt={brand.name} className="w-full h-full object-contain" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                            </div>
                            <span className="text-xs flex-1 truncate">{brand.name}</span>
                            {selectedBrand === brand.name && <span className="text-primary font-bold text-xs">✓</span>}
                          </button>
                      ))}
                    </div>
                  </div>
              )}
            </div>
          </div>

          {/* 상품 목록 */}
          <div>
            <div className="mb-4 flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3.5">
              <p className="text-sm text-slate-500">
                상품 <span className="font-bold text-slate-950">{filteredProducts.length}</span>개
                {selectedSubCategory && <span className="ml-2 font-medium text-blue-700">· {selectedSubCategory}</span>}
                {selectedBrand && <span className="ml-2 font-medium text-blue-700">· {selectedBrand}</span>}
              </p>
              {totalPages > 1 && (
                  <p className="text-xs text-muted-foreground">{currentPage} / {totalPages} 페이지</p>
              )}
            </div>

            {viewMode === "grid" ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3 2xl:grid-cols-4">
                  {pagedProducts.map((product) => (
                      <div key={product.productId} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_14px_36px_rgba(24,45,84,0.10)]">
                        <Link to={`/products/${product.productId}`} className="block relative">
                          <div className="aspect-[4/5] overflow-hidden bg-slate-100">
                            {product.mainImageUrl
                                ? <img src={product.mainImageUrl} alt={product.productName} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                                : <div className="flex h-full w-full items-center justify-center bg-slate-100 text-xs text-slate-400">이미지 없음</div>
                            }
                          </div>
                          <button aria-label="관심 상품 저장" onClick={(e) => { e.preventDefault(); handleHeartClick(product.productId); }}
                                  className="absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-sm backdrop-blur transition-colors hover:bg-white sm:right-3 sm:top-3">
                            <Heart size={17} className={favorites.includes(product.productId) ? "fill-rose-500 text-rose-500" : "text-slate-600"} />
                          </button>
                        </Link>
                        <div className="p-3.5 sm:p-4">
                          <div className="mb-1 truncate text-[11px] font-medium text-slate-500 sm:text-xs">{product.brandName}</div>
                          <Link to={`/products/${product.productId}`} className="block">
                            <h3 className="mb-2 line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-slate-900 transition-colors hover:text-blue-700">{product.productName}</h3>
                          </Link>
                          <div className="flex items-baseline gap-1 mb-2">
                            <span className="text-base font-extrabold text-slate-950 sm:text-lg">₩{product.unitPrice.toLocaleString()}</span>
                            <span className="text-[11px] text-slate-400">/벌</span>
                          </div>
                          <div className="mb-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                            <span className="text-slate-500">최소 주문 수량</span>
                            <span className="font-semibold text-slate-800">{product.moq}벌</span>
                          </div>
                          <button className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white transition-colors hover:bg-blue-700 sm:text-sm">
                            <ShoppingCart size={16} /> 장바구니
                          </button>
                        </div>
                      </div>
                  ))}
                </div>
            ) : (
                <div className="space-y-3">
                  {pagedProducts.map((product) => (
                      <div key={product.productId} className="rounded-2xl border border-slate-200 bg-white p-4 transition-all hover:border-blue-200 hover:shadow-md sm:p-5">
                        <div className="flex gap-4">
                          <Link to={`/products/${product.productId}`} className="flex-shrink-0">
                            <div className="h-28 w-28 overflow-hidden rounded-xl bg-slate-100 sm:h-32 sm:w-32">
                              {product.mainImageUrl
                                  ? <img src={product.mainImageUrl} alt={product.productName} className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" />
                                  : <div className="w-full h-full bg-muted flex items-center justify-center text-muted-foreground text-xs">이미지 없음</div>
                              }
                            </div>
                          </Link>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-4 mb-2">
                              <div className="flex-1">
                                <div className="text-xs text-muted-foreground mb-1">{product.brandName} · {getCategoryDisplayName(product)}</div>
                                <Link to={`/products/${product.productId}`}>
                                  <h3 className="font-semibold text-foreground text-lg mb-1 hover:text-primary transition-colors">{product.productName}</h3>
                                </Link>
                                <div className="flex items-baseline gap-1 mb-2">
                                  <span className="text-2xl font-bold text-primary">₩{product.unitPrice.toLocaleString()}</span>
                                  <span className="text-xs text-muted-foreground">/벌</span>
                                </div>
                              </div>
                              <button aria-label="관심 상품 저장" onClick={() => handleHeartClick(product.productId)} className="flex h-9 w-9 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100">
                                <Heart size={18} className={favorites.includes(product.productId) ? "fill-rose-500 text-rose-500" : "text-slate-600"} />
                              </button>
                            </div>
                            <div className="grid grid-cols-3 gap-4 text-sm mb-3">
                              <div>
                                <div className="text-xs text-muted-foreground mb-0.5">MOQ</div>
                                <div className="font-medium text-foreground">{product.moq}벌</div>
                              </div>
                              <div>
                                <div className="text-xs text-muted-foreground mb-0.5">카테고리</div>
                                <div className="font-medium text-foreground">{getCategoryDisplayName(product)}</div>
                              </div>
                              <div>
                                <div className="text-xs text-muted-foreground mb-0.5">OEM/ODM</div>
                                <div className="font-medium text-foreground">{product.oemAvailable ? "가능" : "불가"}</div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button className="bg-primary hover:bg-primary/90 text-white px-6 py-2.5 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2">
                                <ShoppingCart size={16} /> 장바구니
                              </button>
                              <Link to={`/products/${product.productId}`} className="border border-border text-foreground hover:border-primary hover:text-primary px-6 py-2.5 rounded-lg text-sm font-semibold transition-colors">
                                상세보기
                              </Link>
                            </div>
                          </div>
                        </div>
                      </div>
                  ))}
                </div>
            )}

            <Pagination />

            {filteredProducts.length === 0 && (
                <div className="text-center py-20">
                  <Search size={48} className="mx-auto mb-4 text-muted-foreground opacity-30" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">상품이 없습니다</h3>
                  <p className="text-sm text-muted-foreground">다른 카테고리나 브랜드를 선택해보세요</p>
                </div>
            )}
          </div>
        </div>
        </div>
      </div>
  );
}

export const products: never[] = [];
