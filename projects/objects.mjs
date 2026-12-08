export class Ball {
  static RADIUS = 10;
  static INITIAL_SPEED = 660; // 660 (equivalent to 11 px/frame at 60 fps)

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
    ctxt.beginPath();
    ctxt.arc(this.#x, this.#y, Ball.RADIUS, 0, Math.PI * 2, true);
    ctxt.closePath();
    ctxt.fillStyle = "white";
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

export class Button {
  #x;
  #y;
  #width;
  #height;
  #ctxt;

  constructor(ctxt, x, y, width, height) {
    this.#ctxt = ctxt;
    this.#x = x;
    this.#y = y;
    this.#width = width;
    this.#height = height;
  }

  isClicked(mouseX, mouseY) {
    return (
      mouseX >= this.#x &&
      mouseX <= this.#x + this.#width &&
      mouseY >= this.#y &&
      mouseY <= this.#y + this.#height
    );
  }

  draw(text, font) {
    this.#ctxt.save();
    this.#ctxt.fillStyle = "black";
    this.#ctxt.fillRect(this.#x, this.#y, this.#width, this.#height);
    this.#ctxt.strokeStyle = "white";
    this.#ctxt.strokeRect(this.#x, this.#y, this.#width, this.#height);
    this.#ctxt.font = font;
    this.#ctxt.fillStyle = "white";
    this.#ctxt.textAlign = "center";
    this.#ctxt.textBaseline = "middle";
    this.#ctxt.fillText(text, this.#x + this.#width / 2, this.#y + this.#height / 2);
    this.#ctxt.restore();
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
    ctxt.fillStyle = "#e61e21";
    ctxt.fillRect(this.#x, this.#y, this.#width, this.#height);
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
