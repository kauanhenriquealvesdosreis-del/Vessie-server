export interface PeerMessage { type: "chat" | "manifest" | "request"; payload: unknown; sentAt: string; }
export function makeMessage(type: PeerMessage["type"], payload: unknown): PeerMessage {
  return { type, payload, sentAt: new Date().toISOString() };
}
