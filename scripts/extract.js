import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { PDFParse } from "pdf-parse";

const root = process.cwd();
const pdfPath = path.resolve(root, process.env.PDF_SOURCE || process.argv[2] || "resume.pdf");
const draftPath = path.resolve(root, process.env.EXTRACT_OUTPUT || process.argv[3] || path.join("drafts", "extracted-resume.txt"));

async function extractText(buffer) {
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    return result.text;
  } finally {
    await parser.destroy();
  }
}

async function main() {
  const buffer = await readFile(pdfPath);
  const extractedText = await extractText(buffer);

  const text = extractedText
    .replace(/\r\n/g, "\n")
    .replace(/So\u0000ware/g, "Software")
    .replace(/\u0000/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  await mkdir(path.dirname(draftPath), { recursive: true });
  await writeFile(draftPath, `${text}\n`, "utf8");

  console.log(`Extracted resume text to ${path.relative(root, draftPath)}`);
}

main().catch((error) => {
  if (error?.code === "ENOENT") {
    console.error(`Missing source PDF: ${path.relative(root, pdfPath)}`);
    console.error("Run: npm run extract -- path/to/resume.pdf");
    process.exitCode = 1;
    return;
  }

  if (error?.message) {
    console.error(error.message);
    process.exitCode = 1;
    return;
  }
  console.error(error);
  process.exitCode = 1;
});
