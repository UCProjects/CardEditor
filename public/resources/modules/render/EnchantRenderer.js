import { loadStyle } from '../utils/funcs.js';
import Renderer from './ImageRenderer.js';

loadStyle('/resources/styles/enchant.css');

export default class EnchantRenderer extends Renderer {
  /** @type {import('../elements/EnchantElement.js').default} */
  get element() {
    return super.element;
  }
}
