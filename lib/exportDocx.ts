/**
 * Word (.docx) export, built from the same report model as the preview.
 * A4 page, 18 mm margins, page numbers in the footer.
 */
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  HeightRule,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import { downloadBlob } from "./download";
import type { KeyFigure, RecommendationId, ReportModel, ReportTable, ReportTone } from "./report";

const COLORS = {
  text: "0F172A",
  muted: "64748B",
  border: "E2E8F0",
  headerFill: "F1F5F9",
  figureFill: "F8FAFC",
  accent: "4F46E5",
  cost: "C2410C",
  return: "047857",
  violet: "6D28D9",
  violetFill: "EDE9FE",
};

const RECOMMENDATION_COLORS: Record<RecommendationId, string> = {
  "not-set": COLORS.muted,
  approve: COLORS.return,
  "approve-conditions": "0369A1",
  defer: COLORS.text,
  reject: "B91C1C",
};

/** A4 in twips (1 mm ≈ 56.7 twips), with 18 mm margins. */
const PAGE = { width: 11906, height: 16838, margin: 1020 };
const CONTENT_WIDTH = PAGE.width - PAGE.margin * 2;

const thin = { style: BorderStyle.SINGLE, size: 4, color: COLORS.border };
const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };

const toneColor = (tone?: ReportTone) =>
  tone === "cost" ? COLORS.cost : tone === "return" ? COLORS.return : COLORS.text;

type RunOptions = { bold?: boolean; italics?: boolean; color?: string; size?: number };

function run(text: string, o: RunOptions = {}): TextRun {
  return new TextRun({ text, bold: o.bold, italics: o.italics, color: o.color ?? COLORS.text, size: o.size });
}

function columnWidths(count: number): number[] {
  if (count <= 1) return [CONTENT_WIDTH];
  const first = Math.round(CONTENT_WIDTH * (count === 2 ? 0.6 : 0.4));
  const rest = Math.floor((CONTENT_WIDTH - first) / (count - 1));
  return [first, ...Array<number>(count - 1).fill(rest)];
}

function cell(text: string, width: number, o: { right?: boolean; bold?: boolean; color?: string; fill?: string } = {}) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    shading: o.fill ? { type: ShadingType.CLEAR, color: "auto", fill: o.fill } : undefined,
    children: [
      new Paragraph({
        alignment: o.right ? AlignmentType.RIGHT : AlignmentType.LEFT,
        children: [run(text, { bold: o.bold, color: o.color, size: 19 })],
      }),
    ],
  });
}

function dataTable(t: ReportTable): Table {
  const widths = columnWidths(t.columns.length);
  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    columnWidths: widths,
    borders: { top: thin, bottom: thin, left: none, right: none, insideHorizontal: thin, insideVertical: none },
    rows: [
      new TableRow({
        tableHeader: true,
        children: t.columns.map((c, i) =>
          cell(c, widths[i], { right: i > 0, bold: true, color: COLORS.muted, fill: COLORS.headerFill })
        ),
      }),
      ...t.rows.map(
        (r) =>
          new TableRow({
            cantSplit: true,
            children: r.cells.map((c, i) =>
              cell(c, widths[i], { right: i > 0, bold: r.bold, color: i > 0 ? toneColor(r.tone) : COLORS.text })
            ),
          })
      ),
    ],
  });
}

function keyFiguresTable(figures: KeyFigure[]): Table {
  const w = Math.floor(CONTENT_WIDTH / figures.length);
  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    columnWidths: figures.map(() => w),
    borders: {
      top: none,
      bottom: none,
      left: none,
      right: none,
      insideHorizontal: none,
      insideVertical: { style: BorderStyle.SINGLE, size: 24, color: "FFFFFF" },
    },
    rows: [
      new TableRow({
        children: figures.map(
          (f) =>
            new TableCell({
              width: { size: w, type: WidthType.DXA },
              shading: { type: ShadingType.CLEAR, color: "auto", fill: COLORS.figureFill },
              margins: { top: 120, bottom: 120, left: 140, right: 140 },
              children: [
                new Paragraph({ children: [run(f.label.toUpperCase(), { size: 15, bold: true, color: COLORS.muted })] }),
                new Paragraph({
                  spacing: { before: 60 },
                  children: [run(f.value, { size: 28, bold: true, color: toneColor(f.tone) })],
                }),
              ],
            })
        ),
      }),
    ],
  });
}

function signOffTable(roles: string[]): Table {
  const w = Math.floor(CONTENT_WIDTH / roles.length);
  const lineCell = (label: string) =>
    new TableCell({
      width: { size: w, type: WidthType.DXA },
      margins: { top: 200, bottom: 60, left: 100, right: 100 },
      children: [new Paragraph({ children: [run(`${label}:`, { size: 18, color: COLORS.muted })] })],
    });

  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    columnWidths: roles.map(() => w),
    borders: { top: thin, bottom: thin, left: thin, right: thin, insideHorizontal: thin, insideVertical: thin },
    rows: [
      new TableRow({
        children: roles.map((r) => cell(r, w, { bold: true, color: COLORS.muted, fill: COLORS.headerFill })),
      }),
      ...["Name", "Signature", "Date"].map(
        (label) =>
          new TableRow({
            height: { value: 560, rule: HeightRule.ATLEAST },
            children: roles.map(() => lineCell(label)),
          })
      ),
    ],
  });
}

const spacer = () => new Paragraph({ spacing: { after: 120 }, children: [] });

/** Builds the Word document. Exported separately so it can be tested. */
export function buildDocx(model: ReportModel): Document {
  const children: (Paragraph | Table)[] = [];

  // Cover block
  children.push(
    new Paragraph({
      children: [
        run("BUSINESS CASE", { size: 18, bold: true, color: COLORS.accent }),
        run(`   ·   ${model.classification.toUpperCase()}`, { size: 18, color: COLORS.muted }),
      ],
    }),
    new Paragraph({ spacing: { before: 80, after: 200 }, children: [run(model.title, { size: 44, bold: true })] }),
    ...model.meta.map(
      (m) =>
        new Paragraph({
          spacing: { after: 40 },
          children: [run(`${m.label}: `, { bold: true, color: COLORS.muted, size: 20 }), run(m.value, { size: 20 })],
        })
    ),
    new Paragraph({
      spacing: { after: 200 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: COLORS.accent, space: 6 } },
      children: [],
    })
  );

  if (model.simulation) {
    children.push(
      new Paragraph({
        spacing: { before: 120, after: 200 },
        shading: { type: ShadingType.CLEAR, color: "auto", fill: COLORS.violetFill },
        children: [
          run(
            `SIMULATION · Seed ${model.simulation.seed}. Randomly generated test figures, not real orders. Do not use for decisions.`,
            { bold: true, color: COLORS.violet, size: 20 }
          ),
        ],
      })
    );
  }

  // Sections
  for (const s of model.sections) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        keepNext: true,
        spacing: { before: 360, after: 120 },
        border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: COLORS.border, space: 4 } },
        children: [run(s.heading, { bold: true, size: 26 })],
      })
    );

    for (const p of s.paragraphs) {
      children.push(new Paragraph({ spacing: { after: 120, line: 288 }, children: [run(p)] }));
    }

    if (s.recommendation) {
      children.push(
        new Paragraph({
          spacing: { before: 60, after: 160 },
          children: [
            run("Recommendation: ", { bold: true, color: COLORS.muted }),
            run(s.recommendation.label, { bold: true, color: RECOMMENDATION_COLORS[s.recommendation.id] }),
          ],
        })
      );
    }

    if (s.keyFigures) children.push(keyFiguresTable(s.keyFigures), spacer());

    if (s.bullets) {
      for (const b of s.bullets) {
        children.push(new Paragraph({ bullet: { level: 0 }, spacing: { after: 60 }, children: [run(b)] }));
      }
    }

    if (s.table) children.push(dataTable(s.table), spacer());

    if (s.notes) {
      for (const n of s.notes) {
        children.push(
          new Paragraph({
            keepNext: true,
            spacing: { before: 160, after: 40 },
            children: [run(n.label.toUpperCase(), { size: 16, bold: true, color: COLORS.muted })],
          })
        );
        for (const line of n.text.split("\n")) {
          children.push(
            new Paragraph({
              spacing: { after: 60 },
              children: [run(line, { italics: n.empty, color: n.empty ? COLORS.muted : COLORS.text })],
            })
          );
        }
      }
    }

    if (s.signOff) children.push(spacer(), signOffTable(s.signOff));
  }

  children.push(
    new Paragraph({
      spacing: { before: 400 },
      border: { top: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border, space: 6 } },
      children: [run(model.footnote, { size: 16, color: COLORS.muted })],
    })
  );

  return new Document({
    title: model.title,
    creator: "Fiverr Project Financial Planner",
    styles: { default: { document: { run: { font: "Calibri", size: 21, color: COLORS.text } } } },
    sections: [
      {
        properties: {
          page: {
            size: { width: PAGE.width, height: PAGE.height },
            margin: { top: PAGE.margin, bottom: PAGE.margin, left: PAGE.margin, right: PAGE.margin },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    children: [
                      `${model.title} · ${model.classification} · Page `,
                      PageNumber.CURRENT,
                      " of ",
                      PageNumber.TOTAL_PAGES,
                    ],
                    size: 16,
                    color: COLORS.muted,
                  }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });
}

/** Builds the file and downloads it in the browser. */
export async function exportDocx(model: ReportModel, filename: string): Promise<void> {
  const blob = await Packer.toBlob(buildDocx(model));
  downloadBlob(blob, filename);
}