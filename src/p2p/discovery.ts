export interface DiscoveryConfig { appId: string; room: string; strategy: "torrent" | "nostr" | " public"; }
export function discoveryStatus(enabled: boolean): { enabled: boolean; note: string } {
  return {
    enabled,
    note: enabled
      ? "A descoberta P2P deve ser iniciada pelo cliente web; trackers/sinalização pública podem ser dependências externas."
      : "P2P desabilitado por padrão."
  };
}
