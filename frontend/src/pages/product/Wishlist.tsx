import { productThumbnailUrl } from "@/utils/productImage";
import { useState, useEffect, useRef } from "react";
import { Link } from "react-router";
import api from "../../api/axios";
import {
  Heart, Search, Grid3x3, List, ChevronDown,
  FolderOpen, FolderPlus, Pencil, Trash2, Check, X, ChevronLeft,
  Loader2, PackageSearch, RefreshCw
} from "lucide-react";

const styleHubTheme = {
  "--primary": "#2868ff",
  "--color-primary": "#2868ff",
  "--primary-foreground": "#ffffff",
  "--color-primary-foreground": "#ffffff",
  "--secondary": "#eff6ff",
  "--color-secondary": "#eff6ff",
  "--muted": "#f1f5f9",
  "--color-muted": "#f1f5f9",
  "--border": "#e2e8f0",
  "--color-border": "#e2e8f0",
  "--ring": "#2868ff",
} as React.CSSProperties;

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

interface WishFolder {
  id: string;
  name: string;
  productIds: number[];
}

function FolderPreview({ images }: { images: (string | null)[] }) {
  const count = images.length;

  if (count === 0) {
    return (
        <div className="w-full h-full flex items-center justify-center bg-muted">
          <Heart size={32} className="text-muted-foreground opacity-30" />
        </div>
    );
  }

  if (count === 1) {
    return <img src={productThumbnailUrl(images[0]!) ?? images[0]!} loading="lazy" width={400} height={500} alt="" className="w-full h-full object-cover" />;
  }

  if (count < 4) {
    return (
        <div className="w-full h-full grid grid-cols-2 gap-0.5">
          {images.slice(0, 2).map((img, i) =>
              img ? <img key={i} src={productThumbnailUrl(img) ?? img} loading="lazy" width={400} height={500} alt="" className="w-full h-full object-cover" />
                  : <div key={i} className="w-full h-full bg-muted" />
          )}
        </div>
    );
  }

  return (
      <div className="w-full h-full grid grid-cols-2 grid-rows-2 gap-0.5">
        {images.slice(0, 4).map((img, i) =>
            img ? <img key={i} src={productThumbnailUrl(img) ?? img} loading="lazy" width={400} height={500} alt="" className="w-full h-full object-cover" />
                : <div key={i} className="w-full h-full bg-muted" />
        )}
      </div>
  );
}

const DEFAULT_FOLDER_ID = "default";

const categories = [
  { id: "all", name: "전체", subCategories: [] },
  { id: "tops", name: "상의", subCategories: ["티셔츠/탑", "블라우스/셔츠", "니트/스웨터", "후드/맨투맨", "재킷/블레이저"] },
  { id: "bottoms", name: "하의", subCategories: ["팬츠/슬랙스", "스커트", "진/데님", "레깅스", "반바지"] },
  { id: "dresses", name: "원피스/세트", subCategories: ["원피스", "점프수트", "투피스세트"] },
  { id: "outerwear", name: "아우터", subCategories: ["코트", "재킷/점퍼", "가디건", "패딩"] },
  { id: "innerwear", name: "이너/언더웨어", subCategories: ["이너웨어", "속옷", "잠옷/홈웨어"] },
  { id: "sports", name: "스포츠/애슬레저", subCategories: ["스포츠탑", "스포츠레깅스", "트레이닝복", "스포츠세트"] },
  { id: "accessories", name: "액세서리", subCategories: ["가방/백", "모자", "스카프/머플러", "벨트", "양말/타이즈"] },
  { id: "shoes", name: "신발", subCategories: ["스니커즈", "부츠/앵클부츠", "플랫/로퍼", "힐/펌프스"] },
];

const categoryIdMap: Record<string, string> = {
  tops: "상의", bottoms: "하의", dresses: "원피스/세트", outerwear: "아우터",
  innerwear: "이너/언더웨어", sports: "스포츠/애슬레저", accessories: "액세서리", shoes: "신발",
};

const searchDummyCategories = [
  { id: "tops", name: "상의", iconImg: "/images/top.png", alias: [] as string[], subCategories: ["티셔츠/탑", "블라우스/셔츠", "니트/스웨터", "후드/맨투맨", "재킷/블레이저"] },
  { id: "bottoms", name: "하의", iconImg: "/images/bottom.png", alias: ["치마", "바지"], subCategories: ["팬츠/슬랙스", "스커트", "진/데님", "레깅스", "반바지"] },
  { id: "dresses", name: "원피스/세트", iconImg: "/images/one_piece.png", alias: [] as string[], subCategories: ["원피스", "점프수트", "투피스세트"] },
  { id: "outerwear", name: "아우터", iconImg: "/images/outer.png", alias: ["겉옷", "잠바", "코트", "재킷", "가디건"], subCategories: ["코트", "재킷/점퍼", "가디건", "패딩"] },
  { id: "innerwear", name: "이너/언더웨어", iconImg: "/images/inner.png", alias: ["속옷", "잠옷"], subCategories: ["이너웨어", "속옷", "잠옷/홈웨어"] },
  { id: "sports", name: "스포츠/애슬레저", iconImg: "/images/sports.png", alias: ["스포츠", "운동복"], subCategories: ["스포츠탑", "스포츠레깅스", "트레이닝복", "스포츠세트"] },
  { id: "accessories", name: "액세서리", iconImg: "/images/accessory.png", alias: ["악세서리"], subCategories: ["가방/백", "모자", "스카프/머플러", "벨트", "양말/타이즈"] },
  { id: "shoes", name: "신발", iconImg: "/images/shoes.png", alias: ["구두", "운동화"], subCategories: ["스니커즈", "부츠/앵클부츠", "플랫/로퍼", "힐/펌프스"] },
];

const searchDummyBrands = [
  { name: "동대문패션", logo: "/images/brands/ddm.png" },
  { name: "스타일컴퍼니", logo: "/images/brands/style.png" },
  { name: "엘레강스모드", logo: "/images/brands/elegance.png" },
  { name: "트렌드하우스", logo: "/images/brands/trend.png" },
  { name: "페미닌스타일", logo: "/images/brands/feminine.png" },
  { name: "내추럴보이", logo: "/images/brands/natural.png" },
  { name: "세트스타일", logo: "/images/brands/set.png" },
  { name: "코지니트", logo: "/images/brands/cozy.png" },
  { name: "캐주얼하우스", logo: "/images/brands/casual.png" },
  { name: "진워크스", logo: "/images/brands/jean.png" },
  { name: "프리미엄어패럴", logo: "/images/brands/premium.png" },
  { name: "액티브웨어코리아", logo: "/images/brands/active.png" },
  { name: "스포츠라이프", logo: "/images/brands/sportslife.png" },
  { name: "베이직이너", logo: "/images/brands/basic.png" },
  { name: "코지홈", logo: "/images/brands/cozyhome.png" },
  { name: "패션액세서리몰", logo: "/images/brands/acc.png" },
  { name: "슈즈마켓", logo: "/images/brands/shoes.png" },
];

const CHOSUNG = ["전체", "ㄱ", "ㄴ", "ㄷ", "ㄹ", "ㅁ", "ㅂ", "ㅅ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];
function getChosung(str: string): string {
  const code = str.charCodeAt(0) - 0xAC00;
  if (code < 0) return str[0];
  return ["ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"][Math.floor(code / (21 * 28))];
}

function loadFolders(): WishFolder[] {
  try {
    const raw = localStorage.getItem("wishlistFolders");
    if (raw) return JSON.parse(raw);
  } catch {}
  try {
    const old = localStorage.getItem("wishlist");
    if (old) {
      const ids: number[] = JSON.parse(old);
      const folders: WishFolder[] = [{ id: DEFAULT_FOLDER_ID, name: "전체 찜", productIds: ids }];
      localStorage.setItem("wishlistFolders", JSON.stringify(folders));
      localStorage.removeItem("wishlist");
      return folders;
    }
  } catch {}
  return [{ id: DEFAULT_FOLDER_ID, name: "전체 찜", productIds: [] }];
}

function saveFolders(folders: WishFolder[]) {
  localStorage.setItem("wishlistFolders", JSON.stringify(folders));
}

function genId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function Wishlist() {
  const [folders, setFolders] = useState<WishFolder[]>(loadFolders);
  const [allProducts, setAllProducts] = useState<ProductSummary[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [productsLoadError, setProductsLoadError] = useState(false);
  const [productsLoadAttempt, setProductsLoadAttempt] = useState(0);
  const [viewType, setViewType] = useState<"folder" | "grid" | "list">("folder");
  const [openFolderId, setOpenFolderId] = useState<string | null>(null);
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("");
  const [brandChosung, setBrandChosung] = useState("전체");
  const [brandPanelOpen, setBrandPanelOpen] = useState(false);
  const brandScrollRef = useRef<HTMLDivElement>(null);
  const brandPanelRef = useRef<HTMLDivElement>(null);
  const [brandVisibleCount, setBrandVisibleCount] = useState(10);
  const [searchTab, setSearchTab] = useState<"product" | "category" | "brand">("product");
  const [tabDropOpen, setTabDropOpen] = useState(false);
  const [resultDropOpen, setResultDropOpen] = useState(false);
  const tabDropRef = useRef<HTMLDivElement>(null);
  const resultDropRef = useRef<HTMLDivElement>(null);
  const newFolderInputRef = useRef<HTMLInputElement>(null);
  const editingInputRef = useRef<HTMLInputElement>(null);

  const availableCategoryNames = new Set(allProducts.map((product) => product.categoryName));
  const availableParentCategoryNames = new Set(allProducts.map((product) => product.parentCategoryName).filter((name): name is string => Boolean(name)));
  const hasCategoryData = !isLoadingProducts && !productsLoadError;
  const visibleCategories = !hasCategoryData
    ? categories.filter((category) => category.id !== "all")
    : categories.filter((category) => category.id !== "all" && (availableCategoryNames.has(category.name) || availableParentCategoryNames.has(category.name)))
        .map((category) => ({
          ...category,
          subCategories: category.subCategories.filter((subCategory) => availableCategoryNames.has(subCategory)),
        }));
  const visibleSearchCategories = !hasCategoryData
    ? searchDummyCategories
    : searchDummyCategories.filter((category) => availableCategoryNames.has(category.name) || availableParentCategoryNames.has(category.name))
        .map((category) => ({
          ...category,
          subCategories: category.subCategories.filter((subCategory) => availableCategoryNames.has(subCategory)),
        }));

  useEffect(() => {
    let cancelled = false;
    setIsLoadingProducts(true);
    setProductsLoadError(false);
    api.get<ProductSummary[]>("/products")
      .then(res => { if (!cancelled) setAllProducts(res); })
      .catch(() => { if (!cancelled) setProductsLoadError(true); })
      .finally(() => { if (!cancelled) setIsLoadingProducts(false); });
    return () => { cancelled = true; };
  }, [productsLoadAttempt]);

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

  useEffect(() => { saveFolders(folders); }, [folders]);

  // 전체 찜 ID (모든 폴더 합산 중복제거)
  const allFavIds = [...new Set(folders.flatMap(f => f.productIds))];

  // 현재 열린 폴더 상품 ID
  // DEFAULT_FOLDER_ID("전체찜") 또는 null이면 → 전체 합산
  // 그 외 폴더면 → 해당 폴더만
  const currentFolderIds = openFolderId && openFolderId !== DEFAULT_FOLDER_ID
      ? (folders.find(f => f.id === openFolderId)?.productIds ?? [])
      : allFavIds;

  const searchResults = searchQuery.trim().length < 1 ? [] : (() => {
    const q = searchQuery.trim().toLowerCase();
    if (searchTab === "product") return allProducts.filter(p => p.productName.toLowerCase().includes(q) || p.brandName.toLowerCase().includes(q)).slice(0, 6);
    if (searchTab === "category") return visibleSearchCategories.filter(c => c.name.toLowerCase().includes(q) || c.subCategories.some(s => s.toLowerCase().includes(q)) || (c.alias ?? []).some(a => a.toLowerCase().includes(q))).slice(0, 6);
    if (searchTab === "brand") return searchDummyBrands.filter(b => b.name.toLowerCase().includes(q)).slice(0, 6);
    return [];
  })();

  const wishlistProducts = allProducts.filter((p) => {
    const inFolder = currentFolderIds.includes(p.productId);
    const categoryName = categoryIdMap[selectedCategory];
    const matchCategory = selectedCategory === "all" || p.categoryName === categoryName || p.parentCategoryName === categoryName;
    const matchBrand = !selectedBrand || p.brandName === selectedBrand;
    const matchSearch = !searchQuery || p.productName.toLowerCase().includes(searchQuery.toLowerCase()) || p.brandName.toLowerCase().includes(searchQuery.toLowerCase());
    return inFolder && matchCategory && matchBrand && matchSearch;
  });

  const removeFromAll = (productId: number) => {
    setFolders(prev => prev.map(f => ({ ...f, productIds: f.productIds.filter(id => id !== productId) })));
  };

  const removeFromFolder = (folderId: string, productId: number) => {
    setFolders(prev => prev.map(f => f.id === folderId ? { ...f, productIds: f.productIds.filter(id => id !== productId) } : f));
  };

  const handleCategoryChange = (catId: string) => {
    setSelectedCategory(catId);
    if (viewType === "folder") { setViewType("grid"); setOpenFolderId(null); }
  };

  const createFolder = () => {
    const name = (newFolderInputRef.current?.value ?? "").trim();
    if (!name) return;
    const folder: WishFolder = { id: genId(), name, productIds: [] };
    setFolders(prev => [...prev, folder]);
    setCreatingFolder(false);
  };

  const renameFolder = (id: string) => {
    const name = (editingInputRef.current?.value ?? "").trim();
    if (!name) return;
    setFolders(prev => prev.map(f => f.id === id ? { ...f, name } : f));
    setEditingFolderId(null);
  };

  const deleteFolder = (id: string) => {
    if (id === DEFAULT_FOLDER_ID) return;
    setFolders(prev => prev.filter(f => f.id !== id));
    if (openFolderId === id) setOpenFolderId(null);
  };

  // 폴더 썸네일 이미지: 전체찜 폴더는 allFavIds 기준
  const getFolderImages = (folder: WishFolder, products: ProductSummary[], favIds: number[]) => {
    const ids = folder.id === DEFAULT_FOLDER_ID ? favIds : folder.productIds;
    const count = ids.length;
    if (count === 0) return [];
    const needed = count === 1 ? 1 : count < 4 ? 2 : 4;
    return ids.slice(0, needed).map(id => products.find(p => p.productId === id)?.mainImageUrl ?? null);
  };

  const currentFolder = openFolderId ? folders.find(f => f.id === openFolderId) : null;

  const FolderListView = () => (
      <div>
        <div className="flex items-center justify-between mb-5">
          <p className="text-sm text-muted-foreground">
            폴더 <span className="font-bold text-foreground">{folders.length}</span>개
          </p>
          <button
              onClick={() => setCreatingFolder(true)}
              className="flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary/80 transition-colors"
          >
            <FolderPlus size={16} /> 새 폴더
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {folders.map((folder) => {
            const images = getFolderImages(folder, allProducts, allFavIds);
            const isEditing = editingFolderId === folder.id;
            return (
                <div key={folder.id} className="group bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-[0_14px_36px_rgba(24,45,84,0.10)] hover:border-blue-200 transition-all">
                  <button
                      onClick={() => { if (!isEditing) { setOpenFolderId(folder.id); setViewType("grid"); } }}
                      className="w-full aspect-square overflow-hidden bg-muted block relative"
                  >
                    <FolderPreview images={images} />
                    <span className="absolute bottom-2 right-2 bg-black/50 text-white text-xs px-2 py-0.5 rounded-full backdrop-blur-sm">
                      {folder.id === DEFAULT_FOLDER_ID ? allFavIds.length : folder.productIds.length}개
                    </span>
                  </button>
                  <div className="px-3.5 py-3 flex items-center gap-1.5">
                    {isEditing ? (
                        <>
                          <input
                              ref={editingInputRef}
                              autoFocus
                              defaultValue={editingName}
                              onKeyDown={e => { if (e.nativeEvent.isComposing) return; if (e.key === "Enter") renameFolder(folder.id); if (e.key === "Escape") setEditingFolderId(null); }}
                              className="flex-1 text-sm outline-none border-b border-primary text-foreground bg-transparent"
                          />
                          <button onClick={() => renameFolder(folder.id)} className="text-primary"><Check size={13} /></button>
                          <button onClick={() => setEditingFolderId(null)} className="text-muted-foreground"><X size={13} /></button>
                        </>
                    ) : (
                        <>
                          <span
                              onClick={() => { setOpenFolderId(folder.id); setViewType("grid"); }}
                              className="flex-1 text-sm font-medium text-foreground truncate cursor-pointer hover:text-primary transition-colors"
                          >
                            {folder.name}
                          </span>
                          <button
                              onClick={() => { setEditingFolderId(folder.id); setEditingName(folder.name); }}
                              className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-foreground"
                          >
                            <Pencil size={13} />
                          </button>
                          {folder.id !== DEFAULT_FOLDER_ID && (
                              <button
                                  onClick={() => deleteFolder(folder.id)}
                                  className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-red-500"
                              >
                                <Trash2 size={13} />
                              </button>
                          )}
                        </>
                    )}
                  </div>
                </div>
            );
          })}
        </div>
      </div>
  );

  const ProductListView = () => (
      <div>
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-muted-foreground">
            총 <span className="font-bold text-foreground">{wishlistProducts.length}</span>개 상품
            {selectedBrand && <span className="ml-2 text-primary font-medium">· {selectedBrand}</span>}
          </p>
        </div>

        {wishlistProducts.length === 0 ? (
            <div className="text-center py-20">
              <Heart size={48} className="mx-auto mb-4 text-muted-foreground opacity-30" />
              <h3 className="text-lg font-semibold text-foreground mb-2">찜한 상품이 없습니다</h3>
              <p className="text-sm text-muted-foreground mb-6">마음에 드는 상품을 찜해보세요</p>
              <Link to="/products" className="bg-primary hover:bg-primary/90 text-white px-6 py-2.5 rounded-lg text-sm font-semibold transition-colors">상품 둘러보기</Link>
            </div>
        ) : viewType === "grid" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {wishlistProducts.map((product) => (
                  <div key={product.productId} className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-[0_14px_36px_rgba(24,45,84,0.10)] hover:border-blue-200 transition-all group">
                    <div className="relative">
                      <Link to={`/products/${product.productId}`} className="block">
                      <div className="aspect-[4/5] overflow-hidden bg-slate-100">
                        {product.mainImageUrl
                            ? <img src={productThumbnailUrl(product.mainImageUrl) ?? product.mainImageUrl} loading="lazy" width={400} height={500} alt={product.productName} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                            : <div className="w-full h-full bg-slate-100 flex items-center justify-center text-slate-400 text-xs">이미지 없음</div>
                        }
                      </div>
                      </Link>
                      <button
                          onClick={() => {
                            openFolderId && openFolderId !== DEFAULT_FOLDER_ID
                                ? removeFromFolder(openFolderId, product.productId)
                                : removeFromAll(product.productId);
                          }}
                          aria-label="찜 해제"
                          className="absolute top-3 right-3 w-9 h-9 bg-white/95 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white transition-colors shadow-sm"
                      >
                        <Heart size={15} className="fill-red-500 text-red-500" />
                      </button>
                    </div>
                    <div className="p-3.5 sm:p-4">
                      <div className="text-xs text-slate-500 mb-1">{product.brandName}</div>
                      <Link to={`/products/${product.productId}`} className="block">
                        <h3 className="font-semibold text-slate-900 mb-2 line-clamp-2 min-h-10 hover:text-blue-700 transition-colors">{product.productName}</h3>
                      </Link>
                      <div className="flex items-baseline gap-1 mb-3">
                        <span className="text-lg font-extrabold text-slate-950">₩{product.unitPrice.toLocaleString()}</span>
                        <span className="text-xs text-slate-400">/개</span>
                      </div>
                      <Link to={`/products/${product.productId}`} className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2">
                        옵션·주문 조건 보기 <ChevronDown size={14} className="-rotate-90" />
                      </Link>
                    </div>
                  </div>
              ))}
            </div>
        ) : (
            <div className="space-y-3">
              {wishlistProducts.map((product) => (
                  <div key={product.productId} className="rounded-2xl border border-slate-200 bg-white p-3.5 transition-all hover:border-blue-200 hover:shadow-[0_12px_32px_rgba(24,45,84,0.07)] sm:p-4">
                    <div className="flex gap-3 sm:gap-4">
                      <Link to={`/products/${product.productId}`} className="flex-shrink-0">
                        <div className="h-24 w-24 overflow-hidden rounded-xl bg-slate-100 sm:h-32 sm:w-32">
                          {product.mainImageUrl
                              ? <img src={productThumbnailUrl(product.mainImageUrl) ?? product.mainImageUrl} loading="lazy" width={400} height={500} alt={product.productName} className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" />
                              : <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">이미지 없음</div>
                          }
                        </div>
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <div className="flex-1">
                            <div className="mb-1 text-xs text-slate-500">{product.brandName} · {product.categoryName}</div>
                            <Link to={`/products/${product.productId}`}>
                              <h3 className="mb-1 text-base font-bold text-slate-900 transition-colors hover:text-blue-700 sm:text-lg">{product.productName}</h3>
                            </Link>
                            <div className="flex items-baseline gap-1 mb-2">
                              <span className="text-lg font-extrabold text-slate-950 sm:text-xl">₩{product.unitPrice.toLocaleString()}</span>
                              <span className="text-xs text-slate-400">/개</span>
                            </div>
                          </div>
                          <button
                              onClick={() => openFolderId && openFolderId !== DEFAULT_FOLDER_ID
                                  ? removeFromFolder(openFolderId, product.productId)
                                  : removeFromAll(product.productId)}
                              className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-red-50 transition-colors"
                          >
                            <Heart size={16} className="fill-red-500 text-red-500" />
                          </button>
                        </div>
                        <div className="flex items-center gap-2">
                          <Link to={`/products/${product.productId}`} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700">
                            옵션·주문 조건 보기 <ChevronDown size={14} className="-rotate-90" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
              ))}
            </div>
        )}
      </div>
  );

  const isProductView = viewType === "grid" || viewType === "list";

  return (
      <div className="min-h-screen bg-[#f7f8fc] px-4 py-8 font-[Inter,sans-serif] text-slate-900 sm:px-6 lg:px-8" style={styleHubTheme}>
      <div className="mx-auto max-w-[1480px]">

        {/* 새 폴더 생성 모달 */}
        {creatingFolder && (
            <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center" onClick={() => setCreatingFolder(false)}>
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6" onClick={e => e.stopPropagation()}>
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
                    <FolderOpen size={20} className="text-primary" />
                  </div>
                  <h2 className="text-lg font-bold text-foreground">새 폴더 만들기</h2>
                </div>
                <input
                    ref={newFolderInputRef}
                    autoFocus
                    placeholder="폴더 이름을 입력하세요"
                    onKeyDown={e => { if (e.nativeEvent.isComposing) return; if (e.key === "Enter") createFolder(); if (e.key === "Escape") setCreatingFolder(false); }}
                    className="w-full border border-border rounded-lg px-4 py-2.5 text-sm outline-none focus:border-primary transition-colors text-foreground placeholder:text-muted-foreground mb-5"
                />
                <div className="flex gap-2">
                  <button onClick={() => setCreatingFolder(false)} className="flex-1 py-2.5 rounded-lg border border-border text-sm font-semibold text-foreground hover:bg-muted transition-colors">취소</button>
                  <button onClick={createFolder} className="flex-1 py-2.5 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition-colors">만들기</button>
                </div>
              </div>
            </div>
        )}

        {/* 헤더 */}
        <div className="mb-8 flex items-center gap-3">
          {openFolderId && (
              <button
                  onClick={() => { setOpenFolderId(null); setViewType("folder"); }}
                  className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
              >
                <ChevronLeft size={20} />
              </button>
          )}
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-600"><Heart size={21} className="fill-blue-600" /></div>
          <div>
            <p className="mb-1 text-[11px] font-bold tracking-[0.18em] text-blue-600">SAVED COLLECTION</p>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
              {currentFolder ? currentFolder.name : "찜 목록"}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {isProductView
                  ? <>총 <span className="font-bold text-foreground">{wishlistProducts.length}</span>개 상품</>
                  : <>폴더 <span className="font-bold text-foreground">{folders.length}</span>개 · 찜 상품 <span className="font-bold text-foreground">{allFavIds.length}</span>개</>
              }
            </p>
          </div>
        </div>

        {/* Search Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 mb-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shadow-[0_8px_28px_rgba(24,45,84,0.04)]">
          <div className="flex-1 relative">
            <div className="flex border border-border rounded-lg">
              <div className="relative" ref={tabDropRef}>
                <button
                    onClick={() => setTabDropOpen((v) => !v)}
                    className="flex items-center border-r border-border bg-muted px-3 gap-1 cursor-pointer hover:bg-muted/80 transition-colors text-sm text-foreground whitespace-nowrap h-full w-24 justify-between rounded-l-lg"
                >
                  {searchTab === "product" ? "상품명" : searchTab === "category" ? "카테고리" : "브랜드"}
                  <ChevronDown size={14} />
                </button>
                {tabDropOpen && (
                    <div className="absolute left-0 top-full mt-1 bg-white border border-border rounded shadow-lg z-[100] w-28">
                      {(["product", "category", "brand"] as const).map((tab) => (
                          <button key={tab} onClick={() => { setSearchTab(tab); setTabDropOpen(false); setSearchQuery(""); setResultDropOpen(false); }}
                                  className={`w-full text-left px-3 py-2 text-sm hover:bg-secondary transition-colors ${searchTab === tab ? "text-primary font-semibold" : "text-foreground"}`}>
                            {tab === "product" ? "상품명" : tab === "category" ? "카테고리" : "브랜드"}
                          </button>
                      ))}
                    </div>
                )}
              </div>
              <div className="flex-1 relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                    type="text"
                    placeholder={searchTab === "product" ? "찜한 상품명으로 검색" : searchTab === "category" ? "카테고리명으로 검색" : "브랜드명으로 검색"}
                    value={searchQuery}
                    onChange={(e) => { setSearchQuery(e.target.value); setResultDropOpen(true); setTabDropOpen(false); }}
                    onFocus={() => { if (searchQuery.trim().length > 0) setResultDropOpen(true); }}
                    className="w-full pl-9 pr-4 py-2.5 text-sm outline-none bg-white rounded-r-lg"
                />
              </div>
            </div>
            {resultDropOpen && searchQuery.trim().length > 0 && (
                <div ref={resultDropRef} className="absolute left-0 right-0 mt-1 bg-white border border-border rounded shadow-xl z-[100] max-h-72 overflow-y-auto">
                  {searchResults.length === 0 ? (
                      <div className="px-4 py-3 text-sm text-muted-foreground">검색 결과가 없습니다.</div>
                  ) : searchTab === "product" ? (
                      (searchResults as ProductSummary[]).map((p) => (
                          <Link key={p.productId} to={`/products/${p.productId}`} onClick={() => { setResultDropOpen(false); setSearchQuery(""); }}
                                className="flex items-center gap-3 px-4 py-2.5 hover:bg-secondary transition-colors border-b border-border last:border-0">
                            <div className="w-9 h-9 rounded overflow-hidden bg-muted flex-shrink-0">
                              {p.mainImageUrl ? <img src={productThumbnailUrl(p.mainImageUrl) ?? p.mainImageUrl} loading="lazy" width={400} height={500} alt={p.productName} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-muted" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium text-foreground truncate">{p.productName}</div>
                              <div className="text-xs text-muted-foreground">{p.brandName}</div>
                            </div>
                            <div className="text-primary text-sm font-bold flex-shrink-0">₩{p.unitPrice.toLocaleString()}</div>
                          </Link>
                      ))
                  ) : searchTab === "category" ? (
                      (searchResults as typeof searchDummyCategories).map((c) => (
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
                      (searchResults as typeof searchDummyBrands).map((b) => (
                          <button key={b.name} onClick={() => { setResultDropOpen(false); setSearchQuery(""); }}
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

          <div className="flex items-center gap-2">
            <button
                onClick={() => { setViewType("folder"); setOpenFolderId(null); }}
                className={`p-2.5 rounded-xl transition-colors ${viewType === "folder" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-500 hover:text-slate-900"}`}
                title="폴더 보기"
            >
              <FolderOpen size={18} />
            </button>
            <button
                onClick={() => { setViewType("grid"); setOpenFolderId(null); }}
                className={`p-2.5 rounded-xl transition-colors ${viewType === "grid" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-500 hover:text-slate-900"}`}
                title="그리드 보기"
            >
              <Grid3x3 size={18} />
            </button>
            <button
                onClick={() => { setViewType("list"); setOpenFolderId(null); }}
                className={`p-2.5 rounded-xl transition-colors ${viewType === "list" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-500 hover:text-slate-900"}`}
                title="리스트 보기"
            >
              <List size={18} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-6">
          {/* Sidebar */}
          <div className="space-y-6">
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 px-1">카테고리</p>
              <div className="space-y-1">
                {[...categories.filter((category) => category.id === "all"), ...visibleCategories].map((cat) => (
                    <div key={cat.id}>
                      <button
                          onClick={() => handleCategoryChange(cat.id)}
                          className={`w-full text-left px-4 py-2.5 rounded-lg transition-all text-sm ${selectedCategory === cat.id ? "bg-primary text-white font-semibold shadow-sm" : "bg-white border border-border text-foreground hover:border-primary hover:text-primary"}`}
                      >
                        {cat.name}
                      </button>
                    </div>
                ))}
              </div>
            </div>

            <div className="relative" ref={brandPanelRef}>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 px-1">브랜드</p>
              <button
                  onClick={() => { if (selectedBrand) { setSelectedBrand(""); } else { setBrandPanelOpen(v => !v); } }}
                  className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg text-sm font-semibold transition-all border ${selectedBrand ? "bg-primary text-white border-primary" : "bg-white text-foreground border-border hover:border-primary hover:text-primary"}`}
              >
                <span>{selectedBrand || "브랜드 선택"}</span>
                {selectedBrand ? <X size={14} /> : <ChevronDown size={14} className={`transition-transform ${brandPanelOpen ? "rotate-180" : ""}`} />}
              </button>

              {brandPanelOpen && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-border rounded-lg shadow-xl z-30">
                    <div className="flex flex-wrap gap-1 p-2.5 border-b border-border">
                      {CHOSUNG.map((c) => (
                          <button key={c} onClick={() => { setBrandChosung(c); setBrandVisibleCount(10); }}
                                  className={`text-xs px-1.5 py-0.5 rounded transition-colors ${brandChosung === c ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:text-primary"}`}>
                            {c}
                          </button>
                      ))}
                    </div>
                    <div
                        ref={brandScrollRef}
                        onScroll={() => {
                          const el = brandScrollRef.current;
                          if (el && el.scrollTop + el.clientHeight >= el.scrollHeight - 10)
                            setBrandVisibleCount(v => v + 10);
                        }}
                        className="max-h-56 overflow-y-auto"
                    >
                      {(() => {
                        const filtered = brandChosung === "전체"
                            ? searchDummyBrands
                            : searchDummyBrands.filter(b => getChosung(b.name) === brandChosung);
                        const visible = filtered.slice(0, brandVisibleCount);
                        if (visible.length === 0)
                          return <div className="text-center py-6 text-xs text-muted-foreground">해당 브랜드가 없습니다</div>;
                        return visible.map((brand) => (
                            <button
                                key={brand.name}
                                onClick={() => { setSelectedBrand(brand.name); setBrandPanelOpen(false); if (viewType === "folder") { setViewType("grid"); setOpenFolderId(null); } }}
                                className={`w-full flex items-center gap-2.5 px-3 py-2 border-b border-border last:border-0 transition-colors text-left ${selectedBrand === brand.name ? "bg-primary/10 text-primary" : "hover:bg-secondary text-foreground"}`}
                            >
                              <div className="w-7 h-7 rounded bg-white border border-border flex items-center justify-center flex-shrink-0 overflow-hidden">
                                <img src={brand.logo} alt={brand.name} className="w-full h-full object-contain" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                              </div>
                              <span className="text-xs flex-1 truncate">{brand.name}</span>
                              {selectedBrand === brand.name && <span className="text-primary font-bold text-xs">✓</span>}
                            </button>
                        ));
                      })()}
                    </div>
                  </div>
              )}
            </div>
          </div>

          {/* 컨텐츠 */}
          {allFavIds.length > 0 && isLoadingProducts ? (
            <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white text-center">
              <Loader2 size={25} className="mb-3 animate-spin text-blue-600" />
              <p className="text-sm font-semibold text-slate-600">찜한 상품을 불러오고 있어요.</p>
            </div>
          ) : allFavIds.length > 0 && productsLoadError ? (
            <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 text-center">
              <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-blue-600"><PackageSearch size={24} /></div>
              <h2 className="font-bold text-slate-900">찜한 상품을 불러오지 못했어요.</h2>
              <p className="mt-2 text-sm text-slate-500">서버 연결을 확인한 뒤 다시 시도해 주세요.</p>
              <button type="button" onClick={() => setProductsLoadAttempt((attempt) => attempt + 1)} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700"><RefreshCw size={15} /> 다시 불러오기</button>
            </div>
          ) : viewType === "folder" ? <FolderListView /> : <ProductListView />}
        </div>
      </div>
      </div>
  );
}
