export async function connectP2P(message: string): Promise<string> {
  const { joinRoom } = await import("trystero/torrent");
  const room = joinRoom({ appId: "vessie-nucleo-public" }, "vessie-main");
  const [send, receive] = room.makeAction("chat");
  const lines: string[] = [];
  receive((data: unknown, peerId: string) => lines.push(`${peerId}: ${JSON.stringify(data)}`));
  room.onPeerJoin(peerId => {
    lines.push(`Peer conectado: ${peerId}`);
    if (message.trim()) send({ text: message.slice(0, 2000), sentAt: new Date().toISOString() }, peerId);
  });
  room.onPeerLeave(peerId => lines.push(`Peer saiu: ${peerId}`));
  return "Sala P2P inicializada. A descoberta pode levar algum tempo e depende de trackers/sinalização disponíveis. Reabra a interface para encerrar a sessão.\\n" + lines.join("\\n");
}
