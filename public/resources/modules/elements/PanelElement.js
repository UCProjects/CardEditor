import ImageElement from './ImageElement.js';
import { TextSizes } from './types.js';

export default class PanelElement extends ImageElement {
  counter;
  /** @type {TextSizes[keyof TextSizes]} */
  #size;

  constructor({
    counter = 0,
    size,
    ...props
  }) {
    super(props);
    this.counter = counter;
    this.size = size;
  }

  get size() {
    return this.#size || undefined;
  }

  set size(size = '') {
    if (!Object.values(TextSizes).includes(size)) return;
    this.#size = size;
  }

  toJSON() {
    const { size } = this;
    return {
      ...super.toJSON(),
      counter: this.counter || undefined,
      size,
    };
  }
}
