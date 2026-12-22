export type MonitorConfig = {
  width: number;
  height: number;
  tileSize: number; // pixels, square tiles
  keyframeEvery?: number; // force full frame every N frames
  fullFrameThreshold?: number; // 0..1 changed tiles ratio
};

export type TileDelta = {
  tx: number; // tile x index
  ty: number; // tile y index
  x: number;
  y: number;
  w: number;
  h: number;
  dataBase64: string; // RGBA raw bytes for that tile
};

export type FrameResult = {
  frame: number;
  keyframe: boolean;
  width: number;
  height: number;
  tileSize: number;
  tilesTotal: number;
  tilesChanged: number;
  changedRatio: number;
  bytesOriginal: number;
  bytesSent: number;
  savedBytes: number;
  tiles: TileDelta[];
};

export type MonitorStats = {
  sessionId: string;
  frames: number;
  keyframes: number;
  deltaFrames: number;
  tilesTotal: number;
  tilesChanged: number;
  bytesOriginal: number;
  bytesSent: number;
  savedBytes: number;
  savedPercent: number;
};
