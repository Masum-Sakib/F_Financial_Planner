"use client";

import dynamic from "next/dynamic";
import { getWarnings } from "@/lib/calc";
import { BreakdownTable } from "./BreakdownTable";
import { usePlanner } from "./PlannerProvider";
import { SimulationBanner, SimulationFrame } from "./Simulation";
import { SummaryCards } from "./SummaryCards";
import { SummaryTable } from "./SummaryTable";
import { Card } from "./ui";
import { WarningsList } from "./WarningsList";

/** Shown while the chart code loads. */
function ChartsSkeleton() {
  return (
    <Card className="h-[380px] animate-pulse">
      <div
        className="h-full w-full rounded-xl bg-slate-100 dark:bg-slate-800"
        aria-hidden="true"
      />
    </Card>
  );
}

// Charts measure the screen, so they only render in the browser.
const Charts = dynamic(() => import("./Charts").then((m) => m.Charts), {
  ssr: false,
  loading: ChartsSkeleton,
});

/** Right-hand column of the Calculator tab. */
export function Results() {
  const { inputs, result } = usePlanner();
  const warnings = getWarnings(inputs, result);

  return (
    <div className="min-w-0 space-y-6">
      <SimulationBanner />
      <SimulationFrame>
        <div className="space-y-6">
          <SummaryCards inputs={inputs} result={result} />
          <WarningsList warnings={warnings} />
          <BreakdownTable inputs={inputs} project={result.perProject} />
          <SummaryTable inputs={inputs} result={result} />
          <Charts result={result} />
        </div>
      </SimulationFrame>
    </div>
  );
}