"use client";

import { CLASSIFICATIONS, RECOMMENDATIONS, TEXT_LIMITS, type ReportDetails } from "@/lib/report";
import { btnDanger } from "../lib/buttons";
import { Card, CardHeader } from "./ui";

const labelClass = "block text-sm font-medium text-slate-700 dark:text-slate-300";
const fieldClass =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700 dark:bg-slate-950";

type Props = {
  details: ReportDetails;
  onChange: (patch: Partial<ReportDetails>) => void;
  onClearOutcome: () => void;
};

function Counter({ value }: { value: string }) {
  return (
    <p className="mt-1 text-right text-xs tabular-nums text-slate-400">
      {value.length.toLocaleString()} / {TEXT_LIMITS.long.toLocaleString()}
    </p>
  );
}

/** Left-hand panel on the Report tab: everything the user can edit. */
export function ReportEditor({ details, onChange, onClearOutcome }: Props) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Report details" subtitle="Shown on the cover of the report" />
        <div className="space-y-4 p-5">
          <div>
            <label htmlFor="rp-title" className={labelClass}>Report title</label>
            <input
              id="rp-title"
              className={fieldClass}
              value={details.title}
              maxLength={TEXT_LIMITS.short}
              onChange={(e) => onChange({ title: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="rp-by" className={labelClass}>Prepared by</label>
              <input
                id="rp-by"
                className={fieldClass}
                value={details.preparedBy}
                maxLength={TEXT_LIMITS.short}
                placeholder="Your name"
                onChange={(e) => onChange({ preparedBy: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="rp-for" className={labelClass}>Prepared for</label>
              <input
                id="rp-for"
                className={fieldClass}
                value={details.preparedFor}
                maxLength={TEXT_LIMITS.short}
                placeholder="e.g. Board"
                onChange={(e) => onChange({ preparedFor: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="rp-date" className={labelClass}>Date</label>
              <input
                id="rp-date"
                type="date"
                className={fieldClass}
                value={details.date}
                onChange={(e) => onChange({ date: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="rp-version" className={labelClass}>Version</label>
              <input
                id="rp-version"
                className={fieldClass}
                value={details.version}
                maxLength={TEXT_LIMITS.short}
                onChange={(e) => onChange({ version: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label htmlFor="rp-class" className={labelClass}>Classification</label>
            <select
              id="rp-class"
              className={fieldClass}
              value={details.classification}
              onChange={(e) => onChange({ classification: e.target.value as ReportDetails["classification"] })}
            >
              {CLASSIFICATIONS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Investment outcome"
          subtitle="Your assessment for management. Appears in section 7 and in every export."
        />
        <div className="space-y-4 p-5">
          <div>
            <label htmlFor="rp-rec" className={labelClass}>Recommendation</label>
            <select
              id="rp-rec"
              className={fieldClass}
              value={details.recommendation}
              onChange={(e) => onChange({ recommendation: e.target.value as ReportDetails["recommendation"] })}
            >
              {RECOMMENDATIONS.map((r) => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rp-outcome" className={labelClass}>Investment outcome</label>
            <textarea
              id="rp-outcome"
              rows={6}
              className={`${fieldClass} resize-y leading-relaxed`}
              value={details.outcome}
              maxLength={TEXT_LIMITS.long}
              placeholder="e.g. Expected outcome of the investment, how it supports our goals, and how success will be measured."
              onChange={(e) => onChange({ outcome: e.target.value })}
            />
            <Counter value={details.outcome} />
          </div>

          <div>
            <label htmlFor="rp-comments" className={labelClass}>Conditions and comments</label>
            <textarea
              id="rp-comments"
              rows={4}
              className={`${fieldClass} resize-y leading-relaxed`}
              value={details.comments}
              maxLength={TEXT_LIMITS.long}
              placeholder="e.g. Conditions for approval, follow-up actions, owners and a review date."
              onChange={(e) => onChange({ comments: e.target.value })}
            />
            <Counter value={details.comments} />
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">Saved automatically in this browser.</p>
            <button type="button" className={btnDanger} onClick={onClearOutcome}>
              Clear outcome
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}