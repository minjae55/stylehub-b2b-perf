import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { loadTossPayments } from "@tosspayments/tosspayments-sdk";
import api from "@/api/axios";
import { useAuthStore } from "@/store/useAuthStore";
import { orderThemeStyle } from "./orderTheme";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle,
  CreditCard,
  LockKeyhole,
  MapPin,
  Package,
  ReceiptText,
  ChevronDown,
  X,
} from "lucide-react";


type OrderItem = {
  id: number;
  name: string;
  optionLabel: string;
  price: number;
  quantity: number;
  image: string | null;
};

type CheckoutLocationState = {
  cartItemIds: number[];
  cartType: "NORMAL" | "SAMPLE";
};

type CheckoutPreviewResponse = {
  cartType: "NORMAL" | "SAMPLE";
  items: Array<{
    cartItemId: number;
    imageUrl: string | null;
    productName: string;
    optionLabel: string;
    unitPrice: number;
    quantity: number;
    totalPrice: number;
  }>;
  productAmount: number;
  shippingFee: number;
  totalAmount: number;
};

type OrderCheckoutResponse = {
  orderId: number;
  orderNo: string;
  items: Array<{
    orderItemId: number;
    imageUrl: string | null;
    productName: string;
    optionSummary: string | null;
    quantity: number;
    unitPrice: number;
    additionalPrice: number;
    totalPrice: number;
  }>;
  productAmount: number;
  shippingFee: number;
  totalAmount: number;
};

type MultiOrderCheckoutResponse = {
  orders: OrderCheckoutResponse[];
  productAmount: number;
  shippingFee: number;
  totalAmount: number;
};

type CheckoutInvalidItem = {
  cartItemId: number;
  productName: string;
  optionLabel: string;
  reasonCode: string;
  message: string;
  requestedQuantity: number;
  availableQuantity: number;
};

type CheckoutValidationErrorData = {
  invalidItems: CheckoutInvalidItem[];
};

type ApiErrorResponse<T = unknown> = {
  success: boolean;
  data?: T;
  message?: string;
  code?: string;
};

type OrderCreateResponse = {
  orderNos: string[];
  totalAmount: number;
};

type SampleOrderCreateResponse = {
  orderId: number;
  orderNo: string;
  totalAmount: number;
};

type ContractOrderCreateResponse = {
  orderId: number;
  orderNo: string;
  totalAmount: number;
};

type DeliveryAddress = {
  receiverName: any;
  addressId: number;
  addressName: string;
  zipcode: string;
  address: string;
  addressDetail: string;
  isDefault: boolean;
};

type AddressCreateRequest = {
  addressName: string;
  zipcode: string;
  address: string;
  addressDetail: string;
};

type SampleCheckoutResponse = {
  quoteId: number;
  quoteNo: string;
  items: {
    quoteItemId: number;
    productName: string;
    optionSummary: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }[];
  productAmount: number;
  shippingFee: number;
  totalAmount: number;
};

type ContractCheckoutResponse = {
  contractId: number;
  contractNo: string;
  items: {
    contractItemId: number;
    imageUrl: string | null;
    productName: string;
    optionSummary: string | null;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }[];
  productAmount: number;
  shippingFee: number;
  totalAmount: number;
};

const EMPTY_ADDRESS_FORM: AddressCreateRequest = {
  addressName: "",
  zipcode: "",
  address: "",
  addressDetail: "",
};


function formatPrice(value: number) {
  return `${value.toLocaleString()}원`;
}

export function Checkout() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const user = useAuthStore((state) => state.user);

  const checkoutState = location.state as CheckoutLocationState | null;

  const orderType = checkoutState?.cartType === "SAMPLE"
    ? "sample"
    : searchParams.get("type") ?? "ready";
  const orderIdsParam = searchParams.get("orderIds") ?? "";
  const orderIds = useMemo(
    () => orderIdsParam
      .split(",")
      .map(Number)
      .filter((orderId) => Number.isInteger(orderId) && orderId > 0),
    [orderIdsParam]
  );
  const quoteIdParam = searchParams.get("quoteId") ?? "";
  const quoteId = Number(quoteIdParam);
  const contractIdParam = searchParams.get("contractId") ?? "";
  const contractId = Number(contractIdParam);

  const isSampleQuoteCheckout =
    orderType === "sample" &&
    Number.isInteger(quoteId) &&
    quoteId > 0;


  const isOrderCheckout = orderIds.length > 0;
  const isContractCheckout =
    Number.isInteger(contractId) && contractId > 0;
  const isSample = orderType === "sample";

  const [checkoutPreview, setCheckoutPreview] = useState<CheckoutPreviewResponse | null>(null);
  const [existingOrderNumbers, setExistingOrderNumbers] = useState<string[]>([]);
  const [isPreviewLoading, setIsPreviewLoading] = useState(true);
  const [previewError, setPreviewError] = useState("");
  const [checkoutInvalidItems, setCheckoutInvalidItems] = useState<CheckoutInvalidItem[]>([]);
  const [addresses, setAddresses] = useState<DeliveryAddress[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<DeliveryAddress | null>(null);
  const [isAddressLoading, setIsAddressLoading] = useState(true);
  const [addressError, setAddressError] = useState("");
  const [addressForm, setAddressForm] = useState<AddressCreateRequest>(EMPTY_ADDRESS_FORM);
  const [isAddressSaving, setIsAddressSaving] = useState(false);
  const [addressSaveError, setAddressSaveError] = useState("");
  const [showAddressForm, setShowAddressForm] = useState(false);



  useEffect(() => {
    if (
      !isSampleQuoteCheckout &&
      !isOrderCheckout &&
      !isContractCheckout &&
      !checkoutState?.cartItemIds.length
    ) {
      setPreviewError("선택한 장바구니 상품이 없습니다.");
      setIsPreviewLoading(false);
      return;
    }

    const loadCheckoutPreview = async () => {
      try {
        setCheckoutInvalidItems([]);
        setPreviewError("");

        if (isSampleQuoteCheckout) {
          const response = await api.get<SampleCheckoutResponse>(
            `/checkout/quotes/${quoteId}/sample`
          );

          setCheckoutPreview({
            cartType: "SAMPLE",
            items: response.items.map((item) => ({
              cartItemId: item.quoteItemId,
              imageUrl: null,
              productName: item.productName,
              optionLabel: item.optionSummary,
              unitPrice: item.unitPrice,
              quantity: item.quantity,
              totalPrice: item.totalPrice,
            })),
            productAmount: response.productAmount,
            shippingFee: response.shippingFee,
            totalAmount: response.totalAmount,
          });
          return;
        }

        if (isContractCheckout) {
          const response = await api.get<ContractCheckoutResponse>(
            `/checkout/contracts/${contractId}`,
          );

          setCheckoutPreview({
            cartType: "NORMAL",
            items: response.items.map((item) => ({
              cartItemId: item.contractItemId,
              imageUrl: item.imageUrl,
              productName: item.productName,
              optionLabel: item.optionSummary ?? "옵션 정보 없음",
              unitPrice: item.unitPrice,
              quantity: item.quantity,
              totalPrice: item.totalPrice,
            })),
            productAmount: response.productAmount,
            shippingFee: response.shippingFee,
            totalAmount: response.totalAmount,
          });
          return;
        }

        if (isOrderCheckout) {
          const response = await api.post<MultiOrderCheckoutResponse>(
            "/checkout/orders/preview",
            { orderIds }
          );

          setExistingOrderNumbers(
            response.orders.map((order) => order.orderNo),
          );
          setCheckoutPreview({
            cartType: "NORMAL",
            items: response.orders.flatMap((order) =>
              order.items.map((item) => ({
                cartItemId: item.orderItemId,
                imageUrl: item.imageUrl,
                productName: item.productName,
                optionLabel: item.optionSummary ?? "옵션 정보 없음",
                unitPrice: item.unitPrice + item.additionalPrice,
                quantity: item.quantity,
                totalPrice: item.totalPrice,
              }))
            ),
            productAmount: response.productAmount,
            shippingFee: response.shippingFee,
            totalAmount: response.totalAmount,
          });
          return;
        }

        const currentCheckoutState = checkoutState;

        if (!currentCheckoutState?.cartItemIds.length) {
          setPreviewError("선택한 장바구니 상품이 없습니다.");
          return;
        }

        const response = await api.post<CheckoutPreviewResponse>("/checkout/preview", {
          cartItemIds: currentCheckoutState.cartItemIds,
          cartType: currentCheckoutState.cartType,
        });
        setCheckoutPreview(response);
      } catch (error) {
        const apiError = error as {
          response?: {
            status?: number;
            data?: ApiErrorResponse<CheckoutValidationErrorData>;
          };
        };
        const errorResponse = apiError.response?.data;
        const invalidItems = errorResponse?.data?.invalidItems ?? [];

        console.error(
          "Checkout 조회 실패",
          apiError.response?.status,
          JSON.stringify(errorResponse),
        );

        if (errorResponse?.code === "CHECKOUT_001" && invalidItems.length > 0) {
          setCheckoutInvalidItems(invalidItems);
          setPreviewError(errorResponse.message ?? "주문할 수 없는 장바구니 상품이 있습니다.");
          return;
        }

        if (isSampleQuoteCheckout) {
          setPreviewError(
            errorResponse?.message
              ?? (error instanceof Error ? error.message : null)
              ?? "샘플 결제 정보를 불러오지 못했습니다. 견적서를 다시 확인해주세요."
          );
        } else if (isOrderCheckout) {
          setPreviewError(
            "선택한 주문 정보를 불러오지 못했습니다. 주문 목록에서 다시 시도해주세요."
          );
        } else {
          setPreviewError(
            "주문 정보를 불러오지 못했습니다. 장바구니에서 다시 시도해주세요."
          );
        }
      } finally {
        setIsPreviewLoading(false);
      }
    };

    void loadCheckoutPreview();
  }, [
    checkoutState,
    contractId,
    isContractCheckout,
    isOrderCheckout,
    isSampleQuoteCheckout,
    orderIds,
    quoteId,
  ]);

  useEffect(() => {
    const loadAddresses = async () => {
      try {
        const response = await api.get<DeliveryAddress[]>("/checkout/address");
        setAddresses(response);
        setSelectedAddress(response.find((address) => address.isDefault) ?? null);
      } catch (error) {
        console.error("배송지 조회 실패", error);
        setAddressError("배송지 목록을 불러오지 못했습니다.");
      } finally {
        setIsAddressLoading(false);
      }
    };

    void loadAddresses();
  }, []);

  const orderItems: OrderItem[] = checkoutPreview
    ? checkoutPreview.items.map((item) => ({
        id: item.cartItemId,
        name: item.productName,
        optionLabel: item.optionLabel,
        price: item.unitPrice,
        quantity: item.quantity,
        image: item.imageUrl,
      }))
    : [];
  const [paymentMethod, setPaymentMethod] = useState<"wire" | "card">("wire");
  const [agreements, setAgreements] = useState({
    order: false,
    policy: false,
    privacy: false,
  });
  const agreeTerms = Object.values(agreements).every(Boolean);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [isPaymentLoading, setIsPaymentLoading] = useState(false);

  const subtotal = checkoutPreview?.productAmount
    ?? orderItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const shipping = checkoutPreview?.shippingFee
    ?? 0;
  const total = checkoutPreview?.totalAmount ?? subtotal + shipping;
  const shippingText = shipping === 0 ? "무료" : formatPrice(shipping);

  if (isPreviewLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-semibold text-slate-500">
        주문 정보를 확인하고 있습니다.
      </div>
    );
  }

  if (previewError) {
    const hasInvalidItems = checkoutInvalidItems.length > 0;

    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
          <AlertCircle size={36} className="mx-auto mb-4 text-red-500" />
          <p className="text-center text-base font-black text-slate-950">
            {hasInvalidItems ? "주문할 수 없는 상품이 있습니다." : previewError}
          </p>
          {hasInvalidItems ? (
            <>
              <p className="mt-2 text-center text-sm text-slate-500">
                아래 상품의 수량이나 옵션 상태를 확인한 뒤 다시 결제를 진행해주세요.
              </p>
              <div className="my-5 space-y-3">
                {checkoutInvalidItems.map((item) => (
                  <div
                    key={`${item.cartItemId}-${item.reasonCode}`}
                    className="rounded-lg border border-red-100 bg-red-50/60 p-4 text-left"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-950">{item.productName}</p>
                        <p className="mt-1 text-xs font-semibold text-slate-500">{item.optionLabel}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-white px-2 py-1 text-[11px] font-bold text-red-600">
                        {item.reasonCode}
                      </span>
                    </div>
                    <p className="mt-3 text-sm font-semibold text-red-700">{item.message}</p>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-500">
                      <span>요청 수량 {item.requestedQuantity.toLocaleString()}개</span>
                      <span>·</span>
                      <span>가능 수량 {item.availableQuantity.toLocaleString()}개</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="mb-5 mt-2 text-center text-sm font-semibold text-slate-700">{previewError}</p>
          )}
          <Link
            to={
              isSampleQuoteCheckout
                ? "/buyer/quotes"
                : isContractCheckout
                  ? "/buyer/contracts"
                  : isOrderCheckout
                    ? "/buyer/orders"
                    : "/cart"
            }
            className="mx-auto inline-flex items-center justify-center rounded-md bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
          >
            {isSampleQuoteCheckout
              ? "견적 목록으로 돌아가기"
              : "장바구니로 돌아가 수정하기"}
          </Link>
        </div>
      </div>
    );
  }
  const orderTypeLabel = isSample
    ? "샘플 주문"
    : isContractCheckout
      ? "계약 주문"
      : "일반 주문";

  const handleAddressFormChange = (field: keyof AddressCreateRequest, value: string) => {
    setAddressForm((previous) => ({ ...previous, [field]: value }));
  };

  const handleAddressSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!addressForm.addressName.trim() || !addressForm.address.trim()) {
      setAddressSaveError("배송지 이름과 주소를 입력해 주세요.");
      return;
    }

    try {
      setIsAddressSaving(true);
      setAddressSaveError("");

      const response = await api.post<DeliveryAddress>("/checkout/address", addressForm);
      setAddresses((previous) => [...previous, response]);
      setSelectedAddress(response);
      setAddressForm(EMPTY_ADDRESS_FORM);
      setShowAddressForm(false);
      setShowAddressModal(false);
    } catch (error) {
      console.error("배송지 등록 실패", error);
      setAddressSaveError("배송지를 등록하지 못했습니다.");
    } finally {
      setIsAddressSaving(false);
    }
  };
  const TOSS_CLIENT_KEY = import.meta.env.VITE_TOSS_CLIENT_KEY || "test_ck_GePWvyJnrKme6gpAnkz63gLzN97E";
  const handlePayment = async () => {
    if (!agreeTerms || !selectedAddress || isPaymentLoading) return;
    if (
      !isSampleQuoteCheckout
      && !isContractCheckout
      && !isOrderCheckout
      && !checkoutState?.cartItemIds.length
    ) {
      return;
    }

    if (
      (isSampleQuoteCheckout || isContractCheckout)
      && (!user?.name || !user.phone)
    ) {
      alert("배송을 위한 이름과 연락처를 회원정보에서 확인해 주세요.");
      return;
    }

    try {
      setIsPaymentLoading(true);

      let orderNumbers: string[];

      if (isSampleQuoteCheckout) {
        const sampleOrderResponse =
          await api.post<SampleOrderCreateResponse>("/buyer/orders/sample", {
            quoteId,
            addressId: selectedAddress.addressId,
            receiverName: user!.name,
            receiverPhone: user!.phone,
            receiverMemo: "",
            paymentMethod: paymentMethod === "card"
              ? "CORP_CARD"
              : "TRANSFER",
          });

        orderNumbers = [sampleOrderResponse.orderNo];
      } else if (isContractCheckout) {
        const contractOrderResponse =
          await api.post<ContractOrderCreateResponse>(
            "/buyer/orders/contract",
            {
              contractId,
              addressId: selectedAddress.addressId,
              receiverName: user?.name,
              receiverPhone: user?.phone,
              receiverMemo: "",
              paymentMethod: paymentMethod === "card"
                ? "CORP_CARD"
                : "TRANSFER",
            },
          );

        orderNumbers = [contractOrderResponse.orderNo];
      } else if (isOrderCheckout) {
        orderNumbers = existingOrderNumbers;
      } else {
        const orderResponse = await api.post<OrderCreateResponse>("/buyer/orders", {
          cartItemIds: checkoutState!.cartItemIds,
          addressId: selectedAddress.addressId,
          cartType: checkoutState!.cartType,
        });

        orderNumbers = orderResponse.orderNos;
      }

      if (orderNumbers.length > 0) {
        sessionStorage.setItem("pending_order_ids", JSON.stringify(orderNumbers));
      }

      // 토스 결제창에는 대표로 첫 번째 주문 번호를 던져줍니다. (realOrderNumber)
      const realOrderNumber = orderNumbers[0];

      if (!realOrderNumber) {
        alert("주문 번호를 발급받지 못했습니다.");
        return;
      }

      const tossPayments = await loadTossPayments(TOSS_CLIENT_KEY);
      const payment = tossPayments.payment({ customerKey: "ANONYMOUS" });

      const orderName = orderItems.length > 1
          ? `${orderItems[0].name} 외 ${orderItems.length - 1}건`
          : orderItems[0].name;

      const commonRequest = {
        amount: { currency: "KRW" as const, value: total },
        orderId: realOrderNumber, // 대표 주문번호
        orderName,
        successUrl: `${window.location.origin}/payment/success`,
        failUrl: `${window.location.origin}/payment/fail`,
        customerName: user?.name ?? "구매 담당자",
      };

      if (paymentMethod === "card") {
        await payment.requestPayment({
          method: "CARD",
          ...commonRequest,
        });
      } else {
        await payment.requestPayment({
          method: "VIRTUAL_ACCOUNT",
          ...commonRequest,
        });
      }

    } catch (error) {
      console.error("주문 생성 또는 결제 요청 실패:", error);
      alert("결제 처리 중 오류가 발생했습니다.");
    } finally {
      setIsPaymentLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8" style={orderThemeStyle}>
      <div className="mx-auto max-w-[1280px]">
        <Link
          to={
            isContractCheckout
              ? "/buyer/contracts"
              : isOrderCheckout
                ? "/buyer/orders"
                : "/cart"
          }
          className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-blue-700"
        >
          <ArrowLeft size={16} />
          {isContractCheckout
            ? "계약 목록으로 돌아가기"
            : isOrderCheckout
              ? "주문 목록으로 돌아가기"
              : "장바구니로 돌아가기"}
        </Link>

        <header className="mb-6 border-b border-slate-200 pb-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.12em] text-blue-700">
              </div>
              <h1 className="text-2xl font-black text-slate-950 md:text-3xl">주문 및 결제</h1>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                주문 상품과 배송 조건을 확인한 뒤 안전하게 결제를 완료하세요.
              </p>
            </div>
          </div>
        </header>

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_360px]">
          <main className="space-y-4">
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
                <div>
                  <h2 className="text-base font-bold text-slate-950">주문 상품 명세</h2>
                </div>
                <span className="shrink-0 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{orderItems.length}종</span>
              </div>
              <div aria-hidden="true" className="hidden border-b border-slate-100 bg-slate-50 px-5 py-2 text-xs font-semibold text-slate-500 sm:grid sm:grid-cols-[minmax(0,1fr)_100px_64px_110px] sm:gap-3">
                <span>상품 정보</span><span className="text-right">단가</span><span className="text-right">수량</span><span className="text-right">상품 금액</span>
              </div>
              <div className="divide-y divide-slate-100">
                {orderItems.map((item) => (
                  <article key={item.id} className="grid gap-3 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_100px_64px_110px] sm:items-center">
                    <div className="flex min-w-0 gap-3">
                      {item.image ? (
                        <img src={item.image} alt="" className="h-20 w-16 shrink-0 rounded-lg border border-slate-100 object-cover" />
                      ) : (
                        <div className="grid h-20 w-16 shrink-0 place-items-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400">
                          <Package size={20} aria-hidden="true" />
                        </div>
                      )}
                      <div className="min-w-0 self-center">
                        <h3 className="break-words text-sm font-bold text-slate-950">{item.name}</h3>
                        <p className="mt-1 break-words text-xs text-slate-500">{item.optionLabel}</p>
                      </div>
                    </div>
                    <dl className="grid grid-cols-3 gap-x-3 text-right text-xs sm:contents">
                      <div className="sm:text-right"><dt className="text-slate-500 sm:sr-only">단가</dt><dd className="mt-1 font-semibold text-slate-800 sm:mt-0">{formatPrice(item.price)}</dd></div>
                      <div className="sm:text-right"><dt className="text-slate-500 sm:sr-only">수량</dt><dd className="mt-1 font-semibold text-slate-800 sm:mt-0">{item.quantity.toLocaleString()}개</dd></div>
                      <div className="sm:text-right"><dt className="text-slate-500 sm:sr-only">상품 금액</dt><dd className="mt-1 font-bold text-slate-950 sm:mt-0">{formatPrice(item.price * item.quantity)}</dd></div>
                    </dl>
                  </article>
                ))}
              </div>
            </section>
            <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_12px_36px_rgba(24,45,84,0.045)] sm:p-6">
              <SectionTitle icon={<MapPin size={16} />} title="배송지 정보" />
              <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-4">
                {isAddressLoading ? (
                  <p className="text-sm font-semibold text-slate-500">배송지 목록을 불러오고 있습니다.</p>
                ) : selectedAddress ? (
                  <>
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="break-words text-sm font-bold text-slate-950">{selectedAddress.addressName}</span>
                        {selectedAddress.isDefault && <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-700">기본 배송지</span>}
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowAddressModal(true)}
                        className="shrink-0 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-300 hover:text-blue-700"
                      >
                        변경
                      </button>
                    </div>
                    <div className="rounded-lg border border-white bg-white p-4 shadow-sm">
                      <div className="grid gap-3 text-sm text-slate-700 md:grid-cols-2">
                        <InfoRow label="우편번호" value={selectedAddress.zipcode} />
                        <InfoRow label="주소" value={selectedAddress.address} className="md:col-span-2" />
                        <InfoRow label="상세주소" value={selectedAddress.addressDetail} className="md:col-span-2" />
                      </div>
                      <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
                        결제 완료 시 이 주소로 배송 정보가 확정됩니다.
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-between gap-3 rounded-lg bg-white p-4 shadow-sm">
                    <p className="text-sm font-semibold text-slate-600">
                      {addressError || "선택된 배송지가 없습니다."}
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowAddressModal(true)}
                      className="shrink-0 rounded-md bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700"
                    >
                      {addresses.length > 0 ? "배송지 선택" : "배송지 등록"}
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-4">
                <label className="mb-1.5 block text-sm font-bold text-slate-700">배송 요청사항</label>
                <textarea
                  placeholder="배송 시 요청사항을 입력하세요."
                  rows={3}
                  className="w-full resize-none rounded-md border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-3 focus:ring-blue-100"
                />
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_12px_36px_rgba(24,45,84,0.045)] sm:p-6">
              <SectionTitle icon={<CreditCard size={16} />} title="결제 방법" />
              <div className="grid gap-3 md:grid-cols-2">
                <PaymentMethodCard
                  active={paymentMethod === "wire"}
                  title="무통장 입금"
                  description="입금 확인 후 주문이 진행됩니다."
                  onClick={() => setPaymentMethod("wire")}
                />
                <PaymentMethodCard
                  active={paymentMethod === "card"}
                  title="법인카드 결제"
                  description="법인카드로 즉시 결제합니다."
                  onClick={() => setPaymentMethod("card")}
                />
              </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_12px_36px_rgba(24,45,84,0.045)]">
              <label className="flex cursor-pointer items-start gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(event) => {
                    const checked = event.target.checked;
                    setAgreements({
                      order: checked,
                      policy: checked,
                      privacy: checked,
                    });
                  }}
                  className="mt-1 size-5 rounded border-slate-300 accent-blue-600"
                />
                <span className="text-sm leading-6 text-slate-700">
                  <span className="font-black text-slate-950">
                    결제 필수 항목 전체 동의
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">
                    주문과 결제에 필요한 내용을 확인하고 모두 동의합니다.
                  </span>
                </span>
              </label>

              <div className="divide-y divide-slate-100 px-5">
                <AgreementRow
                  checked={agreements.order}
                  title="주문 상품·배송지·결제 금액 확인"
                  description="상품 금액, 배송비와 최종 결제 금액을 확인했습니다."
                  onChange={(checked) =>
                    setAgreements((previous) => ({ ...previous, order: checked }))
                  }
                />
                <AgreementRow
                  checked={agreements.policy}
                  title="구매 조건 및 취소·환불 정책 동의"
                  description="결제 전에는 주문을 취소할 수 있으며, 결제 완료 후 취소·환불은 별도 절차로 진행됨을 확인했습니다."
                  onChange={(checked) =>
                    setAgreements((previous) => ({ ...previous, policy: checked }))
                  }
                />
                <AgreementRow
                  checked={agreements.privacy}
                  title="개인정보 제3자 제공 동의"
                  description="상품 배송을 위해 수령 정보를 판매자와 배송사에 제공하는 데 동의합니다."
                  onChange={(checked) =>
                    setAgreements((previous) => ({ ...previous, privacy: checked }))
                  }
                />
              </div>
            </section>
          </main>

          <aside className="lg:sticky lg:top-6">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
                <h2 className="text-base font-black text-slate-950">주문 요약</h2>
              </div>

              <div className="space-y-3 px-5 py-4 text-sm">
                {orderItems.length === 1 && (
                  <div>
                    <p className="text-xs font-semibold text-slate-500">주문 상품</p>
                    <p className="mt-1 break-words font-bold text-slate-900">{orderItems[0].name}</p>
                  </div>
                )}
                {orderItems.length > 1 && (
                  <details className="group">
                    <summary className="cursor-pointer list-none">
                      <span className="block text-xs font-semibold text-slate-500">주문 상품</span>
                      <span className="mt-1 flex items-center gap-2 font-bold text-slate-900">
                        <span className="min-w-0 truncate">{orderItems[0].name}</span>
                        <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-blue-700">
                          외 {orderItems.length - 1}종 <ChevronDown size={14} className="transition group-open:rotate-180" aria-hidden="true" />
                        </span>
                      </span>
                    </summary>
                    <ul className="mt-2 max-h-32 space-y-1 overflow-y-auto border-l-2 border-slate-200 pl-3 text-xs text-slate-600">
                      {orderItems.map((item) => <li key={item.id} className="break-words">{item.name}</li>)}
                    </ul>
                  </details>
                )}
                <SummaryRow label="총 주문 수량" value={`${orderItems.reduce((sum, item) => sum + item.quantity, 0).toLocaleString()}개`} />
              </div>

              <div className="space-y-3 border-t border-slate-200 bg-slate-50/70 px-5 py-4 text-sm">
                <h3 className="text-xs font-bold text-slate-500">금액 내역</h3>
                <SummaryRow label="상품 금액" value={formatPrice(subtotal)} />
                <SummaryRow label="판매처별 배송비" value={shippingText} />
              </div>

              <div className="flex items-end justify-between border-t border-slate-200 px-5 pt-5">
                <div>
                  <p className="text-xs text-slate-500">최종 결제 금액</p>
                </div>
                <p className="whitespace-nowrap text-2xl font-bold text-slate-950">{formatPrice(total)}</p>
              </div>

              <div className="mx-5 mt-4 space-y-2 rounded-lg bg-slate-50 p-3 text-xs">
                <SummaryRow label="결제 방법" value={paymentMethod === "card" ? "법인카드" : "무통장 입금"} />
                <SummaryRow label="배송지" value={selectedAddress?.addressName ?? "선택 전"} />
              </div>

              <button
                type="button"
                disabled={!agreeTerms || !selectedAddress || isPaymentLoading}
                onClick={handlePayment}
                className={`mx-5 mb-5 mt-5 inline-flex w-[calc(100%_-_2.5rem)] items-center justify-center gap-2 rounded-md px-4 py-3.5 text-sm font-black transition ${
                  agreeTerms && selectedAddress && !isPaymentLoading
                    ? "bg-blue-600 text-white shadow-sm hover:bg-blue-700"
                    : "cursor-not-allowed bg-slate-100 text-slate-400"
                }`}
              >
                <LockKeyhole size={15} />
                {isPaymentLoading
                  ? "결제창을 불러오는 중..."
                  : !agreeTerms
                  ? "약관에 동의해 주세요"
                  : !selectedAddress
                    ? "배송지를 선택해 주세요"
                    : `${formatPrice(total)} 결제하기`}
              </button>

            </div>
          </aside>
        </div>

        {showAddressModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
            <div className="relative w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl">
              <button
                type="button"
                onClick={() => {
                  setShowAddressForm(false);
                  setAddressSaveError("");
                  setShowAddressModal(false);
                }}
                className="absolute right-5 top-5 text-slate-400 transition hover:text-slate-900"
              >
                <X size={20} />
              </button>

              <div className="mb-5 pr-8">
                <div className="mb-3 inline-flex items-center gap-2 rounded-md bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                  <MapPin size={13} />
                  배송지 변경
                </div>
                <h2 className="text-xl font-black text-slate-950">
                  {addresses.length === 0 || showAddressForm
                    ? "배송지를 등록하세요"
                    : "회사 배송지를 선택하세요"}
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {addresses.length === 0
                    ? "처음 등록한 배송지는 이번 주문의 수령지로 선택됩니다."
                    : "선택한 배송지는 이번 주문의 수령지로 적용됩니다."}
                </p>
              </div>

              {addresses.length === 0 || showAddressForm ? (
                <form className="space-y-4" onSubmit={handleAddressSubmit}>
                  {addresses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddressForm(false);
                        setAddressSaveError("");
                      }}
                      className="text-sm font-bold text-blue-700 transition hover:text-blue-800"
                    >
                      배송지 목록으로 돌아가기
                    </button>
                  )}
                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    등록된 배송지가 없습니다. 이번 주문에 사용할 배송지를 등록해 주세요.
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <AddressInput
                      label="배송지 이름"
                      value={addressForm.addressName}
                      placeholder="예: 본사, 물류창고"
                      onChange={(value) => handleAddressFormChange("addressName", value)}
                    />
                    <AddressInput
                      label="우편번호"
                      value={addressForm.zipcode}
                      placeholder="우편번호"
                      onChange={(value) => handleAddressFormChange("zipcode", value)}
                    />
                    <AddressInput
                      label="주소"
                      value={addressForm.address}
                      placeholder="도로명 주소"
                      onChange={(value) => handleAddressFormChange("address", value)}
                      className="sm:col-span-2"
                    />
                    <AddressInput
                      label="상세주소"
                      value={addressForm.addressDetail}
                      placeholder="동, 호수 등 상세주소"
                      onChange={(value) => handleAddressFormChange("addressDetail", value)}
                      className="sm:col-span-2"
                    />
                  </div>
                  {addressSaveError && (
                    <p className="text-sm font-semibold text-red-600">{addressSaveError}</p>
                  )}
                  <button
                    type="submit"
                    disabled={isAddressSaving}
                    className="w-full rounded-md bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isAddressSaving ? "등록 중..." : "배송지 등록하기"}
                  </button>
                </form>
              ) : (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => {
                      setAddressForm(EMPTY_ADDRESS_FORM);
                      setAddressSaveError("");
                      setShowAddressForm(true);
                    }}
                    className="w-full rounded-md border border-dashed border-blue-300 bg-blue-50 px-4 py-3 text-sm font-bold text-blue-700 transition hover:border-blue-500 hover:bg-blue-100"
                  >
                    새 배송지 등록
                  </button>
                  {addresses.map((address) => {
                    const isSelected = selectedAddress?.addressId === address.addressId;

                    return (
                      <button
                        key={address.addressId}
                        type="button"
                        onClick={() => {
                          setSelectedAddress(address);
                          setShowAddressForm(false);
                          setShowAddressModal(false);
                        }}
                        className={`w-full rounded-lg border p-4 text-left transition ${
                          isSelected
                            ? "border-2 border-blue-600 bg-blue-50"
                            : "border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-bold text-slate-950">{address.addressName}</p>
                              {address.isDefault && (
                                <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                                  기본
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-sm leading-6 text-slate-500">
                              [{address.zipcode}] {address.address} {address.addressDetail}
                            </p>
                          </div>
                          <span
                            className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                              isSelected ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 text-transparent"
                            }`}
                          >
                            <CheckCircle size={15} />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-500">
                결제 시 선택한 배송지가 주문 수령 정보로 저장됩니다.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SectionTitle({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="mb-4 flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-50 text-blue-700">
        {icon}
      </span>
      <h2 className="text-base font-black text-slate-950">{title}</h2>
    </div>
  );
}

function InfoRow({
  label,
  value,
  className = "",
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="text-xs font-bold text-slate-500">{label}</p>
      <p className="mt-0.5 font-semibold text-slate-900">{value}</p>
    </div>
  );
}

function AddressInput({
  label,
  value,
  placeholder,
  onChange,
  className = "",
}: {
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <label className={className}>
      <span className="mb-1.5 block text-xs font-bold text-slate-600">{label}</span>
      <input
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-md border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-3 focus:ring-blue-100"
      />
    </label>
  );
}

function PaymentMethodCard({
  active,
  title,
  description,
  onClick,
}: {
  active: boolean;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border p-4 text-left transition ${
        active ? "border-2 border-blue-600 bg-blue-50" : "border-slate-200 bg-white hover:border-blue-300"
      }`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`mt-0.5 flex h-4 w-4 items-center justify-center rounded-full border ${
            active ? "border-blue-600 bg-blue-600" : "border-slate-300"
          }`}
        >
          {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
        </span>
        <span>
          <span className="block text-sm font-bold text-slate-950">{title}</span>
          <span className="mt-1 block text-xs text-slate-500">{description}</span>
        </span>
      </div>
    </button>
  );
}

function AgreementRow({
  checked,
  title,
  description,
  onChange,
}: {
  checked: boolean;
  title: string;
  description: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 py-4">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 size-4 rounded border-slate-300 accent-blue-600"
      />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold text-slate-900">{title}</span>
          <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
            필수
          </span>
        </span>
        <span className="mt-1 block text-xs leading-5 text-slate-500">
          {description}
        </span>
      </span>
    </label>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-slate-500">{label}</span>
      <span className="font-semibold text-slate-900">{value}</span>
    </div>
  );
}
