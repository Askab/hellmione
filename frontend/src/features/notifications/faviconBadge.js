// Draws the unread count (or a dot) onto the favicon, like Discord. Keeps the original icons and
// puts them back when there is nothing unread. `doc` / `loadImage` make it testable.

const SIZE = 32;
const ORIGINAL = 'data-original-href';

function defaultLoadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

export function badgeLabel(count) {
  return count > 99 ? '99+' : String(count);
}

export async function setFaviconBadge({ count, dot }, { doc = document, loadImage = defaultLoadImage } = {}) {
  const links = [...doc.querySelectorAll('link[rel~="icon"]')];
  if (links.length === 0) return;
  links.forEach((link) => {
    if (!link.hasAttribute(ORIGINAL)) link.setAttribute(ORIGINAL, link.getAttribute('href'));
  });

  if (!count && !dot) {
    links.forEach((link) => link.setAttribute('href', link.getAttribute(ORIGINAL)));
    return;
  }

  const canvas = doc.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  let context = null;
  try {
    context = canvas.getContext('2d');
  } catch {
    // No canvas (e.g. tests)
  }
  if (!context) return;

  try {
    context.drawImage(await loadImage(links[0].getAttribute(ORIGINAL)), 0, 0, SIZE, SIZE);
  } catch {
    // Draw the badge on an empty icon
  }

  context.fillStyle = '#ed4245';
  context.strokeStyle = '#0c0f12';
  context.lineWidth = 2;
  context.beginPath();
  if (count) {
    const label = badgeLabel(count);
    const width = label.length > 1 ? 22 : 18;
    if (context.roundRect) context.roundRect(SIZE - width, SIZE - 18, width, 18, 9);
    else context.arc(SIZE - 9, SIZE - 9, 9, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    context.fillStyle = '#fff';
    context.font = `bold ${label.length > 2 ? 10 : 13}px sans-serif`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(label, SIZE - width / 2, SIZE - 8.5);
  } else {
    context.arc(SIZE - 7, SIZE - 7, 6, 0, Math.PI * 2);
    context.fill();
    context.stroke();
  }

  const url = canvas.toDataURL('image/png');
  links.forEach((link) => link.setAttribute('href', url));
}
