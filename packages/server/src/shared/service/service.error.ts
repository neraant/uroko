export class AdapterNotReadyError extends Error {
  constructor(service: string) {
    super(`The live ${service} adapter is not ready yet. Set EXTERNAL_SERVICES=dev to run without it.`);
    this.name = "AdapterNotReadyError";
  }
}
