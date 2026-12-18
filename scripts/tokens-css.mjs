/**
 * Writes elements/components/tokens.css from the catalogue in elements/components/tokens.ts.
 * Run after changing a token: `yarn tokens:css`. tests/unit/element-tokens.test.ts fails while the file is stale.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { tokensCss } from '../elements/components/tokens.ts';

const out = fileURLToPath(new URL('../elements/components/tokens.css', import.meta.url));
writeFileSync(out, tokensCss());
process.stdout.write(`wrote ${out}\n`);
