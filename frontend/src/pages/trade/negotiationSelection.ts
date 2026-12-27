type NegotiationTarget = { type: "QUOTE" | "CONTRACT"; id: number };
type NegotiationIdentity = {
  negotiationId: number;
  negotiationType: "QUOTE" | "CONTRACT";
  quoteId: number | null;
  contractId: number | null;
  linkedNegotiationId: number | null;
};

// 재견적은 최초 견적에 연결된 하나의 협의로 관리된다.
export async function resolveRootQuoteId(
  quoteId: number,
  fetchParentId: (id: number) => Promise<number | null>,
): Promise<number> {
  const visited = new Set<number>();
  let current = quoteId;
  while (!visited.has(current)) {
    visited.add(current);
    const parent = await fetchParentId(current);
    if (parent === null) return current;
    current = parent;
  }
  throw new Error("견적 이력을 확인할 수 없습니다.");
}

// 계약 협의와 묶여 목록에서 숨겨진 견적 협의는 연결된 대표 행으로 이동한다.
export function findNegotiationSelection(
  rows: NegotiationIdentity[],
  visibleRows: NegotiationIdentity[],
  target: NegotiationTarget,
): number | null {
  const match = rows.find(
    (row) => row.negotiationType === target.type
      && (target.type === "QUOTE" ? row.quoteId : row.contractId) === target.id,
  );
  if (!match) return null;
  if (visibleRows.some(row => row.negotiationId === match.negotiationId)) {
    return match.negotiationId;
  }
  return visibleRows.find(row => row.negotiationId === match.linkedNegotiationId)?.negotiationId ?? null;
}

export type { NegotiationTarget };
