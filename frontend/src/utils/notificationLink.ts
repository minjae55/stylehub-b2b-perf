import type {NotificationResponse} from "@/api/notification/notification.service";

export const tradeTones = {
  견적: "bg-blue-50 text-blue-800",
  협의: "bg-violet-50 text-violet-800",
  계약: "bg-amber-50 text-amber-800",
  주문: "bg-emerald-50 text-emerald-800",
  소싱: "bg-sky-50 text-sky-800",
} as const;

export type NotificationLink = {
  group: keyof typeof tradeTones;
  groupTone: string;
  href: string;
};

const link = (group: keyof typeof tradeTones, href: string): NotificationLink => ({group, groupTone: tradeTones[group], href});

// 회사 단위로 보내는 알림은 역할이 다른 사용자에게도 갈 수 있어, 열 수 없는 쪽 주소면 링크를 만들지 않는다
export function notificationLink(item: NotificationResponse, businessRole?: string | null): NotificationLink | undefined {
  const target = linkByType(item);
  if (!target) return undefined;
  if (businessRole === "BUYER" && target.href.startsWith("/seller")) return undefined;
  if (businessRole === "SELLER" && target.href.startsWith("/buyer")) return undefined;
  return target;
}

// 알림 종류마다 받는 쪽(구매자·판매자)이 정해져 있어 종류만으로 주소를 고른다. 참조 id가 없으면 목록으로 보낸다.
function linkByType(item: NotificationResponse): NotificationLink | undefined {
  const ref = (type: string) => (item.referenceType === type && item.referenceId ? item.referenceId : undefined);
  switch (item.type) {
    case "QUOTE_RECEIVED": {
      const id = ref("QUOTE");
      return link("견적", id ? `/buyer/quotes/${id}` : "/buyer/quotes?status=REVIEW");
    }
    case "CONTRACT_CREATED": {
      const id = ref("CONTRACT");
      return link("계약", id ? `/buyer/contracts/${id}/sign` : "/buyer/contracts");
    }
    case "ORDER_SHIPPED":
    case "ORDER_DELIVERED": {
      const id = ref("ORDER");
      const tab = item.type === "ORDER_SHIPPED" ? "SHIPPING" : "DELIVERED";
      return link("주문", id ? `/buyer/orders/${id}` : `/buyer/orders?tab=${tab}`);
    }
    case "QUOTE_NEGOTIATING":
      return link("협의", "/negotiations");
    case "SOURCING_ASSIGNED": {
      const id = ref("SOURCING");
      return link("소싱", id ? `/seller/sourcing-detail/${id}` : "/seller/sourcing-requests");
    }
    case "QUOTE_APPROVED":
    case "QUOTE_REJECTED": {
      const id = ref("QUOTE");
      const status = item.type === "QUOTE_APPROVED" ? "APPROVED" : "CLOSED";
      return link("견적", id ? `/seller/quotes/${id}` : `/seller/quotes?status=${status}`);
    }
    case "CONTRACT_SIGNED":
      return link("계약", "/seller/quotes?status=APPROVED");
    case "ORDER_CONFIRMED": {
      const id = ref("ORDER");
      return link("주문", id ? `/seller/orders/${id}` : "/seller/orders?status=CONFIRMED");
    }
    case "SAMPLE_REQUESTED": {
      const id = ref("ORDER");
      return link("주문", id ? `/seller/orders/${id}` : "/seller/orders");
    }
  }
}
