import { Rarities } from '../elements/types.js';
import { loadStyle } from '../utils/funcs.js';
import { isHashHex } from '../utils/color.js';
import Renderer from './PanelRenderer.js';

loadStyle('/resources/styles/text.css');

export default class TextRenderer extends Renderer {
  /** @type {import('../elements/TextElement.js').default} */
  get element() {
    return super.element;
  }

  rarity() {
    const { rarity } = this.element;
    const { dataset, style: inline } = this.container;
    delete dataset.rarity;
    inline.removeProperty('--ARTIFACT');
    const isCustom = isHashHex(rarity);
    if (!isCustom && !Rarities.includes(rarity)) return;
    dataset.rarity = isCustom ? 'CUSTOM' : rarity;
    if (isCustom) inline.setProperty('--ARTIFACT', rarity);
  }

  render() {
    super.render();
    this.rarity();
  }
}
