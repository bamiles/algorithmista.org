export class Ball {
  static RADIUS = 10;
  static INITIAL_SPEED = 660; // 660 px/sec (equivalent to 11 px/frame at 60 fps)

  #x;
  #y;
  #vx;
  #vy;

  constructor(initX, initY, initVx, initVy) {
    this.#x = initX;
    this.#y = initY;
    this.#vx = initVx;
    this.#vy = initVy;
  }

  getX() { return this.#x; }
  getY() { return this.#y; }
  setX(x) { this.#x = x; }
  setY(y) { this.#y = y; }

  getVx() { return this.#vx; }
  getVy() { return this.#vy; }
  setVx(vx) { this.#vx = vx; }
  setVy(vy) { this.#vy = vy; }

  draw(ctxt) {
    ctxt.save();

    ctxt.shadowColor = "rgba(255, 255, 255, 0.85)";
    ctxt.shadowBlur = 14;
    ctxt.fillStyle = "#ffffff";

    ctxt.beginPath();
    ctxt.arc(this.#x, this.#y, Ball.RADIUS, 0, Math.PI * 2, true);
    ctxt.fill();

    ctxt.restore();
  }

  move(dt) {
    this.#x += this.#vx * dt;
    this.#y += this.#vy * dt;
  }

  toJSON() {
    return { x: this.#x, y: this.#y, vx: this.#vx, vy: this.#vy };
  }
}

export class Paddle {
  static INITIAL_SPEED = 540; // 540 px/sec (equivalent to 9 px/frame at 60 fps)

  #x;
  #y;
  #width;
  #height;
  #direction;
  #type;
  #speed;

  constructor(x, y, width, height, direction = "", type, speed) {
    this.#x = x;
    this.#y = y;
    this.#width = width;
    this.#height = height;
    this.#type = type;
    this.#direction = direction;
    this.#speed = speed;
  }

  getX() { return this.#x; }
  getY() { return this.#y; }
  setY(y) { this.#y = y; }
  getWidth() { return this.#width; }
  getHeight() { return this.#height; }
  getType() { return this.#type; }
  setDirection(direction) { this.#direction = direction; }
  getDirection() { return this.#direction; }
  setSpeed(speed) { this.#speed = speed; }
  getSpeed() { return this.#speed; }

  draw(ctxt) {
    ctxt.save();

    const x = this.#x;
    const y = this.#y;
    const w = this.#width;
    const h = this.#height;
    const isLeft = (this.#type === "left");

    const grad = ctxt.createLinearGradient(x, 0, x + w, 0);
    if (isLeft) {
      grad.addColorStop(0, "#6b0f12");
      grad.addColorStop(1, "#e61e21");
    } else {
      grad.addColorStop(0, "#e61e21");
      grad.addColorStop(1, "#6b0f12");
    }
    ctxt.fillStyle = grad;
    ctxt.fillRect(x, y, w, h);

    const edgeWidth = 3;
    ctxt.fillStyle = "#ff6b6e";
    ctxt.fillRect(isLeft ? x + w - edgeWidth : x, y, edgeWidth, h);

    const notchHeight = 14;
    const notchWidth = 4;
    ctxt.fillStyle = "#0a0a0c";
    ctxt.fillRect(
      isLeft ? x + 4 : x + w - 4 - notchWidth,
      y + h / 2 - notchHeight / 2,
      notchWidth,
      notchHeight
    );

    ctxt.restore();
  }

  move(height, dt) {
    if (this.#direction === "up") {
      this.#y = Math.max(0, this.#y - this.#speed * dt);
    } else if (this.#direction === "down") {
      this.#y = Math.min(height - this.#height, this.#y + this.#speed * dt);
    }
  }

  toJSON() {
    return {
      x: this.#x,
      y: this.#y,
      width: this.#width,
      height: this.#height,
      direction: this.#direction,
      type: this.#type,
      speed: this.#speed,
    };
  }
}
