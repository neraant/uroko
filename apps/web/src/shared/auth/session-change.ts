let isChanging = false;

export function beginSessionChange(): void {
  isChanging = true;
}

export function endSessionChange(): void {
  isChanging = false;
}

export function isSessionChanging(): boolean {
  return isChanging;
}
