"use client";

import { useEffect, useMemo, useState } from "react";
import { copyText, downloadBlob, safeFilename } from "@/lib/download";
import { buildSummaryCsv } from "@/lib/exportCsv";
import {
  DEFAULT_DETAILS,
  buildReport,
  parseReportDetails,
  reportToText,
  todayISO,
  type ReportDetails,
} from "@/lib/report";
import { STORAGE_KEYS, readJSON, writeJSON } from "@/lib/storage";
import { btnPrimary, btnSecondary } from "../lib/buttons";
import { usePlanner } from "./PlannerProvider";
import { ReportEditor } from "./ReportEditor";
import { ReportPreview } from "./ReportPreview";
import { SimulationBanner } from "./Simulation";

/** The Report tab: editor on the left, A4 preview on the right, exports on top. */
export function ReportBuilder() {
  const { inputs, result, simulation } = usePlanner();
  const [details, setDetails] = useState<ReportDetails>(DEFAULT_DETAILS);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Load saved details once; fill in today's date if none was saved.
  useEffect(() => {
    const saved = parseReportDetails(readJSON(STORAGE_KEYS.report));
    setDetails(saved.date ? saved : { ...saved, date: todayISO() });
    setLoaded(true);
  }, []);

  // Save on every change.
  useEffect(() => {
    if (loaded) writeJSON(STORAGE_KEYS.report, details);
  }, [details, loaded]);

  const model = useMemo(
    () => buildReport(inputs, result, details, simulation ? { seed: simulation.seed } : null),
    [inputs, result, details, simulation]
  );

  const filename = (ext: string) =>
    safeFilename(simulation ? `${details.title} simulation` : details.title, details.date, ext);

  function update(patch: Partial<ReportDetails>) {
    setDetails((d) => ({ ...d, ...patch }));
  }

  function handleClearOutcome() {
    if (!window.confirm("Clear the recommendation, outcome and comments?")) return;
    update({ recommendation: "not-set", outcome: "", comments: "" });
  }

  function handlePdf() {
    // The browser uses the page title as the PDF's file name.
    const previous = document.title;
    document.title = filename("pdf").replace(/\.pdf$/, "");
    const restore = () => {
      document.title = previous;
      window.removeEventListener("afterprint", restore);
    };
    window.addEventListener("afterprint", restore);
    window.print();
  }

  async function handleDocx() {
    setBusy(true);
    setStatus(null);
    try {
      // Loaded only when needed, to keep the app fast.
      const { exportDocx } = await import("@/lib/exportDocx");
      await exportDocx(model, filename("docx"));
      setStatus("Word document downloaded.");
    } catch {
      setStatus("Couldn't create the Word file. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function handleCsv() {
    const csv = buildSummaryCsv(inputs, result, simulation?.seed ?? null);
    downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), filename("csv"));
    setStatus("CSV downloaded.");
  }

  async function handleCopy() {
    const ok = await copyText(reportToText(model));
    setStatus(ok ? "Report text copied to clipboard." : "Copy failed. Your browser blocked clipboard access.");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-xl font-semibold">Business case report</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Updates automatically from the Calculator. Add your outcome and comments, then export.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btnPrimary} onClick={handlePdf}>Download PDF</button>
          <button type="button" className={btnSecondary} onClick={handleDocx} disabled={busy}>
            {busy ? "Creating…" : "Download Word"}
          </button>
          <button type="button" className={btnSecondary} onClick={handleCsv}>Download CSV</button>
          <button type="button" className={btnSecondary} onClick={handleCopy}>Copy text</button>
        </div>
      </div>

      <div className="print:hidden">
        {status ? (
          <p role="status" className="text-sm text-slate-600 dark:text-slate-400">{status}</p>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            For PDF: in the print window, choose <strong>Save as PDF</strong> and turn off <strong>Headers and footers</strong>.
          </p>
        )}
      </div>

      {simulation && (
        <div className="print:hidden">
          <SimulationBanner />
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[340px_minmax(0,1fr)] print:block">
        <div className="print:hidden xl:sticky xl:top-24 xl:max-h-[calc(100vh-7rem)] xl:self-start xl:overflow-y-auto">
          <ReportEditor details={details} onChange={update} onClearOutcome={handleClearOutcome} />
        </div>
        <div className="min-w-0 rounded-2xl bg-slate-200/70 p-3 sm:p-8 dark:bg-slate-800/60 print:bg-transparent print:p-0">
          <ReportPreview model={model} />
        </div>
      </div>
    </div>
  );
}