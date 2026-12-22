export type Permission = "content:read" | "content:publish" | "report:create" | "ai:infer";
export function assertPermission(granted: ReadonlySet<Permission>, required: Permission): void {
  if (!granted.has(required)) throw new Error(`Permissão necessária: ${required}`);
}
