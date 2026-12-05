// Connection quality of a peer from RTCPeerConnection.getStats():
// 'good' | 'mid' | 'bad' | 'unknown', from round-trip time and packet loss.

export function qualityFromStats(report) {
  let rtt = null;
  let received = 0;
  let lost = 0;

  report.forEach((stat) => {
    if (stat.type === 'candidate-pair' && (stat.nominated || stat.state === 'succeeded') && stat.currentRoundTripTime != null) {
      rtt = Math.max(rtt ?? 0, stat.currentRoundTripTime);
    }
    if (stat.type === 'inbound-rtp' && stat.kind === 'audio') {
      received += stat.packetsReceived ?? 0;
      lost += Math.max(0, stat.packetsLost ?? 0);
    }
  });

  if (rtt === null && received + lost === 0) return 'unknown';

  const loss = received + lost > 0 ? lost / (received + lost) : 0;
  const ms = (rtt ?? 0) * 1000;

  if (ms < 150 && loss < 0.02) return 'good';
  if (ms < 400 && loss < 0.08) return 'mid';
  return 'bad';
}

// The worst quality of several peers (what the "Voice Connected" panel shows)
export function worstQuality(qualities) {
  const order = ['bad', 'mid', 'good', 'unknown'];
  return order.find((quality) => qualities.includes(quality)) ?? 'unknown';
}
