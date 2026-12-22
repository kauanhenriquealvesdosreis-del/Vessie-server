# Roadmap

## Etapa 0 — base local (incluída)
- [x] API local, MCP, cache, SHA-256, bloqueio de autorun.inf
- [x] LM Studio connector básico
- [x] UI estática e scripts Windows

## Etapa 1 — P2P real
- [ ] Integração testada de libp2p para Node e browser
- [ ] Identidades persistentes, Noise/TLS e autorização por peer
- [ ] Descoberta redundante e documentação dos trackers/bootstrap
- [ ] Transferência em blocos com retomada e limites por peer

## Etapa 2 — armazenamento
- [ ] Helia/UnixFS com pinning e garbage collection
- [ ] WebTorrent Node/browser interoperability test suite
- [ ] Quotas, leasing, billing e settlement com consentimento
- [ ] Provider WinFsp/Dokan read-only

## Etapa 3 — segurança
- [ ] Integração com Microsoft Defender via interfaces suportadas
- [ ] YARA opcional, SBOM e análise de pacotes
- [ ] Sandbox descartável e snapshots
- [ ] Processo de denúncias com reputação e moderação

## Etapa 4 — IA e aprendizagem
- [ ] Marketplace de inferência com consentimento e cotas
- [ ] Contextos criptografados por usuário
- [ ] Avaliação offline e dataset curado
- [ ] RL apenas em simulação; aprovação humana para promoção de políticas
