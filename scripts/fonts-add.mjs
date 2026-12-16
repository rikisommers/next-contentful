/**
 * Adds fonts from the Fontsource catalogue (https://fontsource.org): `yarn fonts:add space-grotesk`.
 * The id is the one in the font's Fontsource URL. See scripts/lib/fonts-add.mjs.
 */
import { addFont } from './lib/fonts-add.mjs';

const ids = process.argv.slice(2);
if (ids.length === 0) {
  process.stderr.write('Usage: yarn fonts:add <catalogue id>... (e.g. space-grotesk)\n');
  process.exit(1);
}
for (const id of ids) {
  try {
    const result = await addFont(id);
    process.stdout.write(
      result.added ? `Added ${result.family} as '${result.key}': ${result.files.join(', ')}\n` : `'${result.key}' is already in the registry.\n`
    );
  } catch (error) {
    process.stderr.write(`${id}: ${error.message}\n`);
    process.exitCode = 1;
  }
}
