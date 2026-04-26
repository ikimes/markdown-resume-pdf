import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import matter from "gray-matter";
import MarkdownIt from "markdown-it";
import { chromium } from "playwright";

const root = process.cwd();
const sourcePath = path.resolve(root, process.env.RESUME_SOURCE || process.argv[2] || "resume.md");
const cssPath = path.resolve(root, process.env.RESUME_CSS || process.argv[3] || "resume.css");
const distDir = path.join(root, "dist");
const htmlPath = path.join(distDir, "resume.html");

const md = new MarkdownIt({
  html: false,
  linkify: false,
  typographer: true
});

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function normalizeUrl(value = "") {
  const trimmed = String(value).trim();
  if (!trimmed) return "";
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function displayUrl(value = "") {
  return String(value)
    .trim()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/$/, "");
}

function slugify(value = "Resume") {
  const slug = String(value)
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "Resume";
}

function outputPdfPath(data) {
  const filename = data.outputFile || `${slugify(data.name)}-Resume.pdf`;
  if (filename !== path.basename(filename)) {
    throw new Error("outputFile must be a filename, not a path.");
  }
  return path.join(distDir, filename);
}

function contactItem(label, href) {
  if (!label) return "";
  if (!href) return `<span>${escapeHtml(label)}</span>`;
  return `<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>`;
}

function buildContact(data) {
  const primaryItems = [
    contactItem(data.email, data.email ? `mailto:${data.email}` : ""),
    contactItem(data.phone),
    contactItem(data.location)
  ].filter(Boolean);

  const linkItems = [
    contactItem(displayUrl(data.linkedin), normalizeUrl(data.linkedin)),
    contactItem(displayUrl(data.github), normalizeUrl(data.github))
  ].filter(Boolean);

  if (!primaryItems.length && !linkItems.length) return "";

  return `
    <div class="contact">
      ${primaryItems.length ? `<div class="contact-row">${primaryItems.join("")}</div>` : ""}
      ${linkItems.length ? `<div class="contact-row contact-links">${linkItems.join("")}</div>` : ""}
    </div>
  `;
}

function buildHtml({ data, content, css }) {
  const title = data.name || "Resume";
  const header = `
    <header class="resume-header">
      <h1>${escapeHtml(title)}</h1>
      ${data.title ? `<div class="resume-title">${escapeHtml(data.title)}</div>` : ""}
      ${buildContact(data)}
    </header>
  `;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <style>${css}</style>
</head>
<body>
  <main class="page">
    ${header}
    ${md.render(content)}
  </main>
</body>
</html>
`;
}

async function renderPdf(pdfPath) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 816, height: 1056 } });
    await page.goto(`file://${htmlPath.replaceAll("\\", "/")}`, { waitUntil: "networkidle" });
    await page.pdf({
      path: pdfPath,
      format: "Letter",
      printBackground: true,
      preferCSSPageSize: true
    });
  } finally {
    await browser.close();
  }
}

async function main() {
  const [source, css] = await Promise.all([
    readFile(sourcePath, "utf8"),
    readFile(cssPath, "utf8")
  ]);
  const parsed = matter(source);
  const html = buildHtml({ data: parsed.data, content: parsed.content, css });
  const pdfPath = outputPdfPath(parsed.data);

  await mkdir(distDir, { recursive: true });
  await writeFile(htmlPath, html, "utf8");

  try {
    await renderPdf(pdfPath);
  } catch (error) {
    if (String(error?.message || error).includes("Executable doesn't exist")) {
      console.error("Playwright needs its local browser runtime. Run: npm run install:browsers");
    }
    throw error;
  }

  console.log(`Wrote ${path.relative(root, htmlPath)}`);
  console.log(`Wrote ${path.relative(root, pdfPath)}`);
}

main().catch((error) => {
  if (error?.code === "ENOENT") {
    if (path.resolve(String(error.path)) === sourcePath) {
      console.error(`Missing resume source: ${path.relative(root, sourcePath)}`);
      console.error("Copy resume.example.md to resume.md, edit it, then run npm run build.");
      process.exitCode = 1;
      return;
    }
    if (path.resolve(String(error.path)) === cssPath) {
      console.error(`Missing resume stylesheet: ${path.relative(root, cssPath)}`);
      console.error("Copy resume.example.css to resume.css, edit it, then run npm run build.");
      process.exitCode = 1;
      return;
    }
  }

  if (error?.message) {
    console.error(error.message);
    process.exitCode = 1;
    return;
  }
  console.error(error);
  process.exitCode = 1;
});
