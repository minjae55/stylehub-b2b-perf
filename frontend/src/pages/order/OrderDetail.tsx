import { type ReactNode, useEffect, useState } from "react";
import {toast} from "sonner";
import { Link, useNavigate, useParams } from "react-router";
import api from "@/api/axios";
import { orderThemeStyle } from "./orderTheme";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle,
  Clock,
  Download,
  FileText,
  FlaskConical,
  MapPin,
  Loader2,
  Package,
  PenLine,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
  Truck,
  X,
  XCircle,
} from "lucide-react";

type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "SAMPLE_PREPARING"
  | "SAMPLE_SHIPPED"
  | "SAMPLE_DELIVERED"
  | "SAMPLE_RENEGOTIATING"
  | "PREPARING"
  | "SHIPPED"
  | "DELIVERED"
  | "COMPLETED"
  | "CANCELED"
  | "DISPUTE"
  | "REFUNDED";

type OrderType = "GENERAL" | "SAMPLE" | "SOURCING";

type OrderItem = {
  id: number;
  productId: number;
  productOptionId?: number;
  name: string;
  optionSummary: string;
  material: string;
  quantity: number;
  unitPrice: number;
  image: string | null;
};

type StatusLog = {
  previousStatus?: OrderStatus;
  newStatus: OrderStatus;
  memo: string;
  changedBy: string;
  createdAt: string;
};

type TimelineStep = {
  status: OrderStatus;
  state: "completed" | "current" | "upcoming";
  log?: StatusLog;
};

type Order = {
  id: string;
  orderNo: string;
  orderType: OrderType;
  status: OrderStatus;
  createdAt: string;
  agreedAt?: string;
  buyerName: string;
  sellerName?: string;
  contractNo?: string;
  quoteNo?: string;
  paymentMethod: string;
  paidAt?: string;
  receiverName: string;
  receiverPhone: string;
  receiverZipcode: string;
  receiverAddress: string;
  receiverAddressDetail: string;
  receiverMemo?: string;
  senderName?: string;
  senderPhone?: string;
  carrier?: string;
  trackingNo?: string;
  deliveredAt?: string;
  subtotalAmount: number;
  platformFee: number;
  shippingFee: number | null;
  totalAmount: number;
  items: OrderItem[];
  logs: StatusLog[];
  issueMemo?: string;
};

type BuyerOrderDetailResponse = {
  orderId: number;
  orderNo: string;
  orderType: "NORMAL" | "READY" | "CUSTOM";
  isSample: boolean;
  orderStatus: OrderStatus;
  createdAt: string;
  buyerName: string;
  paymentMethod: "CORP_CARD" | "TRANSFER" | null;
  receiverName: string;
  receiverPhone: string;
  receiverZipcode: string | null;
  receiverAddress: string;
  receiverAddressDetail: string | null;
  receiverMemo: string | null;
  carrier: string | null;
  trackingNumber: string | null;
  deliveredAt: string | null;
  subtotalAmount: number;
  platformFee: number;
  shippingFee: number;
  totalAmount: number;
  items: Array<{
    orderItemId: number;
    productName: string;
    optionSummary: string | null;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    imageUrl: string | null;
    productOptionId: number | null;
  }>;
  logs: Array<{
    previousStatus: OrderStatus | null;
    newStatus: OrderStatus;
    memo: string;
    changedBy: string;
    createdAt: string;
  }>;
};

type DeliveryTrackingEvent = {
  time: string;
  status: {
    code: string;
    name: string;
  };
  description: string | null;
  location: string | { name?: string } | null;
};

type DeliveryTrackingResponse = {
  lastEvent: DeliveryTrackingEvent | null;
  events: DeliveryTrackingEvent[];
};

const statusConfig: Record<OrderStatus, { label: string; tone: string; icon: ReactNode }> = {
  PENDING: { label: "결제 대기", tone: "border-slate-200 bg-slate-50 text-slate-600", icon: <Clock size={14} /> },
  CONFIRMED: { label: "주문 확정", tone: "border-blue-200 bg-blue-50 text-blue-700", icon: <CheckCircle size={14} /> },
  SAMPLE_PREPARING: { label: "샘플 준비", tone: "border-amber-200 bg-amber-50 text-amber-700", icon: <FlaskConical size={14} /> },
  SAMPLE_SHIPPED: { label: "샘플 배송", tone: "border-amber-200 bg-amber-50 text-amber-700", icon: <Truck size={14} /> },
  SAMPLE_DELIVERED: { label: "샘플 수령", tone: "border-amber-200 bg-amber-50 text-amber-700", icon: <Package size={14} /> },
  SAMPLE_RENEGOTIATING: { label: "샘플 재협상", tone: "border-orange-200 bg-orange-50 text-orange-700", icon: <RotateCcw size={14} /> },
  PREPARING: { label: "출고 준비", tone: "border-blue-200 bg-blue-50 text-blue-700", icon: <Package size={14} /> },
  SHIPPED: { label: "배송 중", tone: "border-indigo-200 bg-indigo-50 text-indigo-700", icon: <Truck size={14} /> },
  DELIVERED: { label: "배송 완료", tone: "border-emerald-200 bg-emerald-50 text-emerald-700", icon: <CheckCircle size={14} /> },
  COMPLETED: { label: "거래 완료", tone: "border-emerald-200 bg-emerald-50 text-emerald-700", icon: <CheckCircle size={14} /> },
  CANCELED: { label: "취소", tone: "border-slate-300 bg-slate-100 text-slate-600", icon: <XCircle size={14} /> },
  DISPUTE: { label: "이의 제기", tone: "border-red-200 bg-red-50 text-red-700", icon: <AlertCircle size={14} /> },
  REFUNDED: { label: "환불 완료", tone: "border-slate-300 bg-slate-100 text-slate-600", icon: <RotateCcw size={14} /> },
};

const ORDER_PROGRESS_STATUSES: OrderStatus[] = [
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "SHIPPED",
  "DELIVERED",
  "COMPLETED",
];

const EXCEPTION_STATUSES: OrderStatus[] = [
  "DISPUTE",
  "CANCELED",
  "REFUNDED",
];

const typeConfig: Record<OrderType, { label: string; tone: string }> = {
  GENERAL: { label: "일반 주문", tone: "border-blue-200 bg-blue-50 text-blue-700" },
  SAMPLE: { label: "샘플 주문", tone: "border-amber-200 bg-amber-50 text-amber-700" },
  SOURCING: { label: "소싱 주문", tone: "border-blue-200 bg-blue-50 text-blue-700" },
};

const orders: Record<string, Order> = {
  "ORD-2024-0841": {
    id: "ORD-2024-0841",
    orderNo: "ORD-2024-0841",
    orderType: "GENERAL",
    status: "SHIPPED",
    createdAt: "2024.05.18 11:22",
    buyerName: "스타일위크",
    sellerName: "르블랑",
    quoteNo: "QUO-2024-0033",
    paymentMethod: "법인카드",
    paidAt: "2024.05.18 14:22",
    receiverName: "홍길동",
    receiverPhone: "010-1234-5678",
    receiverZipcode: "06234",
    receiverAddress: "서울특별시 강남구 테헤란로 123",
    receiverAddressDetail: "A동 5층",
    receiverMemo: "입고장 도착 시 연락 부탁드립니다.",
    senderName: "르블랑 물류팀",
    senderPhone: "02-1234-5678",
    carrier: "CJ대한통운",
    trackingNo: "598412873021",
    subtotalAmount: 1290000,
    platformFee: 64500,
    shippingFee: null,
    totalAmount: 1354500,
    items: [
      {
        id: 1,
        productId: 101,
        productOptionId: 1001,
        name: "여성 린넨 오버핏 블라우스",
        optionSummary: "아이보리 / S 10, M 30, L 20, XL 10",
        material: "린넨 혼방",
        quantity: 70,
        unitPrice: 12000,
        image: "https://images.unsplash.com/photo-1594938298603-c8148c4b4084?w=240&h=240&fit=crop",
      },
      {
        id: 2,
        productId: 102,
        productOptionId: 1002,
        name: "와이드 린넨 슬랙스",
        optionSummary: "베이지 / S 5, M 10, L 7, XL 3",
        material: "린넨 혼방",
        quantity: 25,
        unitPrice: 18000,
        image: "https://images.unsplash.com/photo-1509551388413-e18d0ac5d495?w=240&h=240&fit=crop",
      },
    ],
    logs: [
      { newStatus: "CONFIRMED", memo: "결제 완료로 주문이 확정되었습니다.", changedBy: "SYSTEM", createdAt: "2024.05.18 14:22" },
      { previousStatus: "CONFIRMED", newStatus: "PREPARING", memo: "셀러가 출고 준비를 시작했습니다.", changedBy: "SELLER", createdAt: "2024.05.19 09:15" },
      { previousStatus: "PREPARING", newStatus: "SHIPPED", memo: "송장번호가 등록되었습니다.", changedBy: "SELLER", createdAt: "2024.05.20 11:40" },
    ],
  },
  "ORD-2024-0855": {
    id: "ORD-2024-0855",
    orderNo: "ORD-2024-0855",
    orderType: "SAMPLE",
    status: "SAMPLE_DELIVERED",
    createdAt: "2024.05.16 09:00",
    buyerName: "스타일위크",
    sellerName: "데일리앤코",
    paymentMethod: "무통장 입금",
    paidAt: "2024.05.16 09:40",
    receiverName: "홍길동",
    receiverPhone: "010-1234-5678",
    receiverZipcode: "06234",
    receiverAddress: "서울특별시 강남구 테헤란로 123",
    receiverAddressDetail: "A동 5층",
    senderName: "데일리앤코",
    senderPhone: "031-456-7890",
    carrier: "CJ대한통운",
    trackingNo: "112837465099",
    subtotalAmount: 1500000,
    platformFee: 75000,
    shippingFee: 3000,
    totalAmount: 1578000,
    items: [
      {
        id: 3,
        productId: 103,
        name: "오버사이즈 코튼 셔츠",
        optionSummary: "화이트 / 샘플 확인 후 본 주문",
        material: "코튼",
        quantity: 100,
        unitPrice: 15000,
        image: "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=240&h=240&fit=crop",
      },
    ],
    logs: [
      { newStatus: "CONFIRMED", memo: "샘플 주문 결제가 완료되었습니다.", changedBy: "SYSTEM", createdAt: "2024.05.16 09:40" },
      { previousStatus: "CONFIRMED", newStatus: "SAMPLE_PREPARING", memo: "샘플 준비를 시작했습니다.", changedBy: "SELLER", createdAt: "2024.05.17 10:00" },
      { previousStatus: "SAMPLE_PREPARING", newStatus: "SAMPLE_SHIPPED", memo: "샘플이 발송되었습니다.", changedBy: "SELLER", createdAt: "2024.05.18 14:00" },
      { previousStatus: "SAMPLE_SHIPPED", newStatus: "SAMPLE_DELIVERED", memo: "샘플 배송이 완료되었습니다.", changedBy: "SYSTEM", createdAt: "2024.05.19 11:30" },
    ],
  },
  "ORD-2024-0901": {
    id: "ORD-2024-0901",
    orderNo: "ORD-2024-0901",
    orderType: "SOURCING",
    status: "SAMPLE_RENEGOTIATING",
    createdAt: "2024.05.20 14:00",
    buyerName: "스타일위크",
    sellerName: "르블랑 어패럴",
    contractNo: "CTR-2024-0901",
    quoteNo: "QUO-2024-0110",
    paymentMethod: "샘플 결제",
    paidAt: "2024.05.20 14:05",
    receiverName: "김민지",
    receiverPhone: "010-9876-5432",
    receiverZipcode: "17084",
    receiverAddress: "경기도 용인시 기흥구 중부대로 456",
    receiverAddressDetail: "B동 입고장",
    senderName: "르블랑 어패럴",
    senderPhone: "02-1234-9999",
    carrier: "한진택배",
    trackingNo: "384729103847",
    subtotalAmount: 2800000,
    platformFee: 140000,
    shippingFee: null,
    totalAmount: 2940000,
    issueMemo: "블루그레이 컬러 톤이 너무 밝아 한 단계 진한 톤으로 재제작 요청했습니다.",
    items: [
      {
        id: 4,
        productId: 201,
        name: "여성 린넨 오버핏 블라우스 (주문제작)",
        optionSummary: "아이보리 / 블루그레이 / 피치, 총 200벌",
        material: "린넨 혼방",
        quantity: 200,
        unitPrice: 14000,
        image: "https://images.unsplash.com/photo-1564257631407-4deb1f99d992?w=240&h=240&fit=crop",
      },
    ],
    logs: [
      { newStatus: "CONFIRMED", memo: "샘플 결제가 완료되었습니다.", changedBy: "SYSTEM", createdAt: "2024.05.20 14:05" },
      { previousStatus: "CONFIRMED", newStatus: "SAMPLE_PREPARING", memo: "셀러가 샘플 제작을 시작했습니다.", changedBy: "SELLER", createdAt: "2024.05.21 09:00" },
      { previousStatus: "SAMPLE_PREPARING", newStatus: "SAMPLE_SHIPPED", memo: "샘플이 발송되었습니다.", changedBy: "SELLER", createdAt: "2024.05.23 11:00" },
      { previousStatus: "SAMPLE_SHIPPED", newStatus: "SAMPLE_DELIVERED", memo: "샘플 수령이 완료되었습니다.", changedBy: "SYSTEM", createdAt: "2024.05.24 15:30" },
      { previousStatus: "SAMPLE_DELIVERED", newStatus: "SAMPLE_RENEGOTIATING", memo: "바이어가 샘플 수정 요청을 등록했습니다.", changedBy: "BUYER", createdAt: "2024.05.25 10:00" },
    ],
  },
  "ORD-2024-0807": {
    id: "ORD-2024-0807",
    orderNo: "ORD-2024-0807",
    orderType: "GENERAL",
    status: "COMPLETED",
    createdAt: "2024.05.02 11:00",
    agreedAt: "2024.05.07 10:00",
    buyerName: "스타일위크",
    sellerName: "데일리앤코",
    paymentMethod: "법인카드",
    paidAt: "2024.05.02 11:00",
    receiverName: "홍길동",
    receiverPhone: "010-1234-5678",
    receiverZipcode: "06234",
    receiverAddress: "서울특별시 강남구 테헤란로 123",
    receiverAddressDetail: "A동 5층",
    senderName: "데일리앤코",
    senderPhone: "031-456-7890",
    carrier: "CJ대한통운",
    trackingNo: "293847102938",
    subtotalAmount: 648000,
    platformFee: 32400,
    shippingFee: 3000,
    totalAmount: 683400,
    items: [
      {
        id: 5,
        productId: 104,
        name: "여성 봄 니트 가디건",
        optionSummary: "머스타드 / 라이트그레이, FREE",
        material: "아크릴 니트",
        quantity: 40,
        unitPrice: 16200,
        image: "https://images.unsplash.com/photo-1485968579580-b6d095142e6e?w=240&h=240&fit=crop",
      },
    ],
    logs: [
      { newStatus: "CONFIRMED", memo: "결제가 완료되었습니다.", changedBy: "SYSTEM", createdAt: "2024.05.02 11:00" },
      { previousStatus: "CONFIRMED", newStatus: "PREPARING", memo: "출고 준비를 시작했습니다.", changedBy: "SELLER", createdAt: "2024.05.03 09:00" },
      { previousStatus: "PREPARING", newStatus: "SHIPPED", memo: "배송이 시작되었습니다.", changedBy: "SELLER", createdAt: "2024.05.04 10:30" },
      { previousStatus: "SHIPPED", newStatus: "DELIVERED", memo: "배송이 완료되었습니다.", changedBy: "SYSTEM", createdAt: "2024.05.06 15:00" },
      { previousStatus: "DELIVERED", newStatus: "COMPLETED", memo: "바이어가 거래를 확정했습니다.", changedBy: "BUYER", createdAt: "2024.05.07 10:00" },
    ],
  },
  "ORD-2024-0780": {
    id: "ORD-2024-0780",
    orderNo: "ORD-2024-0780",
    orderType: "GENERAL",
    status: "DISPUTE",
    createdAt: "2024.04.15 10:00",
    buyerName: "스타일위크",
    sellerName: "라온어패럴",
    paymentMethod: "법인카드",
    paidAt: "2024.04.15 10:00",
    receiverName: "홍길동",
    receiverPhone: "010-1234-5678",
    receiverZipcode: "06234",
    receiverAddress: "서울특별시 강남구 테헤란로 123",
    receiverAddressDetail: "A동 5층",
    senderName: "라온어패럴",
    senderPhone: "02-8765-4321",
    carrier: "롯데택배",
    trackingNo: "192837465019",
    subtotalAmount: 945000,
    platformFee: 47250,
    shippingFee: 3000,
    totalAmount: 995250,
    issueMemo: "수령한 상품 중 M 사이즈 10장에서 봉제 불량이 발견되었습니다.",
    items: [
      {
        id: 6,
        productId: 105,
        name: "여성 베이직 오버핏 셔츠",
        optionSummary: "화이트 / 블랙, S 10, M 20, L 15, XL 5",
        material: "코튼",
        quantity: 50,
        unitPrice: 18900,
        image: "https://images.unsplash.com/photo-1562157873-818bc0726f68?w=240&h=240&fit=crop",
      },
    ],
    logs: [
      { newStatus: "CONFIRMED", memo: "결제가 완료되었습니다.", changedBy: "SYSTEM", createdAt: "2024.04.15 10:00" },
      { previousStatus: "CONFIRMED", newStatus: "SHIPPED", memo: "배송이 시작되었습니다.", changedBy: "SELLER", createdAt: "2024.04.16 11:00" },
      { previousStatus: "SHIPPED", newStatus: "DELIVERED", memo: "배송이 완료되었습니다.", changedBy: "SYSTEM", createdAt: "2024.04.18 16:00" },
      { previousStatus: "DELIVERED", newStatus: "DISPUTE", memo: "바이어가 불량 이의제기를 접수했습니다.", changedBy: "BUYER", createdAt: "2024.04.20 09:00" },
    ],
  },
  "ORD-2024-0791": {
    id: "ORD-2024-0791",
    orderNo: "ORD-2024-0791",
    orderType: "GENERAL",
    status: "CANCELED",
    createdAt: "2024.04.20 09:30",
    buyerName: "스타일위크",
    sellerName: "어반드레스",
    paymentMethod: "무통장 입금",
    paidAt: "2024.04.20 09:40",
    receiverName: "홍길동",
    receiverPhone: "010-1234-5678",
    receiverZipcode: "06234",
    receiverAddress: "서울특별시 강남구 테헤란로 123",
    receiverAddressDetail: "A동 5층",
    senderName: "어반드레스",
    senderPhone: "02-2222-1111",
    subtotalAmount: 675000,
    platformFee: 33750,
    shippingFee: 0,
    totalAmount: 708750,
    issueMemo: "내부 예산 변경으로 주문을 취소했습니다.",
    items: [
      {
        id: 7,
        productId: 106,
        name: "플리츠 미디 스커트",
        optionSummary: "블랙 / 베이지, S 15, M 20, L 10",
        material: "폴리",
        quantity: 45,
        unitPrice: 15000,
        image: "https://images.unsplash.com/photo-1583496661160-fb5886a13d27?w=240&h=240&fit=crop",
      },
    ],
    logs: [
      { newStatus: "CONFIRMED", memo: "결제가 완료되었습니다.", changedBy: "SYSTEM", createdAt: "2024.04.20 09:40" },
      { previousStatus: "CONFIRMED", newStatus: "CANCELED", memo: "바이어 요청으로 주문이 취소되었습니다.", changedBy: "BUYER", createdAt: "2024.04.21 13:20" },
    ],
  },
};

function formatPrice(value: number) {
  return `${value.toLocaleString()}원`;
}

function formatOrderDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value.replace("T", " ").slice(0, 16)
    : date.toLocaleString("ko-KR", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
}

function mapOrderType(response: BuyerOrderDetailResponse): OrderType {
  if (response.isSample) return "SAMPLE";
  if (response.orderType === "CUSTOM") return "SOURCING";
  return "GENERAL";
}

function mapPaymentMethod(paymentMethod: BuyerOrderDetailResponse["paymentMethod"]) {
  if (paymentMethod === "CORP_CARD") return "법인카드";
  if (paymentMethod === "TRANSFER") return "무통장 입금";
  return "결제 정보 없음";
}

function mapOrderDetailResponse(response: BuyerOrderDetailResponse): Order {
  return {
    id: String(response.orderId),
    orderNo: response.orderNo,
    orderType: mapOrderType(response),
    status: response.orderStatus,
    createdAt: formatOrderDate(response.createdAt),
    buyerName: response.buyerName,
    paymentMethod: mapPaymentMethod(response.paymentMethod),
    receiverName: response.receiverName,
    receiverPhone: response.receiverPhone,
    receiverZipcode: response.receiverZipcode ?? "-",
    receiverAddress: response.receiverAddress,
    receiverAddressDetail: response.receiverAddressDetail ?? "",
    receiverMemo: response.receiverMemo ?? undefined,
    carrier: response.carrier ?? undefined,
    trackingNo: response.trackingNumber ?? undefined,
    deliveredAt: response.deliveredAt ?? undefined,
    subtotalAmount: response.subtotalAmount,
    platformFee: response.platformFee,
    shippingFee: response.shippingFee,
    totalAmount: response.totalAmount,
    items: response.items.map((item) => ({
      id: item.orderItemId,
      productId: 0,
      productOptionId: item.productOptionId ?? undefined,
      name: item.productName,
      optionSummary: item.optionSummary ?? "옵션 정보 없음",
      material: "",
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      image: item.imageUrl,
    })),
    logs: response.logs.map((log) => ({
      previousStatus: log.previousStatus ?? undefined,
      newStatus: log.newStatus,
      memo: log.memo,
      changedBy: log.changedBy,
      createdAt: formatOrderDate(log.createdAt),
    })),
  };
}

function buildTimeline(order: Order): TimelineStep[] {
  const currentProgressIndex = ORDER_PROGRESS_STATUSES.indexOf(order.status);
  const loggedProgressIndex = order.logs.reduce((latestIndex, log) => {
    const index = ORDER_PROGRESS_STATUSES.indexOf(log.newStatus);
    return Math.max(latestIndex, index);
  }, -1);
  const reachedIndex = Math.max(currentProgressIndex, loggedProgressIndex);

  const steps = ORDER_PROGRESS_STATUSES.map((status, index): TimelineStep => {
    const log = [...order.logs].reverse().find((item) => item.newStatus === status);

    if (status === order.status) {
      return { status, state: "current", log };
    }

    return {
      status,
      state: index <= reachedIndex ? "completed" : "upcoming",
      log,
    };
  });

  if (EXCEPTION_STATUSES.includes(order.status)) {
    const log = [...order.logs].reverse().find(
      (item) => item.newStatus === order.status
    );
    steps.push({ status: order.status, state: "current", log });
  }

  return steps;
}

function buildOrderProgress(order: Order): TimelineStep[] {
  if (order.orderType !== "SAMPLE") return buildTimeline(order);

  const sequence: OrderStatus[] = [
    "PENDING",
    "CONFIRMED",
    "SAMPLE_PREPARING",
    "SAMPLE_SHIPPED",
    "SAMPLE_DELIVERED",
  ];
  const toSampleStatus = (status: OrderStatus) =>
    status === "PREPARING"
      ? "SAMPLE_PREPARING"
      : status === "SHIPPED"
        ? "SAMPLE_SHIPPED"
        : status === "DELIVERED"
          ? "SAMPLE_DELIVERED"
          : status;
  const currentStatus = toSampleStatus(order.status);
  const currentIndex = sequence.indexOf(currentStatus);
  const reachedIndex = order.logs.reduce((latestIndex, log) => {
    const index = sequence.indexOf(toSampleStatus(log.newStatus));
    return Math.max(latestIndex, index);
  }, currentIndex);
  const steps = sequence.map((status, index): TimelineStep => ({
    status,
    state:
      status === currentStatus
        ? "current"
        : index <= reachedIndex
          ? "completed"
          : "upcoming",
    log: [...order.logs].reverse().find((log) => toSampleStatus(log.newStatus) === status),
  }));

  if (order.status === "SAMPLE_RENEGOTIATING") {
    steps.push({
      status: order.status,
      state: "current",
      log: [...order.logs].reverse().find((log) => log.newStatus === order.status),
    });
  }

  return steps;
}

const TRACKING_STATUS_LABELS: Record<string, string> = {
  INFORMATION_RECEIVED: "배송 정보 접수",
  AT_PICKUP: "상품 인수",
  IN_TRANSIT: "배송 중",
  OUT_FOR_DELIVERY: "배송 출발",
  DELIVERED: "배송 완료",
  AVAILABLE_FOR_PICKUP: "수령 가능",
  ATTEMPT_FAIL: "배송 시도",
  EXCEPTION: "배송 예외",
};

function getTrackingStatusLabel(event: DeliveryTrackingEvent) {
  return TRACKING_STATUS_LABELS[event.status.code] ?? event.status.name;
}

// 리머지택배(테스트용 더미 캐리어)는 외부 API가 이벤트 설명을 항상 "DUMMY!"로 내려준다.
// 그대로 보여주면 이상해 보이므로, 그 경우엔 상태 코드 기반의 안내 문구로 대체한다.
const TRACKING_STATUS_DESCRIPTIONS: Record<string, string> = {
  INFORMATION_RECEIVED: "택배사가 배송 정보를 접수했습니다.",
  AT_PICKUP: "상품이 집화되어 배송을 준비하고 있습니다.",
  IN_TRANSIT: "상품이 배송 중입니다.",
  OUT_FOR_DELIVERY: "배송기사가 상품을 싣고 출발했습니다.",
  DELIVERED: "상품이 수령지에 배송 완료되었습니다.",
  AVAILABLE_FOR_PICKUP: "지정 장소에서 상품을 수령할 수 있습니다.",
  ATTEMPT_FAIL: "배송을 시도했으나 완료되지 못했습니다.",
  EXCEPTION: "배송 중 예외 상황이 발생했습니다.",
};

function getTrackingDescription(event: DeliveryTrackingEvent) {
  if (event.description && event.description !== "DUMMY!") {
    return event.description;
  }
  return TRACKING_STATUS_DESCRIPTIONS[event.status.code] ?? "";
}

function getTrackingLocation(location: DeliveryTrackingEvent["location"]) {
  if (!location) return "";
  if (typeof location === "string") return location;
  return location.name ?? "";
}

// tracking.events는 시간 오름차순으로 내려오는데, 캐리어(특히 테스트용 더미 캐리어)가
// 상태 변화 없이 같은 상태를 반복해서 찍어주는 경우가 많다. 의미 있는 "상태가 바뀐 시점"만
// 남기고, 같은 상태가 연속으로 반복되는 구간은 첫 등장만 남긴다.
function collapseTrackingEvents(
  events: DeliveryTrackingEvent[]
): DeliveryTrackingEvent[] {
  const collapsed: DeliveryTrackingEvent[] = [];
  for (const event of events) {
    const previous = collapsed[collapsed.length - 1];
    if (!previous || previous.status.code !== event.status.code) {
      collapsed.push(event);
    }
  }
  return collapsed;
}

// 실제 배송완료 시각은 주문 엔티티의 deliveredAt이 정답이다(셀러가 테스트용 배송완료 처리
// 버튼을 눌렀을 때도 함께 채워진다). 외부 배송조회 API의 이벤트가 아직 이를 반영하지 못했더라도
// (더미 캐리어의 폴링/동기화 지연 등) 화면에는 이 시각을 기준으로 "배송완료" 항목을 항상
// 보여준다.
function withDeliveredEvent(
  events: DeliveryTrackingEvent[],
  deliveredAt: string | null | undefined
): DeliveryTrackingEvent[] {
  if (!deliveredAt) return events;
  if (events.some((event) => event.status.code === "DELIVERED")) return events;

  return [
    ...events,
    {
      time: deliveredAt,
      status: { code: "DELIVERED", name: "배송 완료" },
      description: null,
      location: null,
    },
  ];
}

function getNextAction(order: Order) {
  switch (order.status) {
    case "SAMPLE_DELIVERED":
      return "샘플 확인 후 본 주문 진행 여부를 결정하세요.";
    case "SAMPLE_RENEGOTIATING":
      return "셀러가 샘플 수정 요청을 검토 중입니다.";
    case "SHIPPED":
      return "배송 추적 후 수령 상태를 확인하세요.";
    case "DELIVERED":
      return "상품 확인 후 거래 확정 또는 이의제기를 진행하세요.";
    case "DISPUTE":
      return "관리자 중재 및 셀러 답변을 기다리는 중입니다.";
    case "CANCELED":
      return "취소 처리된 주문입니다.";
    case "COMPLETED":
      return "거래가 완료되어 정산 대상이 되었습니다.";
    default:
      return "셀러의 다음 처리를 기다리는 중입니다.";
  }
}

export function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [tracking, setTracking] = useState<DeliveryTrackingResponse | null>(null);
  const [isTrackingLoading, setIsTrackingLoading] = useState(false);
  const [trackingError, setTrackingError] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);
  const [showDispute, setShowDispute] = useState(false);
  const [isReordering, setIsReordering] = useState(false);
  const [isDownloadingReceipt, setIsDownloadingReceipt] = useState(false);
  const [pageNotice, setPageNotice] = useState<
    { type: "success" | "error"; message: string } | null
  >(null);

  const handleReorder = async () => {
    if (!order) return;

    const reorderableItems = order.items.filter(
      (item): item is OrderItem & { productOptionId: number } =>
        typeof item.productOptionId === "number"
    );

    if (reorderableItems.length === 0) {
      toast.error("다시 담을 수 있는 상품이 없습니다. 판매가 종료됐거나 옵션이 변경된 상품일 수 있습니다.");
      return;
    }

    setIsReordering(true);

    try {
      const results = await Promise.allSettled(
        reorderableItems.map((item) =>
          api.post("/carts", {
            productOptionId: item.productOptionId,
            quantity: item.quantity,
            cartType: "NORMAL",
          })
        )
      );

      const failedCount = results.filter((result) => result.status === "rejected").length;
      const skippedCount = order.items.length - reorderableItems.length;

      if (failedCount === 0 && skippedCount === 0) {
        navigate("/cart");
        return;
      }

      const messages: string[] = [];
      if (failedCount > 0) {
        messages.push(`${failedCount}개 상품은 장바구니 담기에 실패했습니다.`);
      }
      if (skippedCount > 0) {
        messages.push(`${skippedCount}개 상품은 판매가 종료돼 담을 수 없습니다.`);
      }

      const succeededCount = reorderableItems.length - failedCount;
      if (succeededCount > 0) {
        messages.push(`나머지 ${succeededCount}개 상품은 장바구니에 담겼습니다.`);
        toast.warning(messages.join(" "));
        navigate("/cart");
      } else {
        toast.error(messages.join(" "));
      }
    } catch (reorderError) {
      console.error("다시 주문하기 실패", reorderError);
      toast.error("장바구니에 담는 중 오류가 발생했습니다.");
    } finally {
      setIsReordering(false);
    }
  };

  // PDF는 axios 공용 인스턴스(api)가 응답을 ApiResponse<T>로 가정하고 unwrap하기 때문에
  // 바이너리 응답과 맞지 않아, 계약서 PDF 다운로드와 동일하게 raw fetch로 직접 받는다.
  const handleDownloadReceipt = async () => {
    if (!order) return;

    try {
      setIsDownloadingReceipt(true);

      const response = await fetch(`/api/buyer/orders/${order.id}/receipt`, {
        method: "GET",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("주문 내역서를 생성하지 못했습니다.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `주문내역서-${order.orderNo}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (downloadError) {
      console.error("주문 내역서 다운로드 실패", downloadError);
      toast.error("주문 내역서를 다운로드하지 못했습니다. 다시 시도해주세요.");
    } finally {
      setIsDownloadingReceipt(false);
    }
  };

  useEffect(() => {
    const orderId = Number(id);

    if (!Number.isInteger(orderId) || orderId <= 0) {
      setError("올바르지 않은 주문 번호입니다.");
      setIsLoading(false);
      return;
    }

    const loadOrderDetail = async () => {
      try {
        setIsLoading(true);
        setError("");
        setTracking(null);
        setTrackingError("");

        const response = await api.get<BuyerOrderDetailResponse>(
          `/buyer/orders/${orderId}/detail`
        );

        setOrder(mapOrderDetailResponse(response));

        if (response.carrier && response.trackingNumber) {
          setIsTrackingLoading(true);

          try {
            const trackingResponse = await api.get<DeliveryTrackingResponse>(
              `/delivery/orders/${response.orderId}`
            );
            setTracking(trackingResponse);
          } catch (trackingLoadError) {
            console.error("배송 추적 조회 실패", trackingLoadError);
            setTrackingError("배송 이동 정보를 불러오지 못했습니다.");
          } finally {
            setIsTrackingLoading(false);
          }
        }
      } catch (loadError) {
        console.error("주문 상세 조회 실패", loadError);
        setError("주문 상세 정보를 불러오지 못했습니다.");
      } finally {
        setIsLoading(false);
      }
    };

    void loadOrderDetail();
  }, [id]);

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 text-sm font-semibold text-slate-500">
          <Loader2 size={20} className="animate-spin text-blue-700" />
          주문 상세 정보를 불러오는 중입니다.
        </div>
      </div>
    );
  }

  if (!order || error) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-16 text-center">
        <Package size={44} className="mx-auto mb-4 text-slate-300" />
        <h1 className="text-xl font-black text-slate-950">
          {error || "주문을 찾을 수 없습니다"}
        </h1>
        <Link to="/buyer/orders" className="mt-5 inline-flex rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white">
          주문 목록으로
        </Link>
      </div>
    );
  }

  const status = statusConfig[order.status];
  const type = typeConfig[order.orderType];

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8" style={orderThemeStyle}>
      <div className="mx-auto max-w-[1240px]">
        <button
          type="button"
          onClick={() =>
            window.history.length > 1
              ? navigate(-1)
              : navigate("/buyer/orders")
          }
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-blue-700"
        >
          <ArrowLeft size={16} />
          주문 목록으로 돌아가기
        </button>

        {pageNotice && (
          <div
            className={`mb-5 flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm font-semibold ${
              pageNotice.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            <span>{pageNotice.message}</span>
            <button
              type="button"
              onClick={() => setPageNotice(null)}
              className="text-xs font-bold"
            >
              닫기
            </button>
          </div>
        )}

        <header className="mb-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_12px_36px_rgba(24,45,84,0.045)]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Badge className={type.tone}>{type.label}</Badge>
                <Badge className={status.tone}>{status.icon}{status.label}</Badge>
                {order.contractNo && <Badge className="border-blue-200 bg-blue-50 text-blue-700">{order.contractNo}</Badge>}
                {order.quoteNo && <Badge className="border-slate-200 bg-slate-50 text-slate-600">{order.quoteNo}</Badge>}
              </div>
              <h1 className="font-mono text-2xl font-black text-slate-950">{order.orderNo}</h1>
              <p className="mt-2 text-sm text-slate-500">주문일 {order.createdAt}</p>
            </div>
            {order.orderType === "GENERAL" && (
              <button
                type="button"
                onClick={() => void handleReorder()}
                disabled={isReordering}
                className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:border-blue-200 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isReordering ? <Loader2 size={14} className="animate-spin" /> : <RotateCcw size={14} />}
                다시 주문하기
              </button>
            )}
          </div>
        </header>

        <section className="mb-5 overflow-hidden rounded-2xl border border-slate-200/80 bg-white px-4 py-5 shadow-[0_12px_36px_rgba(24,45,84,0.045)] sm:px-7">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-black text-slate-900">주문 진행</h2>
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${status.tone}`}>
              {status.icon}{status.label}
            </span>
          </div>
          <div className="mt-5 flex snap-x gap-0 overflow-x-auto pb-1">
            {buildOrderProgress(order).map((step, index, steps) => {
              const stepConfig = statusConfig[step.status];
              const isDone = step.state === "completed";
              const isCurrent = step.state === "current";

              return (
                <div key={`${step.status}-${index}`} className="relative min-w-[92px] flex-1 snap-start text-center sm:min-w-0">
                  {index < steps.length - 1 && (
                    <span className={`absolute left-[calc(50%+15px)] right-[calc(-50%+15px)] top-3 h-0.5 ${isDone ? "bg-blue-300" : "bg-slate-200"}`} />
                  )}
                  <span className={`relative z-10 mx-auto flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-black ${
                    isDone
                      ? "border-blue-600 bg-blue-600 text-white"
                      : isCurrent
                        ? "border-blue-600 bg-white text-blue-700 ring-4 ring-blue-50"
                        : "border-slate-200 bg-white text-slate-400"
                  }`}>
                    {isDone ? <CheckCircle size={13} /> : index + 1}
                  </span>
                  <span className={`mt-2 block px-1 text-[10px] font-bold sm:text-xs ${isCurrent ? "text-blue-700" : isDone ? "text-slate-700" : "text-slate-400"}`}>
                    {stepConfig.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <div className="space-y-5">
          <div>
            <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_12px_36px_rgba(24,45,84,0.045)]">
              <SectionTitle icon={<Package size={16} />} title="주문 상품" />
              <div className="space-y-5">
                {order.items.map((item) => (
                  <div key={item.id} className="grid gap-4 rounded-lg border border-slate-200 p-4 md:grid-cols-[88px_minmax(0,1fr)_160px] md:items-center">
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="h-22 w-22 h-[88px] w-[88px] rounded-lg border border-slate-100 object-cover" />
                    ) : (
                      <div className="flex h-[88px] w-[88px] items-center justify-center rounded-lg border border-slate-100 bg-slate-50 text-slate-300">
                        <Package size={24} />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-base font-black text-slate-950">{item.name}</p>
                      <p className="mt-1 text-sm leading-6 text-slate-500">{item.optionSummary}</p>
                      {item.material && (
                        <p className="mt-2 text-xs font-medium text-slate-500">
                          주요 소재 · {item.material}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-slate-500">
                        {item.quantity.toLocaleString()}개 x {formatPrice(item.unitPrice)}
                      </p>
                      <p className="mt-1 whitespace-nowrap text-lg font-black text-slate-950">
                        {formatPrice(item.quantity * item.unitPrice)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
            <main className="space-y-5">
            <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_12px_36px_rgba(24,45,84,0.045)] sm:p-6">
              <SectionTitle icon={<Truck size={16} />} title="진행 기록" />
              {order.logs.length > 0 ? (
                <div className="relative ml-1 border-l border-slate-200 pl-5">
                  {[...order.logs].reverse().map((log, index) => {
                    const logStatus = statusConfig[log.newStatus];
                    return (
                      <article key={`${log.newStatus}-${log.createdAt}-${index}`} className="relative pb-5 last:pb-0">
                        <span className={`absolute -left-[25px] top-1 flex h-3 w-3 items-center justify-center rounded-full border-2 ${index === 0 ? "border-blue-600 bg-blue-600 ring-4 ring-blue-50" : "border-slate-300 bg-white"}`} />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-sm font-extrabold text-slate-900">{logStatus.label}</h3>
                          <time className="text-xs font-medium text-slate-400">{log.createdAt}</time>
                        </div>
                        <p className="mt-1 text-sm leading-6 text-slate-600">{log.memo}</p>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <p className="rounded-xl bg-slate-50 px-4 py-5 text-sm text-slate-500">
                  아직 주문 처리 기록이 없습니다.
                </p>
              )}
            </section>

            {order.issueMemo && (
              <section className={`rounded-lg border p-5 shadow-sm ${order.status === "DISPUTE" ? "border-red-200 bg-red-50" : "border-orange-200 bg-orange-50"}`}>
                <SectionTitle icon={<AlertCircle size={16} />} title={order.status === "DISPUTE" ? "이의제기 내용" : "처리 메모"} />
                <p className={`text-sm font-semibold leading-6 ${order.status === "DISPUTE" ? "text-red-800" : "text-orange-800"}`}>
                  {order.issueMemo}
                </p>
              </section>
            )}
          </main>

          <aside className="space-y-5">
            <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <SectionTitle icon={<ReceiptText size={16} />} title="결제 요약" />
              <div className="space-y-3 text-sm">
                <SummaryRow label="상품 금액" value={formatPrice(order.subtotalAmount)} />
                <SummaryRow label="국내 배송비" value={order.shippingFee === null ? "착불" : formatPrice(order.shippingFee)} />
                <div className="border-t border-slate-100 pt-3">
                  <SummaryRow label="최종 결제 금액" value={formatPrice(order.totalAmount)} strong />
                </div>
                <SummaryRow label="결제 방식" value={order.paymentMethod} />
                <SummaryRow label="결제 일시" value={order.paidAt ?? "결제 일시 정보 없음"} />
              </div>
              <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 px-3 py-3 text-xs leading-5 text-slate-600">
                결제 대금은 거래 확정 전까지 안전하게 보관되며, 완료 후 셀러 정산 대상으로 전환됩니다.
              </div>
              <button
                type="button"
                onClick={() => void handleDownloadReceipt()}
                disabled={isDownloadingReceipt}
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:border-blue-200 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isDownloadingReceipt ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Download size={14} />
                )}
                {isDownloadingReceipt ? "생성 중..." : "주문 내역서 PDF"}
              </button>
            </section>

            <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <SectionTitle icon={<MapPin size={16} />} title="배송 정보" />
              <div className="space-y-3 text-sm">
                <SummaryRow label="수령인" value={`${order.receiverName} / ${order.receiverPhone}`} />
                <SummaryRow label="우편번호" value={order.receiverZipcode} />
                <InfoBlock label="배송지" value={`${order.receiverAddress} ${order.receiverAddressDetail}`} />
                {order.receiverMemo && <InfoBlock label="배송 요청사항" value={order.receiverMemo} />}
                {order.senderName && order.senderPhone && (
                  <SummaryRow label="발송인" value={`${order.senderName} / ${order.senderPhone}`} />
                )}
                {order.trackingNo && (
                  <>
                    <SummaryRow label="택배사" value={order.carrier ?? "-"} />
                    <SummaryRow label="송장번호" value={order.trackingNo} />
                    {order.deliveredAt && (
                      <SummaryRow label="배송완료" value={formatOrderDate(order.deliveredAt)} />
                    )}
                    <div className="mt-4 border-t border-slate-100 pt-4">
                      <p className="mb-3 text-xs font-black text-slate-500">
                        배송 이동 현황
                      </p>

                      {isTrackingLoading && (
                        <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-3 text-xs font-semibold text-slate-500">
                          <Loader2 size={14} className="animate-spin text-blue-700" />
                          배송 정보를 확인하고 있습니다.
                        </div>
                      )}

                      {!isTrackingLoading && trackingError && (
                        <div className="rounded-lg border border-red-100 bg-red-50 px-3 py-3 text-xs font-semibold text-red-600">
                          {trackingError}
                        </div>
                      )}

                      {!isTrackingLoading && (() => {
                        // 실제 배송완료 시각(order.deliveredAt)은 외부 배송조회 API의 이벤트
                        // 동기화가 늦어지더라도 항상 정확하므로, 여기에 없는 DELIVERED 이벤트가
                        // 있다면 보강해서 보여준다.
                        const meaningfulEvents = collapseTrackingEvents(
                          withDeliveredEvent(tracking?.events ?? [], order.deliveredAt)
                        );
                        if (meaningfulEvents.length === 0) return null;

                        const effectiveLastEvent = meaningfulEvents[meaningfulEvents.length - 1];
                        // 최신 이벤트(배송완료 등)가 가장 위로 오게 보여준다.
                        const reversedEvents = [...meaningfulEvents].reverse();

                        return (
                          <>
                            <div className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-3">
                              <div className="flex items-center justify-between gap-3">
                                <span className="font-black text-sky-800">
                                  {getTrackingStatusLabel(effectiveLastEvent)}
                                </span>
                                <span className="text-[11px] font-semibold text-sky-600">
                                  {formatOrderDate(effectiveLastEvent.time)}
                                </span>
                              </div>
                              {getTrackingDescription(effectiveLastEvent) && (
                                <p className="mt-1 text-xs leading-5 text-sky-700">
                                  {getTrackingDescription(effectiveLastEvent)}
                                </p>
                              )}
                            </div>

                            <div className="mt-3 space-y-0">
                              {reversedEvents.map((event, index) => (
                                <div
                                  key={`${event.time}-${event.status.code}-${index}`}
                                  className="relative flex gap-3 pb-4 last:pb-0"
                                >
                                  {index < reversedEvents.length - 1 && (
                                    <span className="absolute left-[5px] top-3 h-full w-px bg-slate-200" />
                                  )}
                                <span className="relative mt-1.5 h-3 w-3 shrink-0 rounded-full border-2 border-sky-400 bg-white" />
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center justify-between gap-1">
                                    <p className="text-xs font-black text-slate-700">
                                      {getTrackingStatusLabel(event)}
                                    </p>
                                    <p className="text-[11px] text-slate-400">
                                      {formatOrderDate(event.time)}
                                    </p>
                                  </div>
                                  {(getTrackingDescription(event) || getTrackingLocation(event.location)) && (
                                    <p className="mt-1 text-xs leading-5 text-slate-500">
                                      {[getTrackingDescription(event), getTrackingLocation(event.location)]
                                        .filter(Boolean)
                                        .join(" · ")}
                                    </p>
                                  )}
                                </div>
                              </div>
                              ))}
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </>
                )}
              </div>
            </section>
          </aside>
          </div>
        </div>

        {showConfirm && (
          <ConfirmModal
            title="거래를 확정하시겠습니까?"
            description="상품 수량과 하자 여부를 확인한 뒤 거래를 확정해 주세요. 확정 후 셀러 정산이 진행됩니다."
            confirmLabel="거래 확정"
            onClose={() => setShowConfirm(false)}
            onConfirm={() => {
              void (async () => {
                try {
                  await api.post(`/buyer/orders/${order.id}/complete`);
                  setShowConfirm(false);
                  setOrder((current) => (current ? { ...current, status: "COMPLETED" } : current));
                  setPageNotice({ type: "success", message: "거래가 확정되었습니다 감사합니다." });
                } catch (confirmError) {
                  console.error("거래 확정 실패", confirmError);
                  setPageNotice({ type: "error", message: "거래 확정에 실패했습니다." });
                }
              })();
            }}
          />
        )}

        {showDispute && (
          <DisputeModal
            onClose={() => setShowDispute(false)}
            onSubmit={() => {
              setShowDispute(false);
              setPageNotice({ type: "success", message: "요청이 접수되었습니다." });
            }}
          />
        )}
      </div>
    </div>
  );
}

function Badge({ children, className }: { children: ReactNode; className: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${className}`}>
      {children}
    </span>
  );
}

function SectionTitle({ icon, title }: { icon: ReactNode; title: string }) {
  return (
    <div className="mb-4 flex items-center gap-2">
      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700">{icon}</span>
      <h2 className="text-sm font-black text-slate-950">{title}</h2>
    </div>
  );
}

function SummaryRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-slate-500">{label}</span>
      <span className={`text-right ${strong ? "text-lg font-black text-blue-700" : "font-semibold text-slate-900"}`}>
        {value}
      </span>
    </div>
  );
}

function InfoBlock({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-bold text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-semibold leading-6 text-slate-900">{value}</p>
    </div>
  );
}

function ConfirmModal({
  title,
  description,
  confirmLabel,
  onClose,
  onConfirm,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <button type="button" onClick={onClose} className="absolute right-4 top-4 text-slate-400 transition hover:text-slate-900">
          <X size={20} />
        </button>
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-green-600">
          <CheckCircle size={26} />
        </div>
        <h3 className="text-lg font-black text-slate-950">{title}</h3>
        <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
        <div className="mt-5 flex gap-2">
          <button onClick={onClose} className="flex-1 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600">
            취소
          </button>
          <button onClick={onConfirm} className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700">
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function DisputeModal({ onClose, onSubmit }: { onClose: () => void; onSubmit: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <button type="button" onClick={onClose} className="absolute right-4 top-4 text-slate-400 transition hover:text-slate-900">
          <X size={20} />
        </button>
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
          <AlertCircle size={26} />
        </div>
        <h3 className="text-lg font-black text-slate-950">이의제기 접수</h3>
        <p className="mt-2 text-sm leading-6 text-slate-500">문제 유형과 요청 처리 방식을 선택하고 증빙 파일을 첨부합니다.</p>
        <div className="mt-4 space-y-3">
          <select className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600">
            <option>불량</option>
            <option>오배송</option>
            <option>수량 부족</option>
            <option>배송 문제</option>
            <option>기타</option>
          </select>
          <select className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600">
            <option>교환 요청</option>
            <option>환불 요청</option>
            <option>부분 환불 요청</option>
            <option>기타</option>
          </select>
          <textarea
            rows={4}
            placeholder="이의제기 내용을 입력하세요."
            className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600"
          />
          <div className="rounded-lg border-2 border-dashed border-slate-200 p-4 text-center text-xs font-semibold text-slate-500">
            증빙 파일 첨부
          </div>
        </div>
        <div className="mt-5 flex gap-2">
          <button onClick={onClose} className="flex-1 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600">
            취소
          </button>
          <button onClick={onSubmit} className="flex-1 rounded-lg bg-red-500 px-4 py-2.5 text-sm font-bold text-white">
            접수하기
          </button>
        </div>
      </div>
    </div>
  );
}
