// Sends and receives the signals of one group call through our API and the user's
// realtime channel ('call.signal' events): WebRTC offers/answers/candidates and the
// 'watch'/'unwatch' requests of screen share viewers.
//
// SDPs (offer/answer) travel through a one-time server mailbox because Pusher drops
// events over ~10 KB: the event only carries `signal_id`, the SDP is fetched by id.

export class SignalingChannel {
  #groupId;
  #callsApi;
  #bus;

  /**
   * @param {object} options
   * @param {number} options.groupId
   * @param {object} options.callsApi  { sendSignal(groupId, to, signal), takeSignal(id) }
   * @param {import('../../../realtime/EventBus').EventBus} options.bus
   */
  constructor({ groupId, callsApi, bus }) {
    this.#groupId = groupId;
    this.#callsApi = callsApi;
    this.#bus = bus;
  }

  send(to, signal) {
    return this.#callsApi.sendSignal(this.#groupId, to, signal);
  }

  /**
   * `handler({ from, resolve })` – `resolve()` gives the signal (fetching an SDP if needed).
   * Returns an unsubscribe function.
   */
  subscribe(handler) {
    return this.#bus.on('call.signal', (data) => {
      if (Number(data?.group_id) !== this.#groupId || !data.from) return;

      let resolve;
      if (data.signal_id) {
        resolve = () => this.#callsApi.takeSignal(data.signal_id).then(({ type, sdp, streams }) => ({ type, sdp, streams: streams ?? {} }));
      } else if (data.type === 'candidate' || data.candidate) {
        resolve = () => Promise.resolve({ type: 'candidate', candidate: data.candidate });
      } else {
        // 'watch' / 'unwatch': a viewer asks for our screen share or stops watching
        resolve = () => Promise.resolve({ type: data.type });
      }

      handler({ from: Number(data.from), resolve });
    });
  }
}
