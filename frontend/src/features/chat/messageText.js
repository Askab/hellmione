// Plain text of a message's HTML (for copying): line breaks kept, custom emoticons as :name:
export function messageToPlainText(html) {
  const template = document.createElement('template');
  template.innerHTML = html ?? '';
  const root = template.content;

  root.querySelectorAll('img').forEach((image) => image.replaceWith(image.getAttribute('alt') ?? ''));
  root.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
  root.querySelectorAll('p').forEach((paragraph, index) => {
    if (index > 0) paragraph.before('\n\n');
  });

  return root.textContent.trim();
}

// Reaction value of an emoji chosen in the picker
export function reactionValue(emoji) {
  return emoji.custom ? `:${emoji.label}:` : emoji.unicode;
}
