import { GameImportService } from './game-import.service';

function equipHtml(label: string, name: string): string {
  return `<legend>EKWIPUNEK</legend><div><b><i>${label}</i></b></div><div><span>${name}</span>\n</div></fieldset>`;
}

describe('GameImportService winter event item names', () => {
  const cases: [string, string, string, object][] = [
    ['Zbroja', 'Epicki Kuloodporny Prezent Siewcy Śmierci', 'chest', { rarity: 'EPICKI', prefix: 'Kuloodporne', base: 'Kurtka', suffix: 'Siewcy Smierci' }],
    ['Broń biała jednoręczna', 'Epicki Kąsający Karp Biegłości', 'weapon1', { rarity: 'EPICKI', prefix: 'Kasajacy', base: 'Noz', suffix: 'Bieglosci' }],
    ['Broń biała dwuręczna', 'Epickie Świecące Sanki Ołowiu', 'weapon1', { rarity: 'EPICKI', prefix: 'Swiecacy', base: 'Kosa', suffix: 'Olowiu' }],
    ['Broń palna jednoręczna', 'Wyrzutnia śnieżek', 'weapon1', { rarity: 'ZWYKLY', prefix: null, base: 'Uzi', suffix: null }],
    ['Broń dystansowa dwuręczna', 'Epicka Bombka Dalekiego zasięgu', 'weapon1', { rarity: 'EPICKI', prefix: null, base: 'Shuriken', suffix: 'Dalekiego Zasiegu' }],
    ['Zbroja', 'Wzmocniona Kurtka Narkomana', 'chest', { rarity: 'ZWYKLY', prefix: 'Wzmocniony', base: 'Kurtka', suffix: 'Narkomana' }],
  ];

  it.each(cases)('%s: %s', (label, name, slot, expected) => {
    const result = new GameImportService().parseEquip(equipHtml(label, name));
    expect(result.ok).toBe(true);
    expect(result.message).not.toContain('nie rozpoznano');
    expect(result.data!['equipment'][slot]).toEqual(expected);
  });
});
