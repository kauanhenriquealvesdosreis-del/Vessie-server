export interface PeerConnectionInfo { peerId: string; connectedAt: string; transport: "webrtc" | "libp2p" | "unknown"; }
export class ConnectionManager {
  private peers = new Map<string, PeerConnectionInfo>();
  add(peerId: string, transport: PeerConnectionInfo["transport"]): void {
    this.peers.set(peerId, { peerId, transport, connectedAt: new Date().toISOString() });
  }
  remove(peerId: string): void { this.peers.delete(peerId); }
  list(): PeerConnectionInfo[] { return [...this.peers.values()]; }
}
