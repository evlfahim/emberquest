import type { RenderState, StepInput } from '../core/index';

/** Map a keyboard key to a core StepInput. Returns null for unmapped keys. */
export function keyToInput(key: string): StepInput | null {
  const k = key.toLowerCase();
  switch (k) {
    case 'arrowup': case 'w': return 'up';
    case 'arrowdown': case 's': return 'down';
    case 'arrowleft': case 'a': return 'left';
    case 'arrowright': case 'd': return 'right';
    case ' ': case 'enter': case 'x': return 'wait';
    default: return null;
  }
}

export interface ReroutePrompt {
  show: boolean;
  reason: string;
  suggestion: StepInput | null;
}

/**
 * Decide whether to show a rerouting prompt.
 * Shows when the heat-aware suggested path's first step differs from the
 * player's last move direction (i.e. the shortest path is no longer optimal).
 */
export function reroutePrompt(
  state: RenderState,
  lastDir: { dx: number; dy: number } | null,
): ReroutePrompt {
  const path = state.suggestedPath;
  if (!path || path.length === 0) {
    return { show: false, reason: 'no path', suggestion: null };
  }
  const next = path[0];
  const dx = next.x - state.player.x;
  const dy = next.y - state.player.y;
  const suggestion: StepInput =
    dy === -1 ? 'up' : dy === 1 ? 'down' : dx === -1 ? 'left' : dx === 1 ? 'right' : 'wait';

  if (lastDir && lastDir.dx === dx && lastDir.dy === dy) {
    return { show: false, reason: 'path matches last direction', suggestion: null };
  }

  const heat = state.heatGrid[next.y]?.[next.x] ?? 0;
  const reason = heat >= 3
    ? `hot tile ahead (heat ${heat}) — reroute suggested`
    : 'heat-aware path suggests a different direction';

  return { show: true, reason, suggestion };
}

/** Attach a keyboard listener to a target; returns a detach function. */
export function attachKeyboard(
  target: { addEventListener: (t: string, cb: (e: { key: string; preventDefault?: () => void }) => void) => void; removeEventListener: (t: string, cb: (e: { key: string; preventDefault?: () => void }) => void) => void },
  onInput: (input: StepInput) => void,
): () => void {
  const handler = (e: { key: string; preventDefault?: () => void }) => {
    const input = keyToInput(e.key);
    if (input) {
      e.preventDefault?.();
      onInput(input);
    }
  };
  target.addEventListener('keydown', handler);
  return () => target.removeEventListener('keydown', handler);
}
