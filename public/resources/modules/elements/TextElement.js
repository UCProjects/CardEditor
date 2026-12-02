import TextRenderer from '../render/TextRenderer.js';
import PanelElement from './PanelElement.js';
import { Elements } from './types.js';
import { ImageType } from '../imageBank.js';

export default class TextElement extends PanelElement {
  rarity;

  constructor({
      rarity = '',
      ...rest
    } = {}) {
    super({
      name: 'Artifact',
      ...rest,
      type: Elements.Text,
    });
    this.rarity = rarity;
  }

  get imageType() {
    return ImageType.Artifact;
  }

  newRenderer() {
    return new TextRenderer(this);
  }
}
