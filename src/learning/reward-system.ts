export interface Evaluation { sampleId: string; expected: "safe" | "unsafe"; predicted: "safe" | "unsafe"; reviewedByHuman: boolean; }
export function reward(e: Evaluation): number {
  if (!e.reviewedByHuman) return 0;
  if (e.expected === "unsafe" && e.predicted === "safe") return -10;
  if (e.expected === "safe" && e.predicted === "unsafe") return -2;
  return 1;
}
