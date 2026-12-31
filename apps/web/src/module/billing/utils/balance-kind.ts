export function getBalanceKind(balance: number): "debt" | "prepayment" | "settled" {
  if (balance === 0) {
    return "settled";
  }
  return balance < 0 ? "debt" : "prepayment";
}
