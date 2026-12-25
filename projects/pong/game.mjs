import { Ball } from "./objects.mjs";

export class Game {
  static WIDTH = 1280;
  static HEIGHT = 720;
  static DURATION = 1000 / 60;
  static MAX_DT = 0.05; // 50ms cap prevents tunneling after lag spikes/tab switches
  static MAX_BOUNCE_ANGLE = Math.PI / 4; // 45 degrees

  #width;
  #height;
  #mode;
  #sessionId;
  #score = 0;
  #countdown = 3;
  #balls;
  #paddles;
  #started = false;
  #ended = false;
  #paused = false;
  #winner = null;
  #timerId = null;
  #lastTick = 0;

  constructor(mode, sessionId = undefined, balls, paddles, width = Game.WIDTH, height = Game.HEIGHT) {
    this.#width = width;
    this.#height = height;
    this.#mode = mode;
    this.#sessionId = sessionId;
    this.#balls = balls;
    this.#paddles = paddles;
  }

  start() {
    if (this.#started || this.#ended || this.#timerId !== null) return;
    this.#tickCountdown();
  }

  #tickCountdown() {
    this.#timerId = setTimeout(() => {
      this.#timerId = null;
      if (this.#ended) return;

      this.#countdown--;
      if (this.#countdown > 0) {
        this.#tickCountdown();
      } else {
        this.#started = true;
        this.#lastTick = performance.now();
        this.#loop();
      }
    }, 1000);
  }

  getCountdown() { return this.#countdown; }
  getScore() { return this.#score; }
  getBalls() { return this.#balls; }
  getPaddles() { return this.#paddles; }
  getWinner() { return this.#winner; }
  hasStarted() { return this.#started; }
  hasEnded() { return this.#ended; }
  isPaused() { return this.#paused; }

  getGameState() {
    const gameState = {
      score: this.#score,
      countdown: this.#countdown,
      balls: this.#balls,
      paddles: this.#paddles,
      started: this.#started,
    };

    if (this.#mode === "single") gameState.paused = this.#paused;
    if (this.#mode === "multi") gameState.sessionId = this.#sessionId;

    return gameState;
  }

  pause() {
    if (this.#mode !== "single" || !this.#started || this.#paused || this.#ended) return;
    this.#paused = true;
    this.#clearTimer();
  }

  unpause() {
    if (!this.#paused || this.#ended) return;
    this.#paused = false;
    this.#lastTick = performance.now();
    this.#loop();
  }

  movePaddle(side, direction) {
    if (side === "left") this.#paddles[0]?.setDirection(direction);
    if (side === "right") this.#paddles[1]?.setDirection(direction);
  }

  end(whoWon) {
    this.#clearTimer();
    this.#started = false;
    this.#paused = false;
    this.#ended = true;
    this.#winner = whoWon;
  }

  #clearTimer() {
    if (this.#timerId !== null) {
      clearTimeout(this.#timerId);
      this.#timerId = null;
    }
  }

  #loop() {
    this.#timerId = setTimeout(() => {
      this.#timerId = null;
      if (!this.#started || this.#paused || this.#ended) return;

      const now = performance.now();
      const dt = Math.min((now - this.#lastTick) / 1000, Game.MAX_DT);
      this.#lastTick = now;

      for (const paddle of this.#paddles) {
        paddle.move(this.#height, dt);
      }

      for (const ball of this.#balls) {
        ball.move(dt);
        this.#handleCollision(ball);

        if (ball.getX() - Ball.RADIUS > this.#width) {
          this.end(1);
          return;
        }
        if (ball.getX() + Ball.RADIUS < 0) {
          this.end(2);
          return;
        }
      }

      if (this.#started && !this.#paused && !this.#ended) {
        this.#loop();
      }
    }, Game.DURATION);
  }

  #handleCollision(ball) {
    // 1. Top and bottom arena walls (with position clamping)
    if (ball.getY() - Ball.RADIUS < 0) {
      ball.setY(Ball.RADIUS);
      ball.setVy(Math.abs(ball.getVy()));
    } else if (ball.getY() + Ball.RADIUS > this.#height) {
      ball.setY(this.#height - Ball.RADIUS);
      ball.setVy(-Math.abs(ball.getVy()));
    }

    // 2. Circle-vs-AABB paddle collisions
    const ballX = ball.getX();
    const ballY = ball.getY();
    const ballVx = ball.getVx();
    const ballVy = ball.getVy();

    for (const paddle of this.#paddles) {
      const padX = paddle.getX();
      const padY = paddle.getY();
      const padW = paddle.getWidth();
      const padH = paddle.getHeight();

      // Closest point on the paddle rectangle to the ball center
      const closestX = Math.max(padX, Math.min(ballX, padX + padW));
      const closestY = Math.max(padY, Math.min(ballY, padY + padH));
      const dx = ballX - closestX;
      const dy = ballY - closestY;

      if (dx * dx + dy * dy > Ball.RADIUS * Ball.RADIUS) continue;

      const isLeft = paddle.getType() === "left";
      const movingTowardPaddle = isLeft ? ballVx < 0 : ballVx > 0;
      const hitFrontFace = movingTowardPaddle && Math.abs(dx) >= Math.abs(dy);

      if (hitFrontFace) {
        // Snap ball outside the paddle so it cannot double-collide next tick
        ball.setX(isLeft ? padX + padW + Ball.RADIUS : padX - Ball.RADIUS);

        // Signed hit position in [-1, 1] (-1 = top edge, 0 = center, +1 = bottom edge)
        const offset = Math.max(-1, Math.min(1, (ballY - (padY + padH / 2)) / (padH / 2)));
        const incomingAngle = Math.atan2(ballVy, Math.abs(ballVx));
        const targetAngle = offset * Game.MAX_BOUNCE_ANGLE;

        // Blend incoming momentum with player aim (higher = more player control)
        const control = 0.7;
        const newAngle = incomingAngle * (1 - control) + targetAngle * control;

        let speed = Math.hypot(ballVx, ballVy);
        this.#score += 1;
        if (this.#score % 10 === 0 && this.#score <= 200) {
          speed *= 1.045;
          for (const p of this.#paddles) {
            p.setSpeed(p.getSpeed() * 1.025);
          }
        }

        const dir = isLeft ? 1 : -1;
        ball.setVx(dir * speed * Math.cos(newAngle));
        ball.setVy(speed * Math.sin(newAngle));
      } else {
        // Top or bottom edge of the paddle
        if (ballY < padY + padH / 2) {
          ball.setY(padY - Ball.RADIUS);
          ball.setVy(-Math.abs(ballVy));
        } else {
          ball.setY(padY + padH + Ball.RADIUS);
          ball.setVy(Math.abs(ballVy));
        }
      }
    }
  }
}
