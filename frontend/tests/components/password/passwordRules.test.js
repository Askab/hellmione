import { describe, expect, it } from 'vitest';
import { checkRequirements, meetsAllRequirements, passwordStrength } from '../../../src/components/password/passwordRules';

describe('password rules', () => {
  it('reports each requirement', () => {
    const met = Object.fromEntries(checkRequirements('abcDEF1!').map((r) => [r.id, r.met]));
    expect(met).toEqual({ length: true, upper: true, lower: true, number: true, symbol: true });

    const unmet = Object.fromEntries(checkRequirements('abc').map((r) => [r.id, r.met]));
    expect(unmet).toEqual({ length: false, upper: false, lower: true, number: false, symbol: false });
  });

  it('meets all requirements only with every rule satisfied', () => {
    expect(meetsAllRequirements('Secret-passw0rd')).toBe(true);
    expect(meetsAllRequirements('Secret-password')).toBe(false);
    expect(meetsAllRequirements('')).toBe(false);
  });

  it('scores strength from 0 to 5', () => {
    expect(passwordStrength('')).toBe(0);
    expect(passwordStrength('a')).toBe(1);
    expect(passwordStrength('abcdefgh')).toBe(2);
    // All but one requirement met is capped below "Strong"
    expect(passwordStrength('Abcdefg1')).toBe(3);
    expect(passwordStrength('Abcdef1!')).toBe(4);
    expect(passwordStrength('Abcdefghij1!')).toBe(5);
  });
});
