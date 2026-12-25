export interface TouchState {
  moveX: number; // -1..1
  aimX: number; // screen or delta aim
  aimY: number;
  aimingActive: boolean;
  crouch: boolean;
  jump: boolean;
  dash: boolean;
  fire: boolean;
  quickShot: boolean;
  holdBreath: boolean;
  reload: boolean;
}

/**
 * Zero Key-Ghosting / Lock-Free Multi-Key & Multi-Touch Input Manager.
 * Tracks every held keyboard code in a Set, edge-triggered justPressed events,
 * 120ms input buffers for responsive platforming/shooting, and automatic clear on blur.
 */
export class InputManager {
  private heldKeys = new Set<string>();
  private justPressed = new Set<string>();
  private mouseHeld = new Set<number>();
  private mouseJustPressed = new Set<number>();
  private buffers = new Map<string, number>();

  public pointerScreenX = 0;
  public pointerScreenY = 0;
  public hasPointerMoved = false;

  public touch: TouchState = {
    moveX: 0,
    aimX: 0,
    aimY: 0,
    aimingActive: false,
    crouch: false,
    jump: false,
    dash: false,
    fire: false,
    quickShot: false,
    holdBreath: false,
    reload: false,
  };

  private prevTouch = {
    jump: false,
    dash: false,
    fire: false,
    quickShot: false,
    reload: false,
  };

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundMouseDown: (e: MouseEvent) => void;
  private boundMouseUp: (e: MouseEvent) => void;
  private boundMouseMove: (e: MouseEvent) => void;
  private boundContextMenu: (e: MouseEvent) => void;
  private boundClearAll: () => void;

  constructor(private targetEl: HTMLElement | null = null) {
    this.boundKeyDown = (e) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (!this.heldKeys.has(e.code)) {
        this.justPressed.add(e.code);
        this.registerKeyBuffer(e.code);
      }
      this.heldKeys.add(e.code);
    };

    this.boundKeyUp = (e) => {
      this.heldKeys.delete(e.code);
    };

    this.boundMouseDown = (e) => {
      if (e.target instanceof HTMLElement && e.target.closest('[data-hud-interactive="true"]')) {
        return;
      }
      if (!this.mouseHeld.has(e.button)) {
        this.mouseJustPressed.add(e.button);
        if (e.button === 0) {
          this.buffers.set('fire', 0.12);
        }
      }
      this.mouseHeld.add(e.button);
      this.pointerScreenX = e.clientX;
      this.pointerScreenY = e.clientY;
      this.hasPointerMoved = true;
    };

    this.boundMouseUp = (e) => {
      this.mouseHeld.delete(e.button);
    };

    this.boundMouseMove = (e) => {
      this.pointerScreenX = e.clientX;
      this.pointerScreenY = e.clientY;
      this.hasPointerMoved = true;
    };

    this.boundContextMenu = (e) => {
      if (this.targetEl && this.targetEl.contains(e.target as Node)) {
        e.preventDefault();
      }
    };

    this.boundClearAll = () => {
      this.clearAll();
    };
  }

  private registerKeyBuffer(code: string): void {
    if (code === 'Space' || code === 'KeyW' || code === 'ArrowUp') {
      this.buffers.set('jump', 0.12);
    }
    if (code === 'ShiftLeft' || code === 'ShiftRight') {
      this.buffers.set('dash', 0.12);
    }
    if (code === 'KeyF') {
      this.buffers.set('quickShot', 0.12);
    }
    if (code === 'KeyR') {
      this.buffers.set('reload', 0.12);
    }
  }

  public attach(): void {
    window.addEventListener('keydown', this.boundKeyDown, { passive: false });
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('mousedown', this.boundMouseDown);
    window.addEventListener('mouseup', this.boundMouseUp);
    window.addEventListener('mousemove', this.boundMouseMove);
    window.addEventListener('contextmenu', this.boundContextMenu);
    window.addEventListener('blur', this.boundClearAll);
    document.addEventListener('visibilitychange', this.boundClearAll);
  }

  public detach(): void {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('mousedown', this.boundMouseDown);
    window.removeEventListener('mouseup', this.boundMouseUp);
    window.removeEventListener('mousemove', this.boundMouseMove);
    window.removeEventListener('contextmenu', this.boundContextMenu);
    window.removeEventListener('blur', this.boundClearAll);
    document.removeEventListener('visibilitychange', this.boundClearAll);
  }

  public clearAll(): void {
    this.heldKeys.clear();
    this.justPressed.clear();
    this.mouseHeld.clear();
    this.mouseJustPressed.clear();
    this.buffers.clear();
    this.touch.moveX = 0;
    this.touch.crouch = false;
    this.touch.jump = false;
    this.touch.dash = false;
    this.touch.fire = false;
    this.touch.quickShot = false;
    this.touch.holdBreath = false;
    this.touch.reload = false;
  }

  public tickBuffers(dt: number): void {
    for (const [k, v] of this.buffers.entries()) {
      const next = v - dt;
      if (next <= 0) this.buffers.delete(k);
      else this.buffers.set(k, next);
    }
    if (this.touch.jump && !this.prevTouch.jump) this.buffers.set('jump', 0.12);
    if (this.touch.dash && !this.prevTouch.dash) this.buffers.set('dash', 0.12);
    if (this.touch.fire && !this.prevTouch.fire) this.buffers.set('fire', 0.12);
    if (this.touch.quickShot && !this.prevTouch.quickShot) this.buffers.set('quickShot', 0.12);
    if (this.touch.reload && !this.prevTouch.reload) this.buffers.set('reload', 0.12);

    this.prevTouch.jump = this.touch.jump;
    this.prevTouch.dash = this.touch.dash;
    this.prevTouch.fire = this.touch.fire;
    this.prevTouch.quickShot = this.touch.quickShot;
    this.prevTouch.reload = this.touch.reload;
  }

  public consumeBuffer(name: 'jump' | 'dash' | 'fire' | 'quickShot' | 'reload'): boolean {
    if (this.buffers.has(name)) {
      this.buffers.delete(name);
      return true;
    }
    return false;
  }

  public isHeld(code: string): boolean {
    return this.heldKeys.has(code);
  }

  public wasJustPressed(code: string): boolean {
    return this.justPressed.has(code);
  }

  public getMoveX(): number {
    let dir = 0;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) dir -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) dir += 1;
    if (Math.abs(this.touch.moveX) > 0.08) return this.touch.moveX;
    return dir;
  }

  public isJumpHeld(): boolean {
    return (
      this.heldKeys.has('Space') ||
      this.heldKeys.has('KeyW') ||
      this.heldKeys.has('ArrowUp') ||
      this.touch.jump
    );
  }

  public isCrouchHeld(): boolean {
    return (
      this.heldKeys.has('KeyS') ||
      this.heldKeys.has('ArrowDown') ||
      this.heldKeys.has('KeyC') ||
      this.heldKeys.has('ControlLeft') ||
      this.heldKeys.has('ControlRight') ||
      this.touch.crouch
    );
  }

  public isAimHeld(): boolean {
    return this.mouseHeld.has(2) || this.touch.aimingActive;
  }

  public isBreathHeld(): boolean {
    return this.heldKeys.has('KeyQ') || this.heldKeys.has('KeyE') || this.touch.holdBreath;
  }

  public endFrame(): void {
    this.justPressed.clear();
    this.mouseJustPressed.clear();
  }
}
