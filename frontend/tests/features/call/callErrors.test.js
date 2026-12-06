import { describe, expect, it } from 'vitest';
import { callErrorMessage, mediaErrorMessage } from '../../../src/features/call/callErrors';

const error = (name, extra = {}) => Object.assign(new Error('x'), { name, ...extra });

describe('callErrorMessage', () => {
  it('explains join failures', () => {
    expect(callErrorMessage(error('NotAllowedError'))).toMatch(/Microphone access was denied/);
    expect(callErrorMessage(error('Error', { status: 409 }))).toBe('This call is full.');
    expect(callErrorMessage(null)).toBe('');
  });
});

describe('mediaErrorMessage', () => {
  it('explains camera failures', () => {
    expect(mediaErrorMessage(error('NotAllowedError'), 'camera')).toMatch(/Camera access was denied/);
    expect(mediaErrorMessage(error('NotFoundError'), 'camera')).toBe('No camera was found.');
    expect(mediaErrorMessage(error('NotReadableError'), 'camera')).toBe('The camera is used by another app.');
    expect(mediaErrorMessage(error('Weird'), 'camera')).toBe('Could not turn on the camera.');
  });

  it('says nothing when the screen picker was cancelled', () => {
    expect(mediaErrorMessage(error('NotAllowedError'), 'screen')).toBe('');
    expect(mediaErrorMessage(error('AbortError'), 'screen')).toBe('');
  });

  it('explains other screen share failures', () => {
    expect(mediaErrorMessage(error('NotSupportedError'), 'screen')).toBe('This browser cannot share the screen.');
    expect(mediaErrorMessage(error('NotReadableError'), 'screen')).toBe('Could not share the screen.');
  });
});
