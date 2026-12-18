import { describe, expect, it } from 'vitest';
import { INDIAN_STATE_OPTIONS, INDIAN_STATES_AND_UTS } from '@/data/geo/indian-states';
import { DEFAULT_PHONE_COUNTRY, ISO_COUNTRIES, PHONE_COUNTRIES, PHONE_COUNTRIES_PRIORITY } from '@/data/geo/countries';
import { TELANGANA_DISTRICT_OPTIONS, TELANGANA_DISTRICTS_PLUS_OTHER } from '@/data/geo/telangana-districts';

describe('Telangana districts', () => {
  it('has 33 districts plus outside_telangana, last', () => {
    expect(TELANGANA_DISTRICTS_PLUS_OTHER).toHaveLength(34);
    expect(TELANGANA_DISTRICTS_PLUS_OTHER.at(-1)).toBe('outside_telangana');
    expect(TELANGANA_DISTRICT_OPTIONS).toHaveLength(34);
  });

  it('keeps the IDs tuple and the options in step, with unique IDs and non-empty labels', () => {
    expect(TELANGANA_DISTRICT_OPTIONS.map((o) => o.id)).toEqual([...TELANGANA_DISTRICTS_PLUS_OTHER]);
    expect(new Set(TELANGANA_DISTRICTS_PLUS_OTHER).size).toBe(34);
    expect(TELANGANA_DISTRICT_OPTIONS.every((o) => o.label.trim().length > 0)).toBe(true);
  });

  it('includes the office district', () => {
    expect(TELANGANA_DISTRICTS_PLUS_OTHER).toContain('komaram-bheem-asifabad');
  });
});

describe('Indian states and union territories', () => {
  it('has 28 states and 8 union territories', () => {
    expect(INDIAN_STATE_OPTIONS.filter((s) => s.kind === 'state')).toHaveLength(28);
    expect(INDIAN_STATE_OPTIONS.filter((s) => s.kind === 'ut')).toHaveLength(8);
    expect(INDIAN_STATES_AND_UTS).toHaveLength(36);
  });

  it('keeps the IDs tuple and the options in step, with unique IDs', () => {
    expect(INDIAN_STATE_OPTIONS.map((s) => s.id)).toEqual([...INDIAN_STATES_AND_UTS]);
    expect(new Set(INDIAN_STATES_AND_UTS).size).toBe(36);
    expect(INDIAN_STATES_AND_UTS).toContain('telangana');
  });
});

describe('countries', () => {
  it('comes from libphonenumber-js, sorted and unique', () => {
    expect(ISO_COUNTRIES.length).toBeGreaterThan(200);
    expect([...ISO_COUNTRIES]).toEqual([...ISO_COUNTRIES].sort());
    expect(new Set(ISO_COUNTRIES).size).toBe(ISO_COUNTRIES.length);
    expect(PHONE_COUNTRIES).toBe(ISO_COUNTRIES);
  });

  it('lists the priority countries in the documented order, all of them selectable', () => {
    expect([...PHONE_COUNTRIES_PRIORITY]).toEqual(['IN', 'AE', 'US', 'GB', 'SA', 'QA', 'KW', 'OM', 'AU', 'CA', 'SG']);
    for (const country of PHONE_COUNTRIES_PRIORITY) expect(ISO_COUNTRIES).toContain(country);
    expect(DEFAULT_PHONE_COUNTRY).toBe('IN');
  });
});
