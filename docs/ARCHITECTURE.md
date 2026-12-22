# Arquitetura

## Camadas

- **Local Node:** processo Node.js com API HTTP/MCP, banco SQLite e cache em disco.
- **P2P:** cliente de navegador Trystero/WebRTC opcional. A camada de transporte é isolada para permitir futura migração/integração libp2p.
- **Content:** SHA-256 identifica o conteúdo; catálogo registra metadados; cache guarda bytes locais.
- **MCP:** ferramentas explícitas e pequenas, sem acesso arbitrário ao shell.
- **AI:** cliente OpenAI-compatible para LM Studio; sem compartilhar modelos automaticamente.
- **Learning:** avaliação experimental offline; nenhuma política RL pode liberar conteúdo.
- **Web:** UI estática; fala com o daemon local apenas quando o usuário abre o app.

## Fluxo de conteúdo

1. O usuário importa um arquivo local.
2. O scanner rejeita nomes `autorun.inf`, links simbólicos e arquivos fora do limite configurado.
3. O conteúdo é copiado para cache e recebe SHA-256.
4. O catálogo guarda tamanho, hash, MIME aproximado, estado e origem.
5. Ao solicitar o conteúdo, o daemon verifica novamente o hash antes de entregá-lo.

## Descentralização realista

A descoberta pode usar trackers públicos ou bootstrap peers. A conectividade direta depende de NAT/firewall. STUN não é um diretório de peers nem um servidor de sinalização completo. Para resiliência, a arquitetura prevê múltiplos mecanismos e possibilidade de relay, sem fingir que o relay é descentralizado.

## Volume virtual

A primeira versão expõe um catálogo e endpoints de leitura/cache. Para uma letra de unidade Windows, desenvolver um provider WinFsp/Dokan separado, com operações read-only inicialmente. Não usar `autorun.inf`, shell handlers ou execução automática.
