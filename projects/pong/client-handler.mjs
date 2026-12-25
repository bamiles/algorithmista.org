import { io } from "https://cdn.socket.io/4.8.4/socket.io.esm.min.js";
import { Ball, Paddle } from "./objects.mjs";

export class ClientHandler {
  #socket = null;

  connect(handlers, serverURL) {
    if (this.#socket) return;
    this.#socket = io(serverURL, { auth: { seed: 0 } });

    const events = {
      "gen seed": handlers.onSeedGenerated,
      "invalid seed": handlers.onInvalidSeed,
      "init game": (state, side) => handlers.onGameInit?.(this.#deJSON(state), side),
      "game": (state) => handlers.onGameState?.(this.#deJSON(state)),
      "winner": handlers.onWinner,
    };

    for (const [event, fn] of Object.entries(events)) {
      if (fn) this.#socket.on(event, fn);
    }
  }

  disconnect() {
    this.#socket?.disconnect();
    this.#socket?.removeAllListeners();
  }

  checkSeed(seed) {
    this.#socket?.emit("seed check", seed);
  }

  sendInput(sessionId, key) {
    this.#socket?.emit("input", sessionId, key);
  }

  surrender(sessionId) {
    this.#socket?.emit("surrender", sessionId);
  }

  restart(sessionId) {
    this.#socket?.emit("restart", sessionId);
  }

  #deJSON(state) {
    return {
      sessionId: state.sessionId,
      score: state.score,
      countdown: state.countdown,
      players: state.players,
      started: state.started,
      balls: state.balls.map((b) => new Ball(b.x, b.y, b.vx, b.vy)),
      paddles: state.paddles.map(
        (p) => new Paddle(p.x, p.y, p.width, p.height, p.direction, p.type, p.speed)
      ),
    };
  }
}
