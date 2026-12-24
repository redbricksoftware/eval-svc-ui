// After a build: every file that package.json exports is there.
import { existsSync, readFileSync } from 'node:fs';

const { exports } = JSON.parse(readFileSync('package.json', 'utf8'));
const missing = Object.entries(exports).flatMap(([subpath, target]) => {
  const files = typeof target === 'string' ? [target] : Object.values(target);
  return files
    .filter((file) => !existsSync(file))
    .map((file) => `${subpath}: ${file}`);
});
if (missing.length > 0) {
  console.error(
    `The build did not make what package.json exports:\n${missing.join('\n')}`,
  );
  process.exit(1);
}
