"use client";

/** Everything that marks numbers as simulated, in one place. */
import { usePlanner } from "./PlannerProvider";

export function SimulationBadge() {
  return (
    <span className="inline-flex items-center rounded-full bg-violet-600 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
      Simulation
    </span>
  );
}

/** Explains the simulation and offers a way out. */
export function SimulationBanner() {
  const { simulation, exitSimulation } = usePlanner();
  if (!simulation) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-dashed border-violet-400 bg-violet-50 p-4 dark:border-violet-500/60 dark:bg-violet-500/10">
      <div className="flex flex-wrap items-center gap-3">
        <SimulationBadge />
        <p className="text-sm text-violet-900 dark:text-violet-100">
          Seed {simulation.seed}. These numbers are randomly generated, not real orders.
        </p>
      </div>
      <button
        type="button"
        onClick={exitSimulation}
        className="rounded-lg border border-violet-300 bg-white px-3 py-1.5 text-sm font-medium text-violet-700 transition hover:bg-violet-100 dark:border-violet-500/50 dark:bg-transparent dark:text-violet-200 dark:hover:bg-violet-500/20"
      >
        Exit simulation
      </button>
    </div>
  );
}

/** Wraps results in a dashed violet border while a simulation is active. */
export function SimulationFrame({ children }: { children: React.ReactNode }) {
  const { simulation } = usePlanner();
  if (!simulation) return <>{children}</>;

  return (
    <div className="relative rounded-2xl border-2 border-dashed border-violet-400 p-3 pt-5 sm:p-4 sm:pt-6 dark:border-violet-500/60">
      <div className="absolute -top-3 left-4">
        <SimulationBadge />
      </div>
      {children}
    </div>
  );
}

/** Stays in the corner on every tab while scrolling, so it's never missed. */
export function SimulationFloatingBadge() {
  const { simulation, exitSimulation } = usePlanner();
  if (!simulation) return null;

  return (
    <div className="print:hidden fixed bottom-4 right-4 z-30 flex items-center gap-2 rounded-full border-2 border-dashed border-violet-400 bg-white py-1 pl-1 pr-3 shadow-lg dark:border-violet-500/60 dark:bg-slate-900">
      <SimulationBadge />
      <span className="text-xs tabular-nums text-slate-600 dark:text-slate-300">Seed {simulation.seed}</span>
      <button
        type="button"
        onClick={exitSimulation}
        className="text-xs font-medium text-violet-700 hover:underline dark:text-violet-300"
      >
        Exit
      </button>
    </div>
  );
}