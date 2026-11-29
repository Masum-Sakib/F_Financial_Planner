"use client";

/**
 * Shared state for every tab: current inputs, their results, and simulation mode.
 *
 * Simulation rules:
 * - Starting a simulation remembers the real inputs.
 * - Exiting restores them exactly.
 * - Simulated inputs are never saved to storage.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { calculate } from "@/lib/calc";
import { DEFAULT_INPUTS } from "@/lib/config";
import { parseInputs } from "@/lib/parse";
import type { SimRanges } from "@/lib/simulate";
import { STORAGE_KEYS, readJSON, writeJSON } from "@/lib/storage";
import type { CalcResult, Inputs } from "@/lib/types";

export type SimulationInfo = { seed: number; ranges: SimRanges };

type PlannerContextValue = {
  inputs: Inputs;
  result: CalcResult;
  /** Use while the user types in the input panel. */
  setInputs: (next: Inputs) => void;
  /** Replace inputs from elsewhere (reset, scenario). Also ends any simulation. */
  loadInputs: (next: Inputs) => void;
  resetInputs: () => void;
  /** Goes up each time inputs are replaced, so the input boxes refresh. */
  revision: number;
  /** Not null while a simulation is active. */
  simulation: SimulationInfo | null;
  startSimulation: (values: Inputs, info: SimulationInfo) => void;
  exitSimulation: () => void;
};

const PlannerContext = createContext<PlannerContextValue | null>(null);

export function PlannerProvider({ children }: { children: React.ReactNode }) {
  const [inputs, setInputs] = useState<Inputs>(DEFAULT_INPUTS);
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [simulation, setSimulation] = useState<SimulationInfo | null>(null);
  const [realInputs, setRealInputs] = useState<Inputs | null>(null);

  const loadInputs = useCallback((next: Inputs) => {
    setSimulation(null);
    setRealInputs(null);
    setInputs(next);
    setRevision((r) => r + 1);
  }, []);

  const resetInputs = useCallback(() => loadInputs(DEFAULT_INPUTS), [loadInputs]);

  const startSimulation = useCallback(
    (values: Inputs, info: SimulationInfo) => {
      // Remember the real inputs only on the first simulation, not on re-runs.
      if (!simulation) setRealInputs(inputs);
      setInputs(values);
      setSimulation(info);
      setRevision((r) => r + 1);
    },
    [inputs, simulation]
  );

  const exitSimulation = useCallback(() => {
    if (realInputs) setInputs(realInputs);
    setRealInputs(null);
    setSimulation(null);
    setRevision((r) => r + 1);
  }, [realInputs]);

  // Load saved inputs once, when the page opens.
  useEffect(() => {
    const saved = parseInputs(readJSON(STORAGE_KEYS.inputs));
    if (saved) loadInputs(saved);
    setLoaded(true);
  }, [loadInputs]);

  // Save real inputs whenever they change. Never save simulated ones.
  useEffect(() => {
    if (!loaded || simulation) return;
    writeJSON(STORAGE_KEYS.inputs, inputs);
  }, [inputs, loaded, simulation]);

  const result = useMemo(() => calculate(inputs), [inputs]);

  const value = useMemo(
    () => ({
      inputs,
      result,
      setInputs,
      loadInputs,
      resetInputs,
      revision,
      simulation,
      startSimulation,
      exitSimulation,
    }),
    [inputs, result, loadInputs, resetInputs, revision, simulation, startSimulation, exitSimulation]
  );

  return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>;
}

export function usePlanner() {
  const ctx = useContext(PlannerContext);
  if (!ctx) throw new Error("usePlanner must be used inside <PlannerProvider>");
  return ctx;
}