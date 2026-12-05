import type { GameState } from './types';
import { tileAt } from './generate';
import { advanceHeat, isWalkable, MAX_HEAT } from './heat';

export interface TurnResult {
  moved: boolean;
  reason: 'moved' | 'wall' | 'wait' | 'exhausted' | 'won' | 'lost';
  damage: number;
  heat: number;
  turn: number;
}

/** Heat damage threshold: tiles with heat >= 3 deal (heat - 2) damage. */
export const HEAT_DAMAGE_THRESHOLD = 3;

/** Embers with intensity >= 3 flare each turn, dealing 1 damage to an adjacent player. */
export function emberFlareDamage(state: GameState): number {
  const p = state.player;
  let dmg = 0;
  for (const e of state.embers) {
    if (e.intensity < 3) continue;
    if (Math.abs(e.x - p.x) + Math.abs(e.y - p.y) === 1) dmg += 1;
  }
  return dmg;
}

/** Resolve one turn: move player (or wait), apply heat/flare damage, advance heat. */
export function step(state: GameState, dx: number, dy: number): TurnResult {
  if (state.status !== 'playing') {
    return { moved: false, reason: state.status === 'won' ? 'won' : 'lost', damage: 0, heat: 0, turn: state.turn };
  }

  const p = state.player;
  const nx = p.x + dx, ny = p.y + dy;
  const target = tileAt(state, nx, ny);

  if (dx === 0 && dy === 0) {
    // wait in place
    state.turn++;
    const flare = emberFlareDamage(state);
    const heat = target ? target.heat : 0;
    const heatDmg = heat >= HEAT_DAMAGE_THRESHOLD ? heat - 2 : 0;
    const dmg = flare + heatDmg;
    p.hp = Math.max(0, p.hp - dmg);
    p.stamina = Math.min(p.maxStamina, p.stamina + 1);
    advanceHeat(state);
    if (p.hp <= 0) state.status = 'lost';
    return { moved: false, reason: p.hp <= 0 ? 'lost' : 'wait', damage: dmg, heat, turn: state.turn };
  }

  if (!isWalkable(target)) {
    return { moved: false, reason: 'wall', damage: 0, heat: 0, turn: state.turn };
  }

  p.x = nx; p.y = ny;
  state.turn++;

  // stamina cost (exhaustion costs 2 HP, folded into total damage)
  let exhausted = false;
  if (p.stamina > 0) {
    p.stamina -= 1;
  } else {
    exhausted = true;
  }

  const heat = target!.heat;
  const heatDmg = heat >= HEAT_DAMAGE_THRESHOLD ? heat - 2 : 0;
  const flare = emberFlareDamage(state);
  const dmg = heatDmg + flare + (exhausted ? 2 : 0);
  p.hp = Math.max(0, p.hp - dmg);

  advanceHeat(state);

  if (p.hp <= 0) {
    state.status = 'lost';
    return { moved: true, reason: 'lost', damage: dmg, heat, turn: state.turn };
  }
  if (target!.type === 'exit') {
    state.status = 'won';
    return { moved: true, reason: 'won', damage: dmg, heat, turn: state.turn };
  }
  return { moved: true, reason: exhausted ? 'exhausted' : 'moved', damage: dmg, heat, turn: state.turn };
}

export { MAX_HEAT };
