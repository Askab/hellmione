// Splits GIFs into columns of about equal height (each goes to the shortest column),
// keeping their index for keyboard navigation in reading order.
export function masonryColumns(items, count = 2) {
  const columns = Array.from({ length: count }, () => ({ height: 0, items: [] }));
  items.forEach((gif, index) => {
    const shortest = columns.reduce((best, column) => (column.height < best.height ? column : best));
    shortest.items.push({ gif, index });
    shortest.height += gif.width > 0 && gif.height > 0 ? gif.height / gif.width : 1;
  });
  return columns.map((column) => column.items);
}
