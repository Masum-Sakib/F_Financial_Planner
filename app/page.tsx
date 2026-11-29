import { InputPanel } from "@/components/InputPanel";
import { Results } from "@/components/Results";

/** Calculator tab: inputs on the left, live results on the right. */
export default function CalculatorPage() {
  return (
    <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
      <InputPanel />
      <Results />
    </div>
  );
}