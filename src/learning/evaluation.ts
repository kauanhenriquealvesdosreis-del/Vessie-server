import { reward, type Evaluation } from "./reward-system.js";
export function evaluateBatch(items: Evaluation[]): { count: number; totalReward: number; unsafeMisses: number } {
  return {
    count: items.length,
    totalReward: items.reduce((sum, item) => sum + reward(item), 0),
    unsafeMisses: items.filter(x => x.expected === "unsafe" && x.predicted === "safe").length
  };
}
