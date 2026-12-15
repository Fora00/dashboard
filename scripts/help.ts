// Lists the owner's npm scripts, grouped by use (CMD1): `npm run help`;
// `npm run help -- --tutti` adds Claude's, dev ones and the old names.
// The list lives in scripts/commands.ts.
import { helpText } from './commands.ts'

console.log(helpText(process.argv.slice(2).includes('--tutti')))
