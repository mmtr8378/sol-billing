import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildAccountantInvoiceCsv,
  buildAccountantJournalCsv,
  escapeCsvCell,
  groupInvoicesByMonth,
} from "./export-utils.ts";
import { buildDocument, MOCK_COMPANY } from "./mock-data.ts";

describe("月次税理士提出・CSV出力ユーティリティ", () => {
  const sampleDocs = [
    buildDocument({
      id: "inv-a",
      docType: "INVOICE",
      docNumber: "INV-202612-0001",
      title: "太陽光工事A",
      clientId: "c1",
      clientName: "株式会社テストA",
      issueDate: "2026-12-01",
      dueDate: "2026-12-31",
      status: "PAID",
      paidAmount: 110000,
      items: [
        { id: "l1", name: "太陽光工事", quantity: 1, unit: "式", unitPrice: 100000, costUnitPrice: 60000, taxRate: 10 },
      ],
    }),
    buildDocument({
      id: "inv-b",
      docType: "INVOICE",
      docNumber: "INV-202612-0002",
      title: "設備販売B",
      clientId: "c2",
      clientName: "テストB様",
      issueDate: "2026-12-15",
      dueDate: "2027-01-15",
      status: "SENT",
      paidAmount: 0,
      items: [
        { id: "l2", name: "標準品", quantity: 1, unit: "式", unitPrice: 200000, costUnitPrice: 120000, taxRate: 10 },
        { id: "l3", name: "軽減品", quantity: 1, unit: "式", unitPrice: 10000, costUnitPrice: 5000, taxRate: 8 },
      ],
    }),
    buildDocument({
      id: "est-ignore",
      docType: "ESTIMATE",
      docNumber: "EST-202612-0001",
      title: "見積書は月次請求集計に含めない",
      clientId: "c1",
      clientName: "株式会社テストA",
      issueDate: "2026-12-05",
      dueDate: "2026-12-25",
      status: "ISSUED",
      paidAmount: 0,
      items: [
        { id: "l4", name: "見積品目", quantity: 1, unit: "式", unitPrice: 500000, costUnitPrice: 300000, taxRate: 10 },
      ],
    }),
  ];

  it("請求書のみを月別に厳密集計できる（見積書は除外）", () => {
    const groups = groupInvoicesByMonth(sampleDocs);
    assert.equal(groups.length, 1);
    const dec = groups[0];
    assert.equal(dec.month, "2026-12");
    assert.equal(dec.count, 2);
    assert.equal(dec.subtotal10, 300000);
    assert.equal(dec.tax10, 30000);
    assert.equal(dec.subtotal8, 10000);
    assert.equal(dec.tax8, 800);
    assert.equal(dec.totalAmount, 340800);
    assert.equal(dec.paidAmount, 110000);
    assert.equal(dec.unpaidAmount, 230800);
  });

  it("税理士向け月次一覧CSVにUTF-8 BOM・インボイス区分が含まれ、原価/粗利は含まれない", () => {
    const [dec] = groupInvoicesByMonth(sampleDocs);
    const csv = buildAccountantInvoiceCsv(dec, MOCK_COMPANY);
    assert.equal(csv.startsWith("\uFEFF"), true);
    assert.match(csv, /INV-202612-0001/);
    assert.match(csv, /T1234567890123/);
    assert.match(csv, /合計,2件/);
    assert.doesNotMatch(csv, /原価|粗利/);
  });

  it("税理士向け仕訳CSVが税率区分（10%・8%）ごとに仕訳行を分割出力できる", () => {
    const [dec] = groupInvoicesByMonth(sampleDocs);
    const journal = buildAccountantJournalCsv(dec);
    const lines = journal.trim().split("\r\n");
    // ヘッダ1行 + inv-a(10%) 1行 + inv-b(10% + 8%) 2行 = 4行
    assert.equal(lines.length, 4);
    assert.match(journal, /課税売上10%/);
    assert.match(journal, /課税売上8%\(軽減\)/);
  });

  it("CSVセルの特殊文字・数式インジェクションを安全にエスケープできる", () => {
    assert.equal(escapeCsvCell('a,b"c'), '"a,b""c"');
    assert.equal(escapeCsvCell("=SUM(A1:A2)"), "'=SUM(A1:A2)");
  });
});
