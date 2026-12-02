import { keywords, specials } from '../keywords.js';
import Builder from '../utils/builder.js';
import { hasKey } from '../utils/funcs.js';

const underlineRegex = new Builder(() => new RegExp(`(?<!\\\\)(${keywords.join('|')})(?![^{]*})|_([^_]+)_`, 'g'));
const specialRegex = new RegExp(`(?<!{|"|>|\\w|\\\\)(${specials.join('|')})(?![\\w}])`, 'g');
const colorRegex = /(?<!{){(?!{)([^;|}]*)[^}]*[;|]([^}]*)}/g; // /\{color:([^}]+)}(.*){\/color}/g;
const highlightRegex = /(?<!{){(?!{)([^|}]+)}/g;
const commandRegex = /{{([^{}]*)}}/g;

const styles = {
  tropical: 'tropical',
  red: 'DETERMINATION',
  yellow: 'gold',
  blue: 'RARE',
  bravery: 'BRAVERY',
  determination: 'DETERMINATION',
  integrity: 'INTEGRITY',
  justice: 'JUSTICE',
  kindness: 'KINDNESS',
  patience: 'PATIENCE',
  perseverance: 'PERSEVERANCE',
};

const commands = {
  // image() {},
  stats(args) {
    return ['COST', 'attack', 'health']
      .slice(Math.max(0, 3 - args.length))
      .map((clazz, i) => {
        const text = args[i];
        if (text.trim()) return text.replace(/\d+/, `<span class="${clazz}">$&</span>`);
        return '';
      })
      .filter(_ => _)
      .join('/');
  },
  switch([text, direction = 'left']) {
    if (!text) return '';
    return `<span class="switch${direction.startsWith('r') ? 'Right' : 'Left'}">${text}</span>`;
  },
  'switch_left'([, text]) {
    return commands.switch([text, 'left']);
  },
  'switch_right'([, text]) {
    return commands.switch([text, 'right']);
  },
  style([name = '', text = '']) {
    const key = name.trim().toLowerCase();
    if (!hasKey(styles, key)) return text;
    return `<span class="${styles[key]}">${text}</span>`;
  },
};

const classes = {
  ATK: 'attack',
  DMG: 'damage',
  G: 'gold',
  HP: 'health',
  KR: 'poison',
  cost: 'COST',
};

export function getHTMLDescription(description = '') {
  const escaped = description
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
  return processCommands(escaped)
    .replace(underlineRegex.value, (_, $1, $2) => `<span class="underline">${$2 || $1}</span>`)
    .replace(colorRegex, (_, $1, $2) => `<span style="color:${$1}">${$2}</span>`)
    .replace(specialRegex, (_, $1) => `<span class="${getClass($1)}">${$1}</span>`)
    .replace(highlightRegex, (_, $1) => `<span class="cardName">${$1}</span>`)
    .replaceAll('\\', '');
}

/** @param {string} text */
function processCommands(text) {
  const result = text.replace(commandRegex, (_, $1) => process($1));
  return result === text ? result : processCommands(result);
}

function process(text = '') {
  const [first = '', ...args] = text.split('|');
  const [command, ...rest] = first.split(':');
  if (rest.length) {
    const add = rest.join(':');
    if (add) args.unshift(add);
  }
  const key = command.toLowerCase();
  const handler = hasKey(commands, key) && commands[key];
  if (typeof handler !== 'function') return '';
  return handler(args);
}

function getClass(keyword) {
  return hasKey(classes, keyword) ? classes[keyword] : keyword;
}
