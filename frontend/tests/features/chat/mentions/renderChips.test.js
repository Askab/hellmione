import { describe, expect, it } from 'vitest';
import { renderChips } from '../../../../src/features/chat/mentions/renderChips';

const members = new Map([[2, { id: 2, name: 'Leon S. Kennedy' }], [1, { id: 1, name: 'Santy' }]]);

describe('renderChips', () => {
  it("shows members' current names and marks mine and the ones who left", () => {
    const { html } = renderChips(
      '<p><span class="mention" data-mention="user" data-user-id="2">@Leon</span> <span class="mention" data-mention="user" data-user-id="1">@Santy</span> <span class="mention" data-mention="user" data-user-id="9">@Gone</span></p>',
      { membersById: members, meId: 1 },
    );

    expect(html).toBe(
      '<p><span class="mention" data-mention="user" data-user-id="2">@Leon S. Kennedy</span> '
      + '<span class="mention is-me" data-mention="user" data-user-id="1">@Santy</span> '
      + '<span class="mention is-unknown" data-mention="user" data-user-id="9">@Gone</span></p>',
    );
  });

  it("writes times in the reader's time zone and tells about relative ones", () => {
    const now = Date.UTC(2026, 11, 9, 12, 0);
    const { html, relative } = renderChips(`<p><span class="timestamp" data-time="${now / 1000 + 7200}" data-format="R">x</span></p>`, { now });

    expect(relative).toBe(true);
    expect(html).toContain(`>${new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }).format(2, 'hour')}</span>`);
    expect(html).toContain('title="');
  });

  it('leaves messages without chips alone', () => {
    expect(renderChips('<p>plain</p>', {})).toEqual({ html: '<p>plain</p>', relative: false });
  });
});
