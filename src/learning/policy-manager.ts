export class PolicyManager {
  private enabled = false;
  enableForOfflineExperiments(confirmed: boolean): void {
    if (!confirmed) throw new Error("Confirmação explícita necessária");
    this.enabled = true;
  }
  isEnabled(): boolean { return this.enabled; }
  // Política experimental nunca pode aprovar execução, desativar scanner ou remover quarentena.
}
