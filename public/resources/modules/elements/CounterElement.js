import ImageElement from './ImageElement.js';

export default class CounterElement extends ImageElement {
  counter;

  constructor({
    counter = 0,
    ...props
  }) {
    super(props);
    this.counter = counter;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      counter: this.counter || undefined,
    };
  }
}
