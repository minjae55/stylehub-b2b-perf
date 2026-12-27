import test from "node:test";
import assert from "node:assert/strict";
import { findNegotiationSelection, resolveRootQuoteId } from "../src/pages/trade/negotiationSelection.ts";

const row = (negotiationId, quoteId, extra = {}) => ({
  negotiationId, quoteId, negotiationType: "QUOTE", contractId: null, linkedNegotiationId: null, ...extra,
});

test("새 협의 요청은 이전 선택이나 목록 첫 번째가 아닌 대상 견적의 협의를 선택한다", () => {
  const rows = [row(1, 30), row(2, 42)];
  assert.equal(findNegotiationSelection(rows, rows, { type: "QUOTE", id: 42 }), 2);
});

test("2차 이상 견적은 최초 견적 ID로 해당 협의를 찾는다", async () => {
  const parents = new Map([[43, 42], [42, 40], [40, null]]);
  const root = await resolveRootQuoteId(43, async id => parents.get(id));
  const rows = [row(1, 30), row(5, 40)];
  assert.equal(root, 40);
  assert.equal(findNegotiationSelection(rows, rows, { type: "QUOTE", id: root }), 5);
});

test("대상이 없으면 관계없는 협의를 선택하지 않는다", () => {
  const rows = [row(1, 30)];
  assert.equal(findNegotiationSelection(rows, rows, { type: "QUOTE", id: 42 }), null);
});

test("계약 협의와 통합된 견적 협의는 올바른 대표 행을 선택한다", () => {
  const quote = row(1, 30, { linkedNegotiationId: 2 });
  const contract = row(2, 30, { negotiationType: "CONTRACT", contractId: 8, linkedNegotiationId: 1 });
  assert.equal(findNegotiationSelection([quote, contract], [contract], { type: "QUOTE", id: 30 }), 2);
});
