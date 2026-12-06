import { describe, expect, it } from 'vitest';
import { applyThemeToElement, gradientCss, hexToRgba, normalizeThemeData, themeToCssVars } from '../../../src/features/theme/themeUtils';

const RGB_THEME = {
  body: { animationClass: 'theme-flow', gradient: { colors: ['#FF595E', '#8AC926'], angle: 45 } },
  'accent-color': '#45CC2D',
  'bg-main-window': '#2C2D32',
  'bg-main-message-container': '#2C2D32',
  'opacity-window': 0.7,
  'group-name-color': '#B5E61D',
  'group-title-color': '#B5E61D',
  'my-message-color': '#55AF56',
  'other-message-color': '#F0F0F0',
  'title-brackets-color': '#499144',
};

describe('normalizeThemeData', () => {
  it('lowercases colors and keeps valid values', () => {
    const data = normalizeThemeData(RGB_THEME);
    expect(data.body.gradient).toEqual({ colors: ['#ff595e', '#8ac926'], angle: 45 });
    expect(data['accent-color']).toBe('#45cc2d');
    expect(data['opacity-window']).toBe(0.7);
    expect(data.body.animationClass).toBe('theme-flow');
  });

  it('fills legacy themes without opacity and invalid values with defaults', () => {
    const data = normalizeThemeData({
      body: { animationClass: 'unknown', gradient: { colors: ['red', 'url(x)'], angle: 999 } },
      'accent-color': 'javascript:alert(1)',
    });
    expect(data.body.animationClass).toBe('');
    expect(data.body.gradient).toEqual({ colors: ['#2c2d32'], angle: 360 });
    expect(data['accent-color']).toBe('#45cc2d');
    expect(data['opacity-window']).toBe(1);
  });

  it('handles a missing theme', () => {
    expect(normalizeThemeData(undefined)['my-message-color']).toBe('#55af56');
  });
});

describe('css helpers', () => {
  it('converts hex to rgba', () => {
    expect(hexToRgba('#ff0080', 0.5)).toBe('rgba(255, 0, 128, 0.5)');
  });

  it('builds gradients, doubling a single color', () => {
    expect(gradientCss(['#111111'], 90)).toBe('linear-gradient(90deg, #111111, #111111)');
    expect(gradientCss(['#111111', '#222222'], 45)).toBe('linear-gradient(45deg, #111111, #222222)');
  });

  it('maps theme settings to CSS variables', () => {
    const vars = themeToCssVars(RGB_THEME);
    expect(vars['--accent']).toBe('#45cc2d');
    expect(vars['--app-bg']).toBe('linear-gradient(45deg, #ff595e, #8ac926)');
    expect(vars['--window-bg']).toBe('rgba(44, 45, 50, 0.7)');
  });

  it('applies variables and the animation attribute to an element', () => {
    const element = document.createElement('div');

    applyThemeToElement(element, RGB_THEME);
    expect(element.style.getPropertyValue('--accent')).toBe('#45cc2d');
    expect(element.dataset.themeAnimation).toBe('theme-flow');

    applyThemeToElement(element, { ...RGB_THEME, body: { ...RGB_THEME.body, animationClass: '' } });
    expect(element.dataset.themeAnimation).toBeUndefined();
  });
});
