export class InputManager {
  constructor() {
    this.keys = new Set();
    this.justPressed = new Set();
    this.touchState = {
      left: false,
      right: false,
      up: false,
      brake: false,
      drift: false,
      nitro: false,
    };
    this.prevPadButtons = [];
    this.onFirstInteract = null;
    this._interacted = false;

    this._handleKeyDown = (e) => {
      const code = e.code;
      if ([
        'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
        'Space', 'Tab',
      ].includes(code)) {
        e.preventDefault();
      }
      if (!this.keys.has(code)) {
        this.justPressed.add(code);
      }
      this.keys.add(code);
      this._triggerInteract();
    };

    this._handleKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._handleBlur = () => {
      this.keys.clear();
      this.justPressed.clear();
      for (const k of Object.keys(this.touchState)) this.touchState[k] = false;
    };

    window.addEventListener('keydown', this._handleKeyDown, { passive: false });
    window.addEventListener('keyup', this._handleKeyUp);
    window.addEventListener('blur', this._handleBlur);

    this._bindTouchButtons();
  }

  _triggerInteract() {
    if (!this._interacted) {
      this._interacted = true;
      if (this.onFirstInteract) this.onFirstInteract();
    }
  }

  _bindTouchButtons() {
    const buttons = document.querySelectorAll('#touch-controls button[data-key]');
    buttons.forEach((btn) => {
      const key = btn.dataset.key;
      const on = (e) => {
        e.preventDefault();
        this.touchState[key] = true;
        this._triggerInteract();
      };
      const off = (e) => {
        e.preventDefault();
        this.touchState[key] = false;
      };
      btn.addEventListener('pointerdown', on);
      btn.addEventListener('pointerup', off);
      btn.addEventListener('pointercancel', off);
      btn.addEventListener('pointerleave', off);
    });
  }

  isDown(...codes) {
    return codes.some((c) => this.keys.has(c));
  }

  wasPressed(...codes) {
    return codes.some((c) => this.justPressed.has(c));
  }

  pollGamepad() {
    const result = {
      left: false,
      right: false,
      up: false,
      down: false,
      drift: false,
      nitro: false,
      shift: false,
      confirm: false,
      pause: false,
      steerAxis: 0,
    };
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads && pads[0];
    if (!pad) return result;

    const axisX = pad.axes[0] || 0;
    if (Math.abs(axisX) > 0.18) {
      result.steerAxis = Math.max(-1, Math.min(1, (axisX - Math.sign(axisX) * 0.18) / 0.82));
      result.left = axisX < -0.2;
      result.right = axisX > 0.2;
    }
    const b = (i) => Boolean(pad.buttons[i] && pad.buttons[i].pressed);
    const bp = (i) => b(i) && !this.prevPadButtons[i];

    result.left = result.left || b(14);
    result.right = result.right || b(15);
    result.up = b(0) || b(7) || b(12);
    result.down = b(1) || b(6) || b(13);
    result.drift = b(1) || b(4);
    result.nitro = b(2) || b(5);
    result.shift = bp(3);
    result.confirm = bp(9) || bp(0);
    result.pause = bp(9);

    this.prevPadButtons = pad.buttons.map((btn) => Boolean(btn && btn.pressed));
    return result;
  }

  getState() {
    const pad = this.pollGamepad();
    const left = this.isDown('ArrowLeft', 'KeyA') || this.touchState.left || pad.left;
    const right = this.isDown('ArrowRight', 'KeyD') || this.touchState.right || pad.right;
    let steer = pad.steerAxis;
    if (left && !right) steer = -1;
    else if (right && !left) steer = 1;
    else if (!left && !right && Math.abs(steer) < 0.1) steer = 0;

    return {
      left,
      right,
      steer,
      up: this.isDown('ArrowUp', 'KeyW') || this.touchState.up || pad.up,
      down: this.isDown('ArrowDown', 'KeyS') || this.touchState.brake || pad.down,
      drift: this.isDown('Space') || this.touchState.drift || pad.drift,
      nitro: this.isDown('KeyE') || this.touchState.nitro || pad.nitro,
      shiftUp: this.wasPressed('ShiftLeft', 'ShiftRight', 'KeyX') || pad.shift,
      shiftDown: this.wasPressed('KeyQ', 'KeyZ'),
      menuUp: this.wasPressed('ArrowUp', 'KeyW'),
      menuDown: this.wasPressed('ArrowDown', 'KeyS'),
      menuLeft: this.wasPressed('ArrowLeft', 'KeyA'),
      menuRight: this.wasPressed('ArrowRight', 'KeyD'),
      confirm: this.wasPressed('Enter', 'Space') || pad.confirm,
      pause: this.wasPressed('Escape', 'KeyP') || pad.pause,
      toggleCrt: this.wasPressed('KeyC'),
      toggleMute: this.wasPressed('KeyM'),
      toggleRadio: this.wasPressed('KeyR'),
      camToggle: this.wasPressed('KeyV'),
      drivetrainToggle: this.wasPressed('KeyG'),
      nextCar: this.wasPressed('KeyN'),
      zoneNext: this.wasPressed('KeyT'),
      telemetryToggle: this.wasPressed('KeyH'),
      resetCar: this.wasPressed('Backspace'),
    };
  }

  endFrame() {
    this.justPressed.clear();
  }
}
