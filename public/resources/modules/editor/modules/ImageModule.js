import { add, hasFile, getLayers, getURL, save, getName } from '../../imageBank.js';
import Select from '../../select/index.js';
import { img, span } from '../../utils/html.js';
import { clampNumber, positiveInputListener } from '../../utils/funcs.js';
import Module from '../Module.js';

export default class ImageModule extends Module {
  /** @type {import('../../imageBank.js').ImageTypes} */
  static #type;

  static #select = new Select(document.querySelector('#editor [data-editing="image"] [data-select]'), {
    renderer(opt, label) {
      if (['url', 'upload'].includes(opt)) {
        return span(label);
      }
      const div = document.createElement('div');
      const layers = getLayers(opt, ImageModule.#type).filter(Boolean);
      if (layers.length) {
        const stack = document.createElement('span');
        stack.classList.add('layers');
        stack.append(...layers.map(img));
        div.append(stack);
      }
      div.append(span(label));
      return div;
    },
    getLabel(opt) {
      if (opt === 'url') return 'Link';
      if (opt === 'upload') return 'New File';
      return getName(opt) || opt;
    }
  });

  init() {
    super.init();

    const { container, instance, element, signal } = this;
    const select = ImageModule.#select;
    ImageModule.#type = element.imageType;

    function update(value) {
      instance.update(value, 'image');
    }

    const file = container.querySelector('fieldset[name="upload"]');
    const link = container.querySelector('fieldset[name="url"]');

    const isURL = element.image.startsWith('http');

    container.querySelectorAll('[data-editing="image"] .warn').forEach((el) => el.classList.add('hidden'));
    file.classList.add('hidden');
    link.classList.toggle('hidden', !isURL);

    select.options = this.#getOptions();
    select.placeholder = 'Select an image...';
    select.value = isURL ? 'url' : element.image || '';
    select.on('change', () => {
      const { value } = select;
      const isFile = value === 'upload';
      const isLink = value === 'url';

      file.classList.toggle('hidden', !isFile);
      link.classList.toggle('hidden', !isLink);

      if (isFile || isLink) {
        const input = container.querySelector(`[data-editing="image"] input[name="${value}"]`);
        input.focus();
        if (isLink) update(input.value);
        else input.value = '';
      } else {
        update(value);
      }
    }, { signal });

    {
      const input = link.querySelector('input');
      input.value = isURL ? getURL(element.image) : '';
      if (isURL) input.focus();
      input.addEventListener('change', () => {
        link.querySelector('.warn').classList.add('hidden');
        if (input.matches(':valid')) update(input.value);
        else input.value = '';
      }, { signal });
    }

    // If error, reset input
    container.querySelector('.preview .image img').addEventListener('error', () => {
      if (!element.image) return;
      const el = select.value === 'url' ? link : file;
      el.querySelector('.warn').classList.remove('hidden');
      update('');
    }, { signal });

    // File handling
    {
      const input = file.querySelector('input');
      const warn = file.querySelector('.warn').classList;
      let pendingFile = false;
      input.addEventListener('change', async () => {
        warn.add('hidden');
        const [upload] = input.files;
        if (!upload) return;
        const id = add({
          file: upload,
          type: element.imageType,
        });
        select.options = this.#getOptions();
        select.value = id;
        update(id);
        pendingFile = upload;
      }, { signal });
      instance.on('save', () => {
        if (!pendingFile) return;
        const id = element.image;
        if (!hasFile(id, pendingFile)) return;
        save(id);
      }, { signal });
    }

    if ('counter' in element) {
      const input = container.querySelector('input[name="counter"]');
      input.value = element.counter || '';
      input.addEventListener('beforeinput', positiveInputListener, { signal });
      input.addEventListener('input', () => {
        const value = clampNumber(input.value || 0, 99);
        input.value = value || '';
        instance.update(value, 'counter');
      }, { signal });
    }

    this.on('click', (type) => {
      if (type !== 'image' || select.value !== 'url') return;
      link.querySelector('input').focus();
    });
  }

  #getOptions() {
    return ['url', 'upload', ...this.getImages()];
  }

  getImages() {
    return [];
  }
}
