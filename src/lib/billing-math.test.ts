import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateDocumentTotals,
  calculateGrossMarginRate,
  calculateLineAmount,
  calculateUnpaidBalance,
  integerDivideWithRounding,
} from "./billing-math.ts";

describe("金額・粗利計算コアエンジン", () => {
  it("小数数量 × 単価を整数円で正確に計算できる", () => {
    assert.equal(calculateLineAmount(1.5, 35000, "FLOOR"), 52500);
    assert.equal(calculateLineAmount(2.25, 1000, "FLOOR"), 2250);
    assert.equal(calculateLineAmount(0.333, 100, "FLOOR"), 33);
    assert.equal(calculateLineAmount(0.333, 100, "CEIL"), 34);
  });

  it("インボイス制度準拠: 税率ごとに合算してから1回だけ端数処理を行う", () => {
    const items = [
      { quantity: 1, unitPrice: 333, taxRate: 10 as const },
      { quantity: 1, unitPrice: 333, taxRate: 10 as const },
      { quantity: 1, unitPrice: 333, taxRate: 10 as const },
    ];

    const floored = calculateDocumentTotals(items, "FLOOR");
    assert.equal(floored.subtotal10, 999);
    assert.equal(floored.tax10, 99);
    assert.equal(floored.totalAmount, 1098);

    const rounded = calculateDocumentTotals(items, "ROUND");
    assert.equal(rounded.tax10, 100);
    assert.equal(rounded.totalAmount, 1099);
  });

  it("10%・8%・非課税の混在請求書を正しく区分計算できる", () => {
    const result = calculateDocumentTotals(
      [
        { quantity: 1, unitPrice: 450000, taxRate: 10 },
        { quantity: 2, unitPrice: 12500, taxRate: 10 },
        { quantity: 10, unitPrice: 540, taxRate: 8 },
        { quantity: 1, unitPrice: 30000, taxRate: 0 },
      ],
      "FLOOR"
    );

    assert.equal(result.subtotal10, 475000);
    assert.equal(result.tax10, 47500);
    assert.equal(result.subtotal8, 5400);
    assert.equal(result.tax8, 432);
    assert.equal(result.subtotalExempt, 30000);
    assert.equal(result.totalSubtotal, 510400);
    assert.equal(result.totalTax, 47932);
    assert.equal(result.totalAmount, 558332);
  });

  it("原価合計・粗利額・粗利率（%）を正確に計算できる", () => {
    const result = calculateDocumentTotals(
      [
        { quantity: 10, unitPrice: 32000, costUnitPrice: 20000, taxRate: 10 },
        { quantity: 1, unitPrice: 180000, costUnitPrice: 110000, taxRate: 10 },
      ],
      "FLOOR"
    );

    // 売上税抜: 320,000 + 180,000 = 500,000
    // 原価税抜: 200,000 + 110,000 = 310,000
    // 粗利額: 190,000 / 粗利率: 38.0%
    assert.equal(result.totalSubtotal, 500000);
    assert.equal(result.totalCost, 310000);
    assert.equal(result.grossProfit, 190000);
    assert.equal(result.grossMarginRate, 38);
    assert.deepEqual(result.lineCostAmounts, [200000, 110000]);
    assert.deepEqual(result.lineGrossProfits, [120000, 70000]);
  });

  it("値引きや赤字ケース・売上0円でも粗利率が安全に算出される", () => {
    assert.equal(calculateGrossMarginRate(0, 0), 0);
    assert.equal(calculateGrossMarginRate(300000, 100000), 33.3);
    assert.equal(calculateGrossMarginRate(300000, -30000), -10);

    const discounted = calculateDocumentTotals(
      [
        { quantity: 1, unitPrice: 200000, costUnitPrice: 140000, taxRate: 10 },
        { quantity: 1, unitPrice: -20000, costUnitPrice: 0, taxRate: 10 },
      ],
      "FLOOR"
    );
    // 売上180,000, 原価140,000, 粗利40,000 -> 22.2%
    assert.equal(discounted.grossProfit, 40000);
    assert.equal(discounted.grossMarginRate, 22.2);
  });

  it("分割入金の未入金残額と過入金を正確に判定できる", () => {
    const partial = calculateUnpaidBalance(1100000, [500000, 300000]);
    assert.equal(partial.paidAmount, 800000);
    assert.equal(partial.unpaidAmount, 300000);
    assert.equal(partial.isOverpaid, false);

    const paid = calculateUnpaidBalance(1100000, [500000, 600000]);
    assert.equal(paid.unpaidAmount, 0);
    assert.equal(paid.isOverpaid, false);

    const overpaid = calculateUnpaidBalance(100000, [120000]);
    assert.equal(overpaid.unpaidAmount, 0);
    assert.equal(overpaid.isOverpaid, true);
  });

  it("端数処理モード（FLOOR / ROUND / CEIL）が厳密に動作する", () => {
    assert.equal(integerDivideWithRounding(105, 10, "FLOOR"), 10);
    assert.equal(integerDivideWithRounding(105, 10, "ROUND"), 11);
    assert.equal(integerDivideWithRounding(101, 10, "CEIL"), 11);
  });
});
