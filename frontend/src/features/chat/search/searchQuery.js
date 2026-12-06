// Discord-like search syntax: words plus filters, e.g.
//   from:Leon has:image before:2026-12-01 tonight
//   from:"John Doe" during:2026-03-15
// Names with spaces go in quotes. Pure functions, so they are easy to test.

export const HAS_VALUES = ['image', 'video', 'file', 'link', 'gif'];
export const DATE_FILTERS = ['before', 'after', 'during'];

export const FILTERS = [
  { key: 'from', hint: 'user', description: 'Messages from a member' },
  { key: 'has', hint: 'link, image, video, file or gif', description: 'Messages with a link, file…' },
  { key: 'before', hint: 'YYYY-MM-DD', description: 'Sent before a day' },
  { key: 'after', hint: 'YYYY-MM-DD', description: 'Sent after a day' },
  { key: 'during', hint: 'YYYY-MM-DD', description: 'Sent on a day' },
];

const TOKEN = /(\w+):(?:"([^"]*)"|(\S*))|"([^"]*)"|(\S+)/g;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

function validDay(value) {
  if (!DAY.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

const sameName = (a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }) === 0;

/**
 * Text → API params ({ q, from, has, before, after, during }) and the problems found
 * (unknown member, bad date…), which are shown instead of searching.
 */
export function parseSearch(text, members = []) {
  const words = [];
  const has = [];
  const params = {};
  const problems = [];

  for (const match of text.matchAll(TOKEN)) {
    const [, key, quoted, plain, phrase, word] = match;
    if (key === undefined) {
      words.push(phrase ?? word);
      continue;
    }

    const name = key.toLowerCase();
    const value = (quoted ?? plain ?? '').trim();

    if (name === 'from') {
      const member = members.find((candidate) => sameName(candidate.name, value));
      if (member) params.from = member.id;
      else problems.push(value ? `No member called “${value}”.` : 'Who should the messages be from?');
    } else if (name === 'has') {
      if (HAS_VALUES.includes(value.toLowerCase())) has.push(value.toLowerCase());
      else problems.push(`“has:” can be ${HAS_VALUES.join(', ')}.`);
    } else if (DATE_FILTERS.includes(name)) {
      if (validDay(value)) params[name] = value;
      else problems.push(`“${name}:” needs a date like 2026-12-31.`);
    } else {
      // Not a filter (e.g. a time like 12:30): search it as text
      words.push(match[0]);
    }
  }

  const q = words.join(' ').trim();
  if (q) params.q = q;
  if (has.length) params.has = [...new Set(has)];
  if (!problems.length && Object.keys(params).length === 0) problems.push('Type something to search for.');

  return { params, problems, words: q ? q.split(/\s+/) : [] };
}

/**
 * Suggestions for the token being typed at the end of the text:
 * filter names, member names after "from:", values after "has:".
 * Each: { label, description, text } – `text` is the whole new input.
 */
export function searchSuggestions(text, members = []) {
  const match = /(?:^|\s)(\S*)$/.exec(text);
  const current = match ? match[1] : '';
  const before = text.slice(0, text.length - current.length);
  const filter = /^(\w+):(.*)$/.exec(current);

  if (!filter) {
    const typed = current.toLowerCase();
    return FILTERS.filter((item) => item.key.startsWith(typed))
      .map((item) => ({ label: `${item.key}:`, description: item.description, hint: item.hint, text: `${before}${item.key}:` }));
  }

  const [, key, value] = filter;
  const typed = value.replace(/^"/, '').toLowerCase();

  if (key.toLowerCase() === 'from') {
    return members
      .filter((member) => member.name.toLowerCase().includes(typed))
      .slice(0, 8)
      .map((member) => {
        const name = /\s/.test(member.name) ? `"${member.name}"` : member.name;
        return { label: member.name, description: 'Member', member, text: `${before}from:${name} ` };
      });
  }
  if (key.toLowerCase() === 'has') {
    return HAS_VALUES.filter((item) => item.startsWith(typed)).map((item) => ({ label: item, description: `has:${item}`, text: `${before}has:${item} ` }));
  }
  return [];
}
