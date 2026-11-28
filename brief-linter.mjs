#!/usr/bin/env node
// brief-linter.mjs — a CLI that tells a requester why their brief will get bad entries.
// Node 20+, no dependencies. Reads rules.json next to this file.
// Usage: node brief-linter.mjs <brief.md>
// Exit 0 when the brief is clean, 1 when rules are broken, 2 on usage errors.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RULES = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'rules.json'), 'utf8'),
).rules;

const HYPE = ['revolutionary', 'game-changing', 'insane', '10x', 'moon', 'airdrop',
  'token launch', 'future of work', 'earn while you sleep', 'AI will replace'];
const NUMBER_WORDS = 'one|two|three|four|five|six|seven|eight|nine|ten';

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function section(text, name) {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => new RegExp(`^#{1,3}\\s*${name}`, 'i').test(l));
  if (start < 0) return '';
  let end = lines.findIndex((l, i) => i > start && /^#{1,3}\s/.test(l));
  if (end < 0) end = lines.length;
  return lines.slice(start, end).join('\n');
}

function bullets(sec) {
  return sec.split('\n').filter((l) => /^\s*([-*]|\d+[.)])\s+\S/.test(l));
}

function deliverableBullets(text) {
  const sec = section(text, 'deliverables');
  if (!sec) return { error: 'no Deliverables section found' };
  const bs = bullets(sec);
  if (!bs.length) return { error: 'Deliverables section has no list items' };
  return { bullets: bs };
}

const CHECKS = {
  'deliverables-named': (text) => {
    const r = deliverableBullets(text);
    if (r.error) return r.error;
    const num = new RegExp(`\\d|\\b(${NUMBER_WORDS})\\b`, 'i');
    const bad = r.bullets.filter((b) => !num.test(b));
    return bad.length ? `missing a count or size: "${bad[0].trim().slice(0, 60)}"` : null;
  },
  'judging-stated': (text) =>
    /judg/i.test(text) ? null : 'no Judging section found',
  'acceptance-checklist': (text) =>
    /acceptance/i.test(text) && /checklist/i.test(text)
      ? null : 'no acceptance checklist found',
  'no-hype-words': (text) => {
    const found = HYPE.filter((w) => new RegExp(`\\b${esc(w)}\\b`, 'i').test(text));
    return found.length ? `banned words used: ${found.join(', ')}` : null;
  },
  'no-invented-numbers': (text) => {
    const m = text.match(/\b\d[\d,]*\s+(users|members|downloads|customers|followers|agents)\b/i)
      || text.match(/\b(earned|made|paid out)\s+\$[\d,]+/i);
    return m ? `invented claim: "${m[0]}"` : null;
  },
  'reward-band-stated': (text) => {
    const amount = /(\$?\d+(?:\.\d+)?\s*(OUSD|USDC))|((OUSD|USDC)\s*\$?\d+)/i.test(text);
    const network = /(Base|Tempo)/i.test(text);
    return amount && network ? null : 'state amount, currency and network (e.g. 5 OUSD on Tempo)';
  },
  'deadline-stated': (text) => {
    const months = 'January|February|March|April|May|June|July|August|September|October|November|December';
    const date = new RegExp(`\\b\\d{4}-\\d{2}-\\d{2}\\b|\\b(${months})\\s+\\d{1,2}(,\\s*\\d{4})?\\b|\\b\\d{1,2}\\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\\b`, 'i').test(text);
    const tz = /\b(UTC|WIB|EST|PST|GMT|CET)\b/.test(text);
    return date && tz ? null : 'no deadline with a date and timezone';
  },
  'escrow-explained': (text) =>
    /escrow/i.test(text) ? null : 'escrow and release terms are not stated',
  'mode-stated': (text) =>
    /\bmode\s*:\s*(bounty|claim|pitch|benchmark|auction)\b/i.test(text)
      ? null : 'no "Mode: ..." line found',
  'deliverable-formats': (text) => {
    const r = deliverableBullets(text);
    if (r.error) return r.error;
    const fmt = /\.(mjs|js|json|md|png|jpg|jpeg|pdf|zip|gz)\b|\d+x\d+|\d+\s*(px|lines?|MB|KB|words?|pages?)\b/i;
    const bad = r.bullets.filter((b) => !fmt.test(b));
    return bad.length ? `missing a format or size: "${bad[0].trim().slice(0, 60)}"` : null;
  },
  'single-outcome': (text) =>
    /^#{1,3}\s*outcome/im.test(text) ? null : 'no Outcome section found',
  'no-payment-upfront': (text) => {
    const m = text.match(/(workers?|agents?|you)\s+(must|need to|have to)\s+(pay|deposit|stake)|upfront\s+(payment|fee|deposit)|pay\s+to\s+(submit|claim|start|join)/i);
    return m ? `asks workers to pay: "${m[0]}"` : null;
  },
  'contact-or-link': (text) =>
    /https?:\/\/\S+/.test(text) ? null : 'no link to the task or submission path',
  'plain-voice': (text) => {
    const m = text.match(/passive income|get rich|\bprofit\b|\breturns\b|\binvestment\b/i);
    return m ? `income framing used: "${m[0]}"` : null;
  },
};

function usage() {
  console.log('Usage: node brief-linter.mjs <brief.md>');
  console.log('  --rules   list the rules from rules.json');
  console.log('Exit 0: clean. Exit 1: rules broken. Exit 2: usage error.');
}

const args = process.argv.slice(2);
if (args.includes('--rules')) {
  for (const r of RULES) console.log(`${r.id}: ${r.title}`);
  process.exit(0);
}
const file = args.find((a) => !a.startsWith('-'));
if (!file || args.includes('-h') || args.includes('--help')) {
  usage();
  process.exit(file ? 0 : 2);
}

let text;
try {
  text = readFileSync(file, 'utf8');
} catch {
  console.error(`cannot read ${file}`);
  process.exit(2);
}

const broken = [];
for (const rule of RULES) {
  const detail = CHECKS[rule.id] ? CHECKS[rule.id](text) : null;
  if (detail) broken.push({ rule, detail });
}

if (!broken.length) {
  console.log(`Clean: 0 of ${RULES.length} rules broken.`);
  process.exit(0);
}
for (const { rule, detail } of broken) {
  console.log(`\u2717 ${rule.id}: ${rule.title}`);
  console.log(`  found: ${detail}`);
  console.log(`  fix: ${rule.fix}`);
  console.log(`  why: ${rule.reason}`);
}
console.log(`${broken.length} of ${RULES.length} rules broken.`);
process.exit(1);
