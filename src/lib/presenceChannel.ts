export interface PeerState {
  id: string;
  x: number; // Normalized [0..1]
  y: number;
  lastSeen: number;
}

type PresenceMessage =
  | { type: 'hello'; peerId: string }
  | { type: 'cursor'; peerId: string; x: number; y: number }
  | { type: 'pulse'; peerId: string }
  | { type: 'bye'; peerId: string };

/**
 * Real-Time Co-Presence Adapter
 * - Local Sandbox: uses BroadcastChannel so opening 2 browser tabs of the same `/g/:slug`
 *   instantly synchronizes glowing companion orbs & live heartbeat pulses.
 * - Production: drop-in upgrade path to Supabase Realtime Presence channels.
 */
export class CoPresenceChannel {
  private channel: BroadcastChannel | null = null;
  private peerId = `peer-${Math.random().toString(36).slice(2, 8)}`;
  private peers = new Map<string, PeerState>();
  private heartbeatTimer: number | null = null;
  private onPeersUpdate: (peers: PeerState[]) => void;
  private onPulseReceived: () => void;

  constructor(
    slug: string,
    onPeersUpdate: (peers: PeerState[]) => void,
    onPulseReceived: () => void
  ) {
    this.onPeersUpdate = onPeersUpdate;
    this.onPulseReceived = onPulseReceived;

    if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
      return;
    }

    try {
      this.channel = new BroadcastChannel(`lovegift-presence-${slug}`);
      this.channel.onmessage = (ev: MessageEvent<PresenceMessage>) => {
        const msg = ev.data;
        if (!msg || msg.peerId === this.peerId) return;

        if (msg.type === 'hello') {
          const existing = this.peers.get(msg.peerId);
          this.peers.set(msg.peerId, {
            id: msg.peerId,
            x: existing?.x ?? 0.5,
            y: existing?.y ?? 0.5,
            lastSeen: Date.now(),
          });
          this.emitPeers();
        } else if (msg.type === 'cursor') {
          this.peers.set(msg.peerId, {
            id: msg.peerId,
            x: msg.x,
            y: msg.y,
            lastSeen: Date.now(),
          });
          this.emitPeers();
        } else if (msg.type === 'pulse') {
          this.onPulseReceived();
        } else if (msg.type === 'bye') {
          this.peers.delete(msg.peerId);
          this.emitPeers();
        }
      };

      this.post({ type: 'hello', peerId: this.peerId });
      this.heartbeatTimer = window.setInterval(() => {
        this.post({ type: 'hello', peerId: this.peerId });
        const cutoff = Date.now() - 8000;
        let pruned = false;
        this.peers.forEach((p, id) => {
          if (p.lastSeen < cutoff) {
            this.peers.delete(id);
            pruned = true;
          }
        });
        if (pruned) this.emitPeers();
      }, 2500);
    } catch {
      this.channel = null;
    }
  }

  private post(msg: PresenceMessage): void {
    try {
      this.channel?.postMessage(msg);
    } catch {
      // ignore closed channel
    }
  }

  private emitPeers(): void {
    this.onPeersUpdate(Array.from(this.peers.values()));
  }

  sendCursor(nx: number, ny: number): void {
    this.post({ type: 'cursor', peerId: this.peerId, x: nx, y: ny });
  }

  sendHeartPulse(): void {
    this.post({ type: 'pulse', peerId: this.peerId });
  }

  destroy(): void {
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    this.post({ type: 'bye', peerId: this.peerId });
    try {
      this.channel?.close();
    } catch {
      // ignore
    }
    this.channel = null;
  }
}
