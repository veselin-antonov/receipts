// A picker option for a named api entity, such as a product or a store: shown
// and matched by its name, keyed by its id.
export const toNamedOption = <T extends { id: string; name: string }>(
  item: T,
  onSelect: (item: T) => void
) => ({
  value: item.name,
  label: item.name,
  key: item.id,
  onSelect: () => onSelect(item),
});
