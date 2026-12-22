# Modelo de segurança

## Controles atuais

- API escuta em loopback por padrão.
- Token Bearer comparado em tempo constante.
- Helmet e CORS restrito a origens configuradas.
- Tamanho máximo de upload e limite de cache.
- Nomes perigosos bloqueados, incluindo `autorun.inf`.
- Hash SHA-256 recalculado em leitura.
- Quarentena sem execução.
- MCP não oferece ferramenta de execução de comandos.

## Não garantido

- Heurísticas não são antivírus.
- Hash não prova benignidade, apenas identidade/integridade.
- Arquivos PE, scripts, documentos e arquivos compactados podem conter ameaças.
- Análise estática não substitui sandbox, Defender, SmartScreen ou EDR.
- Não existe auto-treinamento seguro em produção nesta versão.

## Política para conteúdo suspeito

Marcar como `quarantined`, impedir compartilhamento e exigir revisão explícita. Nunca executar automaticamente, nem abrir com associação padrão. Denúncias são locais nesta versão; não transmitir dados pessoais sem consentimento.
