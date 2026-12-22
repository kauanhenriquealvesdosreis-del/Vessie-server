export class PeerRegistry {
  private peers = new Map<string, { lastSeen: string; capabilities: string[] }>();
  touch(id: string, capabilities: string[] = []): void { this.peers.set(id, { lastSeen: new Date().toISOString(), capabilities }); }
  list() { return [...this.peers.entries()].map(([peerId, value]) => ({ peerId, ...value })); }
}
