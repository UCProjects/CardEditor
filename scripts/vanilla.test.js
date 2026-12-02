import { describe, expect, it } from 'vitest';
import { createConverter, parse } from './vanilla.js';

const lang = {
  'kw-taunt': 'Taunt',
  'kw-paralyze': 'Paralyze',
  'kw-turn-end': 'Turn end',
  'tribe-royal-guard': '{{PLURAL:$1|Royal Guard|Royal Guards}}',
  'tribe-froggit': '{{PLURAL:$1|Frog|Frogs}}',
  'card-name-2': '{{PLURAL:$1|Froggit|Froggits}}',
  'card-name-312': '{{PLURAL:$1|Ponman|Ponmen}}',
  'card-name-891': '{{PLURAL:$1|{{IMAGE:Grand_Prize|Grand Prize|105|16}}|Grand Prizes}}',
  'card-name-1002': '{{PLURAL:$1|The {{STYLE:tropical|Tropical}}|The {{STYLE:tropical|Tropical}}}}',
  'artifact-name-46': 'FREE KROMER',
  'artifact-name-76': 'Doki',
  'enchant-x': '{{PLURAL:$1|X-slot|X-slots}}',
  'enchant-x-desc': 'After a monster is summoned here, turn into an {{ENCHANT:X|1}}. {{KW:TURN_END}}: Deal 1 {{DMG}} to you.',
  'rarity-determination': 'DT',
  'soul-justice': 'Justice',
  'stat-hp': 'HP',
  'stat-atk': 'ATK',
  'stat-cost': 'cost',
  'stat-gold': 'G',
  'stat-dmg': 'DMG',
  'stat-kr': 'KR',
  'card-10': '{{KW:TAUNT}}. Turn end: {{KW:PARALYZE}} its killer. ',
};

const keywords = ['Taunt', 'Paralyze', 'Turn end', 'Royal Guards?', 'FREE KROMER', 'X-slot'];

function converter() {
  return createConverter({ lang, keywords, statuses: ['Taunt', 'Loop'] });
}

describe('parse', () => {
  it('nests macros inside arguments', () => {
    const [, macro] = parse('Gain {{SWITCH_LEFT:1|+2 {{HP}}}} now');
    expect(macro.name).toBe('SWITCH_LEFT');
    expect(macro.args[0]).toEqual(['1']);
    expect(macro.args[1][0]).toBe('+2 ');
    expect(macro.args[1][1].name).toBe('HP');
    expect(macro.raw).toBe('{{SWITCH_LEFT:1|+2 {{HP}}}}');
  });

  it('reads arguments without a colon', () => {
    const [macro] = parse('{{COST||override=Cost}}');
    expect(macro.args.map((arg) => arg.join(''))).toEqual(['', 'override=Cost']);
  });

  it('keeps pipes outside macros as text', () => {
    expect(parse('a | b')).toEqual(['a ', '|', ' b']);
  });
});

describe('convertText', () => {
  it('resolves keywords', () => {
    expect(converter().convertText('{{KW:TAUNT}}. {{KW:TURN_END}}: hi')).toBe('Taunt. Turn end: hi');
  });

  it('underlines text the editor does not know', () => {
    expect(converter().convertText('{{KW:PARALYZE|override=Paralyzed}}')).toBe('_Paralyzed_');
  });

  it('resolves card names with plurals', () => {
    const { convertText } = converter();
    expect(convertText('{{CARD:2|1}}')).toBe('{Froggit}');
    expect(convertText('{{CARD:312|3}}')).toBe('{Ponmen}');
  });

  it('reduces macros in card names to text', () => {
    const { convertText } = converter();
    expect(convertText('{{CARD:891|1}}')).toBe('{Grand Prize}');
    expect(convertText('{{CARD:891|2}}')).toBe('{Grand Prizes}');
    expect(convertText('{{CARD:1002|1}}')).toBe('{The Tropical}');
  });

  it('styles card names inside commands', () => {
    expect(converter().convertText('{{SWITCH_RIGHT:1|a {{CARD:2|1}}}}'))
      .toBe('{{switch|a {{style|PATIENCE|Froggit}}|right}}');
  });

  it('converts stats', () => {
    const { convertText } = converter();
    expect(convertText('{{DMG}} {{GOLD:2}} {{COST||override=Cost}} {{KR}}')).toBe('DMG 2 G Cost KR');
    expect(convertText('{{STATS:+1|+1}}')).toBe('{{stats|+1|+1}}');
  });

  it('converts tribes, enchants, artifacts, quests and rarities', () => {
    const { convertText } = converter();
    expect(convertText('{{TRIBE:ROYAL_GUARD|2}}')).toBe('Royal Guards');
    expect(convertText('{{ENCHANT:X|1}}')).toBe('X-slot');
    expect(convertText('{{ARTIFACT:46}}')).toBe('FREE KROMER');
    expect(convertText('{{QUEST:76}}')).toBe('_Doki_');
    expect(convertText('{{RARITY:DETERMINATION}}')).toBe('DT');
  });

  it('converts styles, souls and images', () => {
    const { convertText } = converter();
    expect(convertText('{{STYLE:tropical|Starwalker}}')).toBe('{{style|tropical|Starwalker}}');
    expect(convertText('{{SOUL:JUSTICE}}')).toBe('{{style|JUSTICE|Justice}}');
    expect(convertText('{{IMAGE:Grand_Prize|Grand Prize|144|22|891}}')).toBe('Grand Prize');
  });

  it('converts nested switches', () => {
    expect(converter().convertText('{{SWITCH_LEFT:1|Gain {{STATS:+1|+1}} and {{KW:TAUNT}}}}'))
      .toBe('{{switch|Gain {{stats|+1|+1}} and Taunt|left}}');
  });

  it('escapes keywords and specials in plain text', () => {
    expect(converter().convertText('Taunt for a cost of 2 HP')).toBe('\\Taunt for a \\cost of 2 \\HP');
  });

  it('reports unknown macros and keys', () => {
    const { convertText, unknown } = converter();
    expect(convertText('{{MODE:RANKED}} {{KW:NOPE}}')).toBe('{{MODE:RANKED}} _kw-nope_');
    expect([...unknown]).toEqual(['{{MODE}}', 'kw-nope']);
  });

  it('reports editor markup in plain text', () => {
    const { convertText, markup } = converter();
    convertText('snake_case');
    expect([...markup]).toEqual(['snake_case']);
  });
});

describe('convertCard', () => {
  const monster = {
    id: 10,
    typeCard: 0,
    name: 'Ice',
    cost: 3,
    attack: 2,
    hp: 4,
    rarity: 'BASE',
    extension: 'BASE',
    tribes: ['ROYAL_GUARD', 'FROGGIT'],
    statuses: [
      { name: 'Taunt', counter: 1, displayCounter: false },
      { name: 'Loop', counter: 2, displayCounter: true },
      { name: 'Unknown', counter: 1, displayCounter: false },
    ],
  };

  it('converts a monster', () => {
    expect(converter().convertCard(monster)).toEqual({
      id: 10,
      name: 'Ice',
      image: 'Ice',
      cost: 3,
      attack: 2,
      health: 4,
      rarity: 'BASE',
      soul: '',
      tribes: ['royal guard', 'froggit'],
      effects: ['Taunt', ['Loop', 2]],
      description: 'Taunt. \\Turn end: Paralyze its killer.',
    });
  });

  it('converts a spell', () => {
    const card = converter().convertCard({
      id: 77,
      typeCard: 1,
      name: 'Assault',
      cost: 0,
      rarity: 'EPIC',
      extension: 'DELTARUNE',
      soul: { id: 1, name: 'BRAVERY' },
    });
    expect(card).not.toHaveProperty('attack');
    expect(card).not.toHaveProperty('health');
    expect(card.rarity).toBe('EPIC_DR');
    expect(card.soul).toBe('BRAVERY');
  });

  it('keeps the story rarity', () => {
    const { convertCard } = converter();
    expect(convertCard({ ...monster, rarity: 'STORY' }).rarity).toBe('STORY');
    expect(convertCard({ ...monster, rarity: 'STORY', extension: 'DELTARUNE' }).rarity).toBe('STORY_DR');
  });
});

describe('convertEnchant', () => {
  it('converts an enchant with its image named after it', () => {
    expect(converter().convertEnchant('x')).toEqual({
      key: 'x',
      name: 'X-slot',
      image: 'X-slot',
      description: 'After a monster is summoned here, turn into an X-slot. Turn end: Deal 1 DMG to you.',
    });
  });

  it('reads the starting counter from the description', () => {
    const convert = createConverter({
      lang: { 'enchant-dust': 'Dust', 'enchant-dust-desc': 'Starts with 2 counters. Turn end: Lose a counter.' },
      keywords: [],
    });
    expect(convert.convertEnchant('dust').counter).toBe(2);
    expect(converter().convertEnchant('x').counter).toBeUndefined();
  });

  it('reports a missing description', () => {
    const convert = converter();
    expect(convert.convertEnchant('nope').description).toBe('');
    expect(convert.unknown).toContain('enchant-nope-desc');
  });
});
