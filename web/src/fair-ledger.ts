export type LedgerEntry = { id: string; user: string; type: "deposit" | "withdraw" | "gain" | "loss"; amount: number; at: string; note?: string };

export type Participant = { user: string; deposited: number; balance: number };

export interface FairPoolState {
  participants: Record<string, Participant>;
  entries: LedgerEntry[];
  totalDeposited: number;
  totalBalance: number;
}

export function createPool(): FairPoolState {
  return { participants: {}, totalDeposited: 0, totalBalance: 0, entries: [] };
}

function ensure(state: FairPoolState, user: string): Participant {
  if (!state.participants[user]) state.participants[user] = { user, deposited: 0, balance: 0 };
  return state.participants[user];
}

function recalc(state: FairPoolState) {
  state.totalDeposited = Object.values(state.participants).reduce((a, p) => a + p.deposited, 0);
  state.totalBalance = Object.values(state.participants).reduce((a, p) => a + p.balance, 0);
}

function push(state: FairPoolState, entry: LedgerEntry) {
  state.entries.unshift(entry);
  if (state.entries.length > 200) state.entries.length = 200;
}

export function deposit(state: FairPoolState, user: string, amount: number): FairPoolState {
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Valor de dep��sito invǭlido");
  const p = ensure(state, user);
  p.deposited += amount;
  p.balance += amount;
  push(state, { id: crypto.randomUUID(), user, type: "deposit", amount, at: new Date().toISOString(), note: "Dep��sito registrado" });
  recalc(state);
  return state;
}

export function withdraw(state: FairPoolState, user: string, amount: number): FairPoolState {
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Valor de saque invǭlido");
  const p = ensure(state, user);
  if (amount > p.balance) throw new Error("Saldo insuficiente");
  p.balance -= amount;
  p.deposited = Math.max(0, p.deposited - amount);
  push(state, { id: crypto.randomUUID(), user, type: "withdraw", amount, at: new Date().toISOString(), note: "Saque solicitado" });
  recalc(state);
  return state;
}

/**
 * 100% fair settlement: no house edge.
 * delta > 0 => gain distributed proportionally to deposited share.
 * delta < 0 => loss distributed proportionally to deposited share.
 * Every cent is accounted for by proportional rounding remainder distribution.
 */
export function applyPoolDelta(state: FairPoolState, delta: number): FairPoolState {
  if (!Number.isFinite(delta) || delta === 0) return state;
  recalc(state);
  const total = state.totalDeposited;
  if (total <= 0) throw new Error("Sem dep��sitos no pool");
  const users = Object.values(state.participants).filter(p => p.deposited > 0);
  const raw = users.map(p => ({ user: p.user, share: p.deposited / total, value: delta * (p.deposited / total) }));
  // round to cents, distribute remainder fairly by largest fractional part
  const cents = raw.map(r => ({ ...r, cents: Math.trunc(r.value * 100) }));
  let remainder = Math.round(delta * 100) - cents.reduce((a, r) => a + r.cents, 0);
  const order = [...cents].sort((a, b) => Math.abs((b.value * 100) - b.cents) - Math.abs((a.value * 100) - a.cents));
  for (const item of order) {
    if (remainder === 0) break;
    const step = remainder > 0 ? 1 : -1;
    item.cents += step;
    remainder -= step;
  }
  for (const item of cents) {
    const p = ensure(state, item.user);
    const amount = item.cents / 100;
    p.balance = Math.max(0, +(p.balance + amount).toFixed(2));
    push(state, {
      id: crypto.randomUUID(), user: p.user, type: amount >= 0 ? "gain" : "loss", amount: Math.abs(amount),
      at: new Date().toISOString(), note: `Liquida��ǜo proporcional ao dep��sito (${(item.share * 100).toFixed(2)}%)`
    });
  }
  recalc(state);
  return state;
}

export function snapshot(state: FairPoolState) {
  recalc(state);
  return {
    totalDeposited: +state.totalDeposited.toFixed(2),
    totalBalance: +state.totalBalance.toFixed(2),
    houseEdge: 0,
    participants: Object.values(state.participants).map(p => ({
      ...p,
      deposited: +p.deposited.toFixed(2),
      balance: +p.balance.toFixed(2),
      share: state.totalDeposited > 0 ? +((p.deposited / state.totalDeposited) * 100).toFixed(4) : 0
    })),
    entries: state.entries.slice(0, 20)
  };
}
