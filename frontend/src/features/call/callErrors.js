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

// User-facing message for a failed camera / screen share start ('' when the user cancelled)
export function mediaErrorMessage(error, device) {
  if (!error) return '';
  if (device === 'screen') {
    // Cancelling the browser's picker rejects with NotAllowedError (AbortError in some browsers)
    if (error.name === 'NotAllowedError' || error.name === 'AbortError') return '';
    if (error.name === 'NotSupportedError') return 'This browser cannot share the screen.';
    return 'Could not share the screen.';
  }
  if (error.name === 'NotAllowedError' || error.name === 'SecurityError') {
    return 'Camera access was denied. Allow it in the browser to turn on the camera.';
  }
  if (error.name === 'NotFoundError' || error.name === 'OverconstrainedError') return 'No camera was found.';
  if (error.name === 'NotReadableError') return 'The camera is used by another app.';
  return 'Could not turn on the camera.';
}
