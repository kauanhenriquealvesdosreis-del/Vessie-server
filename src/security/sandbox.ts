import path from "node:path";

const BLOCKED_NAMES = new Set(["autorun.inf", "desktop.ini"]);
export function isBlockedName(name: string): boolean {
  return BLOCKED_NAMES.has(path.basename(name).toLowerCase());
}
export function assertSafeFilename(name: string): string {
  const base = path.basename(name);
  if (!base || base === "." || base === ".." || base.includes("\0") || isBlockedName(base)) {
    throw new Error("Nome de arquivo bloqueado pela política de segurança.");
  }
  if (/[<>:"/\\\\|?*]/.test(base)) throw new Error("Nome de arquivo inválido.");
  return base;
}
export function assertWithinRoot(root: string, candidate: string): string {
  const resolvedRoot = path.resolve(root);
  const resolved = path.resolve(candidate);
  if (resolved !== resolvedRoot && !resolved.startsWith(resolvedRoot + path.sep)) {
    throw new Error("Caminho fora do diretório permitido.");
  }
  return resolved;
}
