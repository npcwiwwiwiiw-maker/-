export const CHARGE_TAP_THRESHOLD_SEC = 0.14;
export const CHARGE_FULL_DURATION_SEC = 1.0;

export function computeChargeRatio(holdSec: number): number {
  if (!Number.isFinite(holdSec) || holdSec < CHARGE_TAP_THRESHOLD_SEC) return 0;
  return Math.max(0, Math.min(1, (holdSec - CHARGE_TAP_THRESHOLD_SEC) / CHARGE_FULL_DURATION_SEC));
}

export type TouchButtonKey =
  | 'crouch'
  | 'jump'
  | 'dash'
  | 'fire'
  | 'quickShot'
  | 'holdBreath'
  | 'reload'
  | 'aimingActive';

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

export interface ReleasedShotEvent {
  source: 'canvas' | 'touch_fire';
  anchorClientX: number;
  anchorClientY: number;
  chargeRatio: number;
  charged: boolean;
}

/**
 * Zero Key-Ghosting / Lock-Free Multi-Key & Multi-Touch Input Manager.
 * Tracks independent pointerId sets per HUD button so multiple touch buttons + stick + screen charge
 * operate concurrently without conflicts, and drives Smart Tap-vs-Hold charging on canvas & touch fire.
 */
export class InputManager {
  private heldKeys = new Set<string>();
  private justPressed = new Set<string>();
  private mouseHeld = new Set<number>();
  private mouseJustPressed = new Set<number>();
  private buffers = new Map<string, number>();

  private touchPointers = new Map<TouchButtonKey, Set<number>>();
  private rmbPointerIds = new Set<number>();

  private arenaCharge = {
    active: false,
    pointerId: null as number | null,
    pointerType: 'mouse' as string,
    anchorClientX: 0,
    anchorClientY: 0,
    holdSec: 0,
  };
  private touchFireHoldSec = 0;
  private queuedShots: ReleasedShotEvent[] = [];

  public pointerScreenX = 0;
  public pointerScreenY = 0;
  public hasPointerMoved = false;
  public modalOpen = false;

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
  private boundCanvasPointerDown: (e: PointerEvent) => void;
  private boundCanvasLostCapture: (e: PointerEvent) => void;
  private boundWindowPointerMove: (e: PointerEvent) => void;
  private boundWindowPointerUp: (e: PointerEvent) => void;
  private boundContextMenu: (e: MouseEvent) => void;
  private boundClearAll: () => void;

  private releaseArenaPointer(pointerId: number): void {
    if (!this.arenaCharge.active || this.arenaCharge.pointerId !== pointerId) return;
    const holdSec = this.arenaCharge.holdSec;
    const chargeRatio = computeChargeRatio(holdSec);
    this.queuedShots.push({
      source: 'canvas',
      anchorClientX: this.arenaCharge.anchorClientX,
      anchorClientY: this.arenaCharge.anchorClientY,
      chargeRatio,
      charged: holdSec >= CHARGE_TAP_THRESHOLD_SEC,
    });
    this.arenaCharge = {
      active: false,
      pointerId: null,
      pointerType: 'mouse',
      anchorClientX: 0,
      anchorClientY: 0,
      holdSec: 0,
    };
    this.mouseHeld.delete(0);
    try {
      this.targetEl?.releasePointerCapture?.(pointerId);
    } catch {
      // Ignore release errors
    }
  }

  constructor(private targetEl: HTMLElement | null = null) {
    this.boundKeyDown = (e) => {
      if (this.modalOpen) return;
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

    this.boundCanvasPointerDown = (e) => {
      if (this.modalOpen) return;
      if (e.target instanceof HTMLElement && e.target.closest('[data-hud-interactive="true"]')) {
        return;
      }
      // Right mouse button scopes/aims without firing or charging
      if (e.pointerType === 'mouse' && e.button === 2) {
        this.rmbPointerIds.add(e.pointerId);
        this.mouseHeld.add(2);
        this.mouseJustPressed.add(2);
        return;
      }
      // Ignore secondary mouse buttons (middle, back/forward)
      if (e.pointerType === 'mouse' && e.button !== 0) {
        return;
      }
      e.preventDefault();
      try {
        this.targetEl?.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore if element cannot capture synthetic pointer
      }
      if (!this.arenaCharge.active) {
        this.arenaCharge = {
          active: true,
          pointerId: e.pointerId,
          pointerType: e.pointerType || 'mouse',
          anchorClientX: e.clientX,
          anchorClientY: e.clientY,
          holdSec: 0,
        };
      }
      this.mouseHeld.add(0);
      this.mouseJustPressed.add(0);
      this.pointerScreenX = e.clientX;
      this.pointerScreenY = e.clientY;
      this.hasPointerMoved = true;
    };

    this.boundCanvasLostCapture = (e) => {
      this.releaseArenaPointer(e.pointerId);
    };

    this.boundWindowPointerMove = (e) => {
      if (
        e.pointerType === 'mouse' &&
        e.buttons === 0 &&
        this.arenaCharge.active &&
        this.arenaCharge.pointerType === 'mouse' &&
        this.arenaCharge.pointerId === e.pointerId
      ) {
        this.releaseArenaPointer(e.pointerId);
      }
      // Update reticle cursor for hover mouse movement or keep locked at initial press coordinate while charging
      if (e.pointerType === 'mouse') {
        this.pointerScreenX = e.clientX;
        this.pointerScreenY = e.clientY;
        this.hasPointerMoved = true;
      } else if (this.arenaCharge.active && this.arenaCharge.pointerId === e.pointerId) {
        this.pointerScreenX = this.arenaCharge.anchorClientX;
        this.pointerScreenY = this.arenaCharge.anchorClientY;
      }
    };

    this.boundWindowPointerUp = (e) => {
      if (this.rmbPointerIds.has(e.pointerId)) {
        this.rmbPointerIds.delete(e.pointerId);
        if (this.rmbPointerIds.size === 0) {
          this.mouseHeld.delete(2);
        }
      }
      this.releaseArenaPointer(e.pointerId);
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
    this.targetEl?.addEventListener('pointerdown', this.boundCanvasPointerDown, { passive: false });
    this.targetEl?.addEventListener('pointerup', this.boundWindowPointerUp);
    this.targetEl?.addEventListener('pointercancel', this.boundWindowPointerUp);
    this.targetEl?.addEventListener('lostpointercapture', this.boundCanvasLostCapture);
    window.addEventListener('pointermove', this.boundWindowPointerMove);
    window.addEventListener('pointerup', this.boundWindowPointerUp);
    window.addEventListener('pointercancel', this.boundWindowPointerUp);
    window.addEventListener('contextmenu', this.boundContextMenu);
    window.addEventListener('blur', this.boundClearAll);
    document.addEventListener('visibilitychange', this.boundClearAll);
  }

  public detach(): void {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    this.targetEl?.removeEventListener('pointerdown', this.boundCanvasPointerDown);
    this.targetEl?.removeEventListener('pointerup', this.boundWindowPointerUp);
    this.targetEl?.removeEventListener('pointercancel', this.boundWindowPointerUp);
    this.targetEl?.removeEventListener('lostpointercapture', this.boundCanvasLostCapture);
    window.removeEventListener('pointermove', this.boundWindowPointerMove);
    window.removeEventListener('pointerup', this.boundWindowPointerUp);
    window.removeEventListener('pointercancel', this.boundWindowPointerUp);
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
    this.touchPointers.clear();
    this.rmbPointerIds.clear();
    this.arenaCharge = {
      active: false,
      pointerId: null,
      pointerType: 'mouse',
      anchorClientX: 0,
      anchorClientY: 0,
      holdSec: 0,
    };
    this.touchFireHoldSec = 0;
    this.queuedShots = [];
    this.touch.moveX = 0;
    this.touch.crouch = false;
    this.touch.jump = false;
    this.touch.dash = false;
    this.touch.fire = false;
    this.touch.quickShot = false;
    this.touch.holdBreath = false;
    this.touch.reload = false;
    this.touch.aimingActive = false;
  }

  /**
   * PointerId-isolated touch button setter so simultaneous multi-finger presses on separate
   * controls never cancel or overwrite one another.
   */
  public setTouchButton(key: TouchButtonKey, pointerId: number, down: boolean): void {
    let set = this.touchPointers.get(key);
    if (!set) {
      set = new Set<number>();
      this.touchPointers.set(key, set);
    }
    if (down) {
      set.add(pointerId);
    } else {
      set.delete(pointerId);
    }
    this.touch[key] = set.size > 0;
  }

  public tickBuffers(dt: number): void {
    for (const [k, v] of this.buffers.entries()) {
      const next = v - dt;
      if (next <= 0) this.buffers.delete(k);
      else this.buffers.set(k, next);
    }

    if (this.arenaCharge.active) {
      this.arenaCharge.holdSec += dt;
    }

    if (this.touch.fire) {
      this.touchFireHoldSec += dt;
    } else if (this.prevTouch.fire) {
      const holdSec = this.touchFireHoldSec;
      this.queuedShots.push({
        source: 'touch_fire',
        anchorClientX: this.pointerScreenX,
        anchorClientY: this.pointerScreenY,
        chargeRatio: computeChargeRatio(holdSec),
        charged: holdSec >= CHARGE_TAP_THRESHOLD_SEC,
      });
      this.touchFireHoldSec = 0;
    }

    if (this.touch.jump && !this.prevTouch.jump) this.buffers.set('jump', 0.12);
    if (this.touch.dash && !this.prevTouch.dash) this.buffers.set('dash', 0.12);
    if (this.touch.quickShot && !this.prevTouch.quickShot) this.buffers.set('quickShot', 0.12);
    if (this.touch.reload && !this.prevTouch.reload) this.buffers.set('reload', 0.12);

    this.prevTouch.jump = this.touch.jump;
    this.prevTouch.dash = this.touch.dash;
    this.prevTouch.fire = this.touch.fire;
    this.prevTouch.quickShot = this.touch.quickShot;
    this.prevTouch.reload = this.touch.reload;
  }

  public getChargeState(): {
    holding: boolean;
    charging: boolean;
    chargeRatio: number;
    lockedAimCoords: { clientX: number; clientY: number } | null;
  } {
    if (this.arenaCharge.active) {
      const holdSec = this.arenaCharge.holdSec;
      return {
        holding: true,
        charging: holdSec >= CHARGE_TAP_THRESHOLD_SEC,
        chargeRatio: computeChargeRatio(holdSec),
        lockedAimCoords: {
          clientX: this.arenaCharge.anchorClientX,
          clientY: this.arenaCharge.anchorClientY,
        },
      };
    }
    if (this.touch.fire) {
      const holdSec = this.touchFireHoldSec;
      return {
        holding: true,
        charging: holdSec >= CHARGE_TAP_THRESHOLD_SEC,
        chargeRatio: computeChargeRatio(holdSec),
        lockedAimCoords: null,
      };
    }
    return {
      holding: false,
      charging: false,
      chargeRatio: 0,
      lockedAimCoords: null,
    };
  }

  public consumeReleasedShots(): ReleasedShotEvent[] {
    if (this.queuedShots.length === 0) return [];
    const out = this.queuedShots;
    this.queuedShots = [];
    return out;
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
