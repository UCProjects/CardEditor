import { beforeEach, describe, expect, it, vi } from 'vitest';
import EventEmitter from '../utils/EventEmitter.js';

const { editor, init, pickVanilla } = await vi.hoisted(async () => {
  const { default: Emitter } = await import('../utils/EventEmitter.js');
  return {
    editor: Object.assign(new Emitter(), { open: vi.fn() }),
    init: vi.fn(),
    pickVanilla: vi.fn(),
  };
});

vi.mock('../editor/editor.js', () => ({ default: editor }));
vi.mock('../3rdparty/saveImage.js', () => ({ default: vi.fn() }));
vi.mock('../archive/index.js', () => ({ isOpen: () => false }));
vi.mock('../transfer.js', () => ({ copyElement: vi.fn(), exportElement: vi.fn() }));
vi.mock('../vanilla/index.js', () => ({ default: pickVanilla }));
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

function setup() {
  const render = Object.assign(new EventEmitter(), {
    container: document.createElement('div'),
    load: vi.fn(),
    addMenu: vi.fn(),
  });
  const saved = vi.fn();
  const archived = vi.fn();
  render.on('save', saved);
  render.on('archived', archived);
  init.mockReturnValueOnce(createElement('card', { renderer: () => render, setMonster: vi.fn() }));
  const group = new GroupRenderer(createElement('group', { content: [] }));
  group.content();
  return { group, saved, archived };
}

function blankCard() {
  const result = setup();
  result.group.emit('card', true);
  return result;
}

async function vanillaCard() {
  const result = setup();
  pickVanilla.mockResolvedValueOnce({ type: 'card', name: 'Ice' });
  result.group.query('.buttons button.vanilla').click();
  await vi.waitFor(() => expect(editor.open).toHaveBeenCalled());
  return result;
}

describe('GroupRenderer new elements', () => {
  beforeEach(() => {
    editor.open.mockClear();
  });

  it('does not keep a blank card the editor saves without changes', () => {
    const { saved } = blankCard();
    editor.emit('save');
    expect(saved).not.toHaveBeenCalled();
  });

  it('keeps a vanilla card the editor saves without changes', async () => {
    const { saved } = await vanillaCard();
    editor.emit('save');
    expect(saved).toHaveBeenCalled();
  });

  it('archives a vanilla card when the editor closes without saving', async () => {
    const { saved, archived } = await vanillaCard();
    editor.emit('close');
    expect(saved).not.toHaveBeenCalled();
    expect(archived).toHaveBeenCalledWith(true);
  });
});
