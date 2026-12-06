import { ATOM_ATTRIBUTE, atomOf } from './atoms';

// Selections as character offsets inside the editor (text characters; <br>, <img> – custom
// emoticons – and chips (atoms: mentions, times, games) count as one),
// so they survive DOM changes made by formatting.

function countChars(fragment) {
  let count = (fragment.textContent?.length ?? 0) + fragment.querySelectorAll('br, img').length;
  fragment.querySelectorAll(`[${ATOM_ATTRIBUTE}]`).forEach((atom) => {
    count += 1 - atom.textContent.length;
  });
  return count;
}

export function offsetOf(root, container, offset) {
  const range = document.createRange();
  range.setStart(root, 0);
  range.setEnd(container, offset);
  return countChars(range.cloneContents());
}

export function getOffsets(root, range) {
  return {
    start: offsetOf(root, range.startContainer, range.startOffset),
    end: offsetOf(root, range.endContainer, range.endOffset),
  };
}

// DOM position of a character offset
function positionAt(root, target) {
  let count = 0;
  // The text inside atoms is not counted: the atom itself is one character
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: (node) => (node.nodeType === Node.TEXT_NODE && atomOf(node.parentNode, root) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === Node.TEXT_NODE) {
      const length = node.nodeValue.length;
      if (target <= count + length) return [node, target - count];
      count += length;
    } else if (node.nodeName === 'BR' || node.nodeName === 'IMG' || node.hasAttribute(ATOM_ATTRIBUTE)) {
      const parent = node.parentNode;
      const index = Array.prototype.indexOf.call(parent.childNodes, node);
      if (target === count) return [parent, index];
      count += 1;
      if (target === count) return [parent, index + 1];
    }
  }

  return [root, root.childNodes.length];
}

export function rangeFromOffsets(root, start, end = start) {
  const range = document.createRange();
  range.setStart(...positionAt(root, start));
  range.setEnd(...positionAt(root, end));
  return range;
}

export function selectOffsets(root, start, end = start) {
  const range = rangeFromOffsets(root, start, end);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  return range;
}

// The current selection if it lies inside `root`
export function selectionRangeIn(root) {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0);
  return root.contains(range.startContainer) && root.contains(range.endContainer) ? range : null;
}
