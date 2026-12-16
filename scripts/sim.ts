/** Plays all-AI games and prints a summary. Usage: npm run sim -- [games=1] [seed=1] [--verbose] */
import { Game } from '../src/core/game';
import { playAiGame } from '../src/core/ai';

const args = process.argv.slice(2).filter(a => !a.startsWith('--'));
const verbose = process.argv.includes('--verbose');
const games = +(args[0] ?? 1);
const seed0 = +(args[1] ?? 1);
const t0 = Date.now();
let turns = 0;
for (let i = 0; i < games; i++) {
  const g = playAiGame(new Game({ seed: seed0 + i, humans: 0 }));
  turns += g.turn;
  if (verbose || games === 1) {
    console.log(`Game seed ${seed0 + i}: ${g.turn} turns`);
    for (const p of [...g.players].sort((a, b) => a.placement - b.placement)) {
      console.log(`  #${p.placement} ${p.name.padEnd(16)} ${p.trainer.padEnd(9)} hp ${String(p.hp).padStart(3)} badge ${p.badge} | ${p.board.map(u => `${u.shiny ? '✨' : ''}${u.card} ${u.atk}/${u.hp}`).join(', ')}`);
    }
  }
}
console.log(`${games} games, avg ${(turns / games).toFixed(1)} turns, ${((Date.now() - t0) / games).toFixed(0)} ms/game`);
