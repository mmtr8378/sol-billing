import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const outputPath = path.join(rootDir, "AI_SHARE_BUNDLE.md");

const includedFiles = [
  "AI_HANDOFF.md",
  "package.json",
  "src/app/globals.css",
  "src/app/layout.tsx",
  "src/app/page.tsx",
  "src/lib/billing-math.ts",
  "src/lib/billing-math.test.ts",
  "src/lib/export-utils.ts",
  "src/lib/export-utils.test.ts",
  "src/lib/mock-data.ts",
  "src/components/SolLogo.tsx",
  "src/components/DashboardView.tsx",
  "src/components/DocumentComposerModal.tsx",
  "src/components/A4DocumentSheet.tsx",
  "src/components/ModuleViews.tsx",
];

function langFor(filePath) {
  if (filePath.endsWith(".ts") || filePath.endsWith(".tsx")) return "tsx";
  if (filePath.endsWith(".css")) return "css";
  if (filePath.endsWith(".json")) return "json";
  if (filePath.endsWith(".md")) return "markdown";
  return "";
}

const sections = [
  `# 合同会社Sol Home 見積・請求・入金管理アプリ — AI共有用フルバンドル`,
  `> 生成日時: ${new Date().toLocaleString("ja-JP")}\n> ※ このファイル1つを他のAI（ChatGPT / Claude / Gemini等）にアップロードまたは貼り付けるだけで、設計方針から全ソースコードまで正確に共有できます。\n`,
];

let includedCount = 0;

for (const relPath of includedFiles) {
  const absPath = path.join(rootDir, relPath);
  if (!fs.existsSync(absPath)) continue;
  const content = fs.readFileSync(absPath, "utf8");
  includedCount += 1;

  if (relPath === "AI_HANDOFF.md") {
    sections.push(content.trim());
    sections.push("\n---\n\n# 添付ソースコード一覧\n");
  } else {
    const lang = langFor(relPath);
    sections.push(`## \`${relPath}\`\n\n\`\`\`${lang}\n${content.trimEnd()}\n\`\`\`\n`);
  }
}

fs.writeFileSync(outputPath, sections.join("\n"), "utf8");
const sizeKb = (fs.statSync(outputPath).size / 1024).toFixed(1);
console.log(`Generated ${outputPath} (${includedCount} files, ${sizeKb} KB)`);
