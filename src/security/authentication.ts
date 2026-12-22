import { timingSafeEqual } from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import { config } from "../core/config.js";

export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const header = req.header("authorization") ?? "";
  const supplied = header.startsWith("Bearer ") ? header.slice(7) : "";
  const a = Buffer.from(supplied);
  const b = Buffer.from(config.apiToken);
  const valid = a.length === b.length && timingSafeEqual(a, b);
  if (!valid) { res.status(401).json({ error: "unauthorized" }); return; }
  next();
}
