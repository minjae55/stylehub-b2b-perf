import api from "../../api/axios";
import { demoProductEditorial } from "./demoProductEditorial";
import { takeProductDetail } from "../../api/product/productDetailPrefetch";
import { useState, useEffect, useLayoutEffect } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  ArrowLeft, ShoppingCart, Truck, Shield, CheckCircle,
  Award, MapPin, Phone, Mail, Plus, Minus, Leaf, RefreshCw,
  Heart, Users, ShieldCheck, FolderOpen, Check, ChevronDown, ChevronUp, ChevronLeft, ChevronRight,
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

type CertKey = "KC" | "OEKO-TEX" | "GOTS" | "GRS" | "비건" | "Fair Trade" | "REACH" | "CPSIA" | "UKCA" | "어린이안전" | "환경마크" | "섬유품질";

const certConfig: Record<CertKey, { label: string; bg: string; border: string; color: string; iconBg: string; icon: React.ReactNode }> = {
  "KC":         { label: "KC 인증",         bg: "#EEF2FF", border: "#C7D2FE", color: "#3730A3", iconBg: "#4338CA", icon: <span style={{ fontSize: 9, fontWeight: 700 }}>KC</span> },
  "OEKO-TEX":  { label: "OEKO-TEX",        bg: "#ECFDF5", border: "#A7F3D0", color: "#065F46", iconBg: "#059669", icon: <CheckCircle size={11} /> },
  "GOTS":      { label: "GOTS",            bg: "#F0FDF4", border: "#BBF7D0", color: "#14532D", iconBg: "#16A34A", icon: <Leaf size={11} /> },
  "GRS":       { label: "GRS",             bg: "#FFFBEB", border: "#FDE68A", color: "#78350F", iconBg: "#D97706", icon: <RefreshCw size={11} /> },
  "비건":      { label: "비건 인증",        bg: "#F5F3FF", border: "#DDD6FE", color: "#4C1D95", iconBg: "#7C3AED", icon: <Heart size={11} /> },
  "Fair Trade":{ label: "Fair Trade",      bg: "#FFF7ED", border: "#FED7AA", color: "#7C2D12", iconBg: "#EA580C", icon: <Users size={11} /> },
  "REACH":     { label: "REACH (EU)",      bg: "#EFF6FF", border: "#BFDBFE", color: "#1E3A8A", iconBg: "#1D4ED8", icon: <span style={{ fontSize: 9, fontWeight: 700 }}>EU</span> },
  "CPSIA":     { label: "CPSIA",           bg: "#FDF2F8", border: "#FBCFE8", color: "#831843", iconBg: "#DB2777", icon: <ShieldCheck size={11} /> },
  "UKCA":      { label: "UKCA (영국)",     bg: "#F8F8FF", border: "#C7C7FE", color: "#1E1E8A", iconBg: "#1E1E8A", icon: <span style={{ fontSize: 9, fontWeight: 700 }}>UK</span> },
  "어린이안전": { label: "어린이 안전인증", bg: "#FFF1F2", border: "#FECDD3", color: "#881337", iconBg: "#E11D48", icon: <ShieldCheck size={11} /> },
  "환경마크":  { label: "환경마크",         bg: "#F0FDF4", border: "#BBF7D0", color: "#14532D", iconBg: "#15803D", icon: <Leaf size={11} /> },
  "섬유품질":  { label: "섬유품질 적합",    bg: "#EEF2FF", border: "#C7D2FE", color: "#3730A3", iconBg: "#4338CA", icon: <CheckCircle size={11} /> },
};

// 상품 등록 시 사용하는 인증서 이름(certName) → CertBadge 키 매핑
const certNameToKeyMap: Record<string, CertKey> = {
  "KC 인증": "KC",
  "어린이제품 안전인증": "어린이안전",
  "환경부 환경마크": "환경마크",
  "GR 우수재활용제품": "GRS",
  "섬유품질표시 적합": "섬유품질",
  "OEKO-TEX Standard 100": "OEKO-TEX",
  "GOTS (유기농 섬유)": "GOTS",
  "Recycled Content (GRS)": "GRS",
  "비건 인증": "비건",
  "Fair Trade": "Fair Trade",
};

function CertBadge({ certKey }: { certKey: CertKey }) {
  const c = certConfig[certKey];
  if (!c) return null;
  return (
      <div style={{
        display: "inline-flex", alignItems: "center", gap: 6,
        padding: "5px 10px", borderRadius: 20,
        background: c.bg, border: `0.5px solid ${c.border}`, color: c.color,
        fontSize: 11, fontWeight: 500, whiteSpace: "nowrap",
      }}>
      <span style={{
        background: c.iconBg, color: "#fff", borderRadius: "50%",
        width: 18, height: 18,
        display: "flex", alignItems: "center", justifyContent: "center",
        flexShrink: 0,
      }}>
        {c.icon}
      </span>
        {c.label}
      </div>
  );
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

// 옵션 name/value 쌍 타입
const colorSwatches: Record<string, string> = {
  블랙: "#252731", 검정: "#252731", 아이보리: "#eee5d5", 화이트: "#ffffff",
  네이비: "#23314a", 베이지: "#c6ad8a", 브라운: "#795842",
  차콜: "#515258", 그레이: "#9ca3af", 크림: "#f0e1c7",
};

const isColorOption = (name: string) => /^(색상|컬러|color|colour)$/i.test(name.trim());

interface OptionValue {
  optionName: string;
  optionValue: string;
  sortOrder: number;
}

interface ProductDetailData {
  productId: number;
  sellerId: number;
  companyId: number;
  categoryId: number;
  categoryName: string;
  brandId: number;
  brandName: string;
  productName: string;
  productEngName: string;
  returnPolicy: string;
  viewCount: number;
  season: string;
  moq: number;
  unitPrice: number;
  leadTimeDays: number;
  mainMaterial: string;
  materialCert: string;
  description: string;
  careInstruction: string;
  productUrl: string;
  oemAvailable: boolean;
  sampleAvailable: boolean;
  whiteLabel: boolean;
  createdAt: string;
  updatedAt: string;
  certifications?: { certName: string }[];
  isActive?: boolean;
  options: {
    productOptionId: number;
    optionLabel: string;
    sku: string;
    stockQuantity: number;
    additionalPrice: number;
    restockAlertQuantity: number;
    isActive: boolean;
    optionValues: OptionValue[];
    images: {
      productImageId: number;
      imageUrl: string;
      sortOrder: number;
      isMain: boolean;
    }[];
  }[];
}

function getDemoProductKey(urls: string[]): string | null {
  for (const url of urls) {
    const match = /^\/demo\/products\/((?:top-[1-9]|bottom-[1-8]|dress-[1-5]|outer-[1-6]|knit-[1-5]|bag-[1-5]|shoes-[1-7]|acc-[1-5]|sport-[1-3]))\.jpg(?:[?#].*)?$/.exec(url);
    if (match) return match[1];
  }
  return null;
}

type GalleryImage = ProductDetailData["options"][number]["images"][number];

function buildProductGallery(images: GalleryImage[]): GalleryImage[] {
  const unique = images.filter((image, index) =>
    images.findIndex(item => item.imageUrl === image.imageUrl) === index
  );
  const key = getDemoProductKey(unique.map(image => image.imageUrl));
  const extras = key && demoProductEditorial[key]
    ? [`/demo/products/${key}-model.webp`, `/demo/products/${key}-detail.webp`]
    : [];
  return [...unique, ...extras.filter(url => !unique.some(image => image.imageUrl === url)).map((url, index) => ({
    productImageId: -index - 1, imageUrl: url, sortOrder: 999 + index, isMain: false
  }))];
}

export function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [id]);

  const [product, setProduct] = useState<ProductDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [selectedOptionIdx, setSelectedOptionIdx] = useState(0); // 레거시(옵션값 없는 상품) 폴백용
  const [selectedValues, setSelectedValues] = useState<Record<string, string>>({}); // 옵션 그룹별 선택값
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(0);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [purchaseError, setPurchaseError] = useState<string | null>(null);
  const [folders, setFolders] = useState<Folder[]>(loadFolderData);
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [allProducts, setAllProducts] = useState<{productId: number; mainImageUrl: string | null}[]>([]);
  const [detailsExpanded, setDetailsExpanded] = useState(false);

  // 관심 폴더 썸네일에만 쓰므로 폴더 창을 열 때 한 번만 불러온다
  useEffect(() => {
    if (!folderModalOpen || allProducts.length > 0) return;
    api.get("/products").then(res => setAllProducts(res)).catch(() => {});
  }, [folderModalOpen, allProducts.length]);

  const favorites = [...new Set(folders.flatMap(f => f.productIds))];
  const productId = product?.productId ?? null;
  const isFavorite = productId !== null && favorites.includes(productId);

  // 자동 캐러셀 useEffect는 early return보다 반드시 위에 있어야 함 (Hook 개수/순서 일관성 유지)
  const allImagesForEffect = product?.options.flatMap(opt => opt.images).sort((a, b) => a.sortOrder - b.sortOrder) ?? [];
  const galleryCount = buildProductGallery(allImagesForEffect).length;
  useEffect(() => {
    if (galleryCount <= 1) return;
    const timer = setInterval(() => {
      setSelectedImage(i => (i + 1) % galleryCount);
    }, 5000);
    return () => clearInterval(timer);
  }, [galleryCount, selectedImage]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    setLoadError(false);
    setPurchaseError(null);
    takeProductDetail(id)
        .then(res => {
          if (cancelled) return;
          setProduct(res);
          setQuantity(res.moq ?? 1);
          // 옵션값이 구조화되어 있으면 첫 옵션 조합으로 초기 선택
          const first = res.options?.[0];
          if (first?.optionValues?.length > 0) {
            const initial: Record<string, string> = {};
            first.optionValues.forEach((v: OptionValue) => { initial[v.optionName] = v.optionValue; });
            setSelectedValues(initial);
          } else {
            setSelectedValues({});
          }
          setSelectedOptionIdx(0);
          setSelectedImage(0);
        })
        .catch(() => {
          if (!cancelled) {
            setProduct(null);
            setLoadError(true);
          }
        })
        .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id, loadAttempt]);

  const handleHeartClick = () => {
    if (!productId) return;
    if (isFavorite) {
      const next = folders.map(f => ({ ...f, productIds: f.productIds.filter(pid => pid !== productId) }));
      setFolders(next);
      saveFolderData(next);
    } else {
      setFolderModalOpen(true);
    }
  };

  const addToFolder = (folderId: string) => {
    if (!productId) return;
    const next = folders.map(f =>
        f.id === folderId && !f.productIds.includes(productId)
            ? { ...f, productIds: [...f.productIds, productId] }
            : f
    );
    setFolders(next);
    saveFolderData(next);
    setFolderModalOpen(false);
  };

  if (loading) {
    return (
        <div className="mx-auto max-w-[1320px] px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid animate-pulse grid-cols-1 gap-8 lg:grid-cols-2">
            <div className="aspect-[4/5] rounded-2xl bg-slate-100" />
            <div className="space-y-5 py-4">
              <div className="h-4 w-28 rounded bg-slate-100" />
              <div className="h-10 w-3/4 rounded bg-slate-100" />
              <div className="h-36 rounded-2xl bg-slate-100" />
            </div>
          </div>
          <p className="mt-6 text-center text-sm text-slate-500">상품 정보를 불러오고 있어요.</p>
        </div>
    );
  }

  if (!product) {
    return (
        <div className="mx-auto max-w-[1320px] px-4 py-24 text-center sm:px-6 lg:px-8">
          <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white px-6 py-12">
            <h1 className="text-xl font-bold text-slate-900">{loadError ? "상품 정보를 불러오지 못했어요" : "상품을 찾을 수 없습니다"}</h1>
            <p className="mt-2 text-sm text-slate-500">{loadError ? "서버 연결을 확인한 뒤 다시 시도해 주세요." : "상품이 삭제되었거나 주소가 올바르지 않을 수 있어요."}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {loadError && <button type="button" onClick={() => setLoadAttempt((attempt) => attempt + 1)} className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"><RefreshCw size={15} /> 다시 시도</button>}
              <Link to="/products" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700">
                <ArrowLeft size={16} /> 상품 목록으로
              </Link>
            </div>
          </div>
        </div>
    );
  }

  // [추가] 판매중지된 상품인지 (false일 때만 중지, undefined/true는 정상 판매중으로 취급)
  const isPaused = product.isActive === false;

  const allImages = product.options.flatMap(opt => opt.images).sort((a, b) => a.sortOrder - b.sortOrder);
  const demoKey = getDemoProductKey(allImages.map(image => image.imageUrl));
  const mainImages = buildProductGallery(allImages);

  // 모든 옵션이 구조화된 optionValues를 갖고 있으면 그룹 선택 UI 사용, 아니면 기존 플랫 버튼 방식 폴백
  const hasStructuredOptions = product.options.length > 0 && product.options.every(o => o.optionValues && o.optionValues.length > 0);

  // 옵션 그룹 이름 목록 (예: ["색상", "세트"]) — 등장 순서 유지
  const optionGroupNames: string[] = hasStructuredOptions
      ? Array.from(new Set(product.options.flatMap(o => o.optionValues.map(v => v.optionName))))
      : [];

  // 그룹별 선택 가능한 값 목록 (예: {색상: ["네이비","블랙"], 세트: ["상의만","세트","하의만"]})
  const optionGroupValues: Record<string, string[]> = {};
  optionGroupNames.forEach(name => {
    optionGroupValues[name] = Array.from(new Set(
        product.options.flatMap(o => o.optionValues.filter(v => v.optionName === name).map(v => v.optionValue))
    ));
  });

  // 현재 선택된 조합(selectedValues)과 정확히 일치하는 옵션(SKU) 찾기
  const matchedOptionIdx = hasStructuredOptions
      ? product.options.findIndex(o =>
          o.optionValues.length === Object.keys(selectedValues).length &&
          o.optionValues.every(v => selectedValues[v.optionName] === v.optionValue)
      )
      : selectedOptionIdx;

  const selectedOption = hasStructuredOptions
      ? (matchedOptionIdx >= 0 ? product.options[matchedOptionIdx] : null)
      : (product.options[selectedOptionIdx] ?? null);

  // [추가] 특정 그룹의 특정 값(name=value)을 골랐을 때, 현재 선택된 다른 그룹 값들과 합친 조합에 해당하는 옵션을 찾는 헬퍼
  // 버튼 옆 추가금액 표시 및 클릭 가능 여부(exists) 판단에 공용으로 사용
  const findOptionForCandidate = (name: string, value: string) => {
    const candidate = { ...selectedValues, [name]: value };
    return product.options.find(o =>
        o.optionValues.length === Object.keys(candidate).length &&
        o.optionValues.every(v => candidate[v.optionName] === v.optionValue)
    ) ?? null;
  };

  const total = (product.unitPrice + (selectedOption?.additionalPrice ?? 0)) * quantity;

  // 등록된 인증서 이름을 뱃지 키로 변환, 중복 제거
  const certBadgeKeys: CertKey[] = Array.from(new Set(
      (product.certifications ?? [])
          .map(c => certNameToKeyMap[c.certName])
          .filter((k): k is CertKey => !!k)
  ));

  const updateQuantity = (delta: number) => {
    setQuantity(current => Math.max(product.moq, Math.max(current, product.moq) + delta));
  };

  const selectOptionValue = (name: string, option: ProductDetailData["options"][number]) => {
    setPurchaseError(null);
    setSelectedValues(Object.fromEntries(option.optionValues.map(v => [v.optionName, v.optionValue])));
    if (!isColorOption(name)) return;
    const image = option.images.find(item => item.isMain) ?? option.images[0];
    const index = image ? mainImages.findIndex(item => item.imageUrl === image.imageUrl) : -1;
    if (index >= 0) setSelectedImage(index);
  };

  const orderable = !!selectedOption && selectedOption.isActive !== false &&
    quantity >= product.moq && quantity <= selectedOption.stockQuantity;

  // 이미지 슬라이더 전용 이동 함수 — 수동 클릭 시에도 이 함수를 거치도록 통일 (자동 전환 타이머는 selectedImage 변경마다 재시작됨)
  const goToImage = (index: number) => {
    if (mainImages.length === 0) return;
    const next = ((index % mainImages.length) + mainImages.length) % mainImages.length;
    setSelectedImage(next);
  };

  const addProductToCart = async (buyNow = false) => {
    if (isPaused || isAddingToCart || !selectedOption || !orderable) return;
    const productOptionId = selectedOption.productOptionId;
    setPurchaseError(null);
    setIsAddingToCart(true);
    try {
      const addedItemId = await api.post<number | null>("/carts", {
        productOptionId,
        quantity,
        cartType: "NORMAL",
      });
      if (!buyNow) {
        navigate("/cart");
        return;
      }
      // 현재 서버는 담기에 ID를 반환하지 않아 장바구니에서 선택한 옵션의 ID를 찾습니다.
      const cartItemId = typeof addedItemId === "number" ? addedItemId : await api
        .get<{cartItemId: number; cartType: string; productOptionId: number}[]>("/carts")
        .then(items => items.find(item =>
          item.cartType === "NORMAL" && item.productOptionId === productOptionId
        )?.cartItemId)
        .catch(() => undefined);

      if (cartItemId != null) {
        navigate("/checkout", {state: {cartItemIds: [cartItemId], cartType: "NORMAL"}});
      } else {
        navigate("/cart");
      }
    } catch {
      setPurchaseError("장바구니에 담지 못했어요. 로그인 상태와 선택한 옵션을 확인해 주세요.");
    } finally {
      setIsAddingToCart(false);
    }
  };

  return (
      <div className="mx-auto max-w-[1320px] px-4 py-6 font-sans text-slate-900 sm:px-6 sm:py-8 lg:px-8" style={styleHubTheme}>

        {/* 폴더 선택 모달 */}
        {folderModalOpen && (
            <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center" onClick={() => setFolderModalOpen(false)}>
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
                    const isAdded = productId !== null && folder.productIds.includes(productId);
                    const allFavIds = [...new Set(folders.flatMap(f => f.productIds))];
                    const ids = folder.id === "default" ? allFavIds : folder.productIds;
                    const needed = ids.length === 0 ? 0 : ids.length === 1 ? 1 : ids.length < 4 ? 2 : 4;
                    const thumbImgs = ids.slice(0, needed).map(id => allProducts.find(p => p.productId === id)?.mainImageUrl ?? null);
                    return (
                        <button
                            key={folder.id}
                            onClick={() => !isAdded && addToFolder(folder.id)}
                            className={`flex flex-col rounded-xl border-2 overflow-hidden transition-all text-left ${isAdded ? "border-primary" : "border-border hover:border-primary"} ${isAdded ? "cursor-default" : "cursor-pointer"}`}
                        >
                          <div className="w-full aspect-square bg-muted relative overflow-hidden">
                            {thumbImgs.length === 0 ? (
                                <div className="w-full h-full flex items-center justify-center">
                                  <Heart size={24} className="text-muted-foreground opacity-30" />
                                </div>
                            ) : thumbImgs.length === 1 ? (
                                thumbImgs[0] ? <img src={thumbImgs[0]} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full bg-muted" />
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
                          <div className="px-2 py-1.5">
                            <p className={`text-xs font-medium truncate ${isAdded ? "text-primary" : "text-foreground"}`}>{folder.name}</p>
                            <p className="text-[10px] text-muted-foreground">{ids.length}개</p>
                          </div>
                        </button>
                    );
                  })}
                </div>
                <button onClick={() => setFolderModalOpen(false)} className="w-full py-2.5 rounded-lg border border-border text-sm font-semibold text-foreground hover:bg-muted transition-colors">닫기</button>
              </div>
            </div>
        )}

        <nav aria-label="현재 위치" className="mb-5 flex items-center gap-2 text-xs text-slate-500 sm:mb-7 sm:text-sm">
          <Link to="/products" className="transition hover:text-blue-700">상품 찾기</Link>
          <ChevronRight size={14} />
          <span className="truncate text-slate-800">{product.categoryName}</span>
        </nav>

        {/* [추가] 판매중지 안내 배너 */}
        {isPaused && (
            <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-5 py-3 text-sm font-medium text-amber-900">
              판매자가 현재 판매를 잠시 중지한 상품입니다.
            </div>
        )}

        <div className="mb-12 grid min-w-0 grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(400px,0.95fr)] lg:gap-12 xl:gap-16">
          {/* Left: Images */}
          <div className="min-w-0">
            <div className="group relative mb-3 aspect-[4/5] overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
              {mainImages.length > 0 ? (
                  <img src={mainImages[selectedImage]?.imageUrl} alt={product.productName} width={800} height={1000} fetchPriority="high" className="absolute inset-0 block h-full w-full object-cover" />
              ) : (
                  <div className="flex h-full w-full items-center justify-center text-sm text-slate-400">등록된 상품 이미지가 없습니다</div>
              )}
              {mainImages.length > 1 && (
                  <>
                    <button
                        onClick={() => goToImage(selectedImage - 1)}
                        aria-label="이전 상품 이미지"
                        className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/90 text-slate-800 shadow-sm transition hover:bg-white"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                        onClick={() => goToImage(selectedImage + 1)}
                        aria-label="다음 상품 이미지"
                        className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/90 text-slate-800 shadow-sm transition hover:bg-white"
                    >
                      <ChevronRight size={18} />
                    </button>
                    <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-slate-900/55 px-3 py-2">
                      {mainImages.map((_, i) => (
                          <button
                              key={i}
                              onClick={() => goToImage(i)}
                              aria-label={`${i + 1}번째 상품 이미지`}
                              className={`rounded-full transition-all ${i === selectedImage ? "h-1.5 w-5 bg-white" : "h-1.5 w-1.5 bg-white/55"}`}
                          />
                      ))}
                    </div>
                  </>
              )}
            </div>
            {mainImages.length > 1 && (
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                  {mainImages.map((img, i) => (
                      <button
                          key={img.productImageId}
                          onClick={() => goToImage(i)}
                          aria-label={`${i + 1}번째 상품 이미지 보기`}
                          className={`overflow-hidden rounded-xl border transition-colors ${selectedImage === i ? "border-blue-600 ring-2 ring-blue-100" : "border-slate-200 hover:border-slate-400"}`}
                      >
                        <img src={img.imageUrl} alt={`${product.productName} ${i + 1}`} className="block aspect-[4/5] w-full bg-slate-50 object-cover" />
                      </button>
                  ))}
                </div>
            )}
          </div>

          {/* Right: Product Info */}
          <div className="min-w-0">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  {isPaused && (
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">판매중지</span>
                  )}
                  {product.oemAvailable && (
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">OEM/ODM 가능</span>
                  )}
                  <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-600">{product.categoryName}</span>
                  {product.season && <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-600">{product.season}</span>}
                  {product.whiteLabel && (
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">화이트라벨</span>
                  )}
                  {/* 보유 인증서 뱃지 */}
                  {certBadgeKeys.map(key => (
                      <CertBadge key={key} certKey={key} />
                  ))}
                </div>
                <h1 className="mb-2 text-2xl font-bold leading-tight tracking-tight text-slate-950 sm:text-3xl">{product.productName}</h1>
                {product.productEngName && (
                    <p className="mb-2 text-sm text-slate-500">{product.productEngName}</p>
                )}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500">
                  <span className="font-semibold text-slate-800">{product.brandName}</span>
                </div>
              </div>
              {/* 하트 버튼 */}
              <button
                  onClick={handleHeartClick}
                  aria-label={isFavorite ? "찜 해제" : "찜하기"}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200 transition hover:border-blue-300 hover:bg-blue-50"
              >
                <Heart size={20} className={isFavorite ? "fill-blue-600 text-blue-600" : "text-slate-500"} />
              </button>
            </div>

            <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-3xl font-bold tracking-tight text-slate-950">₩{product.unitPrice.toLocaleString()}</span>
                <span className="text-sm text-slate-500">도매 단가</span>
              </div>
              <dl className="mb-5 mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200">
                {[
                  ["최소 발주", `${product.moq.toLocaleString()}개`],
                  ["예상 납기", product.leadTimeDays > 0 ? `${product.leadTimeDays}일` : "확인 필요"],
                  ["샘플", product.sampleAvailable ? "가능" : "불가"],
                ].map(([label, content]) => (
                  <div key={label} className="bg-slate-50 px-2 py-2.5 sm:px-3">
                    <dt className="text-xs text-slate-500">{label}</dt>
                    <dd className="mt-1 text-sm font-semibold text-slate-900">{content}</dd>
                  </div>
                ))}
              </dl>

              <div className="space-y-5">
                {/* 옵션 선택 — 그룹(옵션명)별로 벨류 버튼을 보여주는 방식. 구조화된 값이 없는 레거시 상품은 기존 플랫 버튼으로 폴백 */}
                {hasStructuredOptions ? (
                    <div className="space-y-4">
                      {[...optionGroupNames].sort((a, b) => Number(isColorOption(b)) - Number(isColorOption(a))).map(name => (
                          <div key={name}>
                            <label className="mb-2 block text-sm font-semibold text-slate-800">{name}</label>
                            <div className="flex flex-wrap gap-2">
                              {optionGroupValues[name].map(value => {
                                const isSelected = selectedValues[name] === value;
                                // [수정] 이 값을 선택했을 때 현재 다른 그룹 선택값들과 합쳐지는 조합의 옵션을 찾음
                                // → 존재 여부(exists) 판단과 추가금액 표시 모두 여기서 가져옴
                                const exactOption = findOptionForCandidate(name, value);
                                const candidateOption = exactOption ?? (isColorOption(name) ? product.options.find(option =>
                                  option.isActive !== false && option.optionValues.some(v => v.optionName === name && v.optionValue === value)
                                ) : null);
                                const exists = candidateOption != null && candidateOption.isActive !== false;
                                const swatch = isColorOption(name) && Object.hasOwn(colorSwatches, value) ? colorSwatches[value] : null;
                                return (
                                    <button
                                        key={value}
                                        type="button"
                                        disabled={!exists}
                                        aria-pressed={isSelected}
                                        onClick={() => { if (candidateOption) selectOptionValue(name, candidateOption); }}
                                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                                            isSelected
                                        ? "border-[#416fc6] bg-[#416fc6] text-white"
                                                : exists
                                                    ? "border-slate-200 text-slate-700 hover:border-blue-500 hover:text-blue-700"
                                                    : "cursor-not-allowed border-slate-200 text-slate-400 opacity-40"
                                        }`}
                                    >
                                      {swatch && <span aria-hidden="true" className="size-3.5 rounded-full border border-slate-400/50" style={{backgroundColor: swatch}}/>}
                                      {value}
                                      {/* [수정] 이 조합의 추가금액을 버튼 옆에 괄호로 표시 (0원이면 표시 안 함, 마이너스는 -₩ 로 표시) */}
                                      {exists && candidateOption!.additionalPrice !== 0 && (
                                          <span className="ml-1 opacity-70">
                                            ({candidateOption!.additionalPrice > 0 ? "+" : "-"}₩{Math.abs(candidateOption!.additionalPrice).toLocaleString()})
                                          </span>
                                      )}
                                    </button>
                                );
                              })}
                            </div>
                          </div>
                      ))}
                      {selectedOption ? (
                          <p className="text-xs text-slate-500">
                            재고 수량: {selectedOption.stockQuantity.toLocaleString()}
                            {selectedOption.additionalPrice !== 0 && (
                                <> · 추가금 {selectedOption.additionalPrice > 0 ? "+" : "-"}₩{Math.abs(selectedOption.additionalPrice).toLocaleString()}</>
                            )}
                          </p>
                      ) : (
                          <p className="text-xs text-red-500">선택하신 조합은 현재 판매하지 않는 옵션입니다.</p>
                      )}
                    </div>
                ) : (
                    product.options.length > 0 && (
                        <div>
                          <label className="mb-2 block text-sm font-semibold text-slate-800">옵션 선택</label>
                          <div className="flex flex-wrap gap-2">
                            {product.options.map((opt, i) => (
                                <button
                                    key={opt.productOptionId}
                                    onClick={() => setSelectedOptionIdx(i)}
                                    className={`px-3 py-1.5 text-xs rounded border transition-colors ${
                                        selectedOptionIdx === i
                                            ? "border-[#416fc6] bg-[#416fc6] text-white"
                                            : "border-slate-200 text-slate-700 hover:border-blue-500 hover:text-blue-700"
                                    }`}
                                >
                                  {opt.optionLabel}
                                  {opt.additionalPrice !== 0 && (
                                      <span className="ml-1 opacity-70">
                                        ({opt.additionalPrice > 0 ? "+" : "-"}₩{Math.abs(opt.additionalPrice).toLocaleString()})
                                      </span>
                                  )}
                                </button>
                            ))}
                          </div>
                          {selectedOption && (
                              <p className="mt-2 text-xs text-slate-500">재고 수량: {selectedOption.stockQuantity.toLocaleString()}</p>
                          )}
                        </div>
                    )
                )}

                <div>
                  <label htmlFor="product-order-quantity" className="mb-2 block text-sm font-semibold text-slate-800">주문 수량</label>
                  <div className="inline-grid grid-cols-[42px_70px_42px] overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <button type="button" aria-label="수량 줄이기" disabled={quantity <= product.moq} onClick={() => updateQuantity(-1)}
                        className="grid h-11 place-items-center bg-slate-50 text-slate-700 hover:bg-blue-50 disabled:cursor-default disabled:text-slate-300">
                      <Minus size={16}/>
                    </button>
                    <input id="product-order-quantity" type="number" inputMode="numeric" min={product.moq} step={1}
                        value={quantity || ""} onChange={event => setQuantity(Math.max(0, Number.parseInt(event.target.value, 10) || 0))}
                        onBlur={() => setQuantity(current => Math.max(product.moq, current))}
                        className="min-w-0 appearance-none border-x border-slate-200 text-center font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"/>
                    <button type="button" aria-label="수량 늘리기" disabled={!!selectedOption && quantity >= selectedOption.stockQuantity}
                        onClick={() => updateQuantity(1)} className="grid h-11 place-items-center bg-slate-50 text-slate-700 hover:bg-blue-50 disabled:cursor-default disabled:text-slate-300">
                      <Plus size={16}/>
                    </button>
                  </div>
                  {selectedOption && quantity > selectedOption.stockQuantity && (
                    <p className="mt-2 text-xs text-rose-700">선택한 옵션의 재고를 초과했어요.</p>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                  <span className="text-sm text-slate-500">예상 상품 금액</span>
                  <span className="text-2xl font-bold tracking-tight text-slate-950">₩{total.toLocaleString()}</span>
                </div>

                {purchaseError && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{purchaseError}</p>}
                <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                  {isPaused ? (
                      <button
                          type="button"
                          disabled
                          className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-100 py-3.5 font-semibold text-slate-400 sm:col-span-2"
                      >
                        현재 판매중인 상품이 아닙니다.
                      </button>
                  ) : (
                      <>
                        <button
                            type="button"
                            onClick={() => void addProductToCart()}
                            disabled={isAddingToCart || !orderable}
                            className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-blue-700 bg-white py-3.5 font-semibold text-blue-800 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <ShoppingCart size={18} />
                          {isAddingToCart ? "담는 중..." : "장바구니 담기"}
                        </button>
                        <button type="button" onClick={() => void addProductToCart(true)} disabled={isAddingToCart || !orderable}
                            className="flex min-h-12 items-center justify-center rounded-xl bg-[#416fc6] py-3.5 font-semibold text-white transition hover:bg-[#355ba5] disabled:cursor-not-allowed disabled:opacity-60">
                          바로 구매하기
                        </button>
                      </>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                { icon: <Shield size={18} />, label: "결제 안내", desc: "결제 전 금액 확인" },
                { icon: <Truck size={18} />, label: "배송 안내", desc: "상품별 예상 납기" },
                { icon: <Award size={18} />, label: "샘플 확인", desc: product.sampleAvailable ? "샘플 제공 가능" : "샘플 제공 불가" },
              ].map((item, i) => (
                  <div key={i} className="rounded-xl border border-slate-200 bg-white p-3 text-center">
                    <div className="mb-1 flex justify-center text-blue-700">{item.icon}</div>
                    <div className="text-xs font-semibold text-slate-800">{item.label}</div>
                    <div className="text-[10px] text-slate-500">{item.desc}</div>
                  </div>
              ))}
            </div>
          </div>
        </div>

        {/* Detail Section */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-4 sm:px-8">
            <h2 className="text-lg font-semibold tracking-tight text-slate-950">상품 상세 정보</h2>
          </div>
          {demoKey && demoProductEditorial[demoKey] ? (
            <div className="mx-auto max-w-[880px]">
              <section className="px-6 py-10 sm:px-12 sm:py-14">
                <h3 className="text-2xl font-semibold tracking-tight text-slate-950">상품 소개</h3>
                {product.description?.trim() && (
                  <p className="mt-5 max-w-2xl whitespace-pre-line text-base leading-8 text-slate-700">{product.description}</p>
                )}
                <p className="mt-4 max-w-2xl text-base leading-8 text-slate-700">
                  {demoProductEditorial[demoKey]}
                </p>
              </section>
              <img src={`/demo/products/${demoKey}-model.webp`} alt={`${product.productName} 착용 참고 사진`} className="block h-auto w-full" />
              <img src={`/demo/products/${demoKey}-detail.webp`} alt={`${product.productName} 소재와 디자인 확대 참고 사진`} loading="lazy" className="block h-auto w-full" />
              <section className="px-6 py-10 sm:px-12 sm:py-14">
                <h3 className="text-2xl font-semibold tracking-tight text-slate-950">소재와 발주 정보</h3>
                <dl className="mt-6 grid grid-cols-1 gap-x-10 sm:grid-cols-2">
                  {[
                    { label: "주요 소재", value: product.mainMaterial },
                    { label: "시즌", value: product.season },
                    { label: "최소 발주량", value: product.moq != null ? product.moq.toLocaleString() : null },
                    { label: "납기", value: product.leadTimeDays ? `${product.leadTimeDays}일` : null },
                    { label: "샘플 제공", value: product.sampleAvailable ? "가능" : "불가" },
                    { label: "OEM/ODM", value: product.oemAvailable ? "가능" : "불가" },
                  ].filter(item => item.value).map(({ label, value }) => (
                    <div key={label} className="flex items-baseline justify-between gap-4 border-b border-slate-200 py-4">
                      <dt className="text-sm text-slate-500">{label}</dt>
                      <dd className="text-base font-medium text-slate-900">{value}</dd>
                    </div>
                  ))}
                </dl>
                {product.careInstruction && (
                  <div className="mt-9">
                    <h4 className="text-lg font-semibold text-slate-900">관리 방법</h4>
                    <p className="mt-2 whitespace-pre-line text-base leading-8 text-slate-700">{product.careInstruction}</p>
                  </div>
                )}
              </section>
            </div>
          ) : (
          <div className="mx-auto max-w-[760px]">
            {mainImages.filter((image, index, images) =>
              images.findIndex(item => item.imageUrl === image.imageUrl) === index
            ).slice(0, detailsExpanded ? undefined : 2).map((image, index) => (
              <img
                key={image.imageUrl}
                src={image.imageUrl}
                alt={`${product.productName} 상세 사진 ${index + 1}`}
                loading="lazy"
                className="block h-auto w-full"
              />
            ))}
            <button
              type="button"
              aria-expanded={detailsExpanded}
              onClick={() => setDetailsExpanded(value => !value)}
              className="flex w-full items-center justify-center gap-2 border-y border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              {detailsExpanded ? "상품 정보 접기" : "상품 정보 더보기"}
              {detailsExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            {detailsExpanded && (
              <div className="space-y-6 px-5 py-6 sm:px-8">
                {product.description?.trim() && (
                  <p className="whitespace-pre-line text-sm leading-7 text-slate-700">{product.description}</p>
                )}
                <dl className="divide-y divide-slate-100 border-y border-slate-200 text-sm">
                  {[
                    { label: "주요 소재", value: product.mainMaterial },
                    { label: "시즌", value: product.season },
                    { label: "최소 발주량", value: product.moq != null ? product.moq.toLocaleString() : null },
                    { label: "납기", value: product.leadTimeDays ? `${product.leadTimeDays}일` : null },
                    { label: "샘플 제공", value: product.sampleAvailable ? "가능" : "불가" },
                    { label: "OEM/ODM", value: product.oemAvailable ? "가능" : "불가" },
                    { label: "관리 방법", value: product.careInstruction },
                  ].filter(item => item.value).map(({ label, value }) => (
                    <div key={label} className="flex gap-5 py-3">
                      <dt className="w-24 shrink-0 text-slate-500">{label}</dt>
                      <dd className="whitespace-pre-line text-slate-800">{value}</dd>
                    </div>
                  ))}
                </dl>
                {product.productUrl && (
                  <details className="text-sm text-slate-700">
                    <summary className="cursor-pointer font-medium">첨부 상품 자료</summary>
                    <iframe src={product.productUrl} title="첨부 상품 자료" className="mt-3 h-[600px] w-full rounded-lg border border-slate-200" />
                  </details>
                )}
              </div>
            )}
          </div>
          )}
          <div className="border-t border-slate-200 p-5 sm:p-8">
            {/* 공급업체 정보 */}
            <div>
              <h3 className="mb-4 flex items-center gap-2 font-bold text-slate-900">
                <Award size={18} className="text-blue-700" />
                공급업체 정보
              </h3>
              <div className="rounded-2xl border border-blue-100 bg-[#f8faff] p-5 shadow-sm sm:p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h4 className="mb-1 text-lg font-bold text-slate-950">{product.brandName}</h4>
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700"><Award size={13} /> 등록된 브랜드</div>
                  </div>
                </div>
                <div className="mb-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                  <div className="flex gap-2">
                    <span className="flex w-24 items-center gap-1 text-slate-500"><MapPin size={14} />카테고리</span>
                    <span className="font-medium text-slate-800">{product.categoryName}</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="flex w-24 items-center gap-1 text-slate-500"><Phone size={14} />OEM/ODM</span>
                    <span className="font-medium text-slate-800">{product.oemAvailable ? "가능" : "불가"}</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="flex w-24 items-center gap-1 text-slate-500"><Mail size={14} />샘플</span>
                    <span className="font-medium text-slate-800">{product.sampleAvailable ? "제공 가능" : "불가"}</span>
                  </div>
                </div>
                <Link
                    to={`/suppliers/${product.brandId}`}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-blue-700 bg-white py-3 text-sm font-semibold text-blue-800 transition-colors hover:bg-blue-50"
                >
                  공급업체 페이지 방문
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
  );
}
