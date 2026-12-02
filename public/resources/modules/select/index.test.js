import { describe, expect, it, vi } from 'vitest';
import Select from './index.js';

function create() {
  const container = document.createElement('div');
  document.body.append(container);
  const select = new Select(container, {
    items: ['1', '2'],
    getLabel: (id) => ({ 1: 'Ice', 2: 'Froggit' })[id] ?? '',
  });
  const input = container.querySelector('input');
  const selected = () => [...container.querySelectorAll('li.selected')].map((li) => li.dataset.value);
  return { select, input, selected };
}

describe('Select', () => {
  it('shows the label of the selected value', () => {
    const { select, input, selected } = create();
    select.value = '2';
    expect(select.value).toBe('2');
    expect(input.value).toBe('Froggit');
    expect(selected()).toEqual(['2']);
  });

  it('clears the previous selection when set to an empty value', () => {
    const { select, input, selected } = create();
    select.value = '1';
    select.value = '';
    expect(select.value).toBe('');
    expect(input.value).toBe('');
    expect(selected()).toEqual([]);
  });

  it('clears the previous selection when set to an unknown value', () => {
    const { select, input } = create();
    select.value = '1';
    select.value = 'missing';
    expect(select.value).toBe('');
    expect(input.value).toBe('');
  });

  it('does not emit change when cleared', () => {
    const { select } = create();
    select.value = '1';
    const change = vi.fn();
    select.on('change', change);
    select.value = '';
    expect(change).not.toHaveBeenCalled();
  });
});
