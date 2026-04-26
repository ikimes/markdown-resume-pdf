# Markdown Resume PDF

A tiny local resume pipeline: write your resume in Markdown, style it with CSS, and export a clean PDF with one command.

It exists because resumes should be easy to edit without paying for Word, fighting layout tools, or keeping your career history trapped in a PDF.

## Quick Start

```bash
npm install
npm run install:browsers
cp resume.example.md resume.md
cp resume.example.css resume.css
npm run build
```

Your files will be written to `dist/`:

- `resume.html`
- `<Name>-Resume.pdf`

## How It Works

```text
resume.md + resume.css
        |
        v
dist/resume.html
        |
        v
dist/<Name>-Resume.pdf
```

Edit `resume.md`:

```markdown
---
name: Alex Example
title: Software Engineer
email: alex@example.com
phone: (555) 555-5555
location: City, ST
linkedin: https://www.linkedin.com/in/alex-example/
github: https://github.com/alex-example
---

## Summary

## Skills

## Experience

## Technical Projects

## Education
```

Then run:

```bash
npm run build
```

The frontmatter becomes the resume header. The Markdown body becomes the resume content. `resume.css` controls the PDF styling.

## Commands

```bash
npm run build
```

Builds `resume.md`.

```bash
npm run build:example
```

Builds the included template at `resume.example.md`.

You can also pass custom source/style paths directly:

```bash
node scripts/build.js path/to/resume.md path/to/resume.css
```

```bash
npm run extract -- path/to/resume.pdf
```

Extracts text from an existing PDF into `drafts/extracted-resume.txt`.

## Privacy

This repo is designed to be public while your resume stays private.

Ignored by default:

- `resume.md`
- `resume.css`
- `*.pdf`
- `drafts/`
- `dist/`
- `node_modules/`

Commit the tool. Keep your actual resume local.
