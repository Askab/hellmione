// Video settings of calls. Mesh calls send every video to every viewer separately,
// so bitrates are capped on the sender.

export const CAMERA = {
  width: 640,
  height: 360,
  frameRate: 24,
  maxBitrate: 600_000,
  // With many participants each one uploads a copy to every other one
  crowdedMaxBitrate: 300_000,
  crowdedFrom: 4, // other participants
};

export const SCREEN_QUALITIES = {
  '720p': { label: '720p, 30 fps', width: 1280, height: 720, frameRate: 30, maxBitrate: 1_500_000, contentHint: 'motion' },
  '1080p': { label: '1080p, 30 fps', width: 1920, height: 1080, frameRate: 30, maxBitrate: 3_000_000, contentHint: 'motion' },
  text: { label: 'Text & code (1080p, 15 fps)', width: 1920, height: 1080, frameRate: 15, maxBitrate: 2_000_000, contentHint: 'detail' },
};

export const DEFAULT_SCREEN_QUALITY = '720p';

export function cameraBitrate(otherParticipants) {
  return otherParticipants >= CAMERA.crowdedFrom ? CAMERA.crowdedMaxBitrate : CAMERA.maxBitrate;
}
