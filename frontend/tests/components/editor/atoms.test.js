import { describe, expect, it } from 'vitest';
import { cleanAtoms, formatTimestamp, gameAtom, mentionAtom, stripAtomMarkers, timestampAtom } from '../../../src/components/editor/atoms';

const html = (node) => node.outerHTML;

describe('atoms', () => {
  it('builds non-editable chips', () => {
    expect(html(mentionAtom('user', { id: 2, name: 'Leon' }))).toBe(
      '<span class="mention" data-mention="user" data-user-id="2" data-atom="" contenteditable="false">@Leon</span>',
    );
    expect(mentionAtom('everyone').textContent).toBe('@everyone');
    expect(gameAtom('  Resident Evil 4 ').textContent).toBe('🎮 Resident Evil 4');
    expect(timestampAtom(1765290600, 'd').dataset).toMatchObject({ time: '1765290600', format: 'd' });
  });

  it('formats times for the reader', () => {
    const at = Date.UTC(2026, 11, 9, 12, 0) / 1000;
    expect(formatTimestamp(at + 2 * 3600, 'R', at * 1000, 'en')).toBe('in 2 hours');
    expect(formatTimestamp(at - 60, 'R', at * 1000, 'en')).toBe('1 minute ago');
    expect(formatTimestamp(at, 'd', 0, 'en-US')).toMatch(/12\/9\/2026/);
    expect(formatTimestamp(Number.NaN, 'f')).toBe('');
  });

  it('turns stored chips into atoms and drops broken ones', () => {
    const root = document.createElement('div');
    root.innerHTML =
      '<span class="mention" data-mention="user" data-user-id="2" style="color:red">@Leon</span>'
      + '<span class="mention" data-mention="admins">@admins</span>'
      + '<span class="timestamp" data-time="1765290600" data-format="X">soon</span>'
      + '<span class="game-mention">🎮 Doom</span>';

    cleanAtoms(root);

    expect(root.innerHTML).toBe(
      '<span class="mention" data-mention="user" data-user-id="2" data-atom="" contenteditable="false">@Leon</span>'
      + '@admins'
      + 'soon'
      + '<span class="game-mention" data-atom="" contenteditable="false">🎮 Doom</span>',
    );
    expect(stripAtomMarkers(root.innerHTML)).not.toMatch(/data-atom|contenteditable/);
  });
});
