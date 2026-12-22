import { describe, it, expect } from "vitest";
import { createPool, deposit, withdraw, applyPoolDelta, snapshot } from "../../web/src/fair-ledger.js";

describe("fair-ledger", () => {
  it("deposit increases participant and pool totals", () => {
    const pool = createPool();
    deposit(pool, "alice", 100);
    deposit(pool, "bob", 50);

    expect(pool.participants["alice"].deposited).toBe(100);
    expect(pool.participants["alice"].balance).toBe(100);
    expect(pool.participants["bob"].deposited).toBe(50);
    expect(pool.participants["bob"].balance).toBe(50);
    expect(pool.totalDeposited).toBe(150);
    expect(pool.totalBalance).toBe(150);
  });

  it("withdraw reduces participant balance/deposited and pool totals", () => {
    const pool = createPool();
    deposit(pool, "alice", 100);
    withdraw(pool, "alice", 40);

    expect(pool.participants["alice"].deposited).toBe(60);
    expect(pool.participants["alice"].balance).toBe(60);
    expect(pool.totalDeposited).toBe(60);
    expect(pool.totalBalance).toBe(60);
  });

  it("distributes gain proportionally by deposited share with house edge 0", () => {
    const pool = createPool();
    deposit(pool, "alice", 100); // 25%
    deposit(pool, "bob", 300);   // 75%

    applyPoolDelta(pool, 40); // +40 gain

    // Proportional: alice 10, bob 30. No house edge: total gain equals delta.
    expect(pool.participants["alice"].balance).toBe(110);
    expect(pool.participants["bob"].balance).toBe(330);
    expect(pool.totalDeposited).toBe(400); // deposits unchanged
    expect(pool.totalBalance).toBe(440); // deposited + gain
    expect(pool.totalBalance - pool.totalDeposited).toBe(40);

    const snap = snapshot(pool);
    expect(snap.houseEdge).toBe(0);
    expect(snap.totalBalance).toBe(440);
  });

  it("distributes loss proportionally by deposited share", () => {
    const pool = createPool();
    deposit(pool, "alice", 100); // 25%
    deposit(pool, "bob", 300);   // 75%

    applyPoolDelta(pool, -40); // -40 loss

    // Proportional: alice -10, bob -30.
    expect(pool.participants["alice"].balance).toBe(90);
    expect(pool.participants["bob"].balance).toBe(270);
    expect(pool.totalDeposited).toBe(400); // deposits unchanged
    expect(pool.totalBalance).toBe(360);
    expect(pool.totalBalance - pool.totalDeposited).toBe(-40);
  });

  it("rounding leaves no missing cents for a known case", () => {
    const pool = createPool();
    deposit(pool, "a", 10);
    deposit(pool, "b", 20);
    deposit(pool, "c", 30); // total 60

    // delta 0.01 (1 cent): shares are 1/6,2/6,3/6 cents => 0.166,0.333,0.5
    // floors 0,0,0 remainder 1 -> goes to largest fractional part (c: 0.5)
    applyPoolDelta(pool, 0.01);

    expect(pool.participants["a"].balance).toBe(10);
    expect(pool.participants["b"].balance).toBe(20);
    expect(pool.participants["c"].balance).toBe(30.01);

    // No missing/extra cents: sum of balances equals deposited + delta.
    const totalBalance = Object.values(pool.participants).reduce((s, p) => s + p.balance, 0);
    expect(+totalBalance.toFixed(2)).toBe(60.01);
    expect(+pool.totalBalance.toFixed(2)).toBe(60.01);
  });

  it("rounding distributes all cents when split is repeating (1.00 over 3 equal deposits)", () => {
    const pool = createPool();
    deposit(pool, "a", 10);
    deposit(pool, "b", 10);
    deposit(pool, "c", 10); // total 30, equal shares

    applyPoolDelta(pool, 1.0); // 33.33.. each

    const balances = [pool.participants["a"].balance, pool.participants["b"].balance, pool.participants["c"].balance];
    const sum = +(balances.reduce((s, v) => s + v, 0).toFixed(2));
    expect(sum).toBe(31); // 30 deposited + 1 gain, no missing cents

    // Each gets 0.33 or 0.34, total gain 1.00 distributed.
    const gains = balances.map((b) => +(b - 10).toFixed(2));
    expect(gains.sort((x, y) => x - y)).toEqual([0.33, 0.33, 0.34]);
    expect(+gains.reduce((s, v) => s + v, 0).toFixed(2)).toBe(1);
  });
});
