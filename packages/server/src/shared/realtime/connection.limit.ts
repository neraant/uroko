const MAX_CONNECTIONS_PER_USER = 20;

export function createConnectionLimit() {
  const open = new Map<string, number>();

  return (userId: string): (() => void) | null => {
    const count = open.get(userId) ?? 0;
    if (count >= MAX_CONNECTIONS_PER_USER) {
      return null;
    }
    open.set(userId, count + 1);
    return () => {
      const left = (open.get(userId) ?? 1) - 1;
      if (left > 0) {
        open.set(userId, left);
      } else {
        open.delete(userId);
      }
    };
  };
}
