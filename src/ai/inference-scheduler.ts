export interface InferenceTask { id: string; estimatedTokens: number; priority: number; }
export class InferenceScheduler {
  private queue: InferenceTask[] = [];
  enqueue(task: InferenceTask): void {
    if (task.estimatedTokens < 1 || task.estimatedTokens > 1_000_000) throw new Error("Tamanho de tarefa inválido");
    this.queue.push(task);
    this.queue.sort((a, b) => b.priority - a.priority);
  }
  next(): InferenceTask | undefined { return this.queue.shift(); }
  get pending(): number { return this.queue.length; }
}
