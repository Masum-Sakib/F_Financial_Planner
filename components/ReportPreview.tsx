/**
 * The A4 "paper" preview. Colors are fixed (no dark mode) because this is
 * exactly what prints to PDF.
 */
import type { RecommendationId, ReportModel, ReportSection, ReportTable, ReportTone } from "@/lib/report";

const toneClass: Record<ReportTone, string> = {
  cost: "text-orange-700",
  return: "text-emerald-700",
  neutral: "text-slate-900",
};

const recommendationClass: Record<RecommendationId, string> = {
  "not-set": "bg-slate-100 text-slate-600 ring-slate-300",
  approve: "bg-emerald-50 text-emerald-800 ring-emerald-300",
  "approve-conditions": "bg-sky-50 text-sky-800 ring-sky-300",
  defer: "bg-slate-100 text-slate-800 ring-slate-400",
  reject: "bg-red-50 text-red-800 ring-red-300",
};

function DataTable({ table }: { table: ReportTable }) {
  return (
    <div className="mt-3 overflow-x-auto print:overflow-visible">
      <table className="w-full break-inside-avoid border-collapse text-[12px] tabular-nums">
        <thead>
          <tr className="bg-slate-100">
            {table.columns.map((c, i) => (
              <th
                key={c}
                className={`px-3 py-2 text-[10.5px] font-semibold uppercase tracking-wide text-slate-600 ${
                  i === 0 ? "text-left" : "text-right"
                }`}
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => (
            <tr key={row.cells[0]} className="border-b border-slate-200">
              {row.cells.map((value, i) => (
                <td
                  key={i}
                  className={`whitespace-nowrap px-3 py-1.5 ${i === 0 ? "text-left text-slate-700" : `text-right ${toneClass[row.tone ?? "neutral"]}`} ${
                    row.bold ? "font-semibold text-slate-900" : ""
                  }`}
                >
                  {value}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Section({ section: s }: { section: ReportSection }) {
  return (
    <section className="mt-8">
      <h2 className="break-after-avoid border-b border-slate-200 pb-1.5 text-[15px] font-semibold text-slate-900">
        {s.heading}
      </h2>

      {s.paragraphs.map((p) => (
        <p key={p} className="mt-2.5">{p}</p>
      ))}

      {s.recommendation && (
        <p className="mt-3 flex items-center gap-2">
          <span className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-500">Recommendation</span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${recommendationClass[s.recommendation.id]}`}
          >
            {s.recommendation.label}
          </span>
        </p>
      )}

      {s.keyFigures && (
        <div className="mt-4 grid break-inside-avoid grid-cols-2 gap-2 sm:grid-cols-4 print:grid-cols-4">
          {s.keyFigures.map((k) => (
            <div key={k.label} className="rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{k.label}</p>
              <p className={`mt-1 text-[16px] font-bold tabular-nums ${toneClass[k.tone]}`}>{k.value}</p>
            </div>
          ))}
        </div>
      )}

      {s.bullets && (
        <ul className="mt-2.5 list-disc space-y-1 pl-5 marker:text-slate-400">
          {s.bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      )}

      {s.table && <DataTable table={s.table} />}

      {s.notes && (
        <div className="mt-3 space-y-3">
          {s.notes.map((n) => (
            <div key={n.label} className="break-inside-avoid rounded-lg border border-slate-200 p-3">
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-500">{n.label}</p>
              <p className={`mt-1 whitespace-pre-line ${n.empty ? "italic text-slate-400" : "text-slate-800"}`}>
                {n.text}
              </p>
            </div>
          ))}
        </div>
      )}

      {s.signOff && (
        <div className="mt-4 grid break-inside-avoid grid-cols-1 gap-4 sm:grid-cols-3 print:grid-cols-3">
          {s.signOff.map((role) => (
            <div key={role} className="rounded-lg border border-slate-200 p-3">
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-500">{role}</p>
              {["Name", "Signature", "Date"].map((line) => (
                <div key={line} className="mt-4 border-b border-slate-300 pb-1 text-[10.5px] text-slate-400">
                  {line}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function ReportPreview({ model }: { model: ReportModel }) {
  return (
    <article
      id="report-paper"
      className="relative mx-auto w-full max-w-[210mm] overflow-hidden bg-white p-6 text-[13px] leading-relaxed text-slate-700 shadow-xl ring-1 ring-slate-900/5 sm:min-h-[297mm] sm:p-[18mm] print:min-h-0 print:max-w-none print:overflow-visible print:p-0 print:shadow-none print:ring-0"
    >
      {/* Watermark: repeats on every printed page while simulating */}
      {model.simulation && (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center print:fixed">
          <span className="-rotate-[30deg] select-none text-[96px] font-black tracking-[0.15em] text-violet-600/10">
            SIMULATION
          </span>
        </div>
      )}

      <div className="relative z-10">
        <header className="border-b-2 border-indigo-600 pb-5">
          <div className="flex items-start justify-between gap-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-indigo-600">Business case</p>
            <span className="rounded border border-slate-300 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
              {model.classification}
            </span>
          </div>
          <h1 className="mt-2 text-[26px] font-bold leading-tight text-slate-900">{model.title}</h1>
          <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4 print:grid-cols-4">
            {model.meta.map((m) => (
              <div key={m.label}>
                <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{m.label}</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{m.value}</dd>
              </div>
            ))}
          </dl>
        </header>

        {model.simulation && (
          <div className="mt-5 rounded-lg border-2 border-dashed border-violet-400 bg-violet-50 px-4 py-3 text-[12px] font-medium text-violet-900">
            SIMULATION · Seed {model.simulation.seed}. Randomly generated test figures, not real orders. Do not use for
            decisions.
          </div>
        )}

        {model.sections.map((s) => (
          <Section key={s.id} section={s} />
        ))}

        <footer className="mt-10 border-t border-slate-200 pt-3 text-[10.5px] text-slate-500">{model.footnote}</footer>
      </div>
    </article>
  );
}