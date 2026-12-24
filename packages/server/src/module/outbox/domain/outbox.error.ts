export class UnknownJobKindError extends Error {
  constructor(kind: string) {
    super(`No module handles the outbox kind "${kind}"`);
    this.name = "UnknownJobKindError";
  }
}
