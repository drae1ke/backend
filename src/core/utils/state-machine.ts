export const assertTransition = <T extends string>(current: T, next: T, map: Record<T, T[]>) => {
  const allowed = map[current] ?? [];
  if (!allowed.includes(next)) {
    throw new Error(`Invalid state transition: ${current} -> ${next}`);
  }
};
