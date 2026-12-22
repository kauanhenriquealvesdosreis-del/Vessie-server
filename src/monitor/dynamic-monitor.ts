import { randomUUID } from "node:crypto";
import type { FrameResult, MonitorConfig, MonitorStats, TileDelta } from "./types.js";

function clampInt(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.floor(n)));
}

export class DynamicMonitorSession {
  readonly id = randomUUID();
  private previous: Buffer | null = null;
  private frameCount = 0;
  private keyframes = 0;
  private deltaFrames = 0;
  private tilesTotalAcc = 0;
  private tilesChangedAcc = 0;
  private bytesOriginal = 0;
  private bytesSent = 0;
  readonly config: Required<MonitorConfig>;

  constructor(config: MonitorConfig) {
    this.config = {
      width: clampInt(config.width, 1, 4096),
      height: clampInt(config.height, 1, 4096),
      tileSize: clampInt(config.tileSize, 8, 512),
      keyframeEvery: clampInt(config.keyframeEvery ?? 60, 1, 600),
      fullFrameThreshold: Math.min(1, Math.max(0.1, config.fullFrameThreshold ?? 0.7)),
    };
  }

  stats(): MonitorStats {
    const savedBytes = Math.max(0, this.bytesOriginal - this.bytesSent);
    return {
      sessionId: this.id,
      frames: this.frameCount,
      keyframes: this.keyframes,
      deltaFrames: this.deltaFrames,
      tilesTotal: this.tilesTotalAcc,
      tilesChanged: this.tilesChangedAcc,
      bytesOriginal: this.bytesOriginal,
      bytesSent: this.bytesSent,
      savedBytes,
      savedPercent: this.bytesOriginal ? +((savedBytes / this.bytesOriginal) * 100).toFixed(2) : 0,
    };
  }

  pushFrame(frame: Buffer): FrameResult {
    const { width, height, tileSize } = this.config;
    const expected = width * height * 4; // RGBA
    if (frame.length !== expected) {
      throw new Error(`Frame size invalido: esperado ${expected} bytes (${width}x${height} RGBA), recebido ${frame.length}`);
    }

    const cols = Math.ceil(width / tileSize);
    const rows = Math.ceil(height / tileSize);
    const tilesTotal = cols * rows;
    const forceKeyframe = !this.previous || (this.frameCount % this.config.keyframeEvery === 0);

    const changed: TileDelta[] = [];
    for (let ty = 0; ty < rows; ty++) {
      for (let tx = 0; tx < cols; tx++) {
        const x = tx * tileSize;
        const y = ty * tileSize;
        const w = Math.min(tileSize, width - x);
        const h = Math.min(tileSize, height - y);
        if (forceKeyframe || this.tileChanged(this.previous!, frame, x, y, w, h, width)) {
          const data = this.extractTile(frame, x, y, w, h, width);
          changed.push({ tx, ty, x, y, w, h, dataBase64: data.toString("base64") });
        }
      }
    }

    let tiles: TileDelta[];
    let keyframe = forceKeyframe;
    // if too many changed, treat as keyframe (still send all changed tiles = full frame)
    if (!forceKeyframe && changed.length / tilesTotal >= this.config.fullFrameThreshold) {
      keyframe = true;
      tiles = changed; // already all/most tiles
    } else {
      tiles = changed;
    }

    // If keyframe due to interval/first frame but we collected only changed logic above,
    // ensure full frame for keyframe.
    if (keyframe && tiles.length !== tilesTotal) {
      tiles = [];
      for (let ty = 0; ty < rows; ty++) {
        for (let tx = 0; tx < cols; tx++) {
          const x = tx * tileSize;
          const y = ty * tileSize;
          const w = Math.min(tileSize, width - x);
          const h = Math.min(tileSize, height - y);
          const data = this.extractTile(frame, x, y, w, h, width);
          tiles.push({ tx, ty, x, y, w, h, dataBase64: data.toString("base64") });
        }
      }
    }

    const bytesSent = tiles.reduce((a, t) => a + Buffer.byteLength(t.dataBase64, "base64"), 0);
    this.frameCount++;
    if (keyframe) this.keyframes++; else this.deltaFrames++;
    this.tilesTotalAcc += tilesTotal;
    this.tilesChangedAcc += tiles.length;
    this.bytesOriginal += frame.length;
    this.bytesSent += bytesSent;
    this.previous = Buffer.from(frame);

    return {
      frame: this.frameCount,
      keyframe,
      width, height, tileSize,
      tilesTotal,
      tilesChanged: tiles.length,
      changedRatio: +((tiles.length / tilesTotal)).toFixed(4),
      bytesOriginal: frame.length,
      bytesSent,
      savedBytes: Math.max(0, frame.length - bytesSent),
      tiles,
    };
  }

  private tileChanged(prev: Buffer, next: Buffer, x: number, y: number, w: number, h: number, width: number): boolean {
    for (let row = 0; row < h; row++) {
      const start = ((y + row) * width + x) * 4;
      const end = start + w * 4;
      if (!prev.subarray(start, end).equals(next.subarray(start, end))) return true;
    }
    return false;
  }

  private extractTile(frame: Buffer, x: number, y: number, w: number, h: number, width: number): Buffer {
    const out = Buffer.alloc(w * h * 4);
    for (let row = 0; row < h; row++) {
      const srcStart = ((y + row) * width + x) * 4;
      const srcEnd = srcStart + w * 4;
      frame.copy(out, row * w * 4, srcStart, srcEnd);
    }
    return out;
  }
}

export class DynamicMonitorManager {
  private sessions = new Map<string, DynamicMonitorSession>();
  create(config: MonitorConfig): DynamicMonitorSession {
    const session = new DynamicMonitorSession(config);
    this.sessions.set(session.id, session);
    return session;
  }
  get(id: string): DynamicMonitorSession | undefined { return this.sessions.get(id); }
  stop(id: string): boolean { return this.sessions.delete(id); }
  list() { return [...this.sessions.values()].map(s => s.stats()); }
}
