import { describe, expect, it } from 'vitest';
import { History } from '../../../src/components/editor/History';

const state = (html) => ({ html, start: 0, end: 0 });

describe('History', () => {
  it('undoes and redoes changes', () => {
    const history = new History(state('a'));
    history.push(state('ab'));
    history.push(state('abc'));

    expect(history.undo().html).toBe('ab');
    expect(history.undo().html).toBe('a');
    expect(history.undo()).toBeNull();
    expect(history.redo().html).toBe('ab');
  });

  it('merges quick typing into one step', () => {
    let time = 0;
    const history = new History(state(''), { now: () => time, mergeMs: 1000 });

    history.push(state('h'), { typing: true });
    time = 300;
    history.push(state('he'), { typing: true });
    time = 2000;
    history.push(state('he!'), { typing: true });

    expect(history.undo().html).toBe('he');
    expect(history.undo().html).toBe('');
  });

  it('does not merge typing into a formatting step', () => {
    let time = 0;
    const history = new History(state('a'), { now: () => time });
    history.push(state('<b>a</b>'));
    time = 100;
    history.push(state('<b>a</b>b'), { typing: true });

    expect(history.undo().html).toBe('<b>a</b>');
  });

  it('clears redo after a new change and ignores unchanged content', () => {
    const history = new History(state('a'));
    history.push(state('ab'));
    history.undo();
    history.push(state('ac'));
    history.push({ html: 'ac', start: 1, end: 1 });

    expect(history.redo()).toBeNull();
    expect(history.undo().html).toBe('a');
  });

  it('resets', () => {
    const history = new History(state('a'));
    history.push(state('b'));
    history.reset(state(''));

    expect(history.undo()).toBeNull();
    expect(history.current.html).toBe('');
  });
});
