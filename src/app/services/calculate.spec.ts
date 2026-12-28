import { DashboardService } from './calculate';
import { Character } from '../models/character';
import { ItemRarity } from '../logic/item/constants/itemRarity';

const CHARACTER: Character = {
  rasa: 'Potepiony',
  poziom: 189,
  blaszkaZaMoba: true,
  blaszkaZaKronosa: true,
  blaszkaZaHastura: false,
  tchnienieSmierciActive: false,
  zarKrwiActive: false,
  wyssanieMocyActive: false,
  attributes: {
    sila: 96,
    zwinnosc: 125,
    odpornosc: 72,
    wyglad: 64,
    charyzma: 145,
    wplywy: 93,
    spostrzegawczosc: 133,
    inteligencja: 93,
    wiedza: 93,
  },
  talizmanLevels: {
    ambicja: 0,
    lewiatan: 0,
    behemot: 3,
    kamienZla: 0,
    kamienDobra: 0,
    kamienPrzestrzeni: 0,
    kamienCzasu: 0,
    szponyNocy: 0,
    zycieISmierc: 3,
    otchlaniCiszy: 0,
    potegaMocy: 0,
    furiaBestii: 0,
    auraBestii: 0,
    maskaWladzy: 0,
    maskaStachu: 0,
    cichyLowca: 0,
    piesnKrwi: 0,
    ziz: 0
  },
  arcaneLevels: {
    maskaAdonisa: 0,
    maskaKaliguli: 0,
    majestat: 0,
    krewZycia: 0,
    kocieSciezki: 0,
    zarKrwi: false,
    ciszaKrwi: 0,
    wyssanieMocy: 0,
    mocKrwi: 0,
    dzikiSzal: 0,
    skoraBestii: 57,
    cienBestii: false,
    nocnyLowca: 0,
    tchnienieSmierci: 55,
    groza: true,
  },
  evolutions: {
    skrzydla: 2,
    pancerz: 5,
    klyPazuryKolce: 0,
    gruczolyJadowe: 6,
    wzmocnioneSciegna: 7,
    dodatkowaKomora: 0,
    krewDemona: 0,
    mutacjaDna: 0,
    oswiecony: 0,
    szostyZmysl: 10,
    absorpcja: 5,
    harmonijnyRozwoj: 4,
    skazenieMana: 0,
    pietnoDemona: 0,
    wzmocnioneMiesnie: 0,
  },
  mysliwy: 5,
  ninja: 5,
  assasyn: 0,
  strateg: 5,
  kaplica: 6,
  posredniak: 0,
  domPubliczny: 0,
  rzeznia: 0,
  policja: 0,
  schronisko: 0,
  ochrona: 0,
  handlarz: 0,
  gazeta: 0,
  obronaPrzeciwnika: 905,
  odpornoscPrzeciwnika: 905,
  szczesciePrzeciwnika: 0,
  trafieniePrzeciwnikaBiala: 0,
  trafieniePrzeciwnikaPalna: 0,
  huntBonuses: [],
  eventBonus: null,
  oneTimeBonus: 'Ząb ghula',
  bonusZPolowania: null,
  runeValues: [
    'obrazenia 5',
    'kryt 12',
    'sila 4',
    'spostrzegawczosc 3',
    'spostrzegawczosc 3',
    'zwinnosc 4',
    'szczescie 12',
    'multi 6',
    'kryt 5',
    'odpornosc 3',
    'odpornosc 3',
    'obrona 3',
    'zycie 250',
    'szczescie 8',
  ],
  umagiValues: [
    'zycie 1000',
    'zycie 1000',
    'zycie 1000',
    'zycie 1000',
    'zycie 1000',
    'zycie 1000',
    'zycie 1000',
    'zycie 1000',
    'trafienie 25',
    'trafienie 25',
    'zwinnosc 14',
    'wiedza 14',
    'dodatkowyAtak',
    'dodatkowyAtak',
    'wiedza 14',
    'szczescie 20',
  ],
  equipment: {
    weaponMode: '2h',
    head:    { rarity: 'EPICKI', prefix: 'Tygrysi', base: 'Bandana',      suffix: 'Wieszcza'  },
    chest:   { rarity: 'EPICKI', prefix: 'Tygrysi', base: 'Peleryna',     suffix: 'Orchidei'  },
    legs:    { rarity: 'EPICKI', prefix: 'Tygrysi', base: 'Szorty',       suffix: 'Nocy'      },
    neck:    { rarity: 'EPICKI', prefix: 'Spaczony', base: 'Krawat',      suffix: 'Wilkolaka' },
    finger1: { rarity: 'EPICKI', prefix: 'Spaczony', base: 'Sygnet',      suffix: 'Madrosci'  },
    finger2: { rarity: 'EPICKI', prefix: 'Spaczony', base: 'Pierscien',   suffix: 'Wilkolaka' },
    weapon1: { rarity: 'EPICKI', prefix: '',          base: 'LukRefleksyjny', suffix: 'Driady' },
  },
};

describe('DashboardService – Potepiony lvl 189', () => {
  let service: DashboardService;
  let result: ReturnType<DashboardService['calculateStuff']>;

  beforeAll(() => {
    service = new DashboardService();
    result = service.calculateStuff(CHARACTER);
  });

  it('returns a result object (smoke test)', () => {
    expect(result).toBeDefined();
    expect(result.punktyZycia).toBeGreaterThan(0);
  });

  describe('hit points', () => {
    it('punktyZycia', () => {
      expect(result.punktyZycia).toBe(53113);
    });
  });

  describe('defence', () => {
    it('twardrosc', () => {
      expect(result.twardrosc).toBe(0);
    });
  });

  describe('attributes', () => {
    it('sila', () => {
      expect(result.attributes?.sila).toBe(132);
    });

    it('charyzma', () => {
      expect(result.attributes?.charyzma).toBe(228);
    });
  });

  describe('misc stats', () => {
    it('szczescie', () => {
      expect(result.szczescie).toBe(40);
    });

    it('regeneracja', () => {
      expect(result.regeneracja).toBe(0);
    });
  });

  describe('weapon damage (LukRefleksyjny EPICKI + Driady)', () => {
    it('produces exactly one weapon entry', () => {
      expect(result.obrazenia).toHaveLength(1);
    });

    it('weapon name contains base and suffix', () => {
      expect(result.obrazenia?.[0].name).toContain('LukRefleksyjny');
      expect(result.obrazenia?.[0].name).toContain('Driady');
    });

    it('iloscAtakow', () => {
      expect(result.obrazenia?.[0].iloscAtakow).toBe(22);
    });
  });
});

describe('DashboardService – Maska Władzy talizman with Maska Adonisa arkana', () => {
  const service = new DashboardService();
  const withMasks = (wladzy: number, adonisa: number): Character => ({
    ...CHARACTER,
    talizmanLevels: { ...CHARACTER.talizmanLevels, maskaWladzy: wladzy },
    arcaneLevels: { ...CHARACTER.arcaneLevels, maskaAdonisa: adonisa },
  });

  it.each([1, 2, 3, 4])('talizman lvl %i adds that much obrona per Maska Adonisa level', (lvl) => {
    const base = service.calculateStuff(withMasks(lvl, 0)).obrona;
    const masked = service.calculateStuff(withMasks(lvl, 10)).obrona;
    expect(masked! - base!).toBe(10 * lvl);
  });
});

describe('DashboardService – Siła bonus on ranged weapons', () => {
  const service = new DashboardService();
  // No enemy defence, no Behemot (it turns Siła into Zwinność) and no % damage bonuses, so only the weapon's own Siła bonus is left.
  const weaponWith = (base: string, rarity: ItemRarity, extraSila: number) => service.calculateStuff({
    ...CHARACTER,
    attributes: { ...CHARACTER.attributes, sila: CHARACTER.attributes.sila + extraSila },
    talizmanLevels: { ...CHARACTER.talizmanLevels, behemot: 0 },
    obronaPrzeciwnika: 0,
    strateg: 0,
    runeValues: [],
    equipment: { ...CHARACTER.equipment, weapon1: { rarity, prefix: '', base, suffix: '' } },
  } as Character).obrazenia![0];
  const hitBonus = (w: ReturnType<typeof weaponWith>) =>
    Number((w.breakdown!.find(b => b.title === 'Trafienie')!.steps.find(st => /siły|Siła/.test(st.label))?.value ?? '0').replace(',', '.'));
  const gains = (base: string, rarity: ItemRarity) => {
    const before = weaponWith(base, rarity, 0);
    const after = weaponWith(base, rarity, 100);
    return { min: after.minDmg - before.minDmg, max: after.maxDmg - before.maxDmg, hit: hitBonus(after) - hitBonus(before) };
  };

  const boosted = [ItemRarity.LEGENDARNY, ItemRarity.LEGENDARNY_DOBRY, ItemRarity.LEGENDARNY_DOSKONALY, ItemRarity.EPICKI, ItemRarity.STAROZYTNY];
  const ordinary = [ItemRarity.ZWYKLY, ItemRarity.DOBRY, ItemRarity.DOSKONALY];

  it.each(boosted)('%s light: +1/4 Siły damage, +1/1 Siły hit', (rarity) => {
    expect(gains('Luk', rarity)).toEqual({ min: 25, max: 25, hit: 100 });
  });

  it.each(boosted)('%s heavy: +1/2 Siły damage, +1/2 Siły hit', (rarity) => {
    expect(gains('LukRefleksyjny', rarity)).toEqual({ min: 50, max: 50, hit: 50 });
  });

  it.each(ordinary)('%s: no Siła bonus, light or heavy', (rarity) => {
    expect(gains('Luk', rarity)).toEqual({ min: 0, max: 0, hit: 0 });
    expect(gains('LukRefleksyjny', rarity)).toEqual({ min: 0, max: 0, hit: 0 });
  });
});
