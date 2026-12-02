import { beforeEach, describe, expect, it, vi } from 'vitest';
import EventEmitter from '../utils/EventEmitter.js';

const { editor, init } = await vi.hoisted(async () => {
  const { default: Emitter } = await import('../utils/EventEmitter.js');
  return {
    editor: Object.assign(new Emitter(), { open: vi.fn() }),
    init: vi.fn(),
  };
});

vi.mock('../editor/editor.js', () => ({ default: editor }));
vi.mock('../3rdparty/saveImage.js', () => ({ default: vi.fn() }));
vi.mock('../archive/index.js', () => ({ isOpen: () => false }));
vi.mock('../transfer.js', () => ({ copyElement: vi.fn(), exportElement: vi.fn() }));
vi.mock('../vanilla/index.js', () => ({ default: vi.fn() }));
vi.mock('./util.js', () => ({ getHTMLDescription: (text) => text }));
vi.mock('../elements/registry.js', () => ({
  events: new EventEmitter(),
  get: vi.fn(),
  init,
  register: vi.fn(),
  save: vi.fn(),
}));

const { default: GroupRenderer } = await import('./GroupRenderer.js');

function createElement(type, extra = {}) {
  return Object.assign(new EventEmitter(), {
    id: `${type}-id`,
    type,
    name: '',
    description: '',
    ...extra,
  });
}

function newCard() {
  const render = Object.assign(new EventEmitter(), {
    container: document.createElement('div'),
    load: vi.fn(),
    addMenu: vi.fn(),
  });
  const card = createElement('card', { renderer: () => render, setMonster: vi.fn() });
  init.mockReturnValueOnce(card);
  const group = new GroupRenderer(createElement('group', { content: [] }));
  group.content();
  group.emit('card', true);
  return { group, render };
}

describe('GroupRenderer new elements', () => {
  beforeEach(() => {
    editor.open.mockClear();
  });

  it('saves a new element when the editor saves without changes', () => {
    const { render } = newCard();
    const saved = vi.fn();
    render.on('save', saved);
    editor.emit('save');
    expect(saved).toHaveBeenCalled();
  });

  it('archives a new element when the editor closes without saving', () => {
    const { render } = newCard();
    const saved = vi.fn();
    const archived = vi.fn();
    render.on('save', saved);
    render.on('archived', archived);
    editor.emit('close');
    expect(saved).not.toHaveBeenCalled();
    expect(archived).toHaveBeenCalledWith(true);
  });
});
