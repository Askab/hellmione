// User-facing message for a failed join
export function callErrorMessage(error) {
  if (!error) return '';
  if (error.name === 'NotAllowedError' || error.name === 'SecurityError') {
    return 'Microphone access was denied. Allow it in the browser to join the call.';
  }
  if (error.name === 'NotFoundError') return 'No microphone was found.';
  if (error.name === 'NotSupportedError') return 'This browser does not support calls.';
  if (error.status === 409) return 'This call is full.';
  return 'Could not join the call. Please try again.';
}
