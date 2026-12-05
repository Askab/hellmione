// Sends and receives the WebRTC signals of one group call through our API and the
// user's realtime channel ('call.signal' events).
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

      const resolve = data.signal_id
        ? () => this.#callsApi.takeSignal(data.signal_id).then(({ type, sdp }) => ({ type, sdp }))
        : () => Promise.resolve({ type: 'candidate', candidate: data.candidate });

      handler({ from: Number(data.from), resolve });
    });
  }
}
