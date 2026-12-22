# Vessie-server

## Segurança defensiva (CLI)

Scanner estático (somente leitura) para inspeção local de arquivos. Não executa arquivos e não bloqueia o SO/globalmente.

```bash
npm run scan -- --path <dir> --executables-only --out data/reports/scan.jsonl
```

- `--path <dir>`: diretório/arquivo alvo (padrão: diretório atual).
- `--executables-only`: limita a arquivos com perfil executável/script.
- `--out <arquivo.jsonl>`: grava relatório JSONL (um achado por linha).

Saída: resumo no console + JSONL opcional. Uso indicado para triagem/CI; não substitui antivírus, sandbox ou EDR.

## GitHub Pages

Source do GitHub Pages deve ser **GitHub Actions** (Settings → Pages → Source: GitHub Actions). O workflow de deploy é `.github/workflows/pages.yml`.

