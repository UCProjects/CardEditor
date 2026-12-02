import { getLayers, ImageType } from '../imageBank.js';
import { Elements, TextSizes } from '../elements/types.js';
import Select from '../select/index.js';
import { error } from '../toast/index.js';
import { loadStyle } from '../utils/funcs.js';
import { img, span } from '../utils/html.js';
import loadResource from '../utils/resource.js';

loadStyle('/resources/styles/dialog.css', '/resources/styles/vanilla.css');

/**
 * @typedef {{
 *  id: number;
 *  name: string;
 *  image: string;
 *  cost: number;
 *  attack?: number;
 *  health?: number;
 *  rarity: string;
 *  soul: string;
 *  tribes: string[];
 *  effects: (string | [string, number])[];
 *  description: string;
 * }} VanillaCard
 *
 * @typedef {{
 *  key: string;
 *  name: string;
 *  image: string;
 *  counter?: number;
 *  description: string;
 * }} VanillaEnchant
 *
 * @typedef {{
 *  type: string;
 *  imageType: import('../imageBank.js').ImageTypes;
 *  defaults?: Record<string, unknown>;
 *  data: VanillaCard | VanillaEnchant;
 * }} Entry
 */

/** @type {HTMLDialogElement} */
const dialog = document.querySelector('#vanilla');

/** @type {Map<string, Entry>} */
const entries = new Map();

/** @type {Record<string, string[]>} */
const kinds = {};

const tabs = [...dialog.querySelectorAll('[role="tab"]')];

const select = new Select(dialog.querySelector('[data-select]'), {
  renderer(id, label) {
    const div = document.createElement('div');
    const entry = entries.get(id);
    const layers = entry ? getLayers(entry.data.image, entry.imageType).filter(Boolean) : [];
    if (layers.length) {
      const stack = span('');
      stack.classList.add('layers');
      stack.append(...layers.map((url) => {
        const image = img(url);
        image.loading = 'lazy';
        return image;
      }));
      div.append(stack);
    }
    div.append(span(label));
    return div;
  },
  getLabel(id) {
    return entries.get(id)?.data.name ?? '';
  },
});
select.on('change', (id) => dialog.close(id));

const current = { kind: 'cards', shown: '' };

function show(kind) {
  current.kind = kind;
  tabs.forEach((tab) => tab.setAttribute('aria-selected', `${tab.dataset.kind === kind}`));
  select.placeholder = `Search ${kind}`;
  if (current.shown === kind) return;
  current.shown = kind;
  select.options = kinds[kind] ?? [];
}

tabs.forEach((tab) => tab.addEventListener('click', () => {
  show(tab.dataset.kind);
  dialog.querySelector('[data-select] input').focus();
}));

/**
 * @template {VanillaCard | VanillaEnchant} T
 * @param {T[]} list
 * @param {(item: T) => string} idOf
 * @param {Omit<Entry, 'data'>} kind
 */
function addAll(list, idOf, kind) {
  return list
    .toSorted((a, b) => a.name.localeCompare(b.name))
    .map((data) => {
      const id = idOf(data);
      entries.set(id, { ...kind, data });
      return id;
    });
}

async function load() {
  if (entries.size) return true;
  try {
    /** @type {{ cards: VanillaCard[]; enchants?: VanillaEnchant[] }} */
    const data = await loadResource('vanilla');
    kinds.cards = addAll(data.cards, ({ id }) => `${id}`, { type: Elements.Card, imageType: ImageType.Avatar });
    kinds.enchants = addAll(data.enchants ?? [], ({ key }) => `enchant:${key}`, {
      type: Elements.Enchant,
      imageType: ImageType.Enchant,
      defaults: { size: TextSizes.Short },
    });
    return true;
  } catch (e) {
    console.error(e);
    error({ body: 'Failed to load vanilla cards' });
    return false;
  }
}

/** @param {{ type: string; defaults?: Record<string, unknown>; data: VanillaCard & VanillaEnchant }} entry */
function toElement({ type, defaults, data: { id, key, ...props } }) {
  return { ...defaults, ...props, type };
}

/** @returns {Promise<ReturnType<typeof toElement> | undefined>} */
export default async function pickVanilla() {
  if (!await load()) return undefined;
  show(current.kind);
  select.value = '';
  dialog.returnValue = '';
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      const entry = entries.get(dialog.returnValue);
      resolve(entry && toElement(entry));
    }, { once: true });
    dialog.showModal();
    dialog.querySelector('[data-select] input').focus();
  });
}
