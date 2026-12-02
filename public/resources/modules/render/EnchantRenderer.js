import { getLayers } from '../imageBank.js';
import { loadStyle } from '../utils/funcs.js';
import Renderer from './PanelRenderer.js';

loadStyle('/resources/styles/enchant.css');

export default class EnchantRenderer extends Renderer {
  /** @type {import('../elements/EnchantElement.js').default} */
  get element() {
    return super.element;
  }

  image() {
    const [background, overlay = ''] = getLayers(this.element.image, this.element.imageType);
    this.query('.image img:not(.overlay)').src = background;
    this.query('.image img.overlay').src = overlay;
  }
}
