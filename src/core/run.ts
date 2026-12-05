import type { GameState } from './types';
import { generate, tileAt } from './generate';
import { step as turnStep, type TurnResult } from './turn';
import { heatAt, advanceHeat } from './heat';

export interface Loot {
  hp: number;
  stamina: number;
  score: number;
}

export interface Boss {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
}

export interface RunState {
  state: GameState;
  loot: Loot;
  boss: Boss | null;
  bossDefeated: boolean;
  collected: string[]; // tile keys of collected loot
  log: string[];
}

export interface RunResult extends TurnResult {
  lootGained: Loot;
  bossHit: boolean;
  bossDefeated: boolean;
  loot: Loot;
}

export const BOSS_MAX_HP = 6;
export const BOSS_ATTACK = 3;
export const BOSS_RETALIATION = 2;

function key(x: number, y: number): string { return `${x},${y}`; }

/** Create a run: generate a dungeon and place a boss on the exit tile. */
export function createRun(seed: number): RunState {
  const state = generate(seed);
  const exit = state.tiles.find(t => t.type === 'exit');
  let boss: Boss | null = null;
  if (exit) {
    boss = { x: exit.x, y: exit.y, hp: BOSS_MAX_HP, maxHp: BOSS_MAX_HP };
  }
  return { state, loot: { hp: 0, stamina: 0, score: 0 }, boss, bossDefeated: false, collected: [], log: [] };
}

/** Deterministic loot reward for a hot tile, derived from seed + tile position. */
function lootFor(seed: number, x: number, y: number): Loot {
  const h = (seed * 2654435761 ^ (x * 40503) ^ (y * 65599)) >>> 0;
  const kind = h % 3;
  if (kind === 0) return { hp: 3, stamina: 0, score: 10 };
  if (kind === 1) return { hp: 0, stamina: 4, score: 10 };
  return { hp: 1, stamina: 2, score: 15 };
}

function applyLoot(run: RunState, x: number, y: number): Loot {
  const k = key(x, y);
  if (run.collected.includes(k)) return { hp: 0, stamina: 0, score: 0 };
  const t = tileAt(run.state, x, y);
  if (!t || t.type !== 'hot') return { hp: 0, stamina: 0, score: 0 };
  const reward = lootFor(run.state.seed, x, y);
  run.collected.push(k);
  run.loot.hp += reward.hp;
  run.loot.stamina += reward.stamina;
  run.loot.score += reward.score;
  const p = run.state.player;
  p.hp = Math.min(p.maxHp, p.hp + reward.hp);
  p.stamina = Math.min(p.maxStamina, p.stamina + reward.stamina);
  run.log.push(`loot ${k}: +${reward.hp}hp +${reward.stamina}st +${reward.score}pts`);
  return reward;
}

/** Step the run one turn: move/wait, collect loot, fight boss, advance heat. */
export function runStep(run: RunState, dx: number, dy: number): RunResult {
  const s = run.state;
  const lootGained: Loot = { hp: 0, stamina: 0, score: 0 };
  let bossHit = false;
  let bossDefeated = false;

  if (s.status !== 'playing') {
    return { moved: false, reason: s.status === 'won' ? 'won' : 'lost', damage: 0, heat: 0, turn: s.turn, lootGained, bossHit, bossDefeated, loot: { ...run.loot } };
  }

  // Boss blocking the exit tile: attack instead of moving onto it
  const p = s.player;
  const nx = p.x + dx, ny = p.y + dy;
  if (run.boss && !run.bossDefeated && nx === run.boss.x && ny === run.boss.y) {
    run.boss.hp = Math.max(0, run.boss.hp - BOSS_ATTACK);
    bossHit = true;
    s.turn++;
    advanceHeat(s);
    p.hp = Math.max(0, p.hp - BOSS_RETALIATION);
    run.log.push(`boss hit for ${BOSS_ATTACK}, retaliation ${BOSS_RETALIATION}`);
    if (run.boss.hp <= 0) {
      run.bossDefeated = true;
      bossDefeated = true;
      run.log.push('boss defeated');
      run.loot.score += 50;
      run.loot.hp += 2;
      p.hp = Math.min(p.maxHp, p.hp + 2);
      run.log.push('boss loot: +2hp +50pts');
    }
    if (p.hp <= 0) {
      s.status = 'lost';
      return { moved: false, reason: 'lost', damage: BOSS_RETALIATION, heat: 0, turn: s.turn, lootGained, bossHit, bossDefeated, loot: { ...run.loot } };
    }
    return { moved: false, reason: 'wait', damage: BOSS_RETALIATION, heat: 0, turn: s.turn, lootGained, bossHit, bossDefeated, loot: { ...run.loot } };
  }

  const result = turnStep(s, dx, dy);

  if (result.moved) {
    const reward = applyLoot(run, p.x, p.y);
    lootGained.hp = reward.hp; lootGained.stamina = reward.stamina; lootGained.score = reward.score;
    if (reward.score > 0) run.log.push(`collected loot at ${p.x},${p.y}`);
  }

  // Win only when boss is defeated and player reaches exit
  const st = s.status as string;
  if (st === 'won' && run.boss && !run.bossDefeated) {
    s.status = 'playing';
  }

  return { ...result, lootGained, bossHit, bossDefeated, loot: { ...run.loot } };
}

/** Snapshot of the run for rendering/tests. */
export function runSnapshot(run: RunState) {
  return {
    turn: run.state.turn,
    status: run.state.status,
    player: { ...run.state.player },
    loot: { ...run.loot },
    boss: run.boss ? { ...run.boss } : null,
    bossDefeated: run.bossDefeated,
    collected: [...run.collected],
    log: [...run.log],
    heat: heatAt(run.state, run.state.player.x, run.state.player.y),
  };
}

export { tileAt };
