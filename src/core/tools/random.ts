export function randomIndex(length: number) {
  if (!Number.isSafeInteger(length) || length < 1 || length > 0x1_0000_0000) throw new RangeError("Invalid list size");
  const value = new Uint32Array(1);
  const limit = 0x1_0000_0000 - 0x1_0000_0000 % length;
  do { crypto.getRandomValues(value); } while (value[0] >= limit);
  return value[0] % length;
}

export function shuffle<T>(values: readonly T[]) {
  const items = [...values];
  for (let index = items.length - 1; index > 0; index -= 1) {
    const swap = randomIndex(index + 1);
    [items[index], items[swap]] = [items[swap], items[index]];
  }
  return items;
}
