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

  describe('nested commands', () => {
    it('renders commands inside commands', () => {
      expect(getHTMLDescription('{{switch|Gain {{stats|+1|+1}}|left}}'))
        .toBe('<span class="switchLeft">Gain +<span class="attack">1</span>/+<span class="health">1</span></span>');
    });

    it('renders styled card names inside a switch', () => {
      expect(getHTMLDescription('{{switch|a {{style|PATIENCE|Spider}}|right}}'))
        .toBe('<span class="switchRight">a <span class="PATIENCE">Spider</span></span>');
    });

    it('formats keywords and specials inside nested commands', () => {
      expect(getHTMLDescription('{{switch|Gain Taunt and +2 ATK|left}}'))
        .toBe('<span class="switchLeft">Gain <span class="underline">Taunt</span> and +2 <span class="attack">ATK</span></span>');
    });
  });

  it('reads the game switch syntax', () => {
    expect(getHTMLDescription('{{SWITCH_LEFT:1|a monster}}'))
      .toBe('<span class="switchLeft">a monster</span>');
    expect(getHTMLDescription('{{SWITCH_RIGHT:1|a spell}}'))
      .toBe('<span class="switchRight">a spell</span>');
  });
});
