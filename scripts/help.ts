// Lists the owner's npm scripts, grouped by use (CMD1): `npm run help`;
// `npm run help -- --tutti` adds Claude's and the dev ones.
// The list lives in scripts/commands.ts.
import { helpText } from './commands.ts'

console.log(helpText(process.argv.slice(2).includes('--tutti')))
