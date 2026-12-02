import { Draggable, Sortable } from 'https://ga.jspm.io/npm:@shopify/draggable@1.2.1/build/esm/index.mjs';
import { get, register, save } from './elements/registry.js';
import { rendererOf } from './render/renderers.js';
import { swap } from './utils/array.js';

/** @typedef {import('./elements/GroupElement.js').default} GroupElement */

const options = {
  distance: 5,
  mirror: { constrainDimensions: true },
  exclude: { plugins: [Draggable.Plugins.Focusable, Draggable.Plugins.Announcement] },
};

/** @type {WeakMap<HTMLElement, GroupElement>} */
const groups = new WeakMap();

export const sortGroup = new Sortable([document.getElementById('app')], {
  ...options,
  draggable: '.element.group',
  handle: '.element.group .handle',
  classes: {
    'body:dragging': 'group-dragging',
    'source:dragging': 'dragging',
  },
});

const sortElement = new Sortable([], {
  ...options,
  draggable: '.element:not(.group)',
  handle: '.handlee',
  classes: {
    'source:dragging': 'dragging',
  },
}).on('sortable:stop', (e) => {
  /** @type {GroupElement} */
  const from = get(e.oldContainer.closest('[data-id]').dataset.id);

  if (e.oldContainer === e.newContainer) {
    swap(from.content, e.oldIndex, e.newIndex);
  } else {
    /** @type {GroupElement} */
    const to = get(e.newContainer.closest('[data-id]').dataset.id);
    const [moved] = from.content.splice(e.oldIndex, 1);
    to.content.splice(e.newIndex, 0, moved);
    const renderer = rendererOf(e.dragEvent.originalSource);
    if (renderer) to.renderer().adopt(renderer);
    save(to.id);
  }

  save(from.id);
}).on('sortable:sorted', (e) => {
  registerContainer(e.oldContainer);
  if (e.newContainer !== e.oldContainer) registerContainer(e.newContainer);
});

function registerContainer(container) {
  const element = groups.get(container);
  if (element) register(element);
}

/** @param {import('./render/GroupRenderer.js').default} group */
export default function setup({ container, element }) {
  const content = container.querySelector('.content');
  if (sortElement.containers.includes(content)) return;
  groups.set(content, element);
  sortElement.addContainer(content);
}

export function isDragging() {
  return sortElement.isDragging() || sortGroup.isDragging();
}
