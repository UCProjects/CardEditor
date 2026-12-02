import { describe, expect, it, vi } from 'vitest';
import { getHTMLDescription } from './util.js';

vi.mock('../keywords.js', () => ({
  keywords: ['Taunt'],
  specials: ['ATK', 'HP', 'RARE'],
}));

describe('getHTMLDescription', () => {
  describe('style', () => {
    it('wraps text in the style class', () => {
      expect(getHTMLDescription('{{style|tropical|Starwalker}}'))
        .toBe('<span class="tropical">Starwalker</span>');
    });

    it('reads the game syntax', () => {
      expect(getHTMLDescription('{{STYLE:tropical|Starwalker}}'))
        .toBe('<span class="tropical">Starwalker</span>');
    });

    it('maps game colors and souls to editor classes', () => {
      expect(getHTMLDescription('{{STYLE:red|DIE}}')).toBe('<span class="DETERMINATION">DIE</span>');
      expect(getHTMLDescription('{{STYLE:yellow|Star}}')).toBe('<span class="gold">Star</span>');
      expect(getHTMLDescription('{{STYLE:blue|Sea}}')).toBe('<span class="RARE">Sea</span>');
      expect(getHTMLDescription('{{STYLE:JUSTICE|Shot}}')).toBe('<span class="JUSTICE">Shot</span>');
    });

    it('leaves unknown styles as plain text', () => {
      expect(getHTMLDescription('{{style|cardName|Hi}}')).toBe('Hi');
      expect(getHTMLDescription('{{style|x" onclick="alert(1)|Hi}}')).toBe('Hi');
    });

    it('still formats keywords inside the text', () => {
      expect(getHTMLDescription('{{style|tropical|Taunt}}'))
        .toBe('<span class="tropical"><span class="underline">Taunt</span></span>');
    });
  });

  it('reads the game switch syntax', () => {
    expect(getHTMLDescription('{{SWITCH_LEFT:1|a monster}}'))
      .toBe('<span class="switchLeft">a monster</span>');
    expect(getHTMLDescription('{{SWITCH_RIGHT:1|a spell}}'))
      .toBe('<span class="switchRight">a spell</span>');
  });
});
