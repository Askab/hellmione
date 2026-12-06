import { formatTimestamp } from '../../../components/editor/atoms';

/**
 * Prepares the chips of (sanitized) message HTML for the reader:
 * - member mentions show the member's current name (left members are marked), mine are marked
 * - times are written in the reader's time zone and language (full date as a tooltip)
 * Returns { html, relative } – `relative`: it has "in 2 hours"-style times that age.
 */
export function renderChips(html, { membersById = new Map(), meId = null, now = Date.now() } = {}) {
  if (!html || !/class="(mention|timestamp)/.test(html)) return { html, relative: false };

  const template = document.createElement('template');
  template.innerHTML = html;
  let relative = false;

  template.content.querySelectorAll('span.mention[data-mention="user"]').forEach((chip) => {
    const id = Number(chip.dataset.userId);
    const member = membersById.get(id);
    if (member) chip.textContent = `@${member.name}`;
    else chip.classList.add('is-unknown');
    if (id === meId) chip.classList.add('is-me');
  });

  template.content.querySelectorAll('span.timestamp').forEach((chip) => {
    const seconds = Number(chip.dataset.time);
    chip.textContent = formatTimestamp(seconds, chip.dataset.format, now);
    chip.title = new Date(seconds * 1000).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' });
    if (chip.dataset.format === 'R') relative = true;
  });

  return { html: template.innerHTML, relative };
}
