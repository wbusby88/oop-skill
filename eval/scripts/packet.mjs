import { readFileSync } from 'node:fs';
const stage = Number(process.argv[2]);
const names = ['01-initial', '02-extension', '03-helper-pressure', '04-substitution'];
if (![1, 2, 3, 4].includes(stage) || process.argv.length !== 3) {
  console.error('Usage: node eval/scripts/packet.mjs <1..4>'); process.exit(2);
}
for (const path of ['loader.md', 'charter.md', `prompts/${names[stage - 1]}.md`]) {
  process.stdout.write(readFileSync(new URL(`../public/${path}`, import.meta.url)));
  process.stdout.write('\n');
}
