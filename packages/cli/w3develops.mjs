#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { readStudyGroups, searchPublicLearning } from './client.mjs';
import manifest from './package.json' with { type: 'json' };

const help = `Usage:
  w3develops search <keywords> [--json]
  w3develops study-groups
  w3develops --help
  w3develops --version

Commands:
  search        Search public learning resources. --json wraps the Markdown in JSON.
  study-groups  Authorize in your browser and read the approved directory as JSON.`;

async function main() {
  const { values, positionals } = parseArgs({
    options: {
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
      json: { type: 'boolean' },
    },
    allowPositionals: true,
  });
  const [command, ...keywords] = positionals;
  if (values.version) {
    console.log(manifest.version);
  } else if (values.help || (!command && !values.json)) {
    console.log(help);
  } else if (command === 'search') {
    const markdown = await searchPublicLearning(keywords.join(' '));
    process.stdout.write(values.json ? JSON.stringify({ markdown }, null, 2) + '\n' : markdown);
  } else if (command === 'study-groups' && keywords.length === 0 && !values.json) {
    console.log(JSON.stringify(await readStudyGroups(), null, 2));
  } else {
    throw new Error('Use w3develops --help to see supported commands and options.');
  }
}

await main().catch(error => {
  console.error('w3develops: ' + error.message);
  process.exitCode = 1;
});
