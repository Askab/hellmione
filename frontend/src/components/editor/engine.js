// Formatting engine of the mini editor. Works on a root element (the contenteditable)
// and a Range inside it. Formatting only ever applies to the selected text.
//
// Approach: split the DOM at both ends of the range up to the root ("isolate"), so the
// selection becomes whole root-level nodes that can be changed without touching anything
// around them; then normalize and restore the selection by character offsets.

import { atomOf, isAtom } from './atoms';
import { STYLE_FORMATS, TAG_FORMATS } from './formats';
import { getOffsets, rangeFromOffsets } from './selection';

const indexIn = (node) => Array.prototype.indexOf.call(node.parentNode.childNodes, node);

// Text nodes the range covers with at least one character
export function textNodesInRange(root, range) {
  const nodes = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!range.intersectsNode(node) || node.nodeValue.length === 0) continue;
    const start = node === range.startContainer ? range.startOffset : 0;
    const end = node === range.endContainer ? range.endOffset : node.nodeValue.length;
    if (end > start) nodes.push(node);
  }
  return nodes;
}

export function hasSelection(root, range) {
  return Boolean(range && !range.collapsed && root.contains(range.commonAncestorContainer) && textNodesInRange(root, range).length);
}

function closest(node, root, predicate) {
  for (let current = node.parentNode; current && current !== root; current = current.parentNode) {
    if (predicate(current)) return current;
  }
  return null;
}

export function isFormatActive(root, range, format) {
  const { matches } = TAG_FORMATS[format];
  const nodes = textNodesInRange(root, range);
  return nodes.length > 0 && nodes.every((node) => closest(node, root, (el) => matches.includes(el.nodeName)));
}

// The style value shared by the whole selection ('' when mixed or unset)
export function styleValue(root, range, property) {
  const values = new Set(
    textNodesInRange(root, range).map((node) => closest(node, root, (el) => el.style?.[property])?.style[property] ?? ''),
  );
  return values.size === 1 ? [...values][0] : '';
}

// Split the tree at a boundary up to `root`; returns the boundary's index among root's children
function splitAt(root, container, offset) {
  let parent;
  let index;

  // Never inside a chip: before it when at its start, after it otherwise
  const atom = atomOf(container, root);
  if (atom) {
    const atStart = offset === 0 && (container === atom || container === atom.firstChild);
    return splitAt(root, atom.parentNode, indexIn(atom) + (atStart ? 0 : 1));
  }

  if (container.nodeType === Node.TEXT_NODE) {
    parent = container.parentNode;
    if (offset === 0) index = indexIn(container);
    else if (offset >= container.nodeValue.length) index = indexIn(container) + 1;
    else index = indexIn(container.splitText(offset));
  } else {
    parent = container;
    index = offset;
  }

  while (parent !== root) {
    const grand = parent.parentNode;
    const parentIndex = indexIn(parent);

    if (index === 0) {
      index = parentIndex;
    } else if (index >= parent.childNodes.length) {
      index = parentIndex + 1;
    } else {
      const clone = parent.cloneNode(false);
      while (parent.childNodes.length > index) clone.appendChild(parent.childNodes[index]);
      grand.insertBefore(clone, parent.nextSibling);
      index = parentIndex + 1;
    }
    parent = grand;
  }
  return index;
}

// Make the selected content a run of whole root-level nodes and return them
export function isolate(root, range) {
  const endIndex = splitAt(root, range.endContainer, range.endOffset);
  const marker = document.createComment('end');
  root.insertBefore(marker, root.childNodes[endIndex] ?? null);

  const startIndex = splitAt(root, range.startContainer, range.startOffset);
  const nodes = Array.prototype.slice.call(root.childNodes, startIndex, indexIn(marker));
  marker.remove();
  return nodes;
}

function unwrap(element) {
  const parent = element.parentNode;
  while (element.firstChild) parent.insertBefore(element.firstChild, element);
  element.remove();
}

// Unwrap matching elements inside `nodes` (and the nodes themselves); returns the new node list
function unwrapAll(nodes, predicate) {
  const result = [];
  nodes.forEach((node) => {
    if (node.nodeType !== Node.ELEMENT_NODE) {
      result.push(node);
      return;
    }
    node.querySelectorAll('*').forEach((el) => {
      if (!isAtom(el) && !atomOf(el, node) && predicate(el)) unwrap(el);
    });
    if (!isAtom(node) && predicate(node)) {
      result.push(...node.childNodes);
      unwrap(node);
    } else {
      result.push(node);
    }
  });
  return result;
}

function wrap(nodes, element) {
  if (!nodes.length) return;
  nodes[0].parentNode.insertBefore(element, nodes[0]);
  nodes.forEach((node) => element.appendChild(node));
}

function removeStyle(nodes, property) {
  const clear = (el) => {
    if (el.nodeName === 'SPAN' && el.style[property]) el.style[property] = '';
  };
  nodes.forEach((node) => {
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    clear(node);
    node.querySelectorAll('span').forEach(clear);
  });
  // Spans without any style left are just wrappers
  return unwrapAll(nodes, (el) => el.nodeName === 'SPAN' && !el.getAttribute('style')?.trim());
}

const VOID = ['BR', 'IMG'];

const isEmptyElement = (el) => !VOID.includes(el.nodeName) && !isAtom(el) && el.textContent === '' && !el.querySelector('br, img');

const sameFormat = (a, b) =>
  a.nodeType === Node.ELEMENT_NODE &&
  b.nodeType === Node.ELEMENT_NODE &&
  !isAtom(a) &&
  !isAtom(b) &&
  a.nodeName === b.nodeName &&
  !VOID.includes(a.nodeName) &&
  (a.getAttribute('style') ?? '') === (b.getAttribute('style') ?? '');

// Remove empty and redundant elements, merge equal neighbours and adjacent text
export function normalize(node) {
  [...node.childNodes].forEach((child) => {
    // Chips stay exactly as they are
    if (child.nodeType !== Node.ELEMENT_NODE || isAtom(child)) return;
    normalize(child);
    if (isEmptyElement(child)) child.remove();
    else if (child.nodeName === 'SPAN' && !child.getAttribute('style')?.trim()) unwrap(child);
  });

  for (let child = node.firstChild; child; child = child.nextSibling) {
    while (child.nextSibling && sameFormat(child, child.nextSibling)) {
      const next = child.nextSibling;
      while (next.firstChild) child.appendChild(next.firstChild);
      next.remove();
      normalize(child);
    }
  }
  node.normalize();
}

// Runs `change(nodes)` on the isolated selection; returns the range to select afterwards
function transform(root, range, change) {
  const { start, end } = getOffsets(root, range);
  change(isolate(root, range));
  normalize(root);
  return rangeFromOffsets(root, start, end);
}

export function setFormat(root, range, format, enabled) {
  const { tag, matches, excludes } = TAG_FORMATS[format];
  const removed = [...matches, ...(enabled && excludes ? TAG_FORMATS[excludes].matches : [])];

  return transform(root, range, (nodes) => {
    const plain = unwrapAll(nodes, (el) => removed.includes(el.nodeName));
    if (enabled) wrap(plain, document.createElement(tag));
  });
}

// On when not the whole selection has the format yet, off otherwise
export function toggleFormat(root, range, format) {
  return setFormat(root, range, format, !isFormatActive(root, range, format));
}

// `value` '' removes the style from the selection
export function setStyle(root, range, property, value) {
  return transform(root, range, (nodes) => {
    const plain = removeStyle(nodes, property);
    if (!value) return;

    // The selection is exactly one span: add the style to it instead of nesting a new one
    if (plain.length === 1 && plain[0].nodeName === 'SPAN' && !isAtom(plain[0])) {
      plain[0].style[property] = value;
      return;
    }
    const span = document.createElement('span');
    span.style[property] = value;
    wrap(plain, span);
  });
}

export function clearFormatting(root, range) {
  const tags = Object.values(TAG_FORMATS).flatMap((format) => format.matches);
  return transform(root, range, (nodes) => {
    const plain = unwrapAll(nodes, (el) => tags.includes(el.nodeName));
    STYLE_FORMATS.reduce((current, property) => removeStyle(current, property), plain);
  });
}

// Where typed text should go so it does not continue a formatted run: right after/before
// a formatted root-level element when the caret is at its end/start. Null = type normally.
export function plainInsertionPoint(root, range) {
  if (!range.collapsed) return null;

  let top = range.startContainer;
  if (top === root) return null;
  while (top.parentNode !== root) top = top.parentNode;
  if (top.nodeType !== Node.ELEMENT_NODE || top.nodeName === 'BR') return null;
  // Next to a chip: right after / before it
  if (isAtom(top)) return { parent: root, index: indexIn(top) + (range.startOffset === 0 && range.startContainer !== root ? 0 : 1) };

  const before = document.createRange();
  before.setStart(top, 0);
  before.setEnd(range.startContainer, range.startOffset);
  const offset = before.toString().length;

  if (offset === top.textContent.length) return { parent: root, index: indexIn(top) + 1 };
  if (offset === 0) return { parent: root, index: indexIn(top) };
  return null;
}

// Replace the selection with plain text; `multiline` keeps line breaks as <br>
export function insertPlainText(root, range, text, multiline) {
  const { start } = getOffsets(root, range);
  range.deleteContents();

  const lines = (multiline ? text.replace(/\r\n?/g, '\n') : text.replace(/\s*[\r\n]+\s*/g, ' ')).split('\n');
  const fragment = document.createDocumentFragment();
  lines.forEach((line, index) => {
    if (index > 0) fragment.appendChild(document.createElement('br'));
    if (line) fragment.appendChild(document.createTextNode(line));
  });

  const point = plainInsertionPoint(root, range);
  if (point) point.parent.insertBefore(fragment, point.parent.childNodes[point.index] ?? null);
  else range.insertNode(fragment);

  normalize(root);
  // Each line's characters + one per line break
  const inserted = lines.reduce((sum, line) => sum + line.length, 0) + lines.length - 1;
  return rangeFromOffsets(root, start + inserted);
}

export function insertLineBreak(root, range) {
  return insertPlainText(root, range, '\n', true);
}

// ── Emoji ────────────────────────────────────────────────────────────────

// Unicode emoji as text; custom emoticons as <img class="custom-emoticon"> (one character)
export function insertEmoji(root, range, emoji, multiline) {
  if (!emoji.custom) return insertPlainText(root, range, emoji.unicode, multiline);

  const { start } = getOffsets(root, range);
  range.deleteContents();

  const image = document.createElement('img');
  image.src = emoji.url;
  image.alt = `:${emoji.label}:`;
  image.className = 'custom-emoticon';

  const point = plainInsertionPoint(root, range);
  if (point) point.parent.insertBefore(image, point.parent.childNodes[point.index] ?? null);
  else range.insertNode(image);

  normalize(root);
  return rangeFromOffsets(root, start + 1);
}

const SHORTCODE_BEFORE_CARET = /(?:^|[\s(])(:([a-z0-9_+-]{2,}))$/i;

// A `:code` being typed right before the caret: { code, range } (range covers ":code")
export function shortcodeBeforeCaret(root, range) {
  if (!range?.collapsed || range.startContainer.nodeType !== Node.TEXT_NODE) return null;
  if (!root.contains(range.startContainer)) return null;

  const text = range.startContainer.nodeValue.slice(0, range.startOffset);
  const match = SHORTCODE_BEFORE_CARET.exec(text);
  if (!match) return null;

  const codeRange = document.createRange();
  codeRange.setStart(range.startContainer, range.startOffset - match[1].length);
  codeRange.setEnd(range.startContainer, range.startOffset);
  return { code: match[2], range: codeRange };
}

// ── Mentions, times, games (atoms) ───────────────────────────────────────

// Inserts a chip (see atoms.js) and a space after it, replacing the range (e.g. the typed "@leo")
export function insertAtom(root, range, atom) {
  const { start } = getOffsets(root, range);
  range.deleteContents();

  const point = plainInsertionPoint(root, range);
  if (point) point.parent.insertBefore(atom, point.parent.childNodes[point.index] ?? null);
  else range.insertNode(atom);
  atom.after(document.createTextNode(' '));

  normalize(root);
  return rangeFromOffsets(root, start + 2);
}

const MENTION_BEFORE_CARET = /(?:^|[\s(])(@([^\s@]{0,32}))$/u;

// An "@query" being typed right before the caret: { query, range } (range covers "@query")
export function mentionBeforeCaret(root, range) {
  if (!range?.collapsed || range.startContainer.nodeType !== Node.TEXT_NODE) return null;
  if (!root.contains(range.startContainer) || atomOf(range.startContainer, root)) return null;

  const text = range.startContainer.nodeValue.slice(0, range.startOffset).replace(/ /g, ' ');
  const match = MENTION_BEFORE_CARET.exec(text);
  if (!match) return null;

  const mentionRange = document.createRange();
  mentionRange.setStart(range.startContainer, range.startOffset - match[1].length);
  mentionRange.setEnd(range.startContainer, range.startOffset);
  return { query: match[2], range: mentionRange };
}
