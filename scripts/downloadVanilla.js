const path = require('node:path');
const fs = require('node:fs/promises');
const fetch = require('./fetch');
const { createConverter } = require('./vanilla');

const DOMAIN = 'https://undercards.net';
const data = path.join('public', 'resources', 'data');

async function getJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.json();
}

async function readData(name) {
  return JSON.parse(await fs.readFile(path.join(data, `${name}.json`), 'utf8'));
}

async function run() {
  const { url, version } = await getJSON(`${DOMAIN}/card-data/latest.json`);
  const [{ cards }, lang, keywords, extra, statuses] = await Promise.all([
    getJSON(new URL(url, DOMAIN)),
    getJSON(`${DOMAIN}/translation/en.json`),
    readData('keywords'),
    readData('extra'),
    readData('status'),
  ]);

  const converter = createConverter({
    lang,
    keywords: [...keywords, ...extra].filter((entry) => typeof entry === 'string'),
    statuses,
  });
  const parsed = typeof cards === 'string' ? JSON.parse(cards) : cards;
  const converted = parsed
    .map(converter.convertCard)
    .sort((a, b) => a.id - b.id);

  const enchants = Object.keys(lang)
    .filter((key) => key.startsWith('enchant-') && !key.endsWith('-desc'))
    .map((key) => converter.convertEnchant(key.slice('enchant-'.length)));

  const list = (items) => items.map((item) => JSON.stringify(item)).join(',\n');
  const file = `{"version":${JSON.stringify(version)},"cards":[\n${list(converted)}\n],"enchants":[\n${list(enchants)}\n]}\n`;
  await fs.writeFile(path.join(data, 'vanilla.json'), file);

  console.log(`Vanilla: ${converted.length} cards, ${enchants.length} enchants (${version})`);
  if (converter.unknown.size) console.log(`Unknown: ${[...converter.unknown].join(', ')}`);
  if (converter.markup.size) console.log(`Editor markup in text: ${[...converter.markup].join(' | ')}`);
}

run().catch((e) => {
  console.error(e.message || e);
  process.exitCode = 1;
});
