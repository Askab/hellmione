// Marks the searched words in (already sanitized) message HTML with <mark>, matching like the
// server does: case and accent insensitive ("kepek" marks "Képek"). Only text nodes change.

// Lower case without accents, keeping one character per original character
export function fold(text) {
  return [...text]
    .map((char) => {
      const folded = [...char.normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase()];
      // Exactly one character back (e.g. "İ" lowercases to two), so positions stay valid
      return folded.length === 1 && folded[0].length === char.length ? folded[0] : char;
    })
    .join('');
}

function ranges(text, words) {
  const folded = fold(text);
  const found = [];
  words.forEach((word) => {
    const needle = fold(word);
    if (!needle) return;
    let index = folded.indexOf(needle);
    while (index !== -1) {
      found.push([index, index + needle.length]);
      index = folded.indexOf(needle, index + needle.length);
    }
  });
  // Merge overlaps
  found.sort((a, b) => a[0] - b[0]);
  return found.reduce((merged, range) => {
    const last = merged.at(-1);
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else merged.push([...range]);
    return merged;
  }, []);
}

export function highlightHtml(html, words) {
  const terms = words.filter(Boolean);
  if (!html || terms.length === 0) return html;

  const template = document.createElement('template');
  template.innerHTML = html;
  const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);

  nodes.forEach((node) => {
    const text = node.nodeValue;
    const found = ranges(text, terms);
    if (!found.length) return;

    const fragment = document.createDocumentFragment();
    let position = 0;
    found.forEach(([start, end]) => {
      if (start > position) fragment.append(text.slice(position, start));
      const mark = document.createElement('mark');
      mark.className = 'search-hit';
      mark.textContent = text.slice(start, end);
      fragment.append(mark);
      position = end;
    });
    if (position < text.length) fragment.append(text.slice(position));
    node.replaceWith(fragment);
  });

  return template.innerHTML;
}
