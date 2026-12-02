import { getURL } from '../imageBank.js';
import Renderer from './BaseRenderer.js';

export default class ImageRenderer extends Renderer {
  /** @type {import('../elements/ImageElement.js').default} */
  get element() {
    return super.element;
  }

  image() {
    const image = getURL(this.element.image, this.element.imageType);
    this.container.querySelector('img.image, .image img').src = image;
  }

  counter() {
    const el = this.query('.counter');
    if (!el) return;
    const { counter } = this.element;
    el.textContent = counter > 0 ? `${counter}` : '';
  }

  /** @override */
  render() {
    super.render();
    this.image();
    this.counter();
  }
}