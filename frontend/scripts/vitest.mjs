// Runs Vitest with an upper-case drive letter in the working directory.
// On Windows a lower-case cwd (e.g. `h:\` from VS Code) makes Vitest load its
// runner twice (`h:/…` and `H:/…`), and every test file fails with
// "Cannot read properties of undefined (reading 'config')".
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cwd = process.cwd().replace(/^[a-z]:/, (drive) => drive.toUpperCase());
const vitestBin = fileURLToPath(new URL('../node_modules/vitest/vitest.mjs', import.meta.url))
  .replace(/^[a-z]:/, (drive) => drive.toUpperCase());

const result = spawnSync(process.execPath, [vitestBin, ...process.argv.slice(2)], {
  cwd,
  stdio: 'inherit',
});

process.exit(result.status ?? 1);
