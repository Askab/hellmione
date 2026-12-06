// What the tab shows about unread messages (like Discord):
// - count: mentions of me + unread messages of private chats (muted chats: only mentions)
// - dot: there are other unread messages (plain group messages) – no number for those
export function unreadSummary(groups = []) {
  let count = 0;
  let dot = false;

  groups.forEach((group) => {
    const unread = group.unread_count ?? 0;
    const mentions = group.unread_mentions_count ?? 0;

    if (group.type !== 'group' && !group.muted) {
      count += unread;
    } else {
      count += mentions;
      if (!group.muted && unread > mentions) dot = true;
    }
  });

  return { count, dot: count === 0 && dot };
}

export const BASE_TITLE = 'Hellmione';

export function titleFor({ count, dot }, base = BASE_TITLE) {
  if (count > 0) return `(${count}) ${base}`;
  return dot ? `• ${base}` : base;
}
