import editor from '../editor/editor.js';
import { Elements } from '../elements/types.js';
import EventEmitter from '../utils/EventEmitter.js';
import { getHTMLDescription } from './util.js';
import { track } from './renderers.js';
import saveImage from '../3rdparty/saveImage.js';
import { register, save } from '../elements/registry.js';
import { isOpen as isArchiveOpen } from '../archive/index.js';
import { loadStyle } from '../utils/funcs.js';
import { copyElement, exportElement } from '../transfer.js';

/** @typedef {import('../elements/BaseElement.js').default} BaseElement */

loadStyle('/resources/styles/menu.css', '/resources/styles/description.css');

const menuHTML = document.querySelector('template#menu').innerHTML;

const pointer = document.getElementById('pointer-anchor');

const canHover = matchMedia('(hover: hover)').matches;

/** @param {MouseEvent} e */
function movePointer({ clientX, clientY }) {
  pointer.style.left = `${clientX}px`;
  pointer.style.top = `${clientY}px`;
}

const MENU_REACH = 40;

const anchored = CSS.supports('position-area', 'end');

/**
 * @param {HTMLDivElement} menu
 * @param {HTMLElement} source
 * @param {{ clientX: number; clientY: number; }} point
 * @param {boolean} isGroup
 */
function placeMenu(menu, source, { clientX, clientY }, isGroup) {
  if (anchored) return;
  menu.style.left = '';
  menu.style.top = '';
  const own = menu.getBoundingClientRect();
  const target = source.getBoundingClientRect();
  const attached = isGroup ?
    Math.abs(own.top - target.bottom) <= 2 :
    Math.abs(own.left - clientX) <= MENU_REACH + 12 && Math.abs(own.top - clientY) <= MENU_REACH + 12;
  if (attached) return;

  const { width, height } = own;
  const { marginLeft, marginTop } = getComputedStyle(menu);
  const margin = { x: Number.parseFloat(marginLeft) || 0, y: Number.parseFloat(marginTop) || 0 };
  let x;
  let y;
  if (isGroup) {
    x = target.right - width;
    y = target.bottom;
  } else {
    x = clientX;
    y = clientY;
    if (x + margin.x + width > window.innerWidth) x = clientX - width - 2 * margin.x;
    if (y + margin.y + height > window.innerHeight) y = clientY - height - 2 * margin.y;
  }
  menu.style.left = `${Math.max(x, 0)}px`;
  menu.style.top = `${Math.max(y, 0)}px`;
  menu.style.right = 'auto';
  menu.style.bottom = 'auto';
}

/**
 * @param {BaseRenderer} renderer
 * @param {HTMLDivElement} menu
 */
function bindMenu(renderer, menu) {
  const { type } = renderer.element;

  menu.addEventListener('toggle', (e) => {
    if (e.newState === 'closed') return;

    const controller = new AbortController();
    const { signal } = controller;

    document.addEventListener('keydown', (event) => {
      if (menu.classList.contains('shift')) return;
      if (event.key === 'Shift') menu.classList.add('shift');
    }, { signal });
    document.addEventListener('keyup', (event) => {
      if (event.key === 'Shift') menu.classList.remove('shift');
    }, { signal });

    menu.addEventListener('toggle', () => controller.abort(), { once: true });
  });

  // Open menu
  const source = type === Elements.Group ? renderer.query('header') : renderer.container;

  let closing;
  const keepOpen = () => clearTimeout(closing);
  function closeSoon() {
    keepOpen();
    closing = setTimeout(() => menu.hidePopover(), 200);
  }

  function open(e) {
    keepOpen();
    movePointer(e);
    menu.classList.toggle('shift', e.shiftKey);
    menu.showPopover({ source });
    placeMenu(menu, source, e, type === Elements.Group);
  }

  source.addEventListener('click', (e) => {
    if (isArchiveOpen() || menu.contains(e.target)) return;
    open(e);
  });

  source.addEventListener('dblclick', (e) => {
    if (isArchiveOpen() || menu.contains(e.target)) return;
    menu.hidePopover();
    document.getSelection()?.removeAllRanges();
    editor.open(renderer);
  });

  // Remove mismatched buttons
  menu.querySelectorAll('[data-type]').forEach((el) => {
    if (!el.dataset.type.split(',').includes(type)) el.remove();
  });

  // Edit button
  menu.querySelector('[data-tip="Edit"]').addEventListener('click', () => {
    editor.open(renderer);
  });

  // Duplicate
  menu.querySelector('[data-tip="Duplicate"]').addEventListener('click', () => renderer.emit('duplicate'));

  // Save
  menu.querySelector('[data-tip="Download"]').addEventListener('click', () => {
    saveImage(renderer.container, renderer.element.name || type);
  });

  menu.querySelector('[data-tip="Export"]').addEventListener('click', () => exportElement(renderer.element));

  menu.querySelector('[data-tip="Copy Data"]').addEventListener('click', () => copyElement(renderer.element));

  // Archive
  menu.querySelector('[data-tip="Archive"]').addEventListener('click', () => renderer.emit('archive'));

  // Trash
  menu.querySelector('[data-tip="Trash"]').addEventListener('click', () => renderer.emit('archive', true));

  if (!canHover) return;

  source.addEventListener('mouseenter', (e) => {
    if (isArchiveOpen()) return;
    open(e);
  });
  function left(e, into) {
    if (into.contains(e.relatedTarget)) keepOpen();
    else closeSoon();
  }

  source.addEventListener('mouseleave', (e) => left(e, menu));
  menu.addEventListener('mouseenter', keepOpen);
  menu.addEventListener('mouseleave', (e) => left(e, source));
  menu.addEventListener('toggle', keepOpen);
}

export default class BaseRenderer extends EventEmitter {
  #container;
  /** @type {BaseElement} */
  #element;
  #preview = false;

  /** @param {BaseElement} element  */
  constructor(element) {
    super();
    this.#element = element;
    this.#container = this.getElement();
    track(this);
    this.render();

    this.element.on('updated', (keys) => {
      keys.forEach((key) => this[key]?.());
      this.emit('save');
    });

    this.on('save', () => {
      if (this.#preview) return;
      register(element);
      save(element);
    });
  }

  asPreview() {
    this.#preview = true;
    return this;
  }

  get container() {
    return this.#container;
  }

  get element() {
    return this.#element;
  }

  query(selector) {
    return this.#container.querySelector(selector);
  }

  queryAll(selector) {
    return this.#container.querySelectorAll(selector);
  }

  description() {
    const el = this.query('.description');
    const container = el.querySelector('div') || el;
    container.innerHTML = getHTMLDescription(this.element.description);
  }

  name() {
    this.query('.name').textContent = this.element.name;
  }

  render() {
    this.description();
    this.name();
  }

  load() {}

  unload() {
    this.container.remove();
  }

  addMenu() {
    const menu = this.query('.menu');
    if (menu) return menu; // Exists
    // Create menu
    this.container.insertAdjacentHTML('beforeend', menuHTML);
    const container = this.query('.menu');
    this.bindMenu(container);
    return container;
  }

  bindMenu(menu) {
    bindMenu(this, menu);
  }

  /** @param {BaseElement} element */
  update(element) {
    this.element.emit('update', element.toJSON());
  }

  getElement(id = `template#${this.element.type}`) {
    const { element } = this;
    const template = document.querySelector(id);
    if (!template) throw new Error(`Failed to find template '${id}'`);
    const container = document.createElement('div');
    container.innerHTML = template.innerHTML;
    container.classList.add('element', element.type);
    container.dataset.id = element.id;
    return container;
  }
}
