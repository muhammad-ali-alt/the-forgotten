// Serves the game and relays join code rooms for online play.
const MAX_PEERS = 12;
const MAX_PRESENCE = 60000;

export class Room {
  constructor(state) {
    this.state = state;
    this.peers = new Map();
  }

  async fetch(request) {
    if (this.peers.size >= MAX_PEERS) return new Response('room full', { status: 429 });
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();
    const id = crypto.randomUUID();
    this.peers.set(id, { ws: server, presence: {} });
    server.send(JSON.stringify({ t: 'hello', id }));
    this.broadcast();

    server.addEventListener('message', (event) => {
      let msg;
      try { msg = JSON.parse(event.data); } catch { return; }
      if (msg.t !== 'presence') return;
      const peer = this.peers.get(id);
      if (!peer) return;
      const presence = msg.presence && typeof msg.presence === 'object' ? msg.presence : {};
      if (JSON.stringify(presence).length > MAX_PRESENCE) return;
      peer.presence = presence;
      this.broadcast();
    });
    const drop = () => { if (this.peers.delete(id)) this.broadcast(); };
    server.addEventListener('close', drop);
    server.addEventListener('error', drop);
    return new Response(null, { status: 101, webSocket: client });
  }

  broadcast() {
    const list = [...this.peers].map(([peer, p]) => ({ peer, presence: p.presence }));
    const msg = JSON.stringify({ t: 'peers', list });
    for (const [, p] of this.peers) {
      try { p.ws.send(msg); } catch { /* closed */ }
    }
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const match = url.pathname.match(/^\/room\/([a-z0-9-]{1,40})$/);
    if (match) {
      if (request.headers.get('Upgrade') !== 'websocket') {
        return new Response('expected websocket', { status: 426 });
      }
      const stub = env.ROOMS.get(env.ROOMS.idFromName(match[1]));
      return stub.fetch(request);
    }
    return env.ASSETS.fetch(request);
  },
};
