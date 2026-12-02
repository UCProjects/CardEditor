const specials = ['ATK', 'DMG', 'HP', 'KR', 'cost', 'G', 'TOKEN', 'BASE', 'COMMON', 'RARE', 'EPIC', 'LEGENDARY', 'DT'];

const extensions = {
  DELTARUNE: '_DR',
  UTY: '_UTY',
};

const stats = {
  atk: 'stat-atk',
  cost: 'stat-cost',
  dmg: 'stat-dmg',
  gold: 'stat-gold',
  hp: 'stat-hp',
};

/**
 * @typedef {string | Macro} Node
 * @typedef {{ name: string; args: Node[][]; raw: string; }} Macro
 */

/**
 * @param {string} text
 * @returns {Node[]}
 */
function parse(text) {
  const tokens = text.split(/(\{\{[A-Za-z_]+:?|\}\}|\|)/).filter((token) => token);

  /** @returns {Node[]} */
  function sequence(inMacro) {
    const nodes = [];
    while (tokens.length) {
      const [token] = tokens;
      if (inMacro && (token === '|' || token === '}}')) break;
      tokens.shift();
      nodes.push(token.startsWith('{{') ? macro(token) : token);
    }
    return nodes;
  }

  /** @returns {Macro} */
  function macro(head) {
    const name = head.slice(2).replace(':', '');
    const args = [];
    const raw = [head];
    const hasArgs = head.endsWith(':') || tokens[0] === '|';
    if (!head.endsWith(':') && tokens[0] === '|') raw.push(tokens.shift());
    while (hasArgs) {
      const arg = sequence(true);
      args.push(arg);
      raw.push(stringify(arg));
      if (tokens[0] !== '|') break;
      raw.push(tokens.shift());
    }
    if (tokens[0] === '}}') raw.push(tokens.shift());
    return { name, args, raw: raw.join('') };
  }

  return sequence(false);
}

/** @param {Node[]} nodes */
function stringify(nodes) {
  return nodes.map((node) => (typeof node === 'string' ? node : node.raw)).join('');
}

/** @param {string[]} keywords */
function keywordMatcher(keywords) {
  const source = keywords.filter((keyword) => keyword).join('|');
  return {
    exact: new RegExp(`^(?:${source})$`),
    any: new RegExp(`(?<!\\\\)(?:${source})`, 'g'),
  };
}

const specialRegex = new RegExp(`(?<![\\w\\\\])(?:${specials.join('|')})(?!\\w)`, 'g');
const markupRegex = /[_{}\\]/;

/**
 * @param {{
 *  lang: Record<string, string>;
 *  keywords: string[];
 *  statuses?: string[];
 * }} options
 */
function createConverter({ lang, keywords, statuses = [] }) {
  const matcher = keywordMatcher(keywords);
  /** @type {Set<string>} */
  const unknown = new Set();
  /** @type {Set<string>} */
  const markup = new Set();

  /** @param {string} text */
  function escape(text) {
    if (markupRegex.test(text)) markup.add(text);
    return text
      .replace(matcher.any, '\\$&')
      .replace(specialRegex, '\\$&');
  }

  /** @param {string} text */
  function keyword(text) {
    if (matcher.exact.test(text)) return text;
    return `_${text}_`;
  }

  /**
   * @param {string} key
   * @param {string | number} [quantity]
   */
  function message(key, quantity = 1) {
    const value = lang[key];
    if (value === undefined) {
      unknown.add(key);
      return key;
    }
    return plain(value.replaceAll('$1', `${quantity}`));
  }

  /** @param {string} text */
  function plain(text) {
    return parse(text).map(function render(node) {
      if (typeof node === 'string') return node;
      const args = node.args.map((arg) => arg.map(render).join(''));
      switch (node.name.toLowerCase()) {
        case 'plural': {
          const [count, one, other = one] = args;
          return Number(count) === 1 ? one : other;
        }
        case 'image':
        case 'style': return args[1] ?? '';
        default: {
          unknown.add(`{{${node.name}}}`);
          return node.raw;
        }
      }
    }).join('');
  }

  /** @param {string[]} args */
  function override(args) {
    const found = args.find((arg) => arg.startsWith('override='));
    return found === undefined ? null : found.split('=')[1];
  }

  /** @param {string | undefined} arg */
  function quantity(arg) {
    return arg === undefined || Number.isNaN(Number(arg)) ? 1 : Number(arg);
  }

  /** @param {string} value */
  function clean(value = '') {
    return value.replaceAll('_', '-').toLowerCase();
  }

  /**
   * @param {string} name
   * @param {string[]} args
   * @param {(index: number) => string} text
   * @param {boolean} nested
   * @returns {string | undefined}
   */
  function handle(name, args, text, nested) {
    const key = name.toLowerCase();
    const custom = override(args);
    const [first = '', second] = args;
    if (Object.hasOwn(stats, key)) {
      const number = first.startsWith('override=') ? '' : first.trim();
      const label = custom ?? message(stats[key], number || 1);
      return number ? `${number} ${label}` : label;
    }
    switch (key) {
      case 'kw': return keyword(custom ?? message(`kw-${clean(first)}`));
      case 'tribe': return keyword(custom ?? message(`tribe-${clean(first)}`, quantity(second)));
      case 'enchant': return keyword(custom ?? message(`enchant-${clean(first)}`, quantity(second)));
      case 'artifact':
      case 'quest': return keyword(custom ?? message(`artifact-name-${first}`));
      case 'kr': return custom ?? message('stat-kr');
      case 'rarity': return custom ?? message(`rarity-${clean(first)}`);
      case 'soul': return `{{style|${first}|${custom ?? message(`soul-${clean(first)}`)}}}`;
      case 'card': {
        const cardName = custom ?? message(`card-name-${first}`, quantity(second));
        return nested ? `{{style|PATIENCE|${escape(cardName)}}}` : `{${cardName}}`;
      }
      case 'stats': return `{{stats|${args.map((_, index) => text(index)).join('|')}}}`;
      case 'style': return `{{style|${first}|${text(1)}}}`;
      case 'switch_left': return `{{switch|${text(1)}|left}}`;
      case 'switch_right': return `{{switch|${text(1)}|right}}`;
      case 'image': return escape(second ?? '');
      default: return undefined;
    }
  }

  /**
   * @param {Node[]} nodes
   * @param {boolean} nested
   * @returns {string}
   */
  function convertNodes(nodes, nested) {
    return nodes.map((node) => {
      if (typeof node === 'string') return escape(node);
      const args = node.args.map(stringify);
      const text = (index) => (node.args[index] ? convertNodes(node.args[index], true) : '');
      const result = handle(node.name, args, text, nested);
      if (result !== undefined) return result;
      unknown.add(`{{${node.name}}}`);
      return escape(node.raw);
    }).join('');
  }

  /** @param {string} text */
  function convertText(text = '') {
    return convertNodes(parse(text), false);
  }

  /** @param {string} key */
  function tribe(key) {
    return key.replaceAll('_', ' ').toLowerCase();
  }

  /** @param {{ name: string; counter: number; displayCounter: boolean; }} status */
  function effect({ name, counter, displayCounter }) {
    return displayCounter ? [name, counter] : name;
  }

  /** @param {any} card */
  function convertCard(card) {
    const monster = card.typeCard === 0;
    const description = lang[`card-${card.id}`];
    if (description === undefined) unknown.add(`card-${card.id}`);
    return {
      id: card.id,
      name: lang[`card-name-${card.id}`] === undefined ? card.name : message(`card-name-${card.id}`),
      image: card.name,
      cost: card.cost,
      ...(monster ? { attack: card.attack, health: card.hp } : {}),
      rarity: `${card.rarity}${extensions[card.extension] ?? ''}`,
      soul: card.soul?.name ?? '',
      tribes: (card.tribes ?? []).map(tribe),
      effects: (card.statuses ?? [])
        .filter(({ name }) => statuses.includes(name))
        .map(effect),
      description: convertText(description).trim(),
    };
  }

  /** @param {string} key */
  function convertEnchant(key) {
    const description = lang[`enchant-${key}-desc`];
    if (description === undefined) unknown.add(`enchant-${key}-desc`);
    const name = message(`enchant-${key}`);
    const counter = Number(description?.match(/Starts with (\d+) counters?/)?.[1]) || undefined;
    return {
      key,
      name,
      image: name,
      counter,
      description: convertText(description).trim(),
    };
  }

  return {
    convertCard,
    convertEnchant,
    convertText,
    markup,
    unknown,
  };
}

module.exports = {
  createConverter,
  parse,
};
