import EnchantRenderer from '../render/EnchantRenderer.js';
import CounterElement from './CounterElement.js';
import { Elements } from './types.js';
import { ImageType } from '../imageBank.js';

export default class EnchantElement extends CounterElement {
  constructor(props = {}) {
    super({
      name: 'Enchant',
      ...props,
      type: Elements.Enchant,
    });
  }

  get imageType() {
    return ImageType.Enchant;
  }

  newRenderer() {
    return new EnchantRenderer(this);
  }
}
