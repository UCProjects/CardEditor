import { getURL, ImageType } from '../imageBank.js';
import { Elements } from '../elements/types.js';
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
 */

/** @type {HTMLDialogElement} */
const dialog = document.querySelector('#vanilla');

/** @type {Map<string, VanillaCard>} */
const cards = new Map();

const select = new Select(dialog.querySelector('[data-select]'), {
  renderer(id, label) {
    const div = document.createElement('div');
    const url = getURL(cards.get(id)?.image, ImageType.Avatar);
    if (url) {
      const image = img(url);
      image.loading = 'lazy';
      div.append(image);
    }
    div.append(span(label));
    return div;
  },
  getLabel(id) {
    return cards.get(id)?.name ?? '';
  },
});
select.placeholder = 'Search cards';
select.on('change', (id) => dialog.close(id));

async function load() {
  if (cards.size) return true;
  try {
    /** @type {{ cards: VanillaCard[] }} */
    const data = await loadResource('vanilla');
    data.cards
      .toSorted((a, b) => a.name.localeCompare(b.name))
      .forEach((card) => cards.set(`${card.id}`, card));
    select.options = [...cards.keys()];
    return true;
  } catch (e) {
    console.error(e);
    error({ body: 'Failed to load vanilla cards' });
    return false;
  }
}

/** @param {VanillaCard} card */
function toElement({ id, ...card }) {
  return { ...card, type: Elements.Card };
}

/** @returns {Promise<ReturnType<typeof toElement> | undefined>} */
export default async function pickVanilla() {
  if (!await load()) return undefined;
  select.value = '';
  dialog.returnValue = '';
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      const card = cards.get(dialog.returnValue);
      resolve(card && toElement(card));
    }, { once: true });
    dialog.showModal();
    dialog.querySelector('[data-select] input').focus();
  });
}
