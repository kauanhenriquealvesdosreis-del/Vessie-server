import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

export type QuarantineMetadata = {
  originalPath: string;
  quarantinedPath: string;
  sha256: string;
  size: number;
  quarantinedAt: string;
};

export async function quarantineFile(sourcePath: string, quarantineDir: string): Promise<QuarantineMetadata> {
  const resolvedSource = path.resolve(sourcePath);
  const bytes = await fs.readFile(resolvedSource);
  const sha256 = crypto.createHash("sha256").update(bytes).digest("hex");
  const size = bytes.byteLength;

  const resolvedQuarantineDir = path.resolve(quarantineDir);
  await fs.mkdir(resolvedQuarantineDir, { recursive: true });

  const quarantinedPath = path.join(resolvedQuarantineDir, `${sha256}.quarantined`);
  // Copy file content into quarantine (no execution). Never delete original.
  await fs.copyFile(resolvedSource, quarantinedPath);

  const metadata: QuarantineMetadata = {
    originalPath: resolvedSource,
    quarantinedPath,
    sha256,
    size,
    quarantinedAt: new Date().toISOString(),
  };

  await fs.writeFile(`${quarantinedPath}.json`, JSON.stringify(metadata, null, 2), "utf-8");
  return metadata;
}
