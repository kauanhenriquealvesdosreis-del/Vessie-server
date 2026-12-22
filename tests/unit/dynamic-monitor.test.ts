import { describe, it, expect } from "vitest";
import { DynamicMonitorSession } from "../../src/monitor/dynamic-monitor.js";

function solidFrame(w: number, h: number, rgba: [number,number,number,number]) {
  const buf = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) buf.set(rgba, i * 4);
  return buf;
}

describe("DynamicMonitorSession (software delta, no driver)", () => {
  it("first frame is keyframe and sends all tiles", () => {
    const s = new DynamicMonitorSession({ width: 4, height: 4, tileSize: 2 });
    const r = s.pushFrame(solidFrame(4, 4, [255, 0, 0, 255]));
    expect(r.keyframe).toBe(true);
    expect(r.tilesTotal).toBe(4);
    expect(r.tilesChanged).toBe(4);
    expect(r.savedBytes).toBe(0);
  });

  it("identical frame sends zero changed tiles", () => {
    const s = new DynamicMonitorSession({ width: 4, height: 4, tileSize: 2, keyframeEvery: 100 });
    const f = solidFrame(4, 4, [0, 0, 0, 255]);
    s.pushFrame(f);
    const r2 = s.pushFrame(solidFrame(4, 4, [0, 0, 0, 255]));
    expect(r2.keyframe).toBe(false);
    expect(r2.tilesChanged).toBe(0);
    expect(r2.bytesSent).toBe(0);
    expect(r2.savedBytes).toBe(r2.bytesOriginal);
  });

  it("changed tile is sent, unchanged tiles skipped", () => {
    const s = new DynamicMonitorSession({ width: 4, height: 4, tileSize: 2, keyframeEvery: 100 });
    const f1 = solidFrame(4, 4, [10, 10, 10, 255]);
    s.pushFrame(f1);
    const f2 = solidFrame(4, 4, [10, 10, 10, 255]);
    // change only top-left tile (0,0)-(1,1)
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) f2.set([99, 99, 99, 255], (y * 4 + x) * 4);
    const r2 = s.pushFrame(f2);
    expect(r2.keyframe).toBe(false);
    expect(r2.tilesChanged).toBe(1);
    expect(r2.tiles[0].tx).toBe(0);
    expect(r2.tiles[0].ty).toBe(0);
  });

  it("stats accumulate savings", () => {
    const s = new DynamicMonitorSession({ width: 4, height: 4, tileSize: 2, keyframeEvery: 100 });
    const f = solidFrame(4, 4, [1, 2, 3, 255]);
    s.pushFrame(f);
    s.pushFrame(solidFrame(4, 4, [1, 2, 3, 255]));
    s.pushFrame(solidFrame(4, 4, [1, 2, 3, 255]));
    const st = s.stats();
    expect(st.frames).toBe(3);
    expect(st.keyframes).toBe(1);
    expect(st.deltaFrames).toBe(2);
    expect(st.savedBytes).toBeGreaterThan(0);
  });
});
