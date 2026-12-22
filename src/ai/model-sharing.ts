import { ModelRegistry, type ModelOffer } from "./model-registry.js";
export class ModelSharing {
  constructor(private readonly registry: ModelRegistry) {}
  publish(offer: ModelOffer): void { this.registry.register(offer); }
  available(): ModelOffer[] { return this.registry.list(); }
  // Não encaminha prompts nem dados pessoais automaticamente nesta versão.
}
