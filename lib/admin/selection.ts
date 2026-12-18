export function filterValidSelectedIds<T extends { id: string }>(
  items: T[],
  selectedIds: string[],
): string[] {
  const existingIds = new Set(items.map((item) => item.id));
  return selectedIds.filter((id) => existingIds.has(id));
}

export function toggleIdSelection(
  prevIds: string[],
  id: string,
  checked: boolean,
): string[] {
  if (checked) {
    return prevIds.includes(id) ? prevIds : [...prevIds, id];
  }
  return prevIds.filter((item) => item !== id);
}

export function toggleAllVisibleIds(
  prevIds: string[],
  visibleIds: string[],
  checked: boolean,
): string[] {
  if (checked) {
    return [...new Set([...prevIds, ...visibleIds])];
  }
  const visibleSet = new Set(visibleIds);
  return prevIds.filter((id) => !visibleSet.has(id));
}
