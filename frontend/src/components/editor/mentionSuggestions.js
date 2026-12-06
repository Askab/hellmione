// What the "@" suggestion list offers: members of the conversation, then the general mentions.

export const SPECIAL_MENTIONS = [
  { type: 'everyone', label: '@everyone', description: 'Notify everyone who can see this conversation.', groupsOnly: true },
  { type: 'here', label: '@here', description: 'Notify everyone online in this conversation.', groupsOnly: true },
  { type: 'game', label: '@game', description: 'Mention a game' },
  { type: 'time', label: '@time', description: "Refer to a time in each reader's own time zone" },
];

const fold = (text) => text.normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase();

/**
 * @param {string} query  what follows the "@"
 * @param {Array} members  { id, name, … }
 * @param {boolean} groupChat  @everyone / @here only make sense in groups
 */
export function mentionSuggestions(query, members, groupChat, limit = 8) {
  const needle = fold(query);
  const matching = members
    .map((member) => ({ member, index: fold(member.name).indexOf(needle) }))
    .filter(({ index }) => index !== -1)
    // Names starting with the query first, then by name
    .sort((a, b) => Number(b.index === 0) - Number(a.index === 0) || a.member.name.localeCompare(b.member.name))
    .slice(0, limit)
    .map(({ member }) => ({ id: `user-${member.id}`, kind: 'mention', type: 'user', user: member, label: member.name }));

  const specials = SPECIAL_MENTIONS.filter((special) => (groupChat || !special.groupsOnly) && special.type.startsWith(needle)).map(
    (special) => ({ id: special.type, kind: 'mention', ...special }),
  );

  return [...matching, ...specials];
}
