// Syntax highlighting for code previews. highlight.js and each language are loaded on
// demand, so the chat bundle stays small until a code file is shown.

const LANGUAGE_LOADERS = {
  bash: () => import('highlight.js/lib/languages/bash'),
  c: () => import('highlight.js/lib/languages/c'),
  cpp: () => import('highlight.js/lib/languages/cpp'),
  csharp: () => import('highlight.js/lib/languages/csharp'),
  css: () => import('highlight.js/lib/languages/css'),
  dart: () => import('highlight.js/lib/languages/dart'),
  diff: () => import('highlight.js/lib/languages/diff'),
  dos: () => import('highlight.js/lib/languages/dos'),
  go: () => import('highlight.js/lib/languages/go'),
  ini: () => import('highlight.js/lib/languages/ini'),
  java: () => import('highlight.js/lib/languages/java'),
  javascript: () => import('highlight.js/lib/languages/javascript'),
  json: () => import('highlight.js/lib/languages/json'),
  kotlin: () => import('highlight.js/lib/languages/kotlin'),
  less: () => import('highlight.js/lib/languages/less'),
  lua: () => import('highlight.js/lib/languages/lua'),
  markdown: () => import('highlight.js/lib/languages/markdown'),
  perl: () => import('highlight.js/lib/languages/perl'),
  php: () => import('highlight.js/lib/languages/php'),
  powershell: () => import('highlight.js/lib/languages/powershell'),
  python: () => import('highlight.js/lib/languages/python'),
  r: () => import('highlight.js/lib/languages/r'),
  ruby: () => import('highlight.js/lib/languages/ruby'),
  rust: () => import('highlight.js/lib/languages/rust'),
  scss: () => import('highlight.js/lib/languages/scss'),
  sql: () => import('highlight.js/lib/languages/sql'),
  swift: () => import('highlight.js/lib/languages/swift'),
  typescript: () => import('highlight.js/lib/languages/typescript'),
  xml: () => import('highlight.js/lib/languages/xml'),
  yaml: () => import('highlight.js/lib/languages/yaml'),
};

let corePromise = null;

async function loadLanguage(language) {
  corePromise ??= import('highlight.js/lib/core').then((module) => module.default);
  const hljs = await corePromise;
  if (!hljs.getLanguage(language)) {
    const definition = await LANGUAGE_LOADERS[language]();
    hljs.registerLanguage(language, definition.default);
  }
  return hljs;
}

/**
 * Highlighted HTML of `code`, or null when the language is unknown.
 * highlight.js escapes the code: the result only contains its own <span class="hljs-…"> tags.
 */
export async function highlightCode(code, language) {
  if (!language || !LANGUAGE_LOADERS[language]) return null;
  const hljs = await loadLanguage(language);
  return hljs.highlight(code, { language, ignoreIllegals: true }).value;
}
