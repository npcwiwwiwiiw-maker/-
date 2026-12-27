import { audioEngine } from '../audio/sound';
import { WEAPON_BY_ID } from '../data/catalog';
import type {
  ArenaCover,
  GunSkinId,
  HUDMatchSnapshot,
  MatchStatsSide,
  TeamSpec,
  WeaponSpec,
} from '../data/types';
import {
  drawEquippedBulletEffects,
  getEconomyState,
  getSkinConfig,
  gunVfxEngine,
  migrateGunSkinId,
  onHeadshot,
  spawnSkinVFX,
  subscribeEconomy,
} from '../guns';
import { emptyStatsSide } from '../systems/league';
import {
  drawArenaCovers,
  drawArenaStageFloor,
  drawGrandArenaBackground,
} from '../systems/arenaRenderer';
import {
  type CombatAnimState,
  drawCombatFighter,
} from '../systems/characterRenderer';
import {
  advanceBulletStep,
  applyDamageToTarget,
  calculateDamage,
  getActorHitboxes,
  resolveCoverHit,
  segmentIntersectsAABB,
  sweptRayHitActor,
} from '../systems/physics';
import {
  ARENA_WIDTH,
  GROUND_Y,
  TACTICAL_COVER_SPOTS,
  createArenaCovers,
} from './arenaMap';
import { InputManager } from './input';

interface Bullet {
  active: boolean;
  shotId: string;
  skinId: GunSkinId;
  owner: 'player' | 'enemy';
  weapon: WeaponSpec;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  life: number;
  damageFactor: number;
  hitEnemyAlready: boolean;
  whizzed: boolean;
  trail: Array<{ x: number; y: number }>;
  color: string;
  overcharge: boolean;
  chargeRatio: number;
}

interface Casing {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  bounces: number;
  life: number;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
}

interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

interface Fighter {
  side: 'player' | 'enemy';
  team: TeamSpec;
  weapon: WeaponSpec;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  onGround: boolean;
  coyoteTimer: number;
  dropThroughTimer: number;
  crouching: boolean;
  sliding: boolean;
  slideTimer: number;
  dashTimer: number;
  dashCooldown: number;
  dashDir: 1 | -1;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  ammo: number;
  reloading: boolean;
  reloadTimer: number;
  boltTimer: number;
  fireCooldown: number;
  recoilKick: number;
  oneHandShotTimer: number;
  aimAngle: number;
  aiming: boolean;
  holdingBreath: boolean;
  breath: number;
  charging: boolean;
  chargeRatio: number;
  chargeLocked: boolean;
  lockedAimAngle: number;
  lockedFacing: 1 | -1;
  playedMaxChargeChime: boolean;
  hitFlash: number;
  hitStagger: number;
  walkPhase: number;
  footstepAccum: number;
  squashX: number;
  squashY: number;
  clothSway: number;
  muzzleX: number;
  muzzleY: number;
  ejectionX: number;
  ejectionY: number;
  muzzleFlash: number;
  roundsWon: number;
  stats: MatchStatsSide;
  alive: boolean;
  celebrating: boolean;
  // AI specific state
  aiTargetX: number;
  aiTargetY: number;
  aiStateTimer: number;
  aiTelegraphTimer: number;
  aiIntent: 'seek_cover' | 'peek_aim' | 'flank_dash' | 'retreat';
  aiSawPlayerReload: boolean;
  aiHeardShotTimer: number;
}

export interface MatchEngineCallbacks {
  onHudUpdate: (snap: HUDMatchSnapshot) => void;
  onMatchFinish: (result: {
    winner: 'player' | 'enemy';
    playerRounds: number;
    enemyRounds: number;
    playerStats: MatchStatsSide;
    enemyStats: MatchStatsSide;
  }) => void;
}

const GRAVITY = 1520;
const ROUND_TIME_LIMIT = 75;
const PARTICLE_POOL_SIZE = 220;
const CASING_POOL_SIZE = 40;
const BULLET_POOL_SIZE = 24;
let matchEngineInstanceSeq = 1;

export class SniperArenaEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: MatchEngineCallbacks;
  public input: InputManager;

  private playerTeam: TeamSpec;
  private enemyTeam: TeamSpec;
  private bestOf: 3 | 5;
  private roundsToWin: number;
  private armorMode: boolean;

  private rafId: number | null = null;
  private lastTs = 0;
  private elapsed = 0;
  private hudThrottle = 0;

  private viewW = 1280;
  private viewH = 720;
  private camX = ARENA_WIDTH / 2;
  private camY = GROUND_Y - 220;
  private camZoom = 0.85;
  private shakeTrauma = 0;
  private flashIntensity = 0;

  private phase: 'intro' | 'live' | 'round_end' | 'match_end' | 'paused' = 'intro';
  private phaseBeforePause: 'intro' | 'live' | 'round_end' = 'live';
  private roundNumber = 1;
  private roundTimer = ROUND_TIME_LIMIT;
  private suddenDeath = false;
  private phaseTimer = 0;
  private hitstopTimer = 0;
  private slowMoTimer = 0;
  private matchWinner: 'player' | 'enemy' | null = null;

  private covers: ArenaCover[] = [];
  private player!: Fighter;
  private enemy!: Fighter;

  private bullets: Bullet[] = [];
  private casings: Casing[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private bannerId = 1;
  private feedId = 1;
  private lastBanner: HUDMatchSnapshot['lastBanner'] = null;
  private bannerTimer = 0;
  private hitMarker: HUDMatchSnapshot['hitMarker'] = { type: 'none', timer: 0 };
  private damageFeed: HUDMatchSnapshot['damageFeed'] = [];

  private currentSkinId: GunSkinId = getEconomyState().equippedSkinId;
  private economyUnsub: (() => void) | null = null;
  private matchShotPrefix = `m${Date.now().toString(36)}-${matchEngineInstanceSeq++}`;
  private nextShotId = 1;
  private pausedForModal = false;

  private resizeObserver: ResizeObserver | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    playerTeam: TeamSpec,
    enemyTeam: TeamSpec,
    bestOf: 3 | 5,
    armorMode: boolean,
    callbacks: MatchEngineCallbacks
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D context');
    this.ctx = ctx;
    this.playerTeam = playerTeam;
    this.enemyTeam = enemyTeam;
    this.bestOf = bestOf;
    this.roundsToWin = Math.ceil(bestOf / 2);
    this.armorMode = armorMode;
    this.callbacks = callbacks;
    this.input = new InputManager(canvas);

    this.currentSkinId = getEconomyState().equippedSkinId;
    this.economyUnsub = subscribeEconomy((econ) => {
      this.currentSkinId = econ.equippedSkinId;
      this.emitHud();
    });

    // Pre-allocate zero-GC object pools
    for (let i = 0; i < BULLET_POOL_SIZE; i++) {
      this.bullets.push({
        active: false,
        shotId: '',
        skinId: 'plasma',
        owner: 'player',
        weapon: WEAPON_BY_ID.bolt_heavy,
        x: 0,
        y: 0,
        prevX: 0,
        prevY: 0,
        vx: 0,
        vy: 0,
        life: 0,
        damageFactor: 1,
        hitEnemyAlready: false,
        whizzed: false,
        trail: [],
        color: '#00f0ff',
        overcharge: false,
        chargeRatio: 0,
      });
    }
    for (let i = 0; i < CASING_POOL_SIZE; i++) {
      this.casings.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, rot: 0, vRot: 0, bounces: 0, life: 0 });
    }
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, size: 3, color: '#fff', alpha: 1, life: 0, maxLife: 1, gravity: 400 });
    }
    for (let i = 0; i < 18; i++) {
      this.floatingTexts.push({ active: false, x: 0, y: 0, vy: -45, text: '', color: '#fff', scale: 1, life: 0, maxLife: 1 });
    }

    this.initFighters();
    this.setupRound(true);
  }

  private initFighters(): void {
    const pWep = WEAPON_BY_ID[this.playerTeam.character.weaponId] || WEAPON_BY_ID.bolt_heavy;
    const eWep = WEAPON_BY_ID[this.enemyTeam.character.weaponId] || WEAPON_BY_ID.bolt_heavy;
    const maxArmor = this.armorMode ? 50 : 0;

    this.player = this.makeFighter('player', this.playerTeam, pWep, 820, 1, maxArmor);
    this.enemy = this.makeFighter('enemy', this.enemyTeam, eWep, ARENA_WIDTH - 820, -1, maxArmor);
  }

  private makeFighter(
    side: 'player' | 'enemy',
    team: TeamSpec,
    weapon: WeaponSpec,
    x: number,
    facing: 1 | -1,
    maxArmor: number
  ): Fighter {
    return {
      side,
      team,
      weapon,
      x,
      y: GROUND_Y,
      vx: 0,
      vy: 0,
      facing,
      onGround: true,
      coyoteTimer: 0.1,
      dropThroughTimer: 0,
      crouching: false,
      sliding: false,
      slideTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashDir: facing,
      hp: 100,
      maxHp: 100,
      armor: maxArmor,
      maxArmor,
      ammo: weapon.magSize,
      reloading: false,
      reloadTimer: 0,
      boltTimer: 0,
      fireCooldown: 0,
      recoilKick: 0,
      oneHandShotTimer: 0,
      aimAngle: facing === 1 ? 0 : Math.PI,
      aiming: false,
      holdingBreath: false,
      breath: 100,
      charging: false,
      chargeRatio: 0,
      chargeLocked: false,
      lockedAimAngle: facing === 1 ? 0 : Math.PI,
      lockedFacing: facing,
      playedMaxChargeChime: false,
      hitFlash: 0,
      hitStagger: 0,
      walkPhase: 0,
      footstepAccum: 0,
      squashX: 1,
      squashY: 1,
      clothSway: 0,
      muzzleX: x + facing * 60,
      muzzleY: GROUND_Y - 105,
      ejectionX: x,
      ejectionY: GROUND_Y - 105,
      muzzleFlash: 0,
      roundsWon: 0,
      stats: emptyStatsSide(),
      alive: true,
      celebrating: false,
      aiTargetX: x,
      aiTargetY: GROUND_Y,
      aiStateTimer: 0.8,
      aiTelegraphTimer: 0,
      aiIntent: 'seek_cover',
      aiSawPlayerReload: false,
      aiHeardShotTimer: 0,
    };
  }

  private setupRound(isFirst = false): void {
    this.covers = createArenaCovers();
    this.bullets.forEach((b) => (b.active = false));
    this.casings.forEach((c) => (c.active = false));
    gunVfxEngine.clear();
    this.roundTimer = ROUND_TIME_LIMIT;
    this.suddenDeath = false;
    this.slowMoTimer = 0;
    this.hitstopTimer = 0;

    // Slight side alternation each round
    const pLeft = this.roundNumber % 2 === 1;
    const resetFighter = (f: Fighter, spawnX: number, facing: 1 | -1) => {
      f.x = spawnX;
      f.y = GROUND_Y;
      f.vx = 0;
      f.vy = 0;
      f.facing = facing;
      f.aimAngle = facing === 1 ? 0 : Math.PI;
      f.onGround = true;
      f.dropThroughTimer = 0;
      f.crouching = false;
      f.sliding = false;
      f.dashTimer = 0;
      f.dashCooldown = 0;
      f.hp = f.maxHp;
      f.armor = f.maxArmor;
      f.ammo = f.weapon.magSize;
      f.reloading = false;
      f.reloadTimer = 0;
      f.boltTimer = 0;
      f.fireCooldown = 0;
      f.recoilKick = 0;
      f.oneHandShotTimer = 0;
      f.breath = 100;
      f.charging = false;
      f.chargeRatio = 0;
      f.chargeLocked = false;
      f.lockedAimAngle = facing === 1 ? 0 : Math.PI;
      f.lockedFacing = facing;
      f.playedMaxChargeChime = false;
      f.hitFlash = 0;
      f.hitStagger = 0;
      f.alive = true;
      f.celebrating = false;
      f.aiTelegraphTimer = 0;
      f.aiStateTimer = 0.6;
      f.aiIntent = 'seek_cover';
      f.aiTargetX = spawnX + facing * 340;
      f.aiTargetY = GROUND_Y;
    };

    resetFighter(this.player, pLeft ? 1050 : ARENA_WIDTH - 1050, pLeft ? 1 : -1);
    resetFighter(this.enemy, pLeft ? ARENA_WIDTH - 1050 : 1050, pLeft ? -1 : 1);

    this.camX = (this.player.x + this.enemy.x) * 0.5;
    this.camY = GROUND_Y - 210;
    this.phase = 'intro';
    this.phaseTimer = isFirst ? 1.5 : 1.1;
    this.pushBanner(
      `รอบที่ ${this.roundNumber}`,
      `${this.playerTeam.shortTag} ปะทะ ${this.enemyTeam.shortTag}`,
      'cyan',
      1.4
    );
    this.emitHud();
  }

  public start(): void {
    this.input.attach();
    this.resize();
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      if (this.canvas.parentElement) this.resizeObserver.observe(this.canvas.parentElement);
    }
    this.lastTs = performance.now();
    this.loop(this.lastTs);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.economyUnsub) {
      this.economyUnsub();
      this.economyUnsub = null;
    }
    this.input.detach();
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
  }

  private resetPlayerChargeState(): void {
    this.player.charging = false;
    this.player.chargeRatio = 0;
    this.player.chargeLocked = false;
    this.player.playedMaxChargeChime = false;
  }

  public setModalPaused(open: boolean): void {
    this.input.modalOpen = open;
    this.input.clearAll();
    if (open) {
      this.resetPlayerChargeState();
      if (!this.pausedForModal && this.phase !== 'paused' && this.phase !== 'match_end') {
        this.phaseBeforePause = this.phase;
        this.phase = 'paused';
        this.pausedForModal = true;
        this.emitHud();
      }
    } else if (this.pausedForModal) {
      this.pausedForModal = false;
      if (this.phase === 'paused') {
        this.phase = this.phaseBeforePause;
        document.body.dataset.state = 'playing';
        this.emitHud();
      }
    }
  }

  public togglePause(): void {
    if (this.phase === 'match_end' || this.pausedForModal) return;
    if (this.phase === 'paused') {
      this.phase = this.phaseBeforePause;
      document.body.dataset.state = 'playing';
      this.input.clearAll();
    } else {
      this.phaseBeforePause = this.phase;
      this.phase = 'paused';
      document.body.dataset.state = 'paused';
      this.input.clearAll();
      this.resetPlayerChargeState();
    }
    this.emitHud();
  }

  public restartMatch(): void {
    this.roundNumber = 1;
    this.matchWinner = null;
    this.damageFeed = [];
    this.initFighters();
    this.setupRound(true);
    document.body.dataset.state = 'playing';
    this.input.clearAll();
  }

  private resize(): void {
    const parent = this.canvas.parentElement;
    const rawW = parent ? parent.clientWidth : window.innerWidth;
    const rawH = parent ? parent.clientHeight : window.innerHeight;
    this.viewW = Math.max(320, rawW);
    this.viewH = Math.max(240, rawH);
    const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
    this.canvas.width = Math.round(this.viewW * dpr);
    this.canvas.height = Math.round(this.viewH * dpr);
    this.canvas.style.width = `${this.viewW}px`;
    this.canvas.style.height = `${this.viewH}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private pushBanner(
    text: string,
    subtext: string,
    accent: 'cyan' | 'gold' | 'red' | 'platinum',
    duration = 1.6
  ): void {
    this.lastBanner = { text, subtext, accent, id: this.bannerId++ };
    this.bannerTimer = duration;
  }

  private pushFeed(text: string, color: string): void {
    this.damageFeed.unshift({ id: this.feedId++, text, color, ttl: 3.0 });
    if (this.damageFeed.length > 4) this.damageFeed.length = 4;
  }

  private spawnParticles(
    x: number,
    y: number,
    count: number,
    color: string,
    speed = 240,
    gravity = 560,
    spreadAngle = Math.PI * 2,
    baseAngle = 0
  ): void {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (!p.active) {
        const ang = baseAngle + (Math.random() - 0.5) * spreadAngle;
        const spd = speed * (0.4 + Math.random() * 0.85);
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = Math.cos(ang) * spd;
        p.vy = Math.sin(ang) * spd;
        p.size = 2 + Math.random() * 3.8;
        p.color = color;
        p.alpha = 1;
        p.life = 0.35 + Math.random() * 0.45;
        p.maxLife = p.life;
        p.gravity = gravity;
        spawned++;
      }
    }
  }

  private spawnCasing(x: number, y: number, facing: 1 | -1): void {
    for (const c of this.casings) {
      if (!c.active) {
        c.active = true;
        c.x = x;
        c.y = y;
        c.vx = -facing * (95 + Math.random() * 80);
        c.vy = -(220 + Math.random() * 90);
        c.rot = Math.random() * Math.PI * 2;
        c.vRot = -facing * (12 + Math.random() * 10);
        c.bounces = 0;
        c.life = 3.2;
        break;
      }
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, scale = 1): void {
    for (const ft of this.floatingTexts) {
      if (!ft.active) {
        ft.active = true;
        ft.x = x;
        ft.y = y;
        ft.vy = -65;
        ft.text = text;
        ft.color = color;
        ft.scale = scale;
        ft.life = 0.9;
        ft.maxLife = 0.9;
        break;
      }
    }
  }

  private screenToWorld(sx: number, sy: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const localX = sx - rect.left;
    const localY = sy - rect.top;
    return {
      x: this.camX + (localX - this.viewW / 2) / this.camZoom,
      y: this.camY + (localY - this.viewH / 2) / this.camZoom,
    };
  }

  private loop = (ts: number): void => {
    const rawDt = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.handleGlobalKeys();
    this.input.tickBuffers(dt);

    if (this.phase !== 'paused') {
      this.elapsed += dt;
      this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 1.9);
      this.flashIntensity = Math.max(0, this.flashIntensity - dt * 2.4);
      if (this.bannerTimer > 0) {
        this.bannerTimer -= dt;
        if (this.bannerTimer <= 0) this.lastBanner = null;
      }
      if (this.hitMarker.timer > 0) {
        this.hitMarker.timer = Math.max(0, this.hitMarker.timer - dt);
      }
      for (let i = this.damageFeed.length - 1; i >= 0; i--) {
        this.damageFeed[i].ttl -= dt;
        if (this.damageFeed[i].ttl <= 0) this.damageFeed.splice(i, 1);
      }

      if (this.hitstopTimer > 0) {
        // Real-dt hitstop keeps visuals, shakes, and flashes ticking while freezing simulation
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      } else {
        const timeScale = this.slowMoTimer > 0 ? 0.28 : 1.0;
        if (this.slowMoTimer > 0) this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
        this.updateSim(dt * timeScale);
      }
      this.updateParticles(dt);
      gunVfxEngine.update(dt);
      this.updateCamera(dt);
    }

    this.render();
    this.input.endFrame();

    this.hudThrottle -= dt;
    if (this.hudThrottle <= 0) {
      this.hudThrottle = 0.05; // 20Hz max HUD update rate
      this.emitHud();
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private handleGlobalKeys(): void {
    if (this.input.modalOpen) return;
    if (this.input.wasJustPressed('Escape') || this.input.wasJustPressed('KeyP')) {
      this.togglePause();
    }
    if (this.input.wasJustPressed('KeyM')) {
      const s = audioEngine.getSettings();
      audioEngine.applySettings({ ...s, muted: !s.muted });
      this.emitHud();
    }
  }

  private updateSim(dt: number): void {
    if (this.phase === 'intro') {
      this.phaseTimer -= dt;
      this.updateFighterTimers(this.player, dt);
      this.updateFighterTimers(this.enemy, dt);
      if (this.phaseTimer <= 0) {
        this.phase = 'live';
        this.pushBanner('เริ่มแข่งขัน!', 'นัดแรกตัดสินชัย', 'gold', 0.9);
      }
      return;
    }

    if (this.phase === 'round_end') {
      this.phaseTimer -= dt;
      this.updateFighterPhysicsOnly(this.player, dt);
      this.updateFighterPhysicsOnly(this.enemy, dt);
      this.updateBullets(dt);
      if (this.phaseTimer <= 0) {
        if (
          this.player.roundsWon >= this.roundsToWin ||
          this.enemy.roundsWon >= this.roundsToWin
        ) {
          this.phase = 'match_end';
          this.matchWinner = this.player.roundsWon >= this.roundsToWin ? 'player' : 'enemy';
          if (this.matchWinner === 'player') {
            this.player.celebrating = true;
            audioEngine.playChampionFanfare();
          }
          document.body.dataset.state = 'gameover';
          this.emitHud();
          this.callbacks.onMatchFinish({
            winner: this.matchWinner,
            playerRounds: this.player.roundsWon,
            enemyRounds: this.enemy.roundsWon,
            playerStats: { ...this.player.stats },
            enemyStats: { ...this.enemy.stats },
          });
        } else {
          this.roundNumber++;
          this.setupRound(false);
        }
      }
      return;
    }

    if (this.phase === 'match_end') {
      if (this.player.celebrating) this.spawnParticles(this.player.x, this.player.y - 160, 1, Math.random() > 0.5 ? '#D4AF37' : '#00E5FF', 180, 140);
      return;
    }

    // LIVE ROUND TIMER & SUDDEN DEATH
    this.roundTimer = Math.max(0, this.roundTimer - dt);
    if (this.roundTimer <= 0 && !this.suddenDeath) {
      this.suddenDeath = true;
      this.pushBanner('เสมอตายไว!', 'เกราะพัง · ดาเมจ +45%', 'red', 2.2);
      // Destroy all destructible covers for guaranteed decisive finish
      this.covers.forEach((c) => {
        if (c.destructible && c.hp > 0) {
          c.hp = 0;
          this.spawnParticles(c.x + c.w / 2, c.y + c.h / 2, 16, '#00E5FF', 260, 480);
        }
      });
      audioEngine.swellCrowd(0.95, 2.5);
    }

    this.updatePlayerControl(dt);
    this.updateAIControl(dt);
    this.updateFighterTimers(this.player, dt);
    this.updateFighterTimers(this.enemy, dt);
    this.updateFighterPhysicsOnly(this.player, dt);
    this.updateFighterPhysicsOnly(this.enemy, dt);
    this.updateBullets(dt);
  }

  private updateFighterTimers(f: Fighter, dt: number): void {
    f.fireCooldown = Math.max(0, f.fireCooldown - dt);
    f.dashCooldown = Math.max(0, f.dashCooldown - dt);
    f.dropThroughTimer = Math.max(0, f.dropThroughTimer - dt);
    f.recoilKick = Math.max(0, f.recoilKick - dt * 4.4);
    f.oneHandShotTimer = Math.max(0, f.oneHandShotTimer - dt);
    f.muzzleFlash = Math.max(0, f.muzzleFlash - dt * 16);
    f.hitFlash = Math.max(0, f.hitFlash - dt * 6);
    f.hitStagger = Math.max(0, f.hitStagger - dt * 4);
    f.squashX += (1 - f.squashX) * Math.min(1, dt * 14);
    f.squashY += (1 - f.squashY) * Math.min(1, dt * 14);
    const targetSway = Math.max(-10, Math.min(10, -f.vx * 0.025));
    f.clothSway += (targetSway - f.clothSway) * Math.min(1, dt * 10);

    if (f.boltTimer > 0) {
      f.boltTimer = Math.max(0, f.boltTimer - dt);
    }
    if (f.reloading) {
      f.reloadTimer -= dt;
      if (f.reloadTimer <= 0) {
        f.reloading = false;
        f.ammo = f.weapon.magSize;
        if (f.side === 'player') audioEngine.playReloadClick();
      }
    }
    if (f.holdingBreath) {
      f.breath = Math.max(0, f.breath - dt * 28);
      if (f.breath <= 0) f.holdingBreath = false;
    } else {
      f.breath = Math.min(100, f.breath + dt * 20);
    }
  }

  private updatePlayerControl(dt: number): void {
    const p = this.player;
    if (!p.alive) return;

    const moveX = this.input.getMoveX();
    const crouchHeld = this.input.isCrouchHeld();
    p.aiming = this.input.isAimHeld();
    p.holdingBreath = this.input.isBreathHeld() && p.breath > 4;

    const chargeState = this.input.getChargeState();
    const releasedShots = this.input.consumeReleasedShots();

    const resolveAimFromCoords = (coords: { clientX: number; clientY: number } | null) => {
      let targetWorldX = p.x + p.facing * 420;
      let targetWorldY = p.y - 98;
      if (
        this.input.touch.aimingActive &&
        (Math.abs(this.input.touch.aimX) > 0.1 || Math.abs(this.input.touch.aimY) > 0.1)
      ) {
        targetWorldX = p.x + this.input.touch.aimX * 420;
        targetWorldY = (p.y - 98) + this.input.touch.aimY * 420;
      } else if (coords) {
        const wp = this.screenToWorld(coords.clientX, coords.clientY);
        targetWorldX = wp.x;
        targetWorldY = wp.y;
      } else if (this.input.hasPointerMoved) {
        const wp = this.screenToWorld(this.input.pointerScreenX, this.input.pointerScreenY);
        targetWorldX = wp.x;
        targetWorldY = wp.y;
      } else {
        targetWorldX = this.enemy.x;
        targetWorldY = this.enemy.y - 110;
      }
      const dx = targetWorldX - p.x;
      const dy = targetWorldY - (p.y - 98);
      return {
        facing: (dx >= 0 ? 1 : -1) as 1 | -1,
        angle: Math.atan2(dy, dx),
      };
    };

    if (chargeState.holding) {
      // Lock initial aim angle & facing at the exact press coordinate until released
      if (!p.chargeLocked) {
        const initial = resolveAimFromCoords(chargeState.lockedAimCoords);
        p.lockedFacing = initial.facing;
        p.lockedAimAngle = initial.angle;
        p.chargeLocked = true;
        p.playedMaxChargeChime = false;
      }
      p.facing = p.lockedFacing;
      p.aimAngle = p.lockedAimAngle;
      p.charging = chargeState.charging;
      p.chargeRatio = chargeState.chargeRatio;
      if (p.charging && p.chargeRatio >= 0.99 && !p.playedMaxChargeChime) {
        p.playedMaxChargeChime = true;
        audioEngine.playChargeMax(this.currentSkinId);
      }
    } else {
      p.charging = false;
      p.chargeRatio = 0;
      p.playedMaxChargeChime = false;

      const resolved = resolveAimFromCoords(null);
      p.facing = resolved.facing;
      // Natural Aim Sway (virtually eliminated when holding breath!)
      const swayMult = p.holdingBreath ? 0.04 : p.aiming ? 0.42 : 0.9;
      const sway =
        (Math.sin(this.elapsed * 2.7) * 0.014 + Math.cos(this.elapsed * 4.3) * 0.008) *
        p.weapon.swayBase *
        swayMult;
      p.aimAngle = resolved.angle + sway;
    }

    // Dash / Tactical Roll (Shift) with slide if crouching
    if (this.input.consumeBuffer('dash') && p.dashCooldown <= 0 && p.dashTimer <= 0) {
      p.dashDir = moveX !== 0 ? (moveX > 0 ? 1 : -1) : p.facing;
      p.dashTimer = 0.22;
      p.dashCooldown = 1.05;
      p.sliding = crouchHeld && p.onGround;
      p.slideTimer = p.sliding ? 0.34 : 0;
      p.squashX = 1.18;
      p.squashY = 0.85;
      audioEngine.playDash();
      this.spawnParticles(p.x, p.y - 10, 8, '#00E5FF', 160, 200, 1.2, p.dashDir === 1 ? Math.PI : 0);
    }

    // Horizontal Velocity
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.vx = p.dashDir * 680;
    } else if (p.slideTimer > 0) {
      p.slideTimer -= dt;
      p.sliding = p.slideTimer > 0;
      p.vx *= Math.pow(0.28, dt);
    } else {
      p.crouching = crouchHeld && p.onGround;
      const baseSpeed = p.crouching ? 165 : p.aiming ? 235 : 365;
      const targetVx = moveX * baseSpeed;
      p.vx += (targetVx - p.vx) * Math.min(1, dt * 16);
    }

    // Jump with Coyote Time (100ms) + Input Buffering (120ms); Crouch+Jump drops through platform decks
    if (this.input.consumeBuffer('jump') && (p.onGround || p.coyoteTimer > 0)) {
      const standingOnPlatform =
        p.y < GROUND_Y - 4 &&
        this.covers.some(
          (c) =>
            c.kind === 'platform' &&
            p.x >= c.x - 16 &&
            p.x <= c.x + c.w + 16 &&
            Math.abs(p.y - c.y) <= 10
        );
      if (crouchHeld && standingOnPlatform) {
        p.dropThroughTimer = 0.28;
        p.y += 6;
        p.vy = 140;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.crouching = false;
      } else {
        p.vy = -750;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.crouching = false;
        p.sliding = false;
        p.squashX = 0.84;
        p.squashY = 1.18;
        audioEngine.playFootstep();
      }
    }
    // Variable jump height cut
    if (!this.input.isJumpHeld() && p.vy < -180) {
      p.vy *= Math.pow(0.32, dt);
    }

    // Reload
    if (this.input.consumeBuffer('reload')) {
      this.startReload(p);
    }

    // Fire: Quick-Shot key [F] fires immediately; canvas & touch fire use Smart Tap-or-Charge release
    if (this.input.consumeBuffer('quickShot')) {
      this.tryFire(p, true, 0);
    }

    for (const shot of releasedShots) {
      if (p.chargeLocked) {
        p.facing = p.lockedFacing;
        p.aimAngle = p.lockedAimAngle;
      } else if (shot.source === 'canvas') {
        const resolved = resolveAimFromCoords({
          clientX: shot.anchorClientX,
          clientY: shot.anchorClientY,
        });
        p.facing = resolved.facing;
        p.aimAngle = resolved.angle;
      }
      const isOneHand = !shot.charged && (!p.aiming || !p.onGround || p.dashTimer > 0);
      this.tryFire(p, isOneHand, shot.chargeRatio);
    }

    if (!chargeState.holding) {
      p.chargeLocked = false;
    }
  }

  private updateAIControl(dt: number): void {
    const ai = this.enemy;
    const target = this.player;
    if (!ai.alive || !target.alive) return;

    const archetype = ai.team.archetype;
    const skill = ai.team.aiSkill; // 0.35..0.92
    const distX = target.x - ai.x;
    const absDist = Math.abs(distX);
    ai.facing = distX >= 0 ? 1 : -1;

    ai.aiStateTimer -= dt;
    ai.aiHeardShotTimer = Math.max(0, ai.aiHeardShotTimer - dt);

    // Smart cover & repositioning decisions
    if (ai.aiStateTimer <= 0) {
      ai.aiStateTimer = 1.3 + Math.random() * 1.4;
      const lowHp = ai.hp < 45;
      if (lowHp) {
        ai.aiIntent = 'retreat';
        const retreatSpot = TACTICAL_COVER_SPOTS.reduce((best, sp) =>
          Math.abs(sp.x - target.x) > Math.abs(best.x - target.x) ? sp : best
        );
        ai.aiTargetX = retreatSpot.x;
        ai.aiTargetY = retreatSpot.y;
      } else if (archetype === 'high_ground') {
        const elevated = TACTICAL_COVER_SPOTS.filter((sp) => sp.elevated);
        const pick = elevated[Math.floor(Math.random() * elevated.length)];
        ai.aiTargetX = pick.x;
        ai.aiTargetY = pick.y;
        ai.aiIntent = Math.abs(ai.x - pick.x) < 120 ? 'peek_aim' : 'seek_cover';
      } else if (archetype === 'aggro_quickscope' && absDist > 420) {
        ai.aiIntent = 'flank_dash';
        ai.aiTargetX = target.x - ai.facing * (340 + Math.random() * 220);
        ai.aiTargetY = GROUND_Y;
      } else if (archetype === 'counter_peeker' && (target.reloading || target.boltTimer > 0.25)) {
        ai.aiIntent = 'peek_aim';
        ai.aiSawPlayerReload = true;
      } else {
        const spot = TACTICAL_COVER_SPOTS.filter((s) => Math.abs(s.x - target.x) > 420);
        const chosen = spot[Math.floor(Math.random() * Math.max(1, spot.length))] || TACTICAL_COVER_SPOTS[0];
        ai.aiTargetX = chosen.x;
        ai.aiTargetY = chosen.y;
        ai.aiIntent = absDist < 1200 && Math.random() < 0.65 ? 'peek_aim' : 'seek_cover';
      }
    }

    // Movement toward target spot
    const moveDiff = ai.aiTargetX - ai.x;
    const speed = archetype === 'aggro_quickscope' ? 355 : 295;
    if (ai.dashTimer > 0) {
      ai.dashTimer -= dt;
      ai.vx = ai.dashDir * 640;
    } else if (Math.abs(moveDiff) > 36 && ai.aiIntent !== 'peek_aim') {
      ai.vx = Math.sign(moveDiff) * speed;
      ai.crouching = false;
      // Jump up toward elevated platforms & tall covers
      if (ai.aiTargetY < ai.y - 40 && ai.onGround && Math.abs(moveDiff) < 340) {
        ai.vy = -750;
        ai.onGround = false;
      }
      // Occasional agile dash for Aggro archetype
      if (ai.aiIntent === 'flank_dash' && ai.dashCooldown <= 0 && Math.random() < dt * 1.4) {
        ai.dashDir = Math.sign(moveDiff) >= 0 ? 1 : -1;
        ai.dashTimer = 0.2;
        ai.dashCooldown = 2.0;
        audioEngine.playDash();
      }
    } else {
      ai.vx *= Math.pow(0.08, dt);
      ai.crouching = archetype === 'anchor' && ai.aiTelegraphTimer <= 0 && ai.onGround;
    }

    // Line-of-sight & Aim calculation synced to s=0.44 rig head/eye coordinates
    const headY = target.crouching ? target.y - 110 : target.y - 130;
    const bodyY = target.crouching ? target.y - 68 : target.y - 88;
    const aimHead = Math.random() < skill * 0.42;
    const idealAimY = aimHead ? headY : bodyY;
    const eyePos = { x: ai.x, y: ai.y - (ai.crouching ? 102 : 120) };
    const tgtPos = { x: target.x, y: idealAimY };
    const blocked = this.isLineBlockedBySolidCover(eyePos, tgtPos);

    const desiredAngle = Math.atan2(tgtPos.y - eyePos.y, tgtPos.x - eyePos.x);
    ai.aimAngle = desiredAngle;

    if (ai.ammo <= 0 && !ai.reloading) {
      this.startReload(ai);
    }

    // Telegraph & Shoot when unobstructed
    if (!blocked && !ai.reloading && ai.fireCooldown <= 0 && ai.boltTimer <= 0 && ai.ammo > 0) {
      ai.aiming = true;
      ai.holdingBreath = true;
      ai.aiTelegraphTimer += dt;
      // Visible telegraph window (0.55s - 0.95s depending on AI skill & archetype)
      const telegraphNeeded = ai.aiSawPlayerReload
        ? 0.45
        : archetype === 'aggro_quickscope'
        ? 0.56 - skill * 0.14
        : 0.92 - skill * 0.28;

      if (ai.aiTelegraphTimer >= telegraphNeeded) {
        // Skill-scaled aim inaccuracy so players have a fair tactical fight
        const spread = (1 - skill) * (archetype === 'anchor' ? 0.085 : 0.13);
        ai.aimAngle = desiredAngle + (Math.random() - 0.5) * spread;
        const isOneHand = archetype === 'aggro_quickscope' && absDist < 780;
        this.tryFire(ai, isOneHand);
        ai.aiTelegraphTimer = 0;
        ai.aiSawPlayerReload = false;
      }
    } else {
      ai.aiming = false;
      ai.aiTelegraphTimer = Math.max(0, ai.aiTelegraphTimer - dt * 1.5);
    }
  }

  private isLineBlockedBySolidCover(p0: { x: number; y: number }, p1: { x: number; y: number }): boolean {
    for (const c of this.covers) {
      if (c.kind === 'platform' || (c.destructible && c.hp <= 0)) continue;
      if (c.destructible) continue; // AI knows it can shoot through thin shields!
      const hit = segmentIntersectsAABB(p0, p1, c);
      if (hit.hit) return true;
    }
    return false;
  }

  private updateFighterPhysicsOnly(f: Fighter, dt: number): void {
    const prevY = f.y;
    f.vy += GRAVITY * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;

    // Clamp horizontally within Arena bounds (never get stuck outside)
    f.x = Math.max(48, Math.min(ARENA_WIDTH - 48, f.x));

    // Landing check on ALL intact arena objects (platforms, barriers, pillars, steel plates, crystal shields)
    let landed = false;
    if (f.vy >= 0) {
      for (const c of this.covers) {
        if (c.destructible && c.hp <= 0) continue;
        if (c.kind === 'platform' && f.dropThroughTimer > 0) continue;
        if (f.x >= c.x - 16 && f.x <= c.x + c.w + 16) {
          if (prevY <= c.y + 14 && f.y >= c.y) {
            if (!f.onGround && f.vy > 220) {
              f.squashX = 1.2;
              f.squashY = 0.8;
              if (f.side === 'player') audioEngine.playFootstep();
            }
            f.y = c.y;
            f.vy = 0;
            landed = true;
            break;
          }
        }
      }
    }

    // Main Arena Floor
    if (f.y >= GROUND_Y) {
      if (!f.onGround && f.vy > 220) {
        f.squashX = 1.22;
        f.squashY = 0.78;
        if (f.side === 'player') audioEngine.playFootstep();
      }
      f.y = GROUND_Y;
      f.vy = 0;
      landed = true;
    }

    if (landed) {
      f.onGround = true;
      f.coyoteTimer = 0.1; // 100ms Coyote Time
    } else {
      f.onGround = false;
      f.coyoteTimer = Math.max(0, f.coyoteTimer - dt);
    }

    // Distance-synced walk cycle & subtle footsteps
    if (f.onGround && Math.abs(f.vx) > 30 && !f.sliding) {
      const dist = Math.abs(f.vx) * dt;
      f.walkPhase += dist * 0.048;
      f.footstepAccum += dist;
      if (f.footstepAccum > 125) {
        f.footstepAccum = 0;
        if (f.side === 'player') audioEngine.playFootstep();
      }
    }

    // NOTE: Actor-vs-Actor collision is intentionally DISABLED!
    // Fighters pass cleanly through one another with zero snagging or pushing.
  }

  private startReload(f: Fighter): void {
    if (f.reloading || f.ammo >= f.weapon.magSize) return;
    f.reloading = true;
    f.reloadTimer = f.weapon.reloadTime;
    if (f.side === 'player') {
      audioEngine.playReloadClick();
      spawnSkinVFX(
        'reload_aura',
        { x: f.x, y: f.y },
        { x: f.x, y: f.y },
        { skinId: this.currentSkinId, overcharge: Boolean(f.holdingBreath) }
      );
    }
  }

  private tryFire(f: Fighter, isOneHand: boolean, chargeRatio = 0): void {
    if (!f.alive || f.reloading || f.fireCooldown > 0 || f.boltTimer > 0) return;
    if (f.ammo <= 0) {
      this.startReload(f);
      return;
    }

    const clampedCharge = Math.max(0, Math.min(1, chargeRatio));
    const activeSkinId: GunSkinId =
      f.side === 'player'
        ? this.currentSkinId
        : migrateGunSkinId(f.team.character.gunSkinId);
    const skinCfg = getSkinConfig(activeSkinId);
    const isOvercharge = Boolean(f.holdingBreath) || clampedCharge >= 0.35;

    f.ammo--;
    f.stats.shotsFired++;
    if (isOneHand) {
      f.stats.quickShots++;
      f.oneHandShotTimer = 0.48;
    }

    const minInterval = 60 / f.weapon.fireRate;
    f.fireCooldown = minInterval;
    f.boltTimer = f.weapon.boltCycleTime;
    f.recoilKick = 1.0 + clampedCharge * 0.25;
    f.muzzleFlash = (isOvercharge ? 1.25 : 1.0) + clampedCharge * 0.25;

    // Slight hip/one-hand spread
    const hipSpread = isOneHand ? (Math.random() - 0.5) * 0.045 : 0;
    const shotAngle = f.aimAngle + hipSpread;

    // Spawn bullet from world muzzle coordinates
    const spawnX = f.muzzleX || f.x + f.facing * 52;
    const spawnY = f.muzzleY || f.y - 102;
    const shotId = `${this.matchShotPrefix}-${this.nextShotId++}`;
    const velocity = f.weapon.muzzleVelocity * (1 + clampedCharge * 0.28);

    for (const b of this.bullets) {
      if (!b.active) {
        b.active = true;
        b.shotId = shotId;
        b.skinId = activeSkinId;
        b.owner = f.side;
        b.weapon = f.weapon;
        b.x = spawnX;
        b.y = spawnY;
        b.prevX = spawnX;
        b.prevY = spawnY;
        b.vx = Math.cos(shotAngle) * velocity;
        b.vy = Math.sin(shotAngle) * velocity;
        b.life = 2.0;
        b.damageFactor = 1.0;
        b.hitEnemyAlready = false;
        b.whizzed = false;
        b.trail = [{ x: spawnX, y: spawnY }];
        b.color = f.side === 'player' ? skinCfg.palette.tracerOuter : '#ff6b6b';
        b.overcharge = isOvercharge;
        b.chargeRatio = clampedCharge;
        break;
      }
    }

    // Visual & Audio Juice
    const pan = (f.x - this.camX) / (this.viewW * 0.65);
    audioEngine.playSniperShot(f.weapon, pan, isOneHand, activeSkinId, isOvercharge, clampedCharge);
    if (f.weapon.boltCycleTime >= 0.6) {
      window.setTimeout(() => {
        if (f.alive) {
          audioEngine.playBoltCycle(pan);
          this.spawnCasing(f.ejectionX, f.ejectionY, f.facing);
        }
      }, 280);
    } else {
      this.spawnCasing(f.ejectionX, f.ejectionY, f.facing);
    }

    this.spawnParticles(
      spawnX,
      spawnY,
      isOvercharge ? 26 : 18,
      skinCfg.palette.vfxSecondary,
      isOvercharge ? 480 : 380,
      80,
      0.8,
      shotAngle
    );
    this.spawnParticles(
      spawnX,
      spawnY,
      isOvercharge ? 18 : 12,
      skinCfg.palette.vfxPrimary,
      isOvercharge ? 280 : 210,
      -40,
      0.65,
      shotAngle
    );

    const targetPt = {
      x: spawnX + Math.cos(shotAngle) * 160,
      y: spawnY + Math.sin(shotAngle) * 160,
    };
    const vfxIntensity = (isOneHand ? 1.2 : 1.08) * (isOvercharge ? 1.32 : 1) * (1 + clampedCharge * 0.35);
    spawnSkinVFX('basic', { x: spawnX, y: spawnY }, targetPt, {
      skinId: activeSkinId,
      angle: shotAngle,
      intensity: vfxIntensity,
      overcharge: isOvercharge,
    });
    spawnSkinVFX('muzzle_cone', { x: spawnX, y: spawnY }, targetPt, {
      skinId: activeSkinId,
      angle: shotAngle,
      intensity: vfxIntensity,
      overcharge: isOvercharge,
    });

    if (f.side === 'player') {
      this.shakeTrauma = Math.min(1, this.shakeTrauma + (f.weapon.soundProfile === 'cannon' ? 0.52 : 0.34));
      this.enemy.aiHeardShotTimer = 1.2;
    }

    if (f.ammo === 0) {
      window.setTimeout(() => {
        if (f.alive && f.ammo === 0 && !f.reloading) this.startReload(f);
      }, 360);
    }
  }

  private updateBullets(dt: number): void {
    for (const b of this.bullets) {
      if (!b.active) continue;
      b.prevX = b.x;
      b.prevY = b.y;
      b.life -= dt;
      if (b.life <= 0) {
        b.active = false;
        continue;
      }

      const { nextPos, nextVel } = advanceBulletStep(
        { x: b.x, y: b.y },
        { x: b.vx, y: b.vy },
        dt,
        GRAVITY,
        b.weapon.gravityScale
      );
      b.x = nextPos.x;
      b.y = nextPos.y;
      b.vx = nextVel.x;
      b.vy = nextVel.y;

      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 8) b.trail.shift();

      const p0 = { x: b.prevX, y: b.prevY };
      const p1 = { x: b.x, y: b.y };

      // 1. Bullet whiz audio if passing near player
      if (!b.whizzed && b.owner === 'enemy') {
        const distP = Math.hypot(b.x - this.player.x, b.y - (this.player.y - 90));
        if (distP < 165) {
          b.whizzed = true;
          audioEngine.playBulletWhiz((b.x - this.player.x) / 200);
          audioEngine.swellCrowd(0.45, 0.9);
        }
      }

      // 2. Arena Bounds
      if (b.x < 0 || b.x > ARENA_WIDTH || b.y > GROUND_Y || b.y < -120) {
        if (b.y >= GROUND_Y) {
          const groundColor = getSkinConfig(b.skinId).palette.vfxPrimary;
          this.spawnParticles(b.x, GROUND_Y, 14, groundColor, 260, 460, Math.PI, -Math.PI / 2);
          spawnSkinVFX(
            'hit',
            { x: b.prevX, y: b.prevY },
            { x: b.x, y: GROUND_Y },
            { skinId: b.skinId, overcharge: b.overcharge }
          );
          audioEngine.playCoverImpact(false);
        }
        b.active = false;
        continue;
      }

      // 3. Check closest Cover hit & Opponent Actor hit using Swept CCD
      const shooter = b.owner === 'player' ? this.player : this.enemy;
      const target = b.owner === 'player' ? this.enemy : this.player; // Owner immunity guaranteed!

      let coverT = Infinity;
      let hitCover: ArenaCover | null = null;
      let coverPt = p1;
      for (const c of this.covers) {
        if (c.kind === 'platform' || (c.destructible && c.hp <= 0)) continue;
        const res = segmentIntersectsAABB(p0, p1, c);
        if (res.hit && res.t < coverT) {
          coverT = res.t;
          hitCover = c;
          coverPt = res.point;
        }
      }

      let actorRes: ReturnType<typeof sweptRayHitActor> | null = null;
      if (target.alive && !b.hitEnemyAlready) {
        const boxes = getActorHitboxes(
          target.x,
          target.y,
          target.crouching,
          target.sliding,
          target.facing
        );
        const test = sweptRayHitActor(p0, p1, boxes);
        if (test.hit) actorRes = test;
      }

      // Compare earliest hit along segment
      if (actorRes && (!hitCover || actorRes.t < coverT)) {
        b.hitEnemyAlready = true;
        b.active = false;
        const rawDmg = calculateDamage(
          b.weapon,
          actorRes.zone,
          b.damageFactor,
          this.suddenDeath,
          b.chargeRatio
        );
        const result = applyDamageToTarget(target.hp, target.armor, rawDmg);
        target.hp = result.hp;
        target.armor = result.armor;
        target.hitFlash = 1.0;
        target.hitStagger = actorRes.zone === 'head' ? 1.0 : 0.45;
        target.vx += Math.sign(b.vx) * (actorRes.zone === 'head' ? 210 : 95);

        shooter.stats.shotsHit++;
        shooter.stats.damageDealt += rawDmg;
        const isHead = Boolean(actorRes.isHeadshot ?? actorRes.zone === 'head');
        if (isHead) shooter.stats.headshots++;
        const isKill = target.hp <= 0;

        audioEngine.playHitConfirm(actorRes.zone, isKill, b.skinId);
        const skinVfxCfg = getSkinConfig(b.skinId);
        this.spawnParticles(
          actorRes.point.x,
          actorRes.point.y,
          isHead || isKill ? 24 : 12,
          isHead ? skinVfxCfg.palette.vfxSecondary : b.color,
          isHead ? 360 : 220,
          360
        );

        spawnSkinVFX(
          isHead ? 'headshot' : 'hit',
          { x: b.prevX, y: b.prevY },
          actorRes.point,
          { skinId: b.skinId, angle: Math.atan2(b.vy, b.vx), overcharge: b.overcharge }
        );

        const label = isHead ? `เฮดช็อต -${rawDmg}` : `-${rawDmg}`;
        this.spawnFloatingText(
          actorRes.point.x,
          actorRes.point.y - 24,
          label,
          isHead ? '#f0d77d' : '#dce4f0',
          isHead ? 1.3 : 1.0
        );

        if (b.owner === 'player') {
          if (isHead) {
            const shotRes = onHeadshot(b.shotId);
            if (shotRes.awarded) {
              this.spawnFloatingText(
                actorRes.point.x,
                actorRes.point.y - 54,
                '+1 SHOTS',
                '#FDE68A',
                1.18
              );
              this.emitHud();
            }
          }
          this.hitMarker = {
            type: isKill ? 'kill' : isHead ? 'head' : actorRes.zone,
            timer: 0.28,
          };
          this.shakeTrauma = Math.min(1, this.shakeTrauma + (isHead ? 0.72 : 0.35));
          if (isHead || isKill) {
            this.hitstopTimer = isKill ? 0.085 : 0.055;
            this.flashIntensity = isKill ? 0.45 : 0.26;
          }
          this.pushFeed(
            `${shooter.team.shortTag} ${isHead ? 'เฮดช็อต' : 'ยิงโดน'} ${target.team.shortTag} (-${rawDmg})`,
            isHead ? '#F0D77D' : '#00E5FF'
          );
        } else {
          this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.55);
          this.hitstopTimer = isKill ? 0.08 : 0.04;
          this.pushFeed(
            `${shooter.team.shortTag} ${isHead ? 'เฮดช็อต' : 'ยิงโดน'} คุณ (-${rawDmg})`,
            '#ff6b6b'
          );
        }

        if (isKill) {
          this.handleRoundWin(shooter, isHead);
        }
      } else if (hitCover) {
        const res = resolveCoverHit(hitCover, b.weapon, b.damageFactor);
        const chipColor = getSkinConfig(b.skinId).palette.vfxSecondary;
        this.spawnParticles(coverPt.x, coverPt.y, res.coverDestroyed ? 24 : 14, chipColor, 280, 520);
        spawnSkinVFX('hit', { x: b.prevX, y: b.prevY }, coverPt, {
          skinId: b.skinId,
          overcharge: b.overcharge,
        });
        audioEngine.playCoverImpact(res.coverDestroyed);
        if (res.coverDestroyed) {
          this.pushFeed('ที่กำบังพังทลาย', '#D4AF37');
        }
        if (res.stopBullet) {
          b.active = false;
        } else {
          b.damageFactor = res.newDamageFactor;
          // Nudge slightly past cover wall so it does not re-hit same surface next frame
          b.x = coverPt.x + Math.sign(b.vx) * (hitCover.w + 4);
        }
      }
    }
  }

  private handleRoundWin(winner: Fighter, wasHeadshot: boolean): void {
    const loser = winner.side === 'player' ? this.enemy : this.player;
    loser.alive = false;
    this.resetPlayerChargeState();
    this.input.clearAll();
    winner.roundsWon++;
    winner.stats.kills++;
    loser.stats.deaths++;
    this.slowMoTimer = 0.72;
    this.flashIntensity = 0.55;
    this.phase = 'round_end';
    this.phaseTimer = 2.0;

    const sub = wasHeadshot ? 'สังหารด้วยเฮดช็อต' : 'คว้าชัยในรอบนี้';
    this.pushBanner(
      `${winner.team.shortTag} ชนะรอบที่ ${this.roundNumber}`,
      sub,
      winner.side === 'player' ? 'gold' : 'red',
      1.95
    );
    audioEngine.swellCrowd(1.0, 2.8);
    this.emitHud();
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha = p.life / p.maxLife;
    }

    for (const c of this.casings) {
      if (!c.active) continue;
      c.life -= dt;
      if (c.life <= 0) {
        c.active = false;
        continue;
      }
      c.vy += GRAVITY * 0.75 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vRot * dt;
      if (c.y >= GROUND_Y - 2) {
        c.y = GROUND_Y - 2;
        if (Math.abs(c.vy) > 60 && c.bounces < 3) {
          c.vy = -c.vy * 0.42;
          c.vx *= 0.65;
          c.vRot *= 0.6;
          c.bounces++;
          audioEngine.playCasingBounce();
        } else {
          c.vy = 0;
          c.vx = 0;
          c.vRot = 0;
        }
      }
    }

    for (const ft of this.floatingTexts) {
      if (!ft.active) continue;
      ft.life -= dt;
      if (ft.life <= 0) {
        ft.active = false;
        continue;
      }
      ft.y += ft.vy * dt;
      ft.vy *= Math.pow(0.25, dt);
    }
  }

  private updateCamera(dt: number): void {
    const p = this.player;
    const e = this.enemy;

    // Scope Peek Offset pushes camera forward along player's aim direction
    const peekDist = p.aiming ? 260 : 95;
    const peekX = Math.cos(p.aimAngle) * peekDist;
    const peekY = Math.sin(p.aimAngle) * (p.aiming ? 120 : 35);

    const midX = p.x * 0.72 + e.x * 0.28 + peekX;
    const dist = Math.abs(e.x - p.x);

    // Dynamic zoom frames both duelists when close, zooms out for wide arena sightlines
    const desiredZoom = p.aiming
      ? 0.92
      : Math.max(0.62, Math.min(0.96, 1.04 - dist / 4600));

    this.camZoom += (desiredZoom - this.camZoom) * Math.min(1, dt * 4.5);

    const halfVisW = (this.viewW / 2) / this.camZoom;
    const minCamX = Math.min(ARENA_WIDTH / 2, halfVisW);
    const maxCamX = Math.max(ARENA_WIDTH / 2, ARENA_WIDTH - halfVisW);
    const clampedX = Math.max(minCamX, Math.min(maxCamX, midX));
    const targetY = Math.min(GROUND_Y - 190, Math.max(360, p.y - 180 + peekY * 0.5));

    this.camX += (clampedX - this.camX) * Math.min(1, dt * 6.5);
    this.camY += (targetY - this.camY) * Math.min(1, dt * 6.5);
  }

  private getAnimState(f: Fighter): CombatAnimState {
    if (!f.alive) return 'ko';
    if (f.celebrating) return 'celebrate';
    if (f.sliding) return 'slide';
    if (f.dashTimer > 0) return 'dash';
    if (!f.onGround) return 'jump';
    if (f.crouching) return 'crouch';
    if (Math.abs(f.vx) > 25) return 'run';
    if (f.reloading) return 'reload';
    if (f.boltTimer > 0.25) return 'bolt';
    return 'idle';
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.viewW, this.viewH);

    // 1. Grand Esports Arena Backdrop (screen-space with parallax)
    drawGrandArenaBackground(
      ctx,
      this.viewW,
      this.viewH,
      this.camX,
      this.elapsed,
      this.suddenDeath ? 'ceremony' : 'esports',
      this.flashIntensity
    );

    // 2. Camera transform + trauma shake
    const shakeAmt = this.shakeTrauma * this.shakeTrauma * 14;
    const sx = (Math.random() * 2 - 1) * shakeAmt;
    const sy = (Math.random() * 2 - 1) * shakeAmt;

    ctx.save();
    ctx.translate(this.viewW / 2 + sx, this.viewH / 2 + sy);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-this.camX, -this.camY);

    // 3. Reflective Stage Floor
    drawArenaStageFloor(ctx, this.camX, this.viewW / this.camZoom, this.suddenDeath ? 'ceremony' : 'esports');

    // 4. Covers & Elevated Bridges
    drawArenaCovers(ctx, this.covers, this.elapsed);

    // 5. Aiming sightline for player & subtle laser glint line for telegraphing enemy
    if (this.phase === 'live' && this.player.alive) {
      this.drawSightLine(ctx, this.player, 'rgba(0, 229, 255, 0.34)', this.player.aiming ? 980 : 380);
    }
    if (this.phase === 'live' && this.enemy.alive && this.enemy.aiTelegraphTimer > 0.12) {
      this.drawSightLine(
        ctx,
        this.enemy,
        `rgba(255, 92, 92, ${Math.min(0.65, 0.18 + this.enemy.aiTelegraphTimer * 0.6)})`,
        1100
      );
    }

    // 6. Fighters (with glossy stage reflections!)
    const drawWithReflection = (f: Fighter, rim: string) => {
      const anim = this.getAnimState(f);
      const boltProg = f.weapon.boltCycleTime > 0 ? Math.max(0, f.boltTimer / f.weapon.boltCycleTime) : 0;
      const reloadProg = f.reloading ? 1 - f.reloadTimer / f.weapon.reloadTime : 0;

      // Fast glossy stage reflection sheen beneath fighter when on main floor
      if (f.y >= GROUND_Y - 12 && f.alive) {
        ctx.save();
        ctx.fillStyle = rim;
        ctx.globalAlpha = 0.16;
        ctx.beginPath();
        ctx.ellipse(f.x, GROUND_Y + 12, 26, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.08;
        ctx.fillRect(f.x - 16, GROUND_Y + 4, 32, 34);
        ctx.restore();
      }

      const muzzle = drawCombatFighter(
        ctx,
        f.team.character,
        {
          x: f.x,
          y: f.y,
          facing: f.facing,
          aimAngle: f.aimAngle,
          animState: anim,
          aiming: f.aiming,
          holdingBreath: f.holdingBreath || (f.charging && f.chargeRatio >= 0.2),
          oneHandShotTimer: f.oneHandShotTimer,
          recoilKick: f.recoilKick,
          boltProgress: boltProg,
          reloadProgress: reloadProg,
          hitFlash: f.hitFlash,
          walkPhase: f.walkPhase,
          squashX: f.squashX,
          squashY: f.squashY,
          clothSway: f.clothSway,
          time: this.elapsed,
          showScopeGlint:
            f.alive &&
            ((f.side === 'player' && (f.aiming || f.charging)) ||
              (f.side === 'enemy' && f.aiTelegraphTimer > 0.08)),
          expression:
            f.hitStagger > 0.2
              ? 'hurt'
              : f.recoilKick > 0.35
              ? 'recoil'
              : f.celebrating
              ? 'celebrate'
              : 'focus',
          isEnemy: f.side === 'enemy',
          gunSkinId:
            f.side === 'player'
              ? this.currentSkinId
              : migrateGunSkinId(f.team.character.gunSkinId),
        },
        rim
      );
      f.muzzleX = muzzle.muzzleX;
      f.muzzleY = muzzle.muzzleY;
      f.ejectionX = muzzle.ejectionX;
      f.ejectionY = muzzle.ejectionY;

      if (f.side === 'player' && f.alive) {
        gunVfxEngine.renderContinuousWeaponAura(
          ctx,
          this.currentSkinId,
          f.muzzleX,
          f.muzzleY,
          f.aimAngle,
          f.aiming || f.charging,
          f.holdingBreath || (f.charging && f.chargeRatio >= 0.25),
          this.elapsed
        );
      }

      // Overhead crisp Broadcast Team Tag & tiny HP sliver for enemy
      if (f.alive) {
        const tagY = f.y - (f.crouching ? 116 : 168);
        ctx.save();
        ctx.font = '700 12px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = f.side === 'player' ? '#00E5FF' : '#ff8a8a';
        ctx.fillText(f.team.shortTag, f.x, tagY);
        if (f.side === 'enemy') {
          ctx.fillStyle = 'rgba(0,0,0,0.65)';
          ctx.fillRect(f.x - 24, tagY + 4, 48, 4);
          ctx.fillStyle = '#ff5252';
          ctx.fillRect(f.x - 24, tagY + 4, 48 * (f.hp / f.maxHp), 4);
        }
        ctx.restore();
      }

      // Muzzle Flash burst (themed to equipped AETHER-X9 gun skin!)
      if (f.muzzleFlash > 0.05) {
        const activeSkinId: GunSkinId =
          f.side === 'player'
            ? this.currentSkinId
            : migrateGunSkinId(f.team.character.gunSkinId);
        const sCfg = getSkinConfig(activeSkinId);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(f.muzzleX, f.muzzleY);
        ctx.rotate(f.aimAngle);
        const r = (f.holdingBreath ? 62 : 44) * f.muzzleFlash;
        const mg = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.5);
        mg.addColorStop(0, '#FFFFFF');
        mg.addColorStop(0.32, sCfg.beamColors[1]);
        mg.addColorStop(0.68, sCfg.beamColors[2]);
        mg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.ellipse(r * 0.6, 0, r * 1.5, r * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    drawWithReflection(this.enemy, '#ff6b6b');
    drawWithReflection(this.player, '#00E5FF');

    // 7. Bullet Tracers & Skin-Themed Projectiles
    for (const b of this.bullets) {
      if (!b.active || b.trail.length < 2) continue;
      drawEquippedBulletEffects(
        ctx,
        b.skinId,
        b.trail,
        b.vx,
        b.vy,
        b.weapon,
        this.elapsed,
        b.color,
        b.overcharge
      );
    }

    // 7b. World-Space Gun Skin VFX (Water Koi, Splash, Solar Tarot Cards, Muzzle Cones)
    gunVfxEngine.renderWorldEffects(ctx, this.elapsed);

    // 8. Ejected Brass Shell Casings
    for (const c of this.casings) {
      if (!c.active) continue;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = '#e5c158';
      ctx.fillRect(-4, -1.6, 8, 3.2);
      ctx.restore();
    }

    // 9. Pooled Impact Particles
    for (const p of this.particles) {
      if (!p.active) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      ctx.restore();
    }

    // 10. Floating Damage Numbers
    for (const ft of this.floatingTexts) {
      if (!ft.active) continue;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.font = `800 ${Math.round(18 * ft.scale)}px "Noto Sans Thai", "Barlow Condensed", sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.lineWidth = 3;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();

    // 11. Subtle critical low-HP peripheral vignette
    if (this.player.hp < 35 && this.player.alive) {
      const vg = ctx.createRadialGradient(
        this.viewW / 2,
        this.viewH / 2,
        this.viewH * 0.25,
        this.viewW / 2,
        this.viewH / 2,
        this.viewW * 0.65
      );
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, `rgba(220, 38, 38, ${0.28 + 0.1 * Math.sin(this.elapsed * 8)})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }

    // 12. Off-screen directional enemy indicator chevron
    const eScreenX = (this.enemy.x - this.camX) * this.camZoom + this.viewW / 2;
    if (this.enemy.alive && (eScreenX < 24 || eScreenX > this.viewW - 24)) {
      const isLeft = eScreenX < 24;
      const ix = isLeft ? 34 : this.viewW - 34;
      const iy = this.viewH * 0.48;
      const distM = Math.round(Math.abs(this.enemy.x - this.player.x) / 35);
      ctx.save();
      ctx.fillStyle = 'rgba(10, 14, 28, 0.85)';
      ctx.strokeStyle = '#ff6b6b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(isLeft ? ix - 16 : ix + 16, iy);
      ctx.lineTo(isLeft ? ix + 10 : ix - 10, iy - 16);
      ctx.lineTo(isLeft ? ix + 10 : ix - 10, iy + 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = isLeft ? 'left' : 'right';
      ctx.fillText(`${distM}m`, isLeft ? ix + 16 : ix - 16, iy + 4);
      ctx.restore();
    }

    // 13. Custom Tactical Sniper Crosshair at mouse pointer during active play (clean reticle, no charge circle)
    if (this.phase === 'live' && this.input.hasPointerMoved) {
      const px = this.input.pointerScreenX;
      const py = this.input.pointerScreenY;
      const spread = this.player.holdingBreath ? 5 : this.player.aiming ? 9 : 16;
      ctx.save();
      ctx.translate(px, py);
      ctx.strokeStyle = this.player.holdingBreath || this.player.charging ? '#f0d77d' : '#00E5FF';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-spread - 10, 0);
      ctx.lineTo(-spread, 0);
      ctx.moveTo(spread, 0);
      ctx.lineTo(spread + 10, 0);
      ctx.moveTo(0, -spread - 10);
      ctx.lineTo(0, -spread);
      ctx.moveTo(0, spread);
      ctx.lineTo(0, spread + 10);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawSightLine(
    ctx: CanvasRenderingContext2D,
    f: Fighter,
    color: string,
    maxDist: number
  ): void {
    const start = { x: f.muzzleX, y: f.muzzleY };
    const end = {
      x: start.x + Math.cos(f.aimAngle) * maxDist,
      y: start.y + Math.sin(f.aimAngle) * maxDist,
    };
    let bestT = 1;
    for (const c of this.covers) {
      if (c.kind === 'platform' || (c.destructible && c.hp <= 0)) continue;
      const hit = segmentIntersectsAABB(start, end, c);
      if (hit.hit && hit.t < bestT) bestT = hit.t;
    }
    const finalEnd = {
      x: start.x + (end.x - start.x) * bestT,
      y: start.y + (end.y - start.y) * bestT,
    };
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = f.holdingBreath ? 1.8 : 1.2;
    ctx.setLineDash(f.holdingBreath ? [] : [8, 6]);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(finalEnd.x, finalEnd.y);
    ctx.stroke();
    ctx.restore();
  }

  private emitHud(): void {
    const stanceLabel = !this.player.alive
      ? 'ล้ม'
      : this.player.sliding
      ? 'สไลด์'
      : this.player.dashTimer > 0
      ? 'แดช'
      : !this.player.onGround
      ? 'กลางอากาศ'
      : this.player.crouching
      ? 'หมอบหลังที่กำบัง'
      : this.player.holdingBreath
      ? 'กลั้นหายใจเล็ง'
      : this.player.aiming
      ? 'ซูมเล็ง'
      : 'เคลื่อนที่';

    this.callbacks.onHudUpdate({
      phase: this.phase,
      roundNumber: this.roundNumber,
      bestOf: this.bestOf,
      roundsToWin: this.roundsToWin,
      timerSec: this.roundTimer,
      suddenDeath: this.suddenDeath,
      playerName: this.playerTeam.name,
      playerTag: this.playerTeam.shortTag,
      playerColor: this.playerTeam.primaryColor,
      enemyName: this.enemyTeam.name,
      enemyTag: this.enemyTeam.shortTag,
      enemyColor: this.enemyTeam.primaryColor,
      enemyArchetype: this.enemyTeam.archetypeLabel,
      playerHp: Math.round(this.player.hp),
      playerMaxHp: this.player.maxHp,
      playerArmor: Math.round(this.player.armor),
      playerMaxArmor: this.player.maxArmor,
      playerRounds: this.player.roundsWon,
      enemyHp: Math.round(this.enemy.hp),
      enemyMaxHp: this.enemy.maxHp,
      enemyArmor: Math.round(this.enemy.armor),
      enemyMaxArmor: this.enemy.maxArmor,
      enemyRounds: this.enemy.roundsWon,
      ammo: this.player.ammo,
      magSize: this.player.weapon.magSize,
      reloading: this.player.reloading,
      reloadProgress: this.player.reloading
        ? 1 - this.player.reloadTimer / this.player.weapon.reloadTime
        : 1,
      boltCycling: this.player.boltTimer > 0,
      boltProgress:
        this.player.weapon.boltCycleTime > 0
          ? 1 - this.player.boltTimer / this.player.weapon.boltCycleTime
          : 1,
      breath: Math.round(this.player.breath),
      holdingBreath: this.player.holdingBreath,
      charging: this.player.charging,
      chargeRatio: this.player.chargeRatio,
      dashCooldown: Math.min(1, this.player.dashCooldown / 1.05),
      weaponName: this.player.weapon.shortName,
      weaponId: this.player.weapon.id,
      aiming: this.player.aiming,
      crouching: this.player.crouching,
      stanceLabel,
      lastBanner: this.lastBanner,
      hitMarker: { ...this.hitMarker },
      damageFeed: [...this.damageFeed],
      playerStats: { ...this.player.stats },
      enemyStats: { ...this.enemy.stats },
      matchWinner: this.matchWinner,
      muted: audioEngine.getSettings().muted,
      shots: getEconomyState().shots,
      unlockedSkins: getEconomyState().unlockedSkins,
      equippedSkinId: getEconomyState().equippedSkinId,
      lastShotGain: getEconomyState().lastShotGain,
    });
  }
}
