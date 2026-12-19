export type InputAction =
  | 'SWING_NORMAL'
  | 'SWING_POWER_START'
  | 'SWING_POWER_RELEASE'
  | 'BUNT_HOLD'
  | 'PITCH_ACTION'
  | 'PITCH_POWER_TOGGLE'
  | 'PITCH_SELECT_1'
  | 'PITCH_SELECT_2'
  | 'PITCH_SELECT_3'
  | 'PITCH_SELECT_4'
  | 'DIVE'
  | 'SWITCH_FIELDER'
  | 'THROW_1'
  | 'THROW_2'
  | 'THROW_3'
  | 'THROW_HOME'
  | 'THROW_RELAY'
  | 'ADVANCE_ALL'
  | 'RETREAT_ALL'
  | 'STEAL'
  | 'SELECT_RUNNER_1'
  | 'SELECT_RUNNER_2'
  | 'SELECT_RUNNER_3';

const PREVENT_DEFAULT_KEYS = new Set([
  'Space',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Tab',
]);

const CANVAS_DRAG_RADIUS_PX = 48;
const CANVAS_DRAG_DEADZONE_PX = 6;

export class InputManager {
  private heldKeys = new Set<string>();
  private heldActions = new Set<InputAction>();
  private actionQueue: InputAction[] = [];

  private touchAxis = { dx: 0, dy: 0 };
  private canvasDragAxis = { dx: 0, dy: 0 };
  private canvasPointerId: number | null = null;
  private canvasDragOrigin = { x: 0, y: 0 };

  private win: Window | null = null;
  private canvas: HTMLCanvasElement | null = null;

  attach(win: Window, canvas?: HTMLCanvasElement | null): void {
    this.detach();
    this.win = win;
    this.canvas = canvas ?? null;

    win.addEventListener('keydown', this.handleKeyDown, { passive: false });
    win.addEventListener('keyup', this.handleKeyUp);
    win.addEventListener('blur', this.handleBlur);

    if (this.canvas) {
      this.canvas.addEventListener('pointerdown', this.handleCanvasPointerDown);
      this.canvas.addEventListener('pointermove', this.handleCanvasPointerMove);
      this.canvas.addEventListener('pointerup', this.handleCanvasPointerUp);
      this.canvas.addEventListener('pointercancel', this.handleCanvasPointerUp);
    }
  }

  detach(): void {
    if (this.win) {
      this.win.removeEventListener('keydown', this.handleKeyDown);
      this.win.removeEventListener('keyup', this.handleKeyUp);
      this.win.removeEventListener('blur', this.handleBlur);
      this.win = null;
    }

    if (this.canvas) {
      this.canvas.removeEventListener('pointerdown', this.handleCanvasPointerDown);
      this.canvas.removeEventListener('pointermove', this.handleCanvasPointerMove);
      this.canvas.removeEventListener('pointerup', this.handleCanvasPointerUp);
      this.canvas.removeEventListener('pointercancel', this.handleCanvasPointerUp);
      this.canvas = null;
    }

    this.clear();
  }

  clear(): void {
    this.heldKeys.clear();
    this.heldActions.clear();
    this.actionQueue.length = 0;
    this.touchAxis.dx = 0;
    this.touchAxis.dy = 0;
    this.canvasDragAxis.dx = 0;
    this.canvasDragAxis.dy = 0;
    this.canvasPointerId = null;
  }

  setTouchAxis(dx: number, dy: number): void {
    const mag = Math.hypot(dx, dy);
    if (mag > 1) {
      this.touchAxis.dx = dx / mag;
      this.touchAxis.dy = dy / mag;
    } else {
      this.touchAxis.dx = dx;
      this.touchAxis.dy = dy;
    }
  }

  getMoveAxis(): { dx: number; dy: number } {
    let kx = 0;
    let ky = 0;

    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) kx -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) kx += 1;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) ky -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) ky += 1;

    if (kx !== 0 && ky !== 0) {
      const inv = 1 / Math.SQRT2;
      kx *= inv;
      ky *= inv;
    }

    // Prefer whichever analog/digital source has non-zero input; combine cleanly.
    const tx = this.touchAxis.dx !== 0 || this.touchAxis.dy !== 0
      ? this.touchAxis.dx
      : this.canvasDragAxis.dx;
    const ty = this.touchAxis.dx !== 0 || this.touchAxis.dy !== 0
      ? this.touchAxis.dy
      : this.canvasDragAxis.dy;

    let dx = kx + tx;
    let dy = ky + ty;
    const mag = Math.hypot(dx, dy);
    if (mag > 1) {
      dx /= mag;
      dy /= mag;
    }
    return { dx, dy };
  }

  triggerAction(action: InputAction): void {
    this.actionQueue.push(action);
  }

  setActionHeld(action: InputAction, held: boolean): void {
    if (held) {
      this.heldActions.add(action);
    } else {
      this.heldActions.delete(action);
    }
  }

  consumeActions(): InputAction[] {
    if (this.actionQueue.length === 0) return [];
    const items = this.actionQueue.slice();
    this.actionQueue.length = 0;
    return items;
  }

  isHeld(action: InputAction): boolean {
    if (this.heldActions.has(action)) return true;

    switch (action) {
      case 'BUNT_HOLD':
        return this.heldKeys.has('KeyB');
      case 'SWING_POWER_START':
        return this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight');
      default:
        return false;
    }
  }

  isKeyHeld(code: string): boolean {
    return this.heldKeys.has(code);
  }

  private handleBlur = (): void => {
    this.heldKeys.clear();
    this.heldActions.clear();
    this.canvasDragAxis.dx = 0;
    this.canvasDragAxis.dy = 0;
    this.canvasPointerId = null;
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    // Ignore typing inside inputs if any ever exist
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (PREVENT_DEFAULT_KEYS.has(e.code)) {
      e.preventDefault();
    }

    const wasHeld = this.heldKeys.has(e.code);
    this.heldKeys.add(e.code);

    if (e.repeat || wasHeld) return;

    switch (e.code) {
      case 'Space':
        this.triggerAction('SWING_NORMAL');
        this.triggerAction('PITCH_ACTION');
        this.triggerAction('DIVE');
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.setActionHeld('SWING_POWER_START', true);
        this.triggerAction('SWING_POWER_START');
        this.triggerAction('PITCH_POWER_TOGGLE');
        break;
      case 'KeyB':
        this.setActionHeld('BUNT_HOLD', true);
        break;
      case 'Digit1':
        this.triggerAction('PITCH_SELECT_1');
        this.triggerAction('THROW_1');
        this.triggerAction('SELECT_RUNNER_1');
        break;
      case 'Digit2':
        this.triggerAction('PITCH_SELECT_2');
        this.triggerAction('THROW_2');
        this.triggerAction('SELECT_RUNNER_2');
        break;
      case 'Digit3':
        this.triggerAction('PITCH_SELECT_3');
        this.triggerAction('THROW_3');
        this.triggerAction('SELECT_RUNNER_3');
        break;
      case 'Digit4':
        this.triggerAction('PITCH_SELECT_4');
        this.triggerAction('THROW_HOME');
        break;
      case 'KeyL':
        this.triggerAction('THROW_1');
        break;
      case 'KeyJ':
        this.triggerAction('THROW_3');
        break;
      case 'KeyK':
        this.triggerAction('THROW_HOME');
        break;
      case 'KeyC':
        this.triggerAction('THROW_RELAY');
        break;
      case 'Tab':
        this.triggerAction('SWITCH_FIELDER');
        break;
      case 'KeyE':
        this.triggerAction('ADVANCE_ALL');
        this.triggerAction('STEAL');
        break;
      case 'KeyQ':
        this.triggerAction('RETREAT_ALL');
        break;
      default:
        break;
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);

    switch (e.code) {
      case 'ShiftLeft':
      case 'ShiftRight':
        this.setActionHeld('SWING_POWER_START', false);
        this.triggerAction('SWING_POWER_RELEASE');
        break;
      case 'KeyB':
        this.setActionHeld('BUNT_HOLD', false);
        break;
      default:
        break;
    }
  };

  private handleCanvasPointerDown = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (this.canvasPointerId !== null) return;

    this.canvasPointerId = e.pointerId;
    this.canvasDragOrigin.x = e.clientX;
    this.canvasDragOrigin.y = e.clientY;
    this.canvasDragAxis.dx = 0;
    this.canvasDragAxis.dy = 0;

    try {
      this.canvas?.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture errors on synthetic events
    }
  };

  private handleCanvasPointerMove = (e: PointerEvent): void => {
    if (e.pointerId !== this.canvasPointerId) return;

    const rawX = e.clientX - this.canvasDragOrigin.x;
    const rawY = e.clientY - this.canvasDragOrigin.y;
    const dist = Math.hypot(rawX, rawY);

    if (dist < CANVAS_DRAG_DEADZONE_PX) {
      this.canvasDragAxis.dx = 0;
      this.canvasDragAxis.dy = 0;
      return;
    }

    const clamped = Math.min(dist, CANVAS_DRAG_RADIUS_PX) / CANVAS_DRAG_RADIUS_PX;
    this.canvasDragAxis.dx = (rawX / dist) * clamped;
    this.canvasDragAxis.dy = (rawY / dist) * clamped;
  };

  private handleCanvasPointerUp = (e: PointerEvent): void => {
    if (e.pointerId !== this.canvasPointerId) return;

    this.canvasPointerId = null;
    this.canvasDragAxis.dx = 0;
    this.canvasDragAxis.dy = 0;

    try {
      this.canvas?.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if already released
    }
  };
}
