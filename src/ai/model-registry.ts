export interface ModelOffer {
  peerId: string; model: string; endpoint: string; maxContext?: number;
  consent: boolean; pricePer1kTokens?: number; updatedAt: string;
}
export class ModelRegistry {
  private offers = new Map<string, ModelOffer>();
  register(offer: ModelOffer): void {
    if (!offer.consent) throw new Error("Compartilhamento de modelo exige consentimento explícito");
    if (!/^https?:\\/\\//.test(offer.endpoint)) throw new Error("Endpoint inválido");
    this.offers.set(`${offer.peerId}:${offer.model}`, offer);
  }
  list(): ModelOffer[] { return [...this.offers.values()]; }
  remove(peerId: string, model: string): void { this.offers.delete(`${peerId}:${model}`); }
}
