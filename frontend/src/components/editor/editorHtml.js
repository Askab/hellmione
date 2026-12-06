import DOMPurify from 'dompurify';
import { cleanAtoms, stripAtomMarkers } from './atoms';
import { FONT_FAMILIES, MAX_FONT_SIZE, MIN_FONT_SIZE } from './formats';

// What the editor may contain (the server applies the same rules)
const EDITOR_CONFIG = {
  ALLOWED_TAGS: ['b', 'strong', 'i', 'em', 'u', 's', 'del', 'strike', 'sub', 'sup', 'span', 'br', 'img'],
  ALLOWED_ATTR: ['style', 'src', 'alt', 'class', 'data-mention', 'data-user-id', 'data-time', 'data-format'],
};

// Images may only be custom emoticons (old messages point to /file/preview/{id})
function cleanImages(root) {
  root.querySelectorAll('img').forEach((image) => {
    const id = /^\/(?:api\/files|file\/preview)\/(\d+)$/.exec(image.getAttribute('src') ?? '')?.[1];
    if (!id || !image.classList.contains('custom-emoticon')) {
      image.remove();
      return;
    }
    const alt = image.getAttribute('alt') ?? '';
    [...image.attributes].forEach((attribute) => image.removeAttribute(attribute.name));
    image.setAttribute('src', `/api/files/${id}`);
    image.setAttribute('alt', alt);
    image.setAttribute('class', 'custom-emoticon');
  });
}

const ALLOWED_FAMILIES = new Map(FONT_FAMILIES.map((family) => [family.toLowerCase(), family]));

// Keep only the editor's style options on spans
function cleanStyles(root) {
  root.querySelectorAll('[style]').forEach((element) => {
    const { color, backgroundColor, fontSize, fontFamily } = element.style;
    const size = /^(\d+(?:\.\d+)?)px$/.exec(fontSize)?.[1];
    const family = ALLOWED_FAMILIES.get(fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, '').toLowerCase());

    element.removeAttribute('style');
    if (element.nodeName !== 'SPAN') return;
    if (color) element.style.color = color;
    if (backgroundColor) element.style.backgroundColor = backgroundColor;
    if (size && Number(size) >= MIN_FONT_SIZE && Number(size) <= MAX_FONT_SIZE) element.style.fontSize = `${size}px`;
    if (family) element.style.fontFamily = family;
  });
}

// Any HTML → content the editor can hold
export function toEditorHtml(html) {
  const template = document.createElement('template');
  template.innerHTML = DOMPurify.sanitize(html ?? '', EDITOR_CONFIG);
  cleanStyles(template.content);
  cleanImages(template.content);
  cleanAtoms(template.content);
  // Only emoticons and chips keep a class
  template.content.querySelectorAll('[class]:not(img):not([data-atom])').forEach((element) => element.removeAttribute('class'));
  return template.innerHTML;
}

// Stored message HTML (<p>…</p> paragraphs) → editor content with <br> line breaks
export function messageToEditorHtml(html) {
  const withBreaks = (html ?? '')
    .replace(/<\/p>\s*<p[^>]*>/gi, '<br><br>')
    .replace(/<\/?p[^>]*>/gi, '');
  return toEditorHtml(withBreaks);
}

// Editor DOM → HTML to save (without the trailing <br> browsers need to show a last empty line,
// nor the space put after a chip)
export function serializeEditor(root) {
  return stripAtomMarkers(toEditorHtml(root.innerHTML)).replace(/(?:<br>|&nbsp;|\s)+$/i, '');
}

export function isEditorEmpty(root) {
  return root.textContent.trim() === '' && !root.querySelector('img, [data-atom]');
}
