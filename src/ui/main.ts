/** Browser UI: plain TypeScript and DOM, re-rendered from the game state after every action. */
import './style.css';
import { Game, lobbyTypes, type Pairing, type PlayArgs, type Vitals } from '../core/game';
import { trainerArt } from './trainerArt';
import { aiTurn } from '../core/ai';
import { Journal, checksum, type Round, type Step as GameStep } from '../core/journal';
import { Builds, MAX_BUILDS, MAX_CARDS, MAX_NAME, canMark, encode, fileName, type Build } from './builds';
import { logOf, toFile, type GameLog } from '../core/log';
import { MAX_GAMES, dayOf, keepGame, loadHistory, logFileName, ordinal, removeGame, resultText } from './history';
import { recapOf } from './recap';
import { BUILD, clearSave, loadSave, writeSave, type Save } from './save';
import { CARDS, ITEMS, LOBBY_POOL, LOBBY_TYPES, NEUTRAL_TYPES, RULES, TRAINERS, card, isCard, item, trainer, trinket } from '../core/data';
import { CARD_FX, ITEM_FX, TAUGHT_TEXT } from '../core/effects';
import { cardText, magnetText } from '../core/shiny';
import { KEYWORD_NAMES, type CardDef, type CombatEvent, type DeityView, type Fight, type Gems, type HandCard, type ItemDef, type Keyword, type Magnet, type OptionArt, type PType, type Player, type ShopSlot, type Taught, type Unit } from '../core/types';
import { DEITIES, isDeity } from '../core/deity';
import { lastingEffects, type Lasting } from '../core/lasting';
import { TRINKET_FX } from '../core/trinket-fx';
import { leadTypes, alwaysShiny, baseStats, itemExtra, unitKeywords } from '../core/units';
import { GEM, itemSprite, loadSpriteManifest, pokemonSprite } from './sprites';
import { tierGem } from './tier';
import { KEYWORD_RE, keywordNotes, type KeywordNote } from './keywords';
import { REF_RE, cardRefs, type CardRef } from './refs';
import { clearGoing, drawGoing, edgeEffects, edgeIcon, isDrawn, shownEdges, stoneGuard, type Edge, type Emblem } from './edges';
import { presentArt } from './present';
import { siteArt } from './site';
import { backdropCss, sceneClass, spellClass } from './backdrops';
import { crunch, fullness, statCss, statTone } from './stats';

type View = 'title' | 'trainer' | 'recruit' | 'combat' | 'over';
/** `mart`: any Mart card, Pokémon or item (Mela's Starfire). */
type Step = 'discard' | 'target' | 'shop' | 'mart';
interface Flow {
  /** `pending` is a question a Pokémon on the board asks: what to Incinerate. */
  kind: 'unit' | 'item' | 'gem' | 'skill' | 'pending' | 'activate';
  handIdx: number;
  /** The Pokémon whose effect is being aimed. One being played already stands on the board. */
  source?: number;
  args: PlayArgs;
  steps: Step[];
  label: string;
  valid: (u: Unit) => boolean;
  /** The target can be skipped (Magnet Pull: play it on its own instead). */
  optional?: string;
  /** The target can also be a Mart Pokémon ("a Pokémon" items, Gems and aimed TMs). */
  mart?: (s: ShopSlot) => boolean;
  /** A Mart step takes only a Pokémon, not an item (Iono). */
  pokemonOnly?: boolean;
  /** The Mart Pokémon a Mart step can take (Serena: below Badge 6). */
  martOk?: (s: ShopSlot) => boolean;
  /** A discard takes the cards on both sides too. */
  near?: boolean;
}
type Detail =
  | { kind: 'unit'; unit: Unit; where: 'board' | 'hand'; boxed?: number }
  | { kind: 'card'; name: string; bonus?: [number, number]; /** Its Shiny form (a triple's choice). */ shiny?: boolean; gems?: Gems; now?: { atk: number; hp: number; maxHp: number; shiny: boolean; kw: Keyword[]; taught: Taught[]; magnets?: Magnet[] } }
  | { kind: 'item'; name: string }
  | { kind: 'gem' }
  | { kind: 'trinket'; id: string; /** What it costs you, which can be less than it says. */ cost: number; /** Who has it, once it is bought: where it stands now is under its text. */ owner?: Player }
  | { kind: 'move'; from: string; m: number; lvl?: number }
  | { kind: 'option'; from: string; text: string; art?: OptionArt }
  | { kind: 'present'; badge: number; from: string }
  | { kind: 'site'; left: number }
  | { kind: 'trainer'; name: string; /** Whose skill it is, in this game: a count in its text then reads live. */ player?: Player }
  | { kind: 'lasting'; list: Lasting[] };
/** What a card shows in the popup. Actions are the buttons a touch player gets there. */
interface Info { detail: Detail; actions?: Action[]; /** From the player list: the player's name, badge and health go on their trainer's card, their most common type and recent combats under it. */ player?: { title: string; badge: number; health: Vitals }; types?: string[]; fights?: Fight[]; /** Another player's trinkets, by id. */ trinkets?: string[]; /** Another player's Deity, as it stands between fights. */ deity?: DeityView & { /** What it is doing, on its own card. */ text?: string }; /** The cards linked to one on the bench. */ linked?: { cards: HandCard[]; picks: number }; /** The card already shows its full detail, so only explain its keywords. */ kwOnly?: boolean }
interface Action { label: Kid; run: () => void; main?: boolean }

document.head.append(h('style', {}, backdropCss(CARDS.filter(c => !c.clay).map(c => c.types)), statCss()));
const app = document.getElementById('app')!;
/** For testing: `?types=Ground` in the address (or `Ground,Psychic`) only draws games with those types. The seed alone still makes the game. */
const WANT = (new URLSearchParams(location.search).get('types') ?? '').split(',').filter((t): t is PType => (LOBBY_POOL as string[]).includes(t)).slice(0, LOBBY_TYPES);
function newSeed(): number {
  for (;;) {
    const seed = Math.floor(Math.random() * 1e9), drawn = lobbyTypes(seed);
    if (WANT.every(t => drawn.includes(t))) return seed;
  }
}
const ui = {
  view: 'title' as View,
  /** The game ended in a fight, so its last moment stays behind the ending popup. Otherwise the Mart does. */
  endedInFight: false,
  game: null as Game | null,
  seed: newSeed(),
  flow: null as Flow | null,
  toast: '',
  /** Hard mode, for the next game started. A game under way keeps its own. */
  hard: localStorage.getItem('pkm-hard') === 'on',
  /** Trinkets, for the next game started, as hard mode. */
  trinkets: localStorage.getItem('pkm-trinkets') === 'on',
  /** No time limit on turns. Unlike hard mode it isn't part of the game, so it also goes for a game continued. */
  untimed: localStorage.getItem('pkm-timer') === 'off',
  timerEnd: 0,
  mine: null as Pairing | null,
  frame: 0,
  speed: 1,
  /** When the loser of the fight took the hit, or 0 while it is still coming. */
  blow: 0,
  playing: null as number | null,
  log: false,
  /** The Pokédex, open in place of the field and hand. Its filters are kept while it is shut. */
  dex: false,
  /** The rules, open over the title screen. */
  howTo: false,
  /** The match history, over the title screen. */
  history: false,
  dexType: 'All',
  dexTier: 0,
  dexScroll: 0,
  /** The option just picked in a Discover, while it lingers on screen. */
  picked: null as { i: number; at: number; timer: number } | null,
  /** Cards that just came to the hand, out of a Discover or (`gained`) from an effect. `fresh` until something holds them back. */
  arrived: new Map<HandCard, { at: number; gained: boolean; fresh: boolean }>(),
  /** The hand as last shown, so cards an effect added stand out. */
  seen: new Set<HandCard>(),
  /** The Discover on screen, and when it starts to open. `over`: it follows another, so the table is already dimmed. */
  opening: { of: null as object | null, at: 0, over: false },
  /** The choice put aside to look at the table. Nothing can be done there but reading cards. */
  peek: null as object | null,
  /** Boxed cards seen in the hand: 0 while shut, then the time they opened. */
  boxes: new Map<HandCard, number>(),
  money: { turn: 0, now: 0, from: 0, at: 0 },
  name: localStorage.getItem('pkm-name') ?? 'You',
  /** The saved game the title screen offers to continue, and whether it is being replayed now. */
  saved: loadSave() as Save | null,
  restoring: false,
};

// ───────────────────────── saving ─────────────────────────
/** The game and every step taken in it. All the UI's changes to the game go through `take`, so the save can replay them. */
let journal: Journal | null = null;
/** When the game started: its id in the match history. */
let gameId = 0;
/** The game as the match history keeps it, once it is over. It is taken at the last step: "Simulate the rest" plays on without the journal. */
let ended: { log: GameLog; steps: number } | null = null;
function noteEnded() {
  if (!journal || ended?.steps === journal.steps.length) return;
  ended = { log: logOf(journal, gameId, BUILD), steps: journal.steps.length };
  keepGame(ended.log);
}
function take(s: Exclude<GameStep, ['fight']>) { const r = journal!.act(s); persist(); return r; }
function fightStep() { const r = journal!.fight(); persist(); return r; }

/** Worth keeping while you are still in it: alive, or the champion who can still keep going. */
const keepable = (game: Game) => { const p = game.players[0]; return game.phase === 'over' ? game.canKeepGoing(p) : p.alive; };

/** Writes the one save, or removes it once the game is no longer yours to continue. */
function persist() {
  const game = journal?.game;
  if (!game || game !== ui.game) return;
  const p = game.players[0];
  if (!p.alive || game.phase === 'over') noteEnded();
  if (!keepable(game)) return clearSave();
  writeSave({
    ...logOf(journal!, gameId, BUILD), name: journal!.name,
    label: (game.phase === 'trainer' ? 'Choosing a trainer' : `${p.trainer} · Turn ${game.turn} · ${Math.max(0, p.hp)} HP`) + (journal!.hard ? ' · Hard' : '') + (journal!.trinkets ? ' · Trinkets' : ''),
    timerLeft: ui.view === 'recruit' && !game.rested && !ui.untimed ? Math.max(0, ui.timerEnd - Date.now()) : null,
  });
}
// The turn timer's time left is only written on a step, so it is brought up to date as the page goes.
addEventListener('pagehide', persist);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') persist(); });

/** Before a game starts, the Pokédex reads cards through a stand-in: the default rotation and a fresh player. */
let preview: Game | null = null;
const g = () => ui.game ?? (preview ??= new Game({ seed: 0, humans: 1, humanName: 'You', rotation: LOBBY_POOL }));
const me = () => g().players[0];
/** A bot is named after its trainer, so only yours needs adding. */
const fullName = (p: Player) => (p.human ? `${p.name} (${p.trainer})` : p.name);

// ───────────────────────── DOM helper ─────────────────────────
type Kid = Node | string | number | null | undefined | false | Kid[];
function h(tag: string, props: Record<string, unknown> = {}, ...kids: Kid[]): HTMLElement {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = String(v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
    else if (k === 'html') el.innerHTML = String(v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  const add = (k: Kid) => {
    if (k === null || k === undefined || k === false) return;
    if (Array.isArray(k)) k.forEach(add);
    else el.append(k instanceof Node ? k : document.createTextNode(String(k)));
  };
  kids.forEach(add);
  return el;
}

function esc(s: string) { return s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!)); }
/** Keywords and the cards it names are bold: the popup explains them. */
/** Card names first, so "Gem Day" is bold as one item, not as the keyword Gem. */
const BOLD_RE = new RegExp(`${REF_RE.source}|${KEYWORD_RE.source}`, 'g');
function richText(s: string) { return esc(s).replace(BOLD_RE, '<b>$&</b>'); }

/** Saves text as a file on the player's device. */
function saveFile(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  h('a', { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const exportGames = (games: GameLog[]) => saveFile(games.length === 1 ? logFileName(games[0]) : `pkm-games-${dayOf(Date.now())}.json`, toFile(games), 'application/json');

function toast(msg: string) { ui.toast = msg; render(); setTimeout(() => { if (ui.toast === msg) { ui.toast = ''; render(); } }, 2200); }
function act(r: { ok: boolean; error?: string }) {
  if (!r.ok && r.error) toast(r.error);
  // Recoil knocks you out instantly, mid-recruit.
  if (ui.game && (!me().alive || g().phase === 'over')) return showEnding();
  render();
}

// ───────────────────────── cards ─────────────────────────
/** A card's color, and the scene behind it. Clay counts as every type, but looks like itself. */
const hue = (c: CardDef) => (c.clay ? 'Clay' : c.types[0]);
const sceneOf = (c: CardDef) => sceneClass(leadTypes(c.name));
function typeChips(types: string[]) { return h('div', { class: 'types' }, types.map(t => h('span', { class: `type t-${t}` }, t))); }

/** On while the Pokédex is drawn: its art loads as it is scrolled to. */
let lazyArt = false;
/** Tries each source in turn, then falls back to a text placeholder. */
function art(sources: string[], alt: string, missing: string, cls = '') {
  const img = h('img', { class: `sprite ${cls}`, alt, draggable: 'false', decoding: 'sync', loading: lazyArt ? 'lazy' : null }) as HTMLImageElement;
  let i = 0;
  img.onerror = () => { if (++i < sources.length) img.src = sources[i]; else img.replaceWith(h('div', { class: 'sprite missing' }, missing)); };
  img.onload = () => img.classList.toggle('pixel', img.naturalWidth <= 48);
  img.src = sources[0];
  return img;
}
const sprite = (dex: number, shiny: boolean, alt: string) => art(pokemonSprite(dex, shiny), alt, alt.slice(0, 2), dex < 0 ? 'fossil' : undefined);
const itemArt = (name: string) => art(itemSprite(name), name, name === GEM ? '💎' : '🎒', 'item-sprite');

/** The fossils reviving, on the bench's label: each one's picture and the turns left. They take no place on the bench. */
function revivingStrip(p: Player): HTMLElement | null {
  if (!p.reviving.length) return null;
  return h('span', { class: 'prank-strip reviving' }, h('span', { class: 'prank-label', title: 'Fossils you are Reviving. They take no room on your bench.' }, 'Reviving'),
    p.reviving.map((r, i) => {
      const { into } = card(r.fossil).fossil!, when = r.left ? `in ${r.left} turn${r.left === 1 ? '' : 's'}` : 'as soon as your bench has room';
      const more = [r.atk || r.hp ? `+${r.atk}/+${r.hp}` : '', ...r.kw.map(k => KEYWORD_NAMES[k])].filter(Boolean).join(' and ');
      return inspectable(h('span', { class: 'prank-chip', role: 'img', 'aria-label': `${r.fossil}: ${into} comes ${when}` }, sprite(card(r.fossil).dex, false, r.fossil), h('b', {}, r.left || '!')),
        `fossil-${i}-${r.fossil}`, { detail: { kind: 'option', from: r.fossil, text: `${into} comes ${when}.${more ? ` It gets ${more} from the Mart.` : ''}${r.left ? ` Another ${r.fossil} makes it 1 turn sooner.` : ''}` } });
    }));
}

/** What a waiting Prankster item will do, in a few characters. */
/** An item effect still to come, as a chip: the item and what it will do, in a few words. */
interface Waiting { /** None for money: it can come from several cards. */ item?: string; text: string; help?: string }

/** The Pokémon a delayed item will buff, wherever it is now. */
const waitingFor = (p: Player, uid: number) =>
  [...p.board, ...p.hand.flatMap(h => (h.kind === 'unit' ? [h.unit] : []))].find(u => u.uid === uid)?.card ?? p.shop.find(s => s?.uid === uid)?.card;

/** Items used this turn whose effect comes later: at the next combat (Prankster items, Pay Day, Careful Mint), or at the start of the next turn (Quick Claw). */
function waitingItems(p: Player): { combat: Waiting[]; turn: Waiting[] } {
  const combat: Waiting[] = p.prank.map(x => ({ item: x.item, text: x.item === 'X Speed' ? `+${x.atk}/+${x.hp}` : x.item === 'Thick Club' ? 'Double Atk' : 'HP → 1' }));
  const turn: Waiting[] = [];
  for (const l of p.later) {
    if (l.kind === 'payDay') combat.push({ item: 'Pay Day', text: 'Win ₽3 · Tie ₽1' });
    else if (l.kind === 'mint') combat.push({ item: 'Careful Mint', text: `Win: ${waitingFor(p, l.uid) ?? 'it'} +${l.atk}/+${l.hp}` });
    else if (l.kind === 'mintWon') turn.push({ item: 'Careful Mint', text: `${waitingFor(p, l.uid) ?? 'it'} +${l.atk}/+${l.hp}` });
    else turn.push({ item: 'Quick Claw', text: `+${l.atk}/+${l.hp} twice` });
  }
  if (p.goldNext) turn.push({ text: `+₽${p.goldNext}`, help: `You start your next turn with ₽${p.goldNext} more.` });
  return { combat, turn };
}

/** One strip of waiting items; the same item with the same effect shows once, with a count. */
function waitingStrip(label: string, help: string, list: Waiting[]): HTMLElement | null {
  if (!list.length) return null;
  const groups: { w: Waiting; n: number }[] = [];
  for (const w of list) {
    const g = groups.find(o => o.w.item === w.item && o.w.text === w.text);
    if (g) g.n++; else groups.push({ w, n: 1 });
  }
  return h('span', { class: `prank-strip ${label === 'Next turn' ? 'turn' : ''}` },
    h('span', { class: 'prank-label', title: help }, label),
    groups.map(({ w, n }, i) => inspectable(
      h('span', { class: `prank-chip ${w.item ? '' : 'banked'}`, title: w.text }, w.item ? itemArt(w.item) : h('i', { class: 'bank-coin' }), h('span', { class: 'prank-text' }, w.text), n > 1 ? h('b', {}, `×${n}`) : null),
      `waiting-${label}-${i}-${w.item ?? 'money'}`, { detail: w.item ? { kind: 'item', name: w.item } : { kind: 'option', from: label, text: w.help ?? w.text } })));
}

function waitingStrips(p: Player): (HTMLElement | null)[] {
  const { combat, turn } = waitingItems(p);
  return [
    waitingStrip('Next combat', 'These happen once, at your next combat: Prankster items at its start, and the rest when it ends.', combat),
    waitingStrip('Next turn', 'These happen once, at the start of your next turn.', turn),
  ];
}

/** What the strip showed last, so a number that went up can light. */
let lastingSeen: { game: Game | null; was: Map<string, string>; lit: Map<string, number> } = { game: null, was: new Map(), lit: new Map() };
const LASTING_LIT = 900;
/**
 * What lasts for the rest of the game, on the bench's label: short here, in full in its details.
 * The bench stays as it is through a fight, so what the fight adds shows after it.
 */
function lastingStrip(p: Player): HTMLElement | null {
  const list = lastingEffects(p, countsUses(p)), now = Date.now();
  if (lastingSeen.game !== g()) lastingSeen = { game: g(), was: new Map(), lit: new Map() };
  const { was, lit } = lastingSeen;
  for (const l of list) if (was.get(l.key) !== l.value) { was.set(l.key, l.value); lit.set(l.key, now); }
  if (!list.length) return null;
  return inspectable(h('span', { class: 'prank-strip lasting' },
    h('span', { class: 'prank-label' }, h('span', { class: 'lasting-word' }, 'This game '), h('b', {}, `${list.length}`)),
    h('span', { class: 'lasting-chips' }, list.map(l => {
      const at = lit.get(l.key) ?? 0, on = now - at < LASTING_LIT;
      return h('span', { class: `prank-chip ${l.types ? `t-${l.types[0]}` : ''} ${on ? 'lit' : ''}`, style: on ? `animation-delay:${at - now}ms` : null },
        l.key === 'gem' ? itemArt(GEM) : null, h('span', {}, l.name), h('b', {}, l.value));
    }))), 'lasting', { detail: { kind: 'lasting', list } });
}

/** Where a trinket stands for the player who has it, under its text. */
const trinketNow = (p: Player, id: string): HTMLElement | null => { const t = TRINKET_FX[id].now?.(g(), p); return t ? h('p', { class: 'muted' }, t) : null; };
/** The trinkets on a side's label: each by name (by its size on a phone), and in full in its details. */
function trinketStrip(ids: readonly string[], key: string, owner?: Player): HTMLElement | null {
  if (!ids.length) return null;
  return h('span', { class: 'prank-strip trinkets' }, ids.map((id, i) => {
    const t = trinket(id);
    return inspectable(h('span', { class: `prank-chip ${t.type ? `t-${t.type}` : ''}`, 'aria-label': `${t.size} Trinket: ${t.name}` }, h('b', { class: 'trinket-size' }, t.size[0]), h('span', { class: 'prank-text' }, t.name)),
      `trinket-${key}-${i}`, { detail: { kind: 'trinket', id, cost: t.cost, owner: owner ?? me() } });
  }));
}

/** What each Deity chip showed last, so one that grew can light. In a fight, a side's own chips are apart from yours in the Mart. */
let deitySeen: { game: Game | null; was: Map<string, string>; lit: Map<string, number> } = { game: null, was: new Map(), lit: new Map() };
const DEITY_LIT = 900;
/** A player's Deity between fights: asleep, with nothing counted. */
const deityAtRest = (p: Player): DeityView | null => {
  const name = g().deity;
  return name && p.deity ? { name, atk: p.deity[0], hp: p.deity[1], state: 'asleep', left: DEITIES[name].need } : null;
};
const deityState = (d: DeityView, mine: boolean) => (d.state === 'awake' ? 'On the field.' : d.state === 'fainted' ? 'Fainted this combat.' : d.state === 'waiting' ? 'Awake, and waiting for an empty slot on the field.'
  : `Asleep. It joins the fight after ${d.left} ${d.left < DEITIES[d.name].need ? 'more ' : ''}of ${mine ? 'your' : 'their'} Psychic Pokémon faint${d.left === 1 ? 's' : ''}.`);
/**
 * A Deity off the field, on its side's label: its picture, its stats and a dot for each Pokémon that still has to faint.
 * `key` tells the chips apart: yours in the Mart, and each side's in a fight.
 */
function deityChip(d: DeityView | null | undefined, key: string): HTMLElement | null {
  if (!d) return null;
  if (deitySeen.game !== g()) deitySeen = { game: g(), was: new Map(), lit: new Map() };
  const { was, lit } = deitySeen, now = Date.now(), value = `${d.atk}/${d.hp}`;
  if (was.has(key) && was.get(key) !== value) lit.set(key, now);
  was.set(key, value);
  const at = lit.get(key) ?? 0, on = now - at < DEITY_LIT, { need } = DEITIES[d.name], mine = key !== 'fight-foe';
  const el = h('span', { class: `prank-strip deity ${d.state} ${on ? 'lit' : ''}`, role: 'img', 'aria-label': `${d.name}, ${value}. ${deityState(d, mine)}`, style: on ? `animation-delay:${at - now}ms` : null },
    sprite(card(d.name).dex, false, d.name), h('span', { class: 'deity-name' }, d.name), h('b', {}, `${crunch(d.atk)}/${crunch(d.hp)}`),
    h('span', { class: 'deity-dots' }, Array.from({ length: need }, (_, i) => h('i', { class: i < need - d.left ? 'on' : '' }))));
  return inspectable(el, `deity-${key}`, { detail: { kind: 'card', name: d.name, now: { atk: d.atk, hp: d.hp, maxHp: d.hp, shiny: false, kw: CARD_FX[d.name].kw ?? [], taught: [] } }, deity: { ...d, text: deityState(d, mine) } });
}

/** An amount of Pokédollars, for buttons. */
/**
 * The ₽ sign, drawn: system fonts at heavy weights (Segoe UI Black on Windows) have no ₽ glyph, and the
 * fallback shows a bare P. It takes the text colour; screen readers and copying still get "₽".
 */
function rub(): Element {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '0 0 12 16');
  s.setAttribute('class', 'rub');
  s.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', 'M4 15V1.5h3.4a3.4 3.4 0 0 1 0 6.8H1 M1 11.6h7.4');
  s.append(path);
  const t = h('span', { class: 'rub-text' }, '₽');
  return h('span', { class: 'rub-wrap' }, s, t);
}
const coin = (n: number | string) => h('span', { class: 'coin' }, rub(), `${n}`);

/** Only an unusual price is shown: ₽3 is the norm. */
const costCoin = (cost: number) => (cost === RULES.buyCost ? null : h('div', { class: 'cost' }, cost));

/** Atk and HP. `maxHp` is only given in combat, where the heart shows how much is left. */
const statBadges = (atk: number, hp: number, [baseAtk, baseHp]: number[], maxHp = hp) => h('div', { class: 'stats', style: `--full:${fullness(hp, maxHp)}` },
  h('span', { class: `atk ${statTone(atk, baseAtk)}`, 'data-v': atk, 'data-base': baseAtk }, crunch(atk)),
  h('span', { class: `hp ${statTone(hp, baseHp, maxHp)}`, 'data-v': hp, 'data-base': baseHp, 'data-max': maxHp }, crunch(hp)));
/** The stats printed on a card. A Shiny's are doubled. */
const printed = (name: string, shiny?: boolean) => baseStats(name, !!shiny);
/** Colors a badge for the number it shows now, which may be on its way to another. */
function tint(badge: HTMLElement, value = Number(badge.dataset.v)) {
  const to = Number(badge.dataset.v), tone = statTone(value, Number(badge.dataset.base), badge.dataset.max && value === to ? Number(badge.dataset.max) : undefined, to);
  const hurt = Number(badge.dataset.max ?? to) > to;
  badge.classList.toggle('below', hurt || tone === 'below');
  badge.classList.toggle('above', !hurt && tone === 'above');
}
const isWide = (atk: number, hp: number) => (Math.max(atk, hp) > 99 ? 'wide' : '');

/** Compact card for the field: art, tier, lasting effects on its edges and stats. Name, types and text are in the popup. */
function pokemonCard(o: { name: string; atk: number; hp: number; maxHp?: number; key: string; info: Info; shiny?: boolean; kw?: Keyword[]; taught?: readonly Taught[]; magnets?: Magnet[]; cls?: string; /** Over the art but behind the stats and effects. */ cover?: Kid; extra?: Kid; props?: Record<string, unknown>; onBoard?: boolean }) {
  const c = card(o.name), shiny = o.shiny || alwaysShiny(o.name);
  const kws = o.kw ?? CARD_FX[o.name]?.kw ?? [];
  const el = h('div', {
    class: `card poke tb-${hue(c)} ${sceneOf(c)} ${isWide(o.atk, o.hp)} ${shiny ? 'shiny' : ''} ${c.special ? 'special' : ''} ${o.cls ?? ''}`,
    'data-poke': o.name,
    ...o.props,
  },
  sprite(c.dex, shiny, c.name),
  o.cover,
  edgeEffects(o.name, kws, o.taught, o.magnets),
  o.onBoard ? null : tierGem(c.badge, c.special), // Cards on a board don't show their tier.
  c.fossil && !o.atk && !o.hp ? null : statBadges(o.atk, o.hp, printed(o.name, o.shiny), o.maxHp), // A fossil only shows what the Mart gave it.
  o.extra);
  return inspectable(el, o.key, o.info);
}

const turnsLeft = (boxed: number) => { const n = boxed - g().turn; return `${n} turn${n === 1 ? '' : 's'}`; };
/** Boxed: two glass doors shut over the art, held by a Poké Ball clasp that counts down the turns left. */
function boxDoors(boxed?: number) {
  return h('div', { class: 'box', role: 'img', 'aria-label': boxed ? `Boxed, opens in ${turnsLeft(boxed)}` : 'Unboxed' },
    h('i', { class: 'lid' }), h('i', { class: 'base' }, 'Boxed'),
    h('b', { class: 'clasp' }, boxed ? boxed - g().turn : ''));
}

function unitCard(u: Unit, where: 'board' | 'hand', props: Record<string, unknown> = {}, cls = '', actions?: Action[], boxed?: number, opening = false, activate?: HTMLElement) {
  const tr = CARD_FX[u.card]?.training;
  const tally = CARD_FX[u.card]?.tally;
  const prog = tr && !u.done[tr.key] ? h('div', { class: 'prog' }, `${Math.min(u.prog[tr.key] ?? 0, tr.goal)}/${tr.goal}`)
    : tally && where === 'board' ? h('div', { class: 'prog' }, `${(u.prog[tally.key] ?? 0) % tally.goal}/${tally.goal}`) : null;
  const el = pokemonCard({ name: u.card, atk: u.atk, hp: u.hp, shiny: u.shiny, kw: unitKeywords(u), taught: u.taught, magnets: u.magnets, cls, props, onBoard: where === 'board', key: `${where}-${u.uid}`, info: { detail: { kind: 'unit', unit: u, where, boxed }, actions }, cover: boxed || opening ? boxDoors(boxed) : null, extra: [prog] });
  if (where === 'board') el.append(gemChip(u.gems) ?? '');
  if (activate) el.append(activate);
  return el;
}
/** While Expert Belt is aimed, the field and the Mart show what there is to take. */
const gemChip = (gems?: Gems) => (gems && ui.flow?.label === 'Expert Belt'
  ? h('div', { class: 'gem-chip', title: `From ${gems.n} Gem${gems.n > 1 ? 's' : ''}` }, itemArt(GEM), `+${crunch(gems.atk)}/+${crunch(gems.hp)}`) : null);

const itemClass = (d: ItemDef) => (d.kind === 'Type' ? `tb-${d.type} ${spellClass(d.type!)}` : spellClass(d.kind));
/** The item's type on its card: Mart, TM or Gem. */
const typeTag = (t: 'Mart' | 'TM' | 'Gem') => h('div', { class: 'type-tag' }, t);
const presentClass = (badge: number) => `${spellClass('Present')} wrap-${badge}`;

function itemCard(name: string, key: string, cls = '', props: Record<string, unknown> = {}, actions?: Action[], cost: boolean | number = false) {
  const d = item(name);
  const el = h('div', { class: `card item ${itemClass(d)} ${cls}`, ...props },
    itemArt(name),
    typeTag('Mart'),
    tierGem(d.badge),
    cost === false ? null : typeof cost === 'number' && cost < 0
      ? h('div', { class: 'cost recoil-cost', title: `Costs Recoil ${-cost} instead of ₽` }, `${cost}`) // Explorer Kit
      : costCoin(cost === true ? d.cost : cost));
  return inspectable(el, key, { detail: { kind: 'item', name }, actions });
}

function gemCard(key: string, cls = '', props: Record<string, unknown> = {}, actions?: Action[]) {
  const el = h('div', { class: `card item gem ${spellClass('Gem')} ${cls}`, ...props }, itemArt(GEM), typeTag('Gem'));
  return inspectable(el, key, { detail: { kind: 'gem' }, actions });
}

const moveOf = (from: string) => CARD_FX[from].move!;
/** A TM: the Pokémon that gave it, in an item's frame. */
function moveCard(mv: Extract<HandCard, { kind: 'move' }>, key: string, cls = '', props: Record<string, unknown> = {}, actions?: Action[]) {
  const c = card(mv.from);
  const el = h('div', { class: `card item move tb-${hue(c)} ${spellClass('TM')} ${mv.m > 1 ? 'shiny' : ''} ${cls}`, ...props }, sprite(c.dex, mv.m > 1, moveOf(mv.from).name), typeTag('TM'));
  return inspectable(el, key, { detail: { kind: 'move', from: mv.from, m: mv.m, lvl: mv.lvl }, actions });
}

const siteWhen = (left: number) => (left ? `in ${left} turn${left === 1 ? '' : 's'}` : 'at the start of your next turn');
/** An Excavation Site: a dig in the ground, with the turns left on it. */
function siteCard(s: Extract<HandCard, { kind: 'site' }>, key: string, cls = '', props: Record<string, unknown> = {}) {
  const el = h('div', { class: `card item site tb-Ground ${sceneClass(['Ground'])} ${cls}`, 'aria-label': `Excavation Site, opens ${siteWhen(s.left)}`, ...props }, siteArt(), h('b', { class: 'clasp' }, s.left), h('div', { class: 'type-tag' }, 'Excavation'));
  return inspectable(el, key, { detail: { kind: 'site', left: s.left } });
}

function presentCard(p: Extract<HandCard, { kind: 'present' }>, key: string, cls = '', props: Record<string, unknown> = {}, actions?: Action[]) {
  const el = h('div', { class: `card item present ${presentClass(p.badge)} ${cls}`, ...props }, presentArt(p.badge), tierGem(p.badge));
  return inspectable(el, key, { detail: { kind: 'present', badge: p.badge, from: p.from }, actions });
}

// ───────────────────────── full card ─────────────────────────
function evoLines(name: string): string[] {
  const c = card(name);
  if (isDeity(name)) return [];
  const { fossil } = c;
  if (fossil) return [`Revives into ${fossil.into} (${card(fossil.into).atk}/${card(fossil.into).hp}). It never reaches your bench itself.`];
  if (alwaysShiny(name)) return ['Already Shiny: it doesn\'t evolve.'];
  if (CARD_FX[name]?.single) return ['Can\'t be tripled.'];
  const out: string[] = [];
  for (const e of c.evolutions) if (e.method !== 'triple') out.push(`Pair + ${e.method} → ${e.to}`);
  if (!c.special) {
    const r = g().tripleResult(name);
    out.push(`Triple → ${r.map(x => (x.shiny ? `Shiny ${x.to}` : x.to)).join(' or ')}`);
  }
  if (c.from && !c.special) out.unshift(`Evolves from ${c.from}`);
  if (c.special) out.push(`Special form of ${c.specialFrom}. End of the line.`);
  return out;
}

function cardStats(d: Detail & { kind: 'unit' | 'card' }) {
  if (d.kind === 'unit') return { atk: d.unit.atk, hp: d.unit.hp, shiny: d.unit.shiny };
  if (d.now) return d.now;
  const shiny = !!d.shiny || alwaysShiny(d.name), [atk, hp] = baseStats(d.name, shiny);
  return { atk: atk + (d.bonus?.[0] ?? 0), hp: hp + (d.bonus?.[1] ?? 0), shiny };
}

const presentText = (badge: number) => `Discover a Badge ${badge} Pokémon.`;

/** What a growing effect gives right now. In a fight the numbers could be the opponent's, so it isn't shown. */
const myCounter = (k: string) => (k.startsWith('turn:') ? me().turn[k.slice(5)] : me().counters[k]) ?? 0;
const nowText = (name: string, d: Detail) => (d.kind === 'card' && d.now ? '' : CARD_FX[name]?.now?.(myCounter, k => (d.kind === 'unit' ? d.unit.prog[k] ?? 0 : 0), d.kind === 'unit' && d.unit.shiny ? 2 : 1) ?? '');
/** A TM's text; `n` is 2 for one from a Shiny. */
const moveText = (from: string, lvl = 0, n = 1) => moveOf(from).text(myCounter, lvl, n);

/**
 * A trainer skill's text. Elesa's "(5 left!)", Canari's "(20 left!)", Geeta's "(60 left!)", Mallow's and Whitney's "(3 left!)" and Rosa's "(3 turns left!)" count down for the player who has them, in a game. With no player (the
 * Pokédex, choosing a trainer) the count has no meaning, so it is left off. Raifort's and Lisia's turns count down too, until their trinket comes. Geeta's also names the Pokémon you chose, until it arrives.
 */
function skillText(name: string, p?: Player) {
  const t = trainer(name).text, left = /\s*\(\d+ (turns )?left!\)/;
  if (name === 'Jasmine' && p?.skill === name && ui.game) {
    const n = secretsNow(p), list = p.secrets.join(', ').replace(/, ([^,]+)$/, ' and $1');
    return p === me() && p.secrets.length ? `${t} Set: ${list}.` : p !== me() && n ? `${t} ${n} set.` : t;
  }
  if (name === 'Lillie' && p?.skill === name && ui.game) return p.counters.determined ? `${t} (Used.)` : `${t} (₽${ui.game.determination(p)} now!)`;
  if (name === 'Hapu' && p?.skill === name && ui.game && p.trial) return `${t} This turn: ${p.trial}.`;
  if (!left.test(t)) return t;
  if (!p || p.skill !== name || !ui.game) return t.replace(left, '');
  if (name === 'Geeta') {
    const n = ui.game.assessmentLeft(p), mine = p === me() ? p.festival.find(f => f.badge === 7) : undefined;
    return t.replace(left, n ? ` (${n} left!)` : '') + (mine ? ` You chose ${mine.card}${n ? '' : ', which arrives once your bench has room'}.` : '');
  }
  if (RULES.trinkets.trainers[name]) { const n = ui.game.trinketWait(name); return t.replace(left, n ? ` (${n} turn${n === 1 ? '' : 's'} left!)` : ''); }
  if (name === 'Mallow') return t.replace(left, ` (${ui.game.potLeft(p)} left!)`) + (p.pot.length ? ` In the pot: ${p.pot.join(' and ')}.` : '');
  if (name === 'Whitney' && ui.game.bargainDone(p)) return t.replace(left, ' (Done for this turn.)');
  const n = name === 'Whitney' ? ui.game.bargainLeft(p) : name === 'Rosa' ? ui.game.encourageLeft(p) : name === 'Canari' ? ui.game.followerLeft(p) : RULES.highwaySells - ui.game.highway(p);
  return t.replace(left, ` (${n}${name === 'Rosa' ? ` turn${n === 1 ? '' : 's'}` : ''} left!)`);
}

/** How many Secrets a player has set (Jasmine). In a fight, the ones still to happen after the frame shown: the player already has only what the whole fight left. */
function secretsNow(p: Player): number {
  const pr = ui.view === 'combat' ? ui.mine : null, side = pr?.a === p.id ? 0 : pr?.b === p.id ? 1 : null;
  return p.secrets.length + (pr && side !== null ? pr.result.frames.slice(ui.frame + 1).filter(f => f.ev.t === 'secret' && f.ev.side === side).length : 0);
}

/** What a skill costs this player now, if it is still theirs (Ability Capsule swaps it). */
const priceNow = (p: Player, name: string) => (ui.game && p.skill === name ? ui.game.skillCost(p) : undefined);

const magnetsOf = (d: Detail): readonly Magnet[] => (d.kind === 'unit' ? d.unit.magnets : d.kind === 'card' ? d.now?.magnets : undefined) ?? [];
/** The cards merged onto a Pokémon, the same ones together, with the text each one brought. */
function magnetLines(magnets: readonly Magnet[]): HTMLElement[] {
  const n = new Map<string, { m: Magnet; k: number }>();
  for (const m of magnets) { const key = `${m.card}${m.shiny}`, had = n.get(key); if (had) had.k++; else n.set(key, { m, k: 1 }); }
  return [...n.values()].map(({ m, k }) => {
    const text = magnetText(m.card, m.shiny);
    return h('p', { html: `<b>Merged:</b> ${m.shiny ? 'Shiny ' : ''}${esc(m.card)}${k > 1 ? ` ×${k}` : ''}${text ? `. ${richText(text)}` : ''}` });
  });
}

function detailBody(d: Detail): HTMLElement {
  if (d.kind === 'present') {
    return h('div', {}, h('h3', {}, 'Present'), h('div', { class: 'muted' }, d.from === 'Excavation Site' ? 'From an Excavation Site' : `From evolving ${d.from}`),
      h('p', { html: richText(presentText(d.badge)) }),
      h('p', { class: 'muted' }, 'Keep it as long as you like. Its Badge stays the same.'));
  }
  if (d.kind === 'site') {
    return h('div', {}, h('h3', {}, 'Excavation Site'), h('p', { html: richText(`Opens ${siteWhen(d.left)}. You get a random Shiny Pokémon of your Badge or lower, of any type in this game, and a Present.`) }),
      h('p', { class: 'muted' }, 'It can\'t be played or discarded. Every time you Excavate, it opens 1 turn sooner.'));
  }
  if (d.kind === 'trainer') {
    const t = trainer(d.name);
    return h('div', {}, h('h3', {}, t.name), h('div', { class: 'muted' }, `${t.type ?? 'Neutral'} · ${t.kind === 'active' ? `Active · Costs ${(d.player && priceNow(d.player, d.name)) ?? t.cost}` : t.kind === 'passive' ? 'Passive' : 'Start of game'} · ${t.armor} armor`),
      h('p', { html: `<b>${esc(t.skill)}:</b> ${richText(skillText(t.name, d.player))}` }));
  }
  if (d.kind === 'gem') {
    const p = me();
    return h('div', {}, h('h3', {}, 'Gem'), h('div', { class: 'muted' }, 'Gem item'), h('p', {}, `Give a Pokémon +${1 + p.gemBonus[0]}/+${1 + p.gemBonus[1]}.`));
  }
  if (d.kind === 'lasting') return h('div', {}, h('h3', {}, 'This game'), h('div', { class: 'muted' }, 'Lasts for the rest of the game'), h('div', { class: 'lasting-list' }, d.list.map(l => h('p', {}, h('b', {}, `${l.name}: `), l.text))));
  if (d.kind === 'option' && d.art) return h('div', {}, d.art.name ? h('h3', {}, d.art.name) : null, h('p', { html: richText(d.text) })); // The ribbon names the card, and the picture is the option's own.
  if (d.kind === 'option' && skillArt(d.from)) return h('div', {}, h('p', { html: richText(d.text) })); // The skill's portrait names it.
  if (d.kind === 'option') return h('div', {}, h('h3', {}, d.from), h('p', { html: richText(d.text) }));
  if (d.kind === 'move') {
    const mv = moveOf(d.from);
    return h('div', {}, h('h3', {}, mv.name), h('div', { class: 'muted' }, `TM item · From ${d.m > 1 ? 'Shiny ' : ''}${d.from}`),
      h('p', { html: richText(moveText(d.from, d.lvl, d.m)) }),
      h('p', { class: 'muted' }, 'Counts as an item used. Lost at the end of the turn if you don\'t use it.'));
  }
  if (d.kind === 'trinket') {
    const t = trinket(d.id);
    return h('div', {}, h('h3', {}, t.name), h('div', { class: 'muted' }, `${t.size} Trinket · ${t.type ?? 'Neutral'}`), h('p', { html: richText(t.text) }),
      d.owner ? trinketNow(d.owner, d.id) : d.cost < t.cost ? h('p', { class: 'muted' }, `₽${t.cost - d.cost} off: you have fewer than ${RULES.trinkets.inType[t.size]} ${t.type} Pokémon.`) : null);
  }
  if (d.kind === 'item') {
    const i = item(d.name);
    return h('div', {}, h('h3', {}, i.name), h('div', { class: 'muted' }, `Mart item · ${i.kind === 'Type' ? i.type : i.kind} · Costs ${i.cost}`),
      h('p', { html: richText(i.text) }),
      itemExtra(me()).some(Boolean) && /\+\d/.test(i.text) ? h('p', {}, `Your Mart items give an extra +${itemExtra(me()).join('/+')}.`) : null,
      i.kind === 'Evolution' ? h('p', { class: 'muted' }, 'Used automatically when you own 2 copies of a Pokémon that uses it.') : null);
  }
  const name = d.kind === 'unit' ? d.unit.card : d.name;
  const c = card(name);
  const u = d.kind === 'unit' ? d.unit : null;
  const gems = d.kind === 'unit' ? d.unit.gems : d.gems;
  const { atk, hp, shiny } = cardStats(d);
  const base = printed(name, shiny);
  const tr = CARD_FX[name]?.training;
  const extraKw = u || (d.kind === 'card' && d.now) ? (u ? u.kw : (d as { now: { kw: Keyword[] } }).now.kw).filter(k => !(CARD_FX[name]?.kw ?? []).includes(k)) : [];
  return h('div', {},
    h('h3', {}, (shiny ? '✨ Shiny ' : '') + c.name),
    h('div', { class: 'detail-row' }, typeChips(c.clay ? ['Clay'] : c.types), c.special ? h('span', { class: 'muted' }, 'Special form') : null),
    atk !== base[0] || hp !== base[1] ? h('div', { class: 'muted' }, `Base ${base[0]}/${base[1]}`) : null,
    Math.max(atk, hp) > 999 ? h('div', { class: 'muted' }, `Exactly ${atk.toLocaleString('en')}/${hp.toLocaleString('en')}`) : null, // The badges shorten it.
    d.kind === 'unit' && d.boxed ? h('p', { class: 'boxed-note' }, h('b', {}, 'Boxed: '), `opens at the start of turn ${d.boxed} (in ${turnsLeft(d.boxed)}).`) : null,
    h('p', { html: richText(cardText(name, shiny)) }),
    CARD_FX[name]?.move ? h('p', { class: 'tm-note', html: `<b>${esc(CARD_FX[name].move!.name)} (TM):</b> ${richText(moveText(name, u?.prog.lvl ?? 0, shiny ? 2 : 1))}` }) : null,
    nowText(name, d) ? h('p', { class: 'now' }, nowText(name, d)) : null,
    u && (u.temp.atk || u.temp.hp || u.temp.kw.length) ? h('p', {}, h('b', {}, 'Until your next turn: '), [u.temp.atk || u.temp.hp ? `+${u.temp.atk}/+${u.temp.hp}` : '', ...u.temp.kw.map(k => KEYWORD_NAMES[k])].filter(Boolean).join(', ')) : null,
    gems ? h('p', { class: 'from-gems' }, h('b', {}, 'From Gems: '), `+${crunch(gems.atk)}/+${crunch(gems.hp)} (${gems.n} Gem${gems.n > 1 ? 's' : ''})`) : null,
    extraKw.length ? h('p', {}, h('b', {}, 'Gained: '), extraKw.map(k => KEYWORD_NAMES[k]).join(', ')) : null,
    u?.taught.length ? h('p', {}, h('b', {}, 'Taught: '), u.taught.map(t => TAUGHT_TEXT[t]).join(' ')) : null,
    magnetLines(magnetsOf(d)),
    tr && !(d.kind === 'card' && d.now) ? h('p', {}, h('b', {}, 'Training: '), u?.done[tr.key] ? 'complete' : `${Math.min(u?.prog[tr.key] ?? 0, tr.goal)}/${tr.goal} (${tr.label})`) : null,
    h('ul', { class: 'evo' }, evoLines(name).map(l => h('li', {}, l))),
  );
}

/** The Pokémon with this uid, wherever the player can see it, and the place it has there. */
function whereIs(uid: number | undefined): { name: string; shiny: boolean; at: Landing } | null {
  const u = me().board.find(x => x.uid === uid), s = me().shop.find(x => x && x.uid !== undefined && x.uid === uid);
  // A Pokémon in the hand (Raikou's choice): it is found by its card.
  const hc = me().hand.find(x => x.kind === 'unit' && x.unit.uid === uid);
  return uid === undefined ? null : u ? { name: u.card, shiny: u.shiny, at: u.uid } : s ? { name: s.card, shiny: alwaysShiny(s.card), at: `slot-${s.id}` }
    : hc?.kind === 'unit' ? { name: hc.unit.card, shiny: hc.unit.shiny, at: hc } : null;
}

const RELOAD = '<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M52 26A21 21 0 0 0 14 20M12 38a21 21 0 0 0 38 6M14 8v13h13M50 56V43H37" stroke="#10131c" stroke-width="12"/><path d="M52 26A21 21 0 0 0 14 20M12 38a21 21 0 0 0 38 6M14 8v13h13M50 56V43H37" stroke="#7fd4ff" stroke-width="6.5"/></g></svg>';
const CHAIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke-linecap="round"><path d="M10 14a4.2 4.2 0 0 0 6 0l3-3a4.2 4.2 0 0 0-6-6l-1.2 1.2M14 10a4.2 4.2 0 0 0-6 0l-3 3a4.2 4.2 0 0 0 6 6l1.2-1.2" stroke="#10131c" stroke-width="5.5"/><path d="M10 14a4.2 4.2 0 0 0 6 0l3-3a4.2 4.2 0 0 0-6-6l-1.2 1.2M14 10a4.2 4.2 0 0 0-6 0l-3 3a4.2 4.2 0 0 0 6 6l1.2-1.2" stroke="#ff9ad5" stroke-width="2.4"/></g></svg>';
const CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#f2f5fa" stroke="#10131c" stroke-width="2.5"/><path d="M12 6.5V12l4 2.5" fill="none" stroke="#10131c" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/** The picture of one option of a Choose One: what it acts on, and over it what that gets. */
function optionArt(a: OptionArt): HTMLElement {
  const trio = (els: HTMLElement[]) => h('div', { class: `opt-group n${els.length}` }, els);
  const ball = () => itemArt('Poké Ball');
  const target = a.of === 'target' ? whereIs(a.uid) : null;
  const field = me().board.slice(0, 3).map(u => sprite(card(u.card).dex, u.shiny, u.card));
  const main = a.of === 'gem' ? itemArt(GEM)
    : a.of === 'item' ? itemArt(a.item!)
    : a.of === 'items' ? trio(['X Attack', 'Potion', 'Poké Doll'].map(itemArt))
    : a.of === 'keyword' ? edgeIcon(KEYWORD_NAMES[a.keyword!])!
    : a.of === 'token' ? sprite(card(a.token!).dex, false, a.token!)
    : a.of === 'field' ? (field.length ? trio(field) : ball())
    : a.of === 'target' ? (target ? sprite(card(target.name).dex, target.shiny, target.name) : ball())
    : a.of === 'reroll' ? h('i', { class: 'opt-reload', html: RELOAD })
    : a.of === 'money' ? h('i', { class: 'opt-coin' }, rub())
    : h('div', { class: 'opt-ball' }, ball(), h('b', {}, '?'));
  const [atk, hp] = a.stats ?? [0, 0];
  return h('div', { class: `full-art small opt-art of-${a.of} ${a.type ? `t-${a.type}` : ''}`, 'aria-hidden': 'true' }, main,
    atk || hp ? h('div', { class: 'stats' }, atk ? h('span', { class: 'atk' }, `+${atk}`) : null, hp ? h('span', { class: 'hp' }, `+${hp}`) : null) : null,
    a.plus ? h('b', { class: 'opt-times' }, `+${a.plus}`) : (a.times ?? 1) > 1 ? h('b', { class: 'opt-times' }, `×${a.times}`) : null,
    a.later ? h('i', { class: 'opt-later', html: CLOCK }) : null,
    a.type ? typeChips([a.type]) : null);
}

/** A trainer's skill portrait, when `name` is a trainer with one. */
const skillArt = (name: string) => (TRAINERS.some(t => t.name === name) ? trainerArt('skills', name) : undefined);

/** The full detail view: used in the popup and wherever the player picks a card. */
function fullCard(d: Detail, cls = '', props: Record<string, unknown> = {}) {
  const body = detailBody(d);
  body.className = 'full-body';
  if (d.kind === 'unit' || d.kind === 'card') {
    const c = card(d.kind === 'unit' ? d.unit.card : d.name);
    const st = cardStats(d);
    return h('div', { class: `full tb-${hue(c)} ${sceneOf(c)} ${isWide(st.atk, st.hp)} ${st.shiny ? 'shiny' : ''} ${c.special ? 'special' : ''} ${cls}`, ...props },
      tierGem(c.badge, c.special),
      h('div', { class: 'full-art' }, sprite(c.dex, st.shiny, c.name)),
      body,
      c.fossil && !st.atk && !st.hp ? null : statBadges(st.atk, st.hp, printed(c.name, st.shiny), d.kind === 'card' ? d.now?.maxHp : undefined));
  }
  if (d.kind === 'option' && d.art) {
    const c = isCard(d.from) ? card(d.from) : null, i = c ? null : ITEMS.find(x => x.name === d.from);
    const trained = TRAINERS.find(t => t.name === d.from)?.type; // A trainer's skill: Jasmine's Secrets.
    const look = trained ? `tb-${trained}` : d.art.type ? `tb-${d.art.type} ${sceneClass([d.art.type])}` : c ? `tb-${hue(c)} ${sceneOf(c)}` : i ? itemClass(i) : '';
    return h('div', { class: `full opt ${look} ${cls}`, ...props }, optionArt(d.art), body);
  }
  if (d.kind === 'trinket') {
    const { type } = trinket(d.id);
    if (d.owner) return h('div', { class: `full opt trinket ${type ? `tb-${type}` : ''} ${cls}`, ...props }, body);
    return h('div', { class: `full opt trinket ${type ? `tb-${type}` : ''} ${cls}`, ...props }, h('div', { class: 'trinket-cost', 'aria-label': `Costs ₽${d.cost}` }, `₽${d.cost}`), body);
  }
  const skillSrc = d.kind === 'option' ? skillArt(d.from) : undefined;
  if (skillSrc) {
    // A trainer skill's choice (Briar's Educated Guess): its portrait is the art.
    const type = trainer((d as { from: string }).from).type;
    return h('div', { class: `full opt ${type ? `tb-${type}` : ''} ${cls}`, ...props },
      h('div', { class: 'full-art small opt-art opt-skill', 'aria-hidden': 'true' }, h('img', { src: skillSrc, alt: '', draggable: 'false' })), body);
  }
  if (d.kind === 'move' || (d.kind === 'option' && isCard(d.from))) {
    const c = card(d.from);
    return h('div', { class: `full tb-${hue(c)} ${d.kind === 'move' ? `${spellClass('TM')} ${d.m > 1 ? 'shiny' : ''}` : sceneOf(c)} ${cls}`, ...props }, h('div', { class: 'full-art small' }, sprite(c.dex, d.kind === 'move' && d.m > 1, c.name)), body);
  }
  const type = d.kind === 'trainer' ? trainer(d.name).type : null;
  const look = d.kind === 'lasting' ? (d.list.length > 4 ? 'wide-list' : '') : d.kind === 'item' ? itemClass(item(d.name)) : d.kind === 'present' ? presentClass(d.badge) : d.kind === 'site' ? `tb-Ground ${sceneClass(['Ground'])}` : d.kind === 'gem' ? spellClass('Gem') : type ? `tb-${type}` : '';
  return h('div', { class: `full ${look} ${cls}`, ...props },
    d.kind === 'item' ? tierGem(item(d.name).badge) : d.kind === 'present' ? tierGem(d.badge) : null,
    d.kind === 'trainer' || d.kind === 'option' || d.kind === 'lasting' ? null : h('div', { class: 'full-art small' }, d.kind === 'present' ? presentArt(d.badge) : d.kind === 'site' ? siteArt() : itemArt(d.kind === 'item' ? d.name : GEM)), body);
}

// ───────────────────────── Pokédex ─────────────────────────
const DEX_TYPES: PType[] = ['Fire', 'Water', 'Grass', 'Fighting', 'Dark', 'Normal', 'Dragon', 'Flying', 'Electric', 'Steel', 'Bug', 'Psychic', 'Ground'];

function showDex(on: boolean) {
  ui.dex = on;
  ui.flow = null;
  closePop();
  render();
}

/** Every card in this game's rotation, by badge: Pokémon first, then items. */
function dexPanel() {
  const t = ui.dexType, tier = ui.dexTier;
  const inPlay = (type: PType) => g().rotation.includes(type) || NEUTRAL_TYPES.includes(type);
  const pokemon = CARDS.filter(c => g().inRotation(c.name) && (t === 'All' || (leadTypes(c.name) as string[]).includes(t))); // Clay is under Ground, not under every type.
  const items = ITEMS.filter(i => (i.kind === 'Neutral' || (i.kind === 'Type' && inPlay(i.type!))) && (t === 'All' || t === 'Items' || i.type === t));
  const filter = (label: string | number, on: boolean, pick: () => void, cls = '') =>
    h('button', { class: `small ${on ? 'on' : ''} ${cls}`, 'aria-pressed': String(on), onclick: () => { pick(); ui.dexScroll = 0; render(); } }, label);

  lazyArt = true;
  const sections = [1, 2, 3, 4, 5, 6, 7].filter(n => !tier || n === tier).map(n => {
    const cards = [
      ...pokemon.filter(c => c.badge === n).map(c => dexCard(c.name)),
      ...items.filter(i => i.badge === n).map(i => itemCard(i.name, `dex-item-${i.name}`, '', {}, undefined, true)),
    ];
    return cards.length ? h('section', {}, h('h4', {}, `Badge ${n}`), h('div', { class: 'row' }, cards)) : null;
  }).filter(Boolean);
  lazyArt = false;

  return h('div', { class: 'dex' }, plannerPanel(),
    h('div', { class: 'dex-filters' },
      h('div', { role: 'group', 'aria-label': 'Type' }, ['All', ...DEX_TYPES, 'Items'].map(x => filter(x, t === x, () => { ui.dexType = x; }))),
      h('div', { role: 'group', 'aria-label': 'Badge' }, [0, 1, 2, 3, 4, 5, 6, 7].map(n => filter(n ? `Badge ${n}` : 'All Badges', tier === n, () => { ui.dexTier = n; })))),
    h('div', { class: 'dex-list', onscroll: (e: Event) => { ui.dexScroll = (e.target as HTMLElement).scrollTop; if (pop?.pinned) closePop(); } },
      sections.length ? sections : h('p', { class: 'muted' }, 'No cards match these filters.')),
    planDialog());
}

// ───────────────────────── build planner ─────────────────────────
// docs/build-planner.md. It only reads the game, so nothing here needs `take`. What it changes in the Pokédex is
// swapped in place, not rendered: the card list keeps its place and its pictures.
const builds = new Builds(localStorage);
const SHORT = 560; // The same height as the phone layout in style.css.
const plan = {
  open: true, list: innerHeight > SHORT,
  /** Where the menu to switch builds is open. */
  menu: null as 'dex' | 'mart' | null,
  dialog: null as { kind: 'export'; title: string; code: string; file: string } | { kind: 'import'; text: string; msg?: { ok: boolean; text: string } } | null,
};
/** The selected build's cards glow in the Mart, as last saved. */
const wanted = (name: string) => !!builds.selected?.cards.includes(name);
/** Its type isn't in this game. Before a game, the Pokédex has every card. */
const away = (name: string) => !!ui.game && !g().inRotation(name);
const ribbon = () => h('i', { class: 'bp-flag', role: 'img', 'aria-label': 'In the build' });
const planSprite = (name: string) => sprite(card(name).dex, alwaysShiny(name), name);

let noteTimer = 0;
/** Good news from the planner. It lives outside the app, so it needs no render. */
function note(msg: string, cls = 'good') {
  document.querySelector('.toast.of-plan')?.remove();
  clearTimeout(noteTimer);
  const el = document.body.appendChild(h('div', { class: `toast of-plan ${cls}`, role: 'status' }, msg));
  noteTimer = window.setTimeout(() => el.remove(), 2200);
}

/** Runs a change to the builds, shows it, and says so when the browser won't keep it. */
function planned(change: () => void, msg = '') {
  const kept = builds.stored;
  change();
  showPlan();
  if (kept && !builds.stored) note('This browser isn’t keeping your builds: they last until you close the page.', 'bad');
  else if (msg) note(msg);
}

/** Runs a redraw, then gives the planner's lists their place back and the focus to the control that had it. */
const PLAN_LISTS = ['.bp-drawer ul', '.bp-menu'];
let planShown = { active: null as number | null, list: false, menu: false };
function keepPlan(redraw: () => void) {
  const tops = PLAN_LISTS.map(q => app.querySelector(q)?.scrollTop ?? 0);
  const was = document.activeElement, focus = was instanceof HTMLElement ? was.dataset.focus : undefined;
  const range = was instanceof HTMLInputElement && focus ? [was.selectionStart, was.selectionEnd] as const : null;
  redraw();
  placeMenu();
  PLAN_LISTS.forEach((q, i) => { const l = app.querySelector(q); if (l) l.scrollTop = tops[i]; });
  const now = { active: builds.active, list: !!app.querySelector('.bp-drawer'), menu: !!app.querySelector('.bp-menu') };
  if (now.list && (!planShown.list || now.active !== planShown.active)) reveal('.bp-drawer ul', '.bp-row.active');
  if (now.menu && !planShown.menu) {
    reveal('.bp-menu', '.bp-pick.active');
    (app.querySelector<HTMLElement>('.bp-pick.active') ?? app.querySelector<HTMLElement>('.bp-pick'))?.focus({ preventScroll: true });
  } else if (focus && was !== document.activeElement) {
    const el = app.querySelector<HTMLElement>(`[data-focus="${focus}"]`);
    el?.focus({ preventScroll: true });
    if (range && el instanceof HTMLInputElement) el.setSelectionRange(...range);
  }
  planShown = now;
}
/** The menu opens under its chip, kept inside its panel. On a phone the Mart's chip stands on its side, so style.css places it. */
function placeMenu() {
  const menu = app.querySelector<HTMLElement>('.bp-menu'), box = menu?.parentElement;
  if (!menu || !box || innerHeight <= SHORT) return;
  const left = box.querySelector('.bp-chip')!.getBoundingClientRect().left - box.getBoundingClientRect().left;
  menu.style.left = `${Math.max(12, Math.min(left, box.clientWidth - menu.offsetWidth - 12))}px`;
}
/** Scrolls only the list itself, and only as far as needed. */
function reveal(list: string, row: string) {
  const l = app.querySelector(list), r = l?.querySelector(row);
  if (!l || !r) return;
  const a = l.getBoundingClientRect(), b = r.getBoundingClientRect();
  if (b.top < a.top) l.scrollTop -= a.top - b.top + 4;
  else if (b.bottom > a.bottom) l.scrollTop += b.bottom - a.bottom + 4;
}

/** Shows the planner as it is now: in place in the Pokédex, and with a render in the Mart. */
function showPlan() {
  const dex = app.querySelector<HTMLElement>('.dex');
  if (!dex) return render();
  keepPlan(() => {
    dex.querySelector('.planner')!.replaceWith(plannerPanel());
    dex.querySelector('.bp-dialog-back')?.remove();
    const d = planDialog();
    if (d) dex.append(d);
    dex.querySelectorAll<HTMLElement>('.dex-list [data-mark]').forEach(dressDexCard);
  });
}

function mark(name: string) {
  if (!builds.draft.cards.includes(name) && builds.full) return note(`The build is full: ${MAX_CARDS} Pokémon at most.`, 'bad');
  planned(() => builds.toggle(name));
}
/** A Pokémon in the Pokédex. A click marks it; on a touch screen, where a tap opens its details, a button there does. */
function dexCard(name: string) {
  const c = card(name), info: Info = { detail: { kind: 'card', name } };
  if (!canMark(name)) return pokemonCard({ name, atk: c.atk, hp: c.hp, key: `dex-${name}`, info });
  const el = pokemonCard({ name, atk: c.atk, hp: c.hp, key: `dex-${name}`, info, props: { 'data-mark': name, onclick: () => mark(name) } });
  dressDexCard(el);
  return el;
}
function dressDexCard(el: HTMLElement) {
  const name = el.dataset.mark!, on = builds.draft.cards.includes(name);
  el.classList.toggle('bp-marked', on);
  el.classList.toggle('bp-locked', !on && builds.full);
  const flag = el.querySelector('.bp-flag');
  if (on && !flag) el.append(ribbon()); else if (!on) flag?.remove();
  infos.set(el, { detail: { kind: 'card', name }, actions: [{ label: on ? 'Unmark' : 'Mark for build', run: () => mark(name), main: !on }] });
}

const minis = (cards: string[]) => h('span', { class: 'bp-minis' }, Array.from({ length: MAX_CARDS }, (_, i) =>
  (cards[i] ? h('span', { class: `bp-mini tb-${hue(card(cards[i]))} ${away(cards[i]) ? 'away' : ''}`, title: cards[i] }, planSprite(cards[i])) : h('span', { class: 'bp-mini empty' }))));

/** How many cards in the Mart now belong to a build. */
const hereNow = (b: Build) => me().shop.filter(s => s && b.cards.includes(s.card)).length;

function toggleMenu(where: 'dex' | 'mart') {
  plan.menu = plan.menu === where ? null : where;
  closePop();
  showPlan();
}
/** Takes the menu away without a redraw, so whatever is under the pointer stays. */
function shutMenu(refocus = false) {
  plan.menu = null;
  planShown.menu = false;
  app.querySelector('.bp-menu')?.remove();
  const open = app.querySelector<HTMLElement>('.bp-open');
  open?.setAttribute('aria-expanded', 'false');
  if (refocus) open?.focus({ preventScroll: true });
}
/** The gold chip: names the selected build, and opens the menu to switch to another. */
function buildChip(where: 'dex' | 'mart') {
  const on = builds.selected;
  return h('span', { class: `bp-chip ${on ? '' : 'none'}` },
    h('button', { class: 'bp-open', 'data-focus': 'chip', 'aria-haspopup': 'menu', 'aria-expanded': String(plan.menu === where), title: on ? `${on.name}: press to switch builds` : 'Choose a build', onclick: () => toggleMenu(where) },
      on ? [h('i'), h('span', { class: 'bp-chip-name' }, on.name), where === 'mart' ? h('span', { class: 'bp-here-n' }, `${hereNow(on)} here`) : builds.dirty ? h('span', {}, '· Edited') : null] : 'Choose a build',
      h('span', { class: 'bp-caret', 'aria-hidden': 'true' }, '▾')),
    on ? h('button', { class: 'bp-unselect', 'aria-label': 'Unselect the build', title: 'Unselect', onclick: () => planned(() => builds.unselect()) }, '✕') : null);
}
function buildMenu(where: 'dex' | 'mart') {
  if (plan.menu !== where) return null;
  return h('ul', { class: 'bp-menu', role: 'menu', 'aria-label': 'Switch build' }, builds.builds.map(b => {
    const n = where === 'mart' ? hereNow(b) : 0, on = b.id === builds.active;
    return h('li', { role: 'none' }, h('button', { class: `bp-pick ${on ? 'active' : ''}`, role: 'menuitemradio', 'aria-checked': String(on), onclick: () => { shutMenu(true); planned(() => builds.select(b.id)); } },
      h('span', { class: 'bp-pick-name' }, b.name), where === 'mart' ? h('span', { class: `bp-here ${n ? '' : 'none'}` }, `${n} here`) : null, minis(b.cards)));
  }));
}

function plannerHead() {
  const on = builds.selected, n = builds.draft.cards.length;
  return h('header', { class: 'bp-head' },
    h('button', { class: 'bp-toggle', 'data-focus': 'toggle', 'aria-expanded': String(plan.open), onclick: () => { plan.open = !plan.open; plan.menu = null; showPlan(); } }, h('i', {}, plan.open ? '▾' : '▸'), ' Build planner'),
    h('span', { class: `bp-count ${builds.full ? 'at-max' : ''}` }, `${n} / ${MAX_CARDS}`),
    builds.builds.length ? buildChip('dex') : null,
    on ? null : h('span', { class: 'muted bp-hint' }, `${builds.builds.length ? 'or mark' : 'Mark'} up to ${MAX_CARDS} Pokémon below`),
    h('button', { class: `small bp-saved ${plan.open && plan.list ? 'on' : ''}`, 'data-focus': 'list', 'aria-pressed': String(plan.open && plan.list), onclick: () => { plan.list = !(plan.open && plan.list); plan.open = true; plan.menu = null; showPlan(); } },
      'Saved builds ', h('b', {}, `${builds.builds.length} / ${MAX_BUILDS}`)),
    buildMenu('dex'));
}
function plannerPanel() {
  const { name, cards } = builds.draft;
  const save = h('button', { class: 'small bp-save', 'data-focus': 'save', disabled: !builds.canSave, onclick: () => { const fresh = !builds.selected; planned(() => builds.save(), fresh ? 'Saved, and selected.' : 'Saved.'); } }, 'Save');
  // Typing only touches the header and Save, so the field itself is never replaced.
  const typed = (e: Event) => { builds.rename((e.target as HTMLInputElement).value); save.toggleAttribute('disabled', !builds.canSave); app.querySelector('.bp-head')?.replaceWith(plannerHead()); };
  const small = (label: string, focus: string, off: boolean, run: () => void, cls = '') => h('button', { class: `small ${cls}`, 'data-focus': focus, disabled: off, onclick: run }, label);
  return h('section', { class: 'planner', 'aria-label': 'Build planner' }, plannerHead(),
    plan.open ? h('div', { class: 'bp-body' },
      h('div', { class: 'bp-slots' }, Array.from({ length: MAX_CARDS }, (_, i) => {
        const n = cards[i];
        if (!n) return h('div', { class: 'bp-slot empty' });
        return h('button', { class: `bp-slot tb-${hue(card(n))} ${away(n) ? 'away' : ''}`, 'aria-label': `Unmark ${n}`, title: `${n}${away(n) ? ' (not in this game)' : ''}: press to unmark`, onclick: () => mark(n) }, planSprite(n), h('b', { class: 'bp-x' }, '✕'));
      })),
      h('div', { class: 'bp-form' },
        h('label', { class: 'bp-name' }, h('span', {}, 'Name'), h('input', { 'data-focus': 'name', placeholder: 'Name this build', maxlength: MAX_NAME, value: name, oninput: typed, onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.isComposing) save.click(); } })),
        save,
        small('Duplicate', 'duplicate', !builds.selected || !builds.roomForBuild, () => planned(() => builds.duplicate(), 'Duplicated, and selected.')),
        small('Export', 'export', !cards.length, () => exportBuild({ name: name.trim() || 'Untitled', cards }), 'ghost'),
        small('Clear', 'clear', !cards.length, () => planned(() => builds.clear()), 'ghost'))) : null,
    plan.open && plan.list ? buildList() : null);
}

function buildList() {
  return h('div', { class: 'bp-drawer' },
    h('ul', { 'aria-label': 'Saved builds' }, builds.builds.length ? builds.builds.map(b => {
      const on = b.id === builds.active;
      let armed = 0;
      const del = h('button', { class: 'small ghost bp-del', onclick: () => {
        if (armed) { clearTimeout(armed); return planned(() => builds.remove(b.id), 'Deleted.'); }
        del.textContent = 'Delete it?'; del.classList.add('armed');
        armed = window.setTimeout(() => { armed = 0; del.textContent = 'Delete'; del.classList.remove('armed'); }, 3000);
      } }, 'Delete');
      return h('li', { class: `bp-row ${on ? 'active' : ''}` },
        h('button', { class: 'bp-select', 'data-focus': `row-${b.id}`, 'aria-pressed': String(on), title: on ? undefined : 'Select this build', onclick: () => planned(() => builds.select(b.id)) },
          h('span', { class: 'bp-meta' }, h('b', {}, b.name), h('span', { class: 'muted' }, `${b.cards.length} / ${MAX_CARDS} cards`, on ? h('em', {}, ' · Selected, glows in the Mart') : null)), minis(b.cards)),
        h('span', { class: 'bp-acts' },
          h('button', { class: 'small ghost', disabled: !builds.roomForBuild, onclick: () => planned(() => builds.duplicate(b.id), 'Duplicated, and selected.') }, 'Duplicate'),
          h('button', { class: 'small ghost', onclick: () => exportBuild(b) }, 'Export'), del));
    }) : h('li', { class: 'muted bp-none' }, `No builds saved yet. Mark up to ${MAX_CARDS} Pokémon and press Save.`)),
    h('div', { class: 'bp-foot' }, h('button', { class: 'small ghost', 'data-focus': 'import', disabled: !builds.roomForBuild, onclick: () => openDialog({ kind: 'import', text: '' }) }, 'Import…')));
}

function openDialog(d: typeof plan.dialog) {
  plan.dialog = d;
  plan.menu = null;
  closePop();
  showPlan();
  app.querySelector<HTMLElement>('.bp-dialog textarea')?.focus();
}
const exportBuild = (b: { name: string; cards: string[] }) => openDialog({ kind: 'export', title: `Export “${b.name}”`, code: encode(b), file: fileName(b.name) });

/** Export and import: a small sheet over the Pokédex. */
function planDialog() {
  const d = plan.dialog;
  if (!d) return null;
  const close = () => openDialog(null);
  const sheet = (title: string, ...kids: Kid[]) => h('div', { class: 'bp-dialog-back', onclick: (e: Event) => { if (e.target === e.currentTarget) close(); } },
    h('div', { class: 'bp-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, h('h4', {}, title), kids));
  if (d.kind === 'export') {
    const code = h('textarea', { readonly: true, rows: 4, 'aria-label': 'Build code', onfocus: (e: Event) => (e.target as HTMLTextAreaElement).select() }, d.code) as HTMLTextAreaElement;
    const byHand = () => { code.focus(); code.select(); note('Copy the selected code.', 'bad'); };
    const copy = () => { if (navigator.clipboard) navigator.clipboard.writeText(d.code).then(() => note('Code copied.'), byHand); else byHand(); };
    const download = () => saveFile(d.file, d.code, 'text/plain');
    return sheet(d.title, h('p', { class: 'muted' }, 'Paste this code into Import in another browser, or keep it as a file.'), code,
      h('div', { class: 'bp-dialog-acts' }, h('button', { class: 'small bp-save', onclick: copy }, 'Copy code'), h('button', { class: 'small', onclick: download }, 'Save as file'), h('button', { class: 'small ghost bp-close', onclick: close }, 'Close')));
  }
  const run = () => {
    const r = builds.import(d.text);
    d.msg = r.ok ? { ok: true, text: `Added “${r.name}”${r.skipped ? `, without ${r.skipped} card${r.skipped === 1 ? '' : 's'} this version doesn’t have` : ''}.` } : { ok: false, text: r.error };
    if (r.ok) d.text = '';
    planned(() => {});
  };
  const pick = h('input', { type: 'file', accept: '.txt,text/plain', hidden: true, onchange: async () => { const f = (pick as HTMLInputElement).files?.[0]; if (f) { d.text = await f.text(); if (plan.dialog === d) run(); } } });
  const text = h('textarea', { rows: 4, placeholder: 'PKB1.…', 'aria-label': 'Build code', 'data-focus': 'code', oninput: (e: Event) => { d.text = (e.target as HTMLTextAreaElement).value; } }) as HTMLTextAreaElement;
  text.value = d.text;
  return sheet('Import a build', h('p', { class: 'muted' }, `Paste a code from Export, or open its file. The build is added to your list (${builds.builds.length} / ${MAX_BUILDS} used).`), text,
    d.msg ? h('p', { class: `bp-msg ${d.msg.ok ? 'ok' : 'bad'}`, role: 'status' }, d.msg.text) : null,
    h('div', { class: 'bp-dialog-acts' }, h('button', { class: 'small bp-save', onclick: run }, 'Import'), h('button', { class: 'small', onclick: () => pick.click() }, 'Open a file…'), pick, h('button', { class: 'small ghost bp-close', onclick: close }, 'Close')));
}

/** The planner's keys come before the game's. True when it took the key. */
function planKey(e: KeyboardEvent): boolean {
  if (plan.menu) {
    if (e.key === 'Escape') { shutMenu(true); return true; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const all = [...app.querySelectorAll<HTMLElement>('.bp-pick')], i = all.indexOf(document.activeElement as HTMLElement);
      all[(i + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length]?.focus();
      return true;
    }
  }
  if (plan.dialog && e.key === 'Escape') { openDialog(null); return true; }
  return false;
}
// A press outside the menu only closes it: the click that follows does nothing.
let eatClick = false;
document.addEventListener('pointerdown', e => {
  eatClick = !!plan.menu && !(e.target as Element).closest('.bp-menu, .bp-chip');
  if (eatClick) { shutMenu(); e.stopImmediatePropagation(); }
}, true);
document.addEventListener('keydown', () => { eatClick = false; }, true);
document.addEventListener('click', e => { if (eatClick) { eatClick = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);

// ───────────────────────── card popup ─────────────────────────
// Mouse: shows while hovering. Touch: a tap opens it with action buttons; a tap elsewhere closes it.
const infos = new WeakMap<Element, Info>();
const popEl = document.body.appendChild(h('div', { id: 'pop' }));
let drag: DragData | null = null;
let pop: { key: string; pinned: boolean } | null = null;
let pointer = { touch: false, x: -1, y: -1 };

function inspectable(el: HTMLElement, key: string, info: Info) {
  el.dataset.key = key;
  infos.set(el, info);
  el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !drag) openPop(el, false); });
  el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !pop?.pinned) closePop(); });
  if (info.kwOnly) holdForKeywords(el);
  // While the game is asking for a pick, tapping a valid card picks it instead.
  else el.addEventListener('click', e => {
    if (!pointer.touch || el.classList.contains('pickable')) return;
    e.stopImmediatePropagation();
    if (pop?.key === key) closePop(); else openPop(el, true);
  }, true);
  return el;
}

/** Touch, on a card where a tap means "pick this": hold it to read its keywords, let go to close them. */
function holdForKeywords(el: HTMLElement) {
  let timer = 0, held = false;
  const end = () => { clearTimeout(timer); if (held) closePop(); };
  el.addEventListener('pointerdown', e => {
    held = false;
    if (e.pointerType !== 'mouse') timer = window.setTimeout(() => { held = true; openPop(el, true); }, 300);
  });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave'] as const) el.addEventListener(t, end);
  el.addEventListener('contextmenu', e => { if (pointer.touch) e.preventDefault(); });
  el.addEventListener('click', e => { if (held) { held = false; e.stopImmediatePropagation(); } }, true);
}

/** A player's last five combats, newest first. */
function fightList(fights: Fight[]) {
  return h('div', { class: 'fights' }, h('h4', {}, 'Last 5 combats'),
    fights.length ? [...fights].reverse().map(f => h('div', { class: `fight ${f.result}` },
      h('span', { class: 'muted' }, `T${f.turn}`), h('b', {}, f.result[0].toUpperCase() + f.result.slice(1)), h('span', { class: 'foe-of' }, `vs ${f.opponent}`),
      h('span', {}, f.damage ? `${f.result === 'won' ? '+' : '−'}${f.damage}` : '')))
      : h('div', { class: 'muted' }, 'None yet'));
}

/** The cards this card's text names, and the keywords in its text and theirs. */
function notesFor(d: Detail): { keywords: KeywordNote[]; refs: CardRef[] } {
  if (d.kind === 'gem' || d.kind === 'lasting') return { keywords: [], refs: [] };
  const text = noteText(d);
  const self = d.kind === 'unit' ? d.unit.card : d.kind === 'move' || d.kind === 'option' ? d.from : d.kind === 'present' || d.kind === 'site' ? '' : d.kind === 'trinket' ? trinket(d.id).name : d.name;
  const refs = cardRefs(text, [self]);
  const theirs = refs.map(r => (r.kind === 'card' ? cardText(r.name) : item(r.name).text));
  const p = me();
  return { keywords: keywordNotes([text, ...theirs].join('. '), `+${1 + p.gemBonus[0]}/+${1 + p.gemBonus[1]}`), refs };
}

/** Everything on the card that can hold a keyword: its text, plus what it gained or was taught. */
function noteText(d: Exclude<Detail, { kind: 'gem' | 'lasting' }>): string {
  return d.kind === 'move' ? moveText(d.from, d.lvl, d.m) : d.kind === 'option' ? d.text : d.kind === 'present' ? presentText(d.badge) : d.kind === 'site' ? 'Excavate. Shiny' : d.kind === 'trainer' ? skillText(d.name, d.player)  : d.kind === 'item' ? item(d.name).text : d.kind === 'trinket' ? trinket(d.id).text : [
    cardText(d.kind === 'unit' ? d.unit.card : d.name, cardStats(d).shiny),
    CARD_FX[d.kind === 'unit' ? d.unit.card : d.name]?.move?.text(myCounter, 0, cardStats(d).shiny ? 2 : 1) ?? '',
    ...(d.kind === 'unit' ? d.unit.kw : d.now?.kw ?? []).map(k => KEYWORD_NAMES[k]),
    ...(d.kind === 'unit' ? d.unit.taught : d.now?.taught ?? []).map(t => TAUGHT_TEXT[t]),
    ...magnetsOf(d).map(m => magnetText(m.card, m.shiny)),
    cardStats(d).shiny ? 'Shiny' : '',
    card(d.kind === 'unit' ? d.unit.card : d.name).clay ? 'Clay' : '',
    d.kind === 'unit' && d.boxed ? 'Boxed' : '',
  ].join('. ');
}

/** What a bench card is called. */
const listed = (names: string[], word: 'and' | 'or') => names.join(', ').replace(/, ([^,]+)$/, ` ${word} $1`);
/** What playing one of some linked cards does. A Shiny's four let you play two. */
const linkedText = ({ cards, picks }: { cards: HandCard[]; picks: number }) => (cards.length === 1
  ? `when you play this or ${handName(cards[0])}, the other is discarded.`
  : `with ${listed(cards.map(handName), 'and')}. ${picks > 1 ? `Once you play ${picks} of them` : 'When you play one of them'}, the others are discarded.`);
const handName = (hc: HandCard) => (hc.kind === 'unit' ? hc.unit.card : hc.kind === 'item' ? hc.item : hc.kind === 'gem' ? 'a Gem' : hc.kind === 'move' ? moveOf(hc.from).name : hc.kind === 'site' ? 'the Excavation Site' : 'a Present');

/** One breath of a linked card's art, and one step of its dashes. The clock sets where it is, so a new render doesn't start it over. */
const BREATH = 2800;
/**
 * Linked cards look temporary: the art fades in and out, and the frame is dashes that move, as if it could come apart.
 * While one is pointed at or held, the others it would discard fade away (`doomed`).
 */
function fleeting(el: HTMLElement, hc: HandCard, picks: number) {
  const pair = 'pair' in hc ? hc.pair : undefined;
  el.dataset.pair = String(pair);
  el.style.setProperty('--breath', `${-(Date.now() % BREATH)}ms`);
  el.prepend(h('i', { class: 'fleeting', 'aria-hidden': 'true', html: '<svg><rect width="100%" height="100%" rx="9%" ry="6.7%" pathLength="120"/></svg>' }));
  if (picks > 1) return; // Playing this one discards nothing yet.
  const doom = (on: boolean) => app.querySelectorAll(`.hand .card[data-pair="${pair}"]`).forEach(x => { if (x !== el) x.classList.toggle('doomed', on); });
  el.addEventListener('pointerenter', () => { if (!holding() && !ui.flow) doom(true); });
  el.addEventListener('pointerleave', () => {
    if (ui.flow) return;
    if (press?.el !== el) return doom(false);
    // Held: they stay faded until it is let go.
    const up = () => { removeEventListener('pointerup', up); removeEventListener('pointercancel', up); doom(false); };
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  });
}

const EDGE = 6, GAP = 12;
const clamp = (v: number, size: number, max: number) => Math.max(EDGE, Math.min(v, max - size - EDGE));
function moveTo(el: HTMLElement, x: number, y: number) {
  el.style.left = `${clamp(x, el.offsetWidth, innerWidth)}px`;
  el.style.top = `${clamp(y, el.offsetHeight, innerHeight)}px`;
}

function openPop(el: HTMLElement, pinned: boolean) {
  const info = infos.get(el)!;
  const { keywords, refs } = notesFor(info.detail);
  const boxes = [
    ...keywords.map(n => h('div', { class: 'kw-note' }, h('b', {}, edgeIcon(n.name), n.name), h('div', {}, n.text))),
    // The cards it names, small, after the keywords.
    ...refs.map(r => h('div', { class: 'ref-note' }, fullCard(r.kind === 'card' ? { kind: 'card', name: r.name } : { kind: 'item', name: r.name }))),
  ];
  if (info.kwOnly && !boxes.length) return closePop();
  pop = { key: el.dataset.key!, pinned };
  popEl.className = `open ${pinned ? 'pinned' : ''}`;
  const shown = info.kwOnly ? null : fullCard(info.detail);
  if (info.player && shown && info.detail.kind === 'trainer') {
    const { title, badge, health } = info.player;
    const t = trainer(info.detail.name);
    shown.querySelector('.muted')!.textContent = `${t.type ?? 'Neutral'} · ${t.kind === 'active' ? 'Active' : t.kind === 'passive' ? 'Passive' : 'Start of game'}`;
    addTrainerHead(shown, info.detail.name, [tierGem(badge), h('span', {}, title)], health, info.detail.player && priceNow(info.detail.player, info.detail.name));
  }
  if (info.types) shown?.querySelector('.full-body')?.append(typeLine(info.types));
  if (info.deity) shown?.querySelector('.full-body')?.append(h('p', { class: 'deity-line' }, info.deity.text ?? [h('b', {}, `${info.deity.name}: `), `${info.deity.atk}/${info.deity.hp}`]));
  if (info.trinkets?.length) shown?.querySelector('.full-body')?.append(h('div', { class: 'trinket-lines' }, info.trinkets.map(id => h('p', {}, h('b', {}, `${trinket(id).name}: `), trinket(id).text))));
  if (info.linked) shown?.querySelector('.full-body')?.append(h('p', { class: 'linked-line' }, h('b', {}, 'Linked: '), linkedText(info.linked)));
  if (info.fights) shown?.querySelector('.full-body')?.append(fightList(info.fights));
  const main = !shown ? null : h('div', { class: 'pop-main' }, shown, pinned && info.actions?.length
    ? h('div', { class: 'pop-actions' }, info.actions.map(a => h('button', { class: a.main ? 'main-action' : '', onclick: () => { closePop(); a.run(); } }, a.label))) : null);
  const notes = h('div', { class: 'pop-notes' }, h('div', { class: 'pop-col' }, boxes));
  popEl.replaceChildren(main ?? '', boxes.length ? notes : '');

  // A very long card gives up art size so its buttons stay on screen.
  if (main && main.offsetHeight > innerHeight - 2 * EDGE) main.classList.add('compact');

  // Keywords stack in one column, and start another when the window is too short.
  let col = notes.firstElementChild as HTMLElement;
  while (col.offsetHeight > innerHeight - 2 * EDGE && col.childElementCount > 1) {
    const next = h('div', { class: 'pop-col' });
    notes.append(next);
    while (col.offsetHeight > innerHeight - 2 * EDGE && col.childElementCount > 1) next.prepend(col.lastElementChild!);
    col = next;
  }

  const r = el.getBoundingClientRect();
  const roomR = innerWidth - r.right - GAP - EDGE, roomL = r.left - GAP - EDGE;
  const right = roomR >= roomL;
  const beside = (w: number, onRight: boolean, offset = 0) => (onRight ? r.right + GAP + offset : r.left - GAP - offset - w);
  if (!main) {
    // Picking: below the choices if there's room, so they stay readable.
    const under = (el.closest('.modal') ?? el).getBoundingClientRect().bottom + GAP;
    notes.classList.add('flat');
    if (under + notes.offsetHeight + EDGE <= innerHeight && notes.offsetWidth <= innerWidth - 2 * EDGE) return moveTo(notes, r.left + r.width / 2 - notes.offsetWidth / 2, under);
    notes.classList.remove('flat');
    return moveTo(notes, beside(notes.offsetWidth, right), r.top);
  }
  const w = main.offsetWidth, nw = boxes.length ? notes.offsetWidth + 8 : 0;
  const y = clamp(r.top + r.height / 2 - main.offsetHeight / 2, main.offsetHeight, innerHeight);
  if (!nw || w + nw <= Math.max(roomL, roomR)) {
    // Both on the roomier side, keywords on the outside.
    moveTo(main, beside(w, right), y);
    if (nw) moveTo(notes, beside(notes.offsetWidth, right, w + 8), y + 12);
  } else if (w <= Math.max(roomL, roomR) && nw <= Math.min(roomL, roomR)) {
    // One on each side of the card.
    moveTo(main, beside(w, right), y);
    moveTo(notes, beside(notes.offsetWidth, !right), y + 12);
  } else {
    // Tight: side by side over the card, kept inside the window.
    const x = clamp(right ? r.right + GAP : r.left - GAP - w - nw, w + nw, innerWidth);
    moveTo(main, right ? x : x + nw, y);
    moveTo(notes, right ? x + w + 8 : x, y + 12);
  }
}
function closePop() { pop = null; popEl.className = ''; popEl.replaceChildren(); }

/** The DOM is rebuilt on every render, so find the popup's card again, or close the popup. */
function refreshPop() {
  if (!pop) return;
  const { key, pinned } = pop;
  const el = [...document.querySelectorAll<HTMLElement>('[data-key]')].filter(x => x.dataset.key === key).pop();
  const covered = !el || (document.querySelector('.modal-back') && !el.closest('.modal-back'));
  const left = !pinned && document.elementFromPoint(pointer.x, pointer.y)?.closest<HTMLElement>('[data-key]')?.dataset.key !== key;
  if (covered || left) closePop(); else openPop(el!, pinned);
}
document.addEventListener('pointerdown', e => {
  pointer = { touch: e.pointerType !== 'mouse', x: e.clientX, y: e.clientY };
  const t = e.target as Element;
  if (pop && !popEl.contains(t) && !t.closest('[data-key]')) closePop();
}, true);
document.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') pointer = { touch: false, x: e.clientX, y: e.clientY }; }, true);
addEventListener('resize', closePop);

// ───────────────────────── card flights ─────────────────────────
// A bought or played card travels from where it was to where it lands. The screen is rebuilt on
// every render, so what moves is a copy on top of the page, while the real card waits hidden.
const FLIGHT = 380;
/** Where the card being dragged was let go: a flight starts there, not where the card came from. */
let dropAt: { x: number; y: number; h: number } | null = null;
/** Where a card can land: a hand card, the uid of a board Pokémon, or a Mart slot. */
type Landing = HandCard | number | `slot-${number}`;
/** Cards still in the air. */
const inFlight = new Set<Landing>();

function landingEl(t: Landing): HTMLElement | null {
  return typeof t === 'string' ? app.querySelector<HTMLElement>(`.field > .shop [data-deal="${t}"]`)
    : typeof t === 'number' ? app.querySelector<HTMLElement>(`[data-key="board-${t}"]`)
    : app.querySelectorAll<HTMLElement>('.hand .row > .card')[me().hand.indexOf(t)] ?? null;
}

/** Copies a card before the action re-renders it away. It leaves from `at` if that is given, else from where it is. */
function liftCard(el: Element | null | undefined, at = dropAt) {
  if (!(el instanceof HTMLElement) || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const r = el.getBoundingClientRect(), w = el.offsetWidth, ht = el.offsetHeight;
  const x = at?.x ?? r.left + r.width / 2, y = at?.y ?? r.top + r.height / 2;
  const ghost = copyCard(el);
  Object.assign(ghost.style, { left: `${x - w / 2}px`, top: `${y - ht / 2}px` });
  return { ghost, x, y, w };
}

/** A card to float over the page, at the size it has now. */
function copyCard(el: HTMLElement, width = el.offsetWidth) {
  const copy = el.cloneNode(true) as HTMLElement;
  copy.classList.remove('pickable', 'dim', 'active', 'held', 'arrived', 'gained', 'drop-hot', 'deal-flip', 'deal-drop', 'deal-rise', 'picked', 'fan', 'split');
  copy.querySelector('.fork')?.remove();
  clearShine(copy);
  copy.classList.add('flying');
  clearBumps(copy);
  clearSendOut(copy);
  copy.classList.remove('born', 'risen');
  copy.querySelectorAll('.birth').forEach(x => x.remove());
  for (const a of ['data-key', 'data-deal', 'data-grab', 'data-slide', 'style']) copy.removeAttribute(a);
  copy.style.setProperty('--w', `${width}px`);
  return copy;
}

/** Sends the copy to a card on screen. With `used`, it is spent on that card instead of becoming it. */
function fly(from: ReturnType<typeof liftCard>, to: Landing, used = false) {
  const el = landingEl(to);
  if (!from || !el) return;
  const r = el.getBoundingClientRect();
  const dx = r.left + r.width / 2 - from.x, dy = r.top + r.height / 2 - from.y;
  const scale = el.offsetWidth / from.w;
  if (typeof to !== 'object') { holdBumps(FLIGHT); holdSendOuts(FLIGHT); holdLights(FLIGHT); holdSkill(FLIGHT); holdArrivals(FLIGHT); holdBurns(FLIGHT); holdFalls(FLIGHT); holdRecoil(FLIGHT); holdSiphons(FLIGHT); holdGains(FLIGHT); holdTrained(FLIGHT); holdForks(FLIGHT); holdShines(FLIGHT); holdGusts(FLIGHT); holdDiscards(FLIGHT); } // What the card does shows once it lands.
  if (!used) { inFlight.add(to); el.classList.add('inflight'); }
  document.body.append(from.ghost);
  from.ghost.animate([
    { transform: 'none' },
    { transform: `translate(${dx / 2}px, ${dy / 2 - 24}px) scale(${Math.max(1, scale) * 1.12})`, offset: .5 },
    { transform: `translate(${dx}px, ${dy}px) scale(${used ? scale * .35 : scale})`, opacity: used ? 0 : 1 },
  ], { duration: FLIGHT, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => {
    from.ghost.remove();
    inFlight.delete(to);
    landingEl(to)?.classList.remove('inflight');
  };
}

/** Cards an effect took from the Mart, waiting for the render that puts them in the hand. `tint` colors the flight. */
let taken: { from: NonNullable<ReturnType<typeof liftCard>>; to: HandCard; tint: string }[] = [];
const TAKE = 620;
/** Called while the page still shows the card in the Mart. */
function noteTaken(slotId: number, to: HandCard, by: 'Lure Ball' | 'Starfire' | 'Rocket Rouse') {
  const from = liftCard(app.querySelector(`.field > .shop [data-deal="slot-${slotId}"]`), null);
  if (!from) return;
  ui.seen.add(to); // It flies in, so it needs no arrival of its own.
  comboOrigin = from;
  taken.push({ from, to, tint: by === 'Starfire' ? 'starfire' : 'lure' });
}
/** The card lights up in the Mart, then leaps to the hand and lands in a ring of the same color. */
function flyTaken() {
  const list = taken;
  taken = [];
  if (list.length) comboOrigin = null;
  for (const { from, to, tint } of list) {
    const el = landingEl(to);
    if (ui.view !== 'recruit' || !el || inFlight.has(to)) continue; // One that evolved at once is already on its way.
    const r = el.getBoundingClientRect();
    const dx = r.left + r.width / 2 - from.x, dy = r.top + r.height / 2 - from.y, scale = el.offsetWidth / from.w;
    inFlight.add(to);
    el.classList.add('inflight');
    from.ghost.classList.add('taken', tint);
    document.body.append(from.ghost);
    from.ghost.animate([
      { transform: 'none', easing: 'ease-out' },
      { transform: 'translateY(-10px) scale(1.1)', offset: .35, easing: 'ease-in-out' },
      { transform: `translate(${dx}px, ${dy}px) scale(${scale})` },
    ], { duration: TAKE, fill: 'forwards' }).onfinish = () => {
      from.ghost.remove();
      inFlight.delete(to);
      const end = landingEl(to), at = end?.getBoundingClientRect();
      end?.classList.remove('inflight');
      if (!at?.width) return;
      const ring = h('i', { class: `take-ring ${tint}`, 'aria-hidden': 'true', style: `left:${at.left}px;top:${at.top}px;width:${at.width}px;height:${at.height}px` });
      ring.addEventListener('animationend', () => ring.remove());
      document.body.append(ring);
    };
  }
}

/** Magnet Pull: the copy slides beneath its target and is gone, and the target thumps as it takes it in. */
function slideUnder(from: ReturnType<typeof liftCard>, uid: number) {
  const el = landingEl(uid);
  if (!from || !el) return;
  const r = el.getBoundingClientRect();
  const dx = r.left + r.width / 2 - from.x, dy = r.top + r.height / 2 - from.y;
  holdBumps(FLIGHT); holdSendOuts(FLIGHT); holdLights(FLIGHT); holdSkill(FLIGHT); holdArrivals(FLIGHT); holdDiscards(FLIGHT); // What the merge gives shows once it is in.
  // Inside the board's row and before the target, it is painted under it; its z-index is lowered from the flying card's 15.
  from.ghost.style.zIndex = '0';
  el.before(from.ghost);
  from.ghost.animate([
    { transform: 'none', opacity: 1 },
    { transform: `translate(${dx * .9}px, ${dy * .9}px) scale(${el.offsetWidth / from.w})`, opacity: 1, offset: .8 },
    { transform: `translate(${dx}px, ${dy}px) scale(${el.offsetWidth / from.w * .9})`, opacity: 0 },
  ], { duration: FLIGHT * 1.2, easing: 'ease-in', fill: 'forwards' }).onfinish = () => from.ghost.remove();
  el.animate([{ transform: 'none' }, { transform: 'none', offset: .7 }, { transform: 'scale(1.08)', offset: .85 }, { transform: 'none' }], { duration: FLIGHT * 1.2 });
}

/** Buys from the shop, and flies the card into the hand. */
function buy(kind: 'shop' | 'itemShop', i: number) {
  const slot = kind === 'shop' ? me().shop[i] : me().itemShop[i];
  const from = liftCard(slot && app.querySelector(`[data-deal="slot-${slot.id}"]`));
  const before = new Set(me().hand), name = slot && ('card' in slot ? slot.card : slot.item);
  comboOrigin = from;
  const result = kind === 'shop' ? take(['buy', i]) : take(['buyItem', i]);
  const got = me().hand.find(c => !before.has(c) && name === (c.kind === 'unit' ? c.unit.card : c.kind === 'item' ? c.item : null));
  if (got) ui.seen.add(got); // It flies in, so it needs no arrival of its own.
  if (got && from && trainLead()) openLead = FLIGHT; // Smeargle's Discover waits for the card that completed it.
  act(result);
  openLead = 0;
  comboOrigin = null;
  if (got && !inFlight.has(got)) fly(from, got); // One that evolved at once is already on its way.
  if (from && result.ok && slot && 'card' in slot && card(slot.card).fossil) toFossils(from, slot.card);
}
/** A fossil bought goes to where it revives, or to the bench if that brought its Pokémon at once. */
function toFossils(from: NonNullable<ReturnType<typeof liftCard>>, name: string) {
  const el = app.querySelector<HTMLElement>(`.reviving [data-key$="-${name}"]`) ?? app.querySelector<HTMLElement>('.hand .row');
  if (!el) return;
  const r = el.getBoundingClientRect(), dx = r.left + r.width / 2 - from.x, dy = r.top + r.height / 2 - from.y;
  document.body.append(from.ghost);
  from.ghost.animate([{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(.2)`, opacity: .4 }], { duration: FLIGHT, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => {
    from.ghost.remove();
    if (el.isConnected && el.classList.contains('prank-chip')) el.animate([{ transform: 'scale(1.5)' }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
  };
}

// ───────────────────────── arrivals ─────────────────────────
// A card an effect adds to the hand (a Gem, a generated Pokémon or item) drops in with a flash. Each render
// compares the hand with the last one, so every effect is covered. Bought, evolved and Discovered cards
// have their own way in.
const ARRIVE = 1400, ARRIVE_GAP = 110;

/** Call before drawing the hand. */
function noticeArrivals() {
  const now = Date.now(), hand = me().hand;
  for (const [c, a] of ui.arrived) { if (now >= a.at + ARRIVE || !hand.includes(c)) ui.arrived.delete(c); else a.fresh = false; }
  const gained = still() ? [] : hand.filter(c => !ui.seen.has(c) && !ui.arrived.has(c) && !isEvolving(c));
  // What a fight or a new turn brought waits for the shop to return; what a Send Out gives follows its ball opening.
  const wait = Math.max(farSide === 'foe' ? 700 : [...sendOuts.values()].some(s => s.fresh) ? SEND_OPEN : 0, trainLead(), skillLead(), discardLead());
  gained.forEach((c, i) => ui.arrived.set(c, { at: now + wait + i * ARRIVE_GAP, gained: true, fresh: true }));
  ui.seen = new Set(hand);
}

/** Puts off the ones the latest render started. */
function holdArrivals(ms: number) {
  for (const [c, a] of ui.arrived) {
    if (!a.fresh) continue;
    a.at += ms;
    a.fresh = false;
    const el = landingEl(c);
    if (el) el.style.cssText = since(a.at);
  }
}

// ───────────────────────── stat changes ─────────────────────────
// When a Pokémon's Atk or HP changes, its number counts over to the new value and the badge reacts: Atk
// throws off a spiked flash, HP sends out heart rings, and a loss sinks. Each render compares the cards with the
// last one, so anything that changes a stat is covered.
const BUMP = 1000, COUNT = .4;
const STATS = ['atk', 'hp'] as const;
type Stat = (typeof STATS)[number];
interface Bump { stat: Stat; from: number; to: number; at: number; ms: number; /** Made by the latest render. */ fresh: boolean; /** Combat damage has its own number on the card. */ quiet: boolean }
const bumps = new Map<string, Bump[]>();
const lastStats = new Map<string, Record<Stat, number>>();
/** A keyword's art coming onto a card, or leaving it. It goes by the same comparison as the stats, and at the same moment. */
interface Turn { kind: Edge | Emblem; on: boolean; at: number; ms: number; fresh: boolean }
const turns = new Map<string, Turn[]>();
const lastEdges = new Map<string, { card: string; kinds: (Edge | Emblem)[] }>();
const TURN = 750;
let statsOf: { game: Game | null; view: View } = { game: null, view: 'title' };
let counting = 0;

/** The Pokémon on the field, in the Mart and in your hand. One keeps its id from the hand to the board; a Mart slot and a fight have their own. */
function statCards() {
  const cards = [...app.querySelectorAll<HTMLElement>(':is(.field, .hand) .card.poke:is([data-key^="board-"], [data-key^="hand-"], [data-key^="shop-"], [data-key^="fight-"])')];
  return cards.map(el => ({ el, id: el.dataset.key!.startsWith('shop-') ? el.dataset.deal! : el.dataset.key!.replace(/^(board|hand)-/, '') }));
}
const badgeOf = (el: HTMLElement, stat: Stat) => el.querySelector<HTMLElement>(`:scope > .stats > .${stat}`)!;

function noticeStats() {
  const combat = ui.view === 'combat', back = statsOf.view === 'combat' && !combat;
  if (statsOf.game !== ui.game) for (const m of [bumps, lastStats, turns, lastEdges]) m.clear();
  if (!combat) for (const m of [bumps, lastStats, turns, lastEdges]) for (const id of m.keys()) if (id.startsWith('fight-')) m.delete(id);
  statsOf = { game: ui.game, view: ui.view };
  const now = Date.now();
  for (const [id, list] of bumps) {
    const left = list.filter(b => now < b.at + b.ms);
    left.forEach(b => { b.fresh = false; });
    if (left.length) bumps.set(id, left); else bumps.delete(id);
  }
  for (const [id, list] of turns) {
    const left = list.filter(t => now < t.at + t.ms);
    left.forEach(t => { t.fresh = false; });
    if (left.length) turns.set(id, left); else turns.delete(id);
  }
  // One coming back through Sturdy has its own way in, and arrives with what it has.
  const reborn = (id: string) => { const b = births.get(Number(id.replace(/^fight-\d-/, ''))); return !!b && now < b.at + b.ms; };
  // Damage has its own number on the card. Any other loss in a fight (False Swipe) shows here.
  const splatted = (id: string) => splats.has(Number(id.replace(/^fight-\d-/, '')));
  let order = 0;
  const lead = combat ? 0 : Math.max(fallLead(), trainLead(), shineLead(), gustLead(), discardLead()); // What a knock-out gives shows once the Pokémon is down, a Training's reward once it is complete, a new Shiny's stats after its flash, and what a discard gives once the card breaks.
  const sending = !lead && [...sendOuts.values()].some(s => s.fresh); // Its buffs follow the ball opening.
  for (const { el, id } of statCards()) {
    const was = lastStats.get(id);
    const of = (k: Stat) => Number((badgeOf(el, k) as HTMLElement | null)?.dataset.v ?? 0); // A fossil shows none until the Mart gives it some.
    const is = { atk: of('atk'), hp: of('hp') };
    lastStats.set(id, is);
    const changed = was && !still() ? STATS.filter(k => was[k] !== is[k]) : [];
    const had = lastEdges.get(id), name = el.dataset.poke!, kinds = shownEdges(el);
    lastEdges.set(id, { card: name, kinds });
    const turned = had?.card === name && !still() && !reborn(id)
      ? [...kinds.filter(k => !had.kinds.includes(k)).map(kind => ({ kind, on: true })), ...had.kinds.filter(k => !kinds.includes(k)).map(kind => ({ kind, on: false }))] : [];
    if (!changed.length && !turned.length) continue;
    // In the shop phase a team-wide change runs along the row. What a fight left behind waits for the board to settle.
    // A card still being dealt changes once it is in.
    const deal = combat ? undefined : dealt.get(id);
    const siphon = combat ? null : siphonWait(id) ?? burnWait(id);
    const at = siphon !== null ? now + siphon : Math.max(now + (combat ? 0 : order++ * 60 + (back ? SETTLE : 0) + (sending ? SEND_OPEN : 0) + lead), deal ? deal.at + TRANSITIONS[deal.kind].in : 0);
    const made = changed.map(stat => ({ stat, from: was![stat], to: is[stat], at, ms: combat ? BUMP / ui.speed : BUMP, fresh: true, quiet: combat && stat === 'hp' && is.hp < was!.hp && splatted(id) }));
    if (made.length) bumps.set(id, [...(bumps.get(id) ?? []).filter(b => !changed.includes(b.stat)), ...made]);
    if (turned.length) turns.set(id, [...(turns.get(id) ?? []).filter(t => !turned.some(x => x.kind === t.kind)), ...turned.map(t => ({ ...t, at, ms: combat ? TURN / ui.speed : TURN, fresh: true }))]);
  }
  paintBumps();
}

/** Puts off what the latest render noticed. */
function holdBumps(ms: number) {
  for (const list of [...bumps.values(), ...turns.values()]) for (const b of list) if (b.fresh) { b.at += ms; b.fresh = false; }
  paintBumps();
}

function clearBumps(el: HTMLElement) {
  el.querySelectorAll('.bump, .sheen').forEach(x => x.remove());
  el.querySelectorAll('.going').forEach(clearGoing);
  for (const b of el.querySelectorAll<HTMLElement>('.bumped')) {
    b.classList.remove('bumped', 'up', 'down');
    b.textContent = crunch(Number(b.dataset.v));
    if (b.dataset.base) tint(b);
  }
}

/** Draws every change still playing, from wherever it has got to. */
function paintBumps() {
  const now = Date.now();
  for (const { el, id } of statCards()) {
    clearBumps(el);
    const list = bumps.get(id) ?? [];
    for (const b of list) {
      const way = b.to > b.from ? 'up' : 'down', time = `--d:${b.at - now}ms;--ms:${b.ms}ms`;
      const badge = badgeOf(el, b.stat);
      badge.classList.add('bumped', way);
      badge.style.cssText = b.stat === 'hp' ? `${time};--was:${fullness(b.from, Number(badge.dataset.max))}` : time;
      if (!b.quiet) badge.parentElement!.append(h('i', { class: `bump of-${b.stat} ${way}`, style: time, 'aria-hidden': 'true' }, h('b', {}, `${way === 'up' ? '+' : '−'}${crunch(Math.abs(b.to - b.from))}`)));
    }
    for (const t of turns.get(id) ?? []) {
      const time = `--d:${t.at - now}ms;--ms:${t.ms}ms`;
      if (!t.on) { drawGoing(el, t.kind, time); continue; }
      const art = el.querySelector<HTMLElement>(`.e-${t.kind}:not(.going)`);
      if (art) { art.classList.add('coming'); art.style.cssText = time; }
    }
    const up = list.find(b => b.to > b.from);
    if (up) el.append(h('i', { class: 'sheen', style: `--d:${up.at - now}ms;--ms:${up.ms}ms`, 'aria-hidden': 'true' }));
  }
  cancelAnimationFrame(counting);
  count();
}

/** Runs the numbers from the old value to the new one. */
function count() {
  const now = Date.now();
  let more = false;
  for (const { el, id } of statCards()) for (const b of bumps.get(id) ?? []) {
    const t = Math.max(0, Math.min(1, (now - b.at) / (b.ms * COUNT)));
    const value = Math.round(b.from + (b.to - b.from) * t), text = crunch(value);
    const badge = badgeOf(el, b.stat);
    tint(badge, value);
    if (badge.textContent !== text) badge.textContent = text;
    if (t < 1) more = true;
  }
  if (more) counting = requestAnimationFrame(count);
}

// ───────────────────────── emblem glow ─────────────────────────
// When an effect shown by an emblem on the card's bottom edge triggers, the emblem glows (`lit-<emblem>` on the card).
const LIT = 700;
/** How long what a fight left behind waits for the board to settle. */
const SETTLE = 600;
/** The emblem that shows an effect: the bolt for Prankster, Anticipation, Rest, Moxie, Retaliate and reactions. */
function emblemOf(what: string): string | null {
  switch (what) {
    case 'prankster': case 'anticipation': case 'rest': case 'moxie': case 'retaliate': case 'react': return 'trigger';
    case 'strike': case 'aftermath': return what;
    case 'toxic': return 'poisonous';
    default: return null;
  }
}
/** By board uid, for the recruit phase: the emblems lit and when. */
const lights = new Map<number, { at: number; emblems: Set<string> }>();
function light(uid: number, what: string) {
  const e = emblemOf(what);
  if (!e || still()) return;
  const l = lights.get(uid) ?? { at: Date.now(), emblems: new Set<string>() };
  l.at = Date.now() + Math.max(fallLead(), discardLead()); l.emblems.add(e);
  lights.set(uid, l);
}
/** Start-of-turn effects happen before the fight is shown, so their glow waits here for the shop to return. */
const dawn = new Set<number>();
function lightDawn() {
  for (const uid of dawn) { light(uid, 'anticipation'); const l = lights.get(uid); if (l) l.at += SETTLE; }
  dawn.clear();
}
/** Puts off the ones the latest render started. */
function holdLights(ms: number) {
  const now = Date.now();
  for (const l of lights.values()) if (now - l.at < 100) l.at += ms;
  paintLights();
}
function paintLights() {
  const now = Date.now();
  for (const [uid, l] of lights) {
    if (now >= l.at + LIT) { lights.delete(uid); continue; }
    const el = landingEl(uid);
    if (!el) continue;
    for (const e of l.emblems) el.classList.add(`lit-${e}`);
    el.style.setProperty('--lit-delay', `${l.at - now}ms`);
  }
}

// ───────────────────────── trainer skill ─────────────────────────
// The skill's tile beats when a passive does its work, and wakes up when a skill that was locked opens
// (Flannery's 150 damage, Agatha's Badge 2). Your own opens when its lock has gone since the last render.
const CUES = { fire: { ms: 800, lead: 280 }, open: { ms: 1300, lead: 850 } };
interface SkillCue { kind: keyof typeof CUES; who: 'you' | 'foe'; at: number; ms: number; made: number; fresh: boolean }
let skillCues: SkillCue[] = [];
/** A passive has triggered since the recruit screen was last drawn. What a new turn brings waits here through the fight. */
let passiveFired = false;
let lastSkill: { game: Game; skill: string; locked: boolean } | null = null;

/** What still keeps the skill from working, for its tile. */
function skillLock(p: Player): string | null {
  const game = g();
  switch (p.skill) {
    case 'Flannery': return game.flameOpen(p) ? null : `${game.flameDealt(p)}/${RULES.flameChargeDamage}`;
    case 'Gloria': return game.championOpen(p) ? null : `${game.championAttacks(p)}/${RULES.championAttacks}`;
    case 'Zinnia': return game.turn >= RULES.ascentTurn ? null : `Turn ${RULES.ascentTurn}`;
    case 'Nessa': return game.ambitionOpen(p) ? null : `${game.fieldAtk(p)}/${RULES.ambitionAtk} Atk`;
    case 'Bea': return p.badge >= RULES.crossroadsBadge ? null : `Badge ${RULES.crossroadsBadge}`;
    case 'Agatha': return p.badge >= RULES.unnaturalBadge ? null : `Badge ${RULES.unnaturalBadge}`;
    case 'Raifort': case 'Lisia': return game.trinketWait(p.skill) ? `Turn ${RULES.trinkets.trainers[p.skill]!.turn}` : null;
    case 'Kahili': return game.turn >= RULES.onTargetTurn ? null : `Turn ${RULES.onTargetTurn}`;
    case 'Acerola': return game.turn >= RULES.premonitionTurn ? null : `Turn ${RULES.premonitionTurn}`;
    case 'Sada': return game.turn >= RULES.paradoxTurn ? null : `Turn ${RULES.paradoxTurn}`;
    case 'Iono': return game.turn >= RULES.streamerTurn ? null : `Turn ${RULES.streamerTurn}`;
    case 'Iris': return p.badge >= RULES.fightingSpiritBadge ? null : `Badge ${RULES.fightingSpiritBadge}`;
    case 'Poppy': return p.badge >= RULES.tinkerBadge ? null : `Badge ${RULES.tinkerBadge}`;
    case 'Drasna': return game.turn >= RULES.atThatAgeTurn ? null : `Turn ${RULES.atThatAgeTurn}`;
    default: return null;
  }
}
/** Call before drawing the hand: what the passive gives follows its tile. */
function noticeSkill(p: Player) {
  const locked = skillLock(p) !== null, had = lastSkill, fired = passiveFired, now = Date.now();
  lastSkill = { game: g(), skill: p.skill, locked };
  passiveFired = false;
  if (still()) return;
  let at = now + Math.max(farSide === 'foe' ? 700 : 0, fallLead(), trainLead(), [...sendOuts.values()].some(s => s.fresh) ? SEND_OPEN : 0);
  const cue = (kind: SkillCue['kind']) => { skillCues.push({ kind, who: 'you', at, ms: CUES[kind].ms, made: now, fresh: true }); at += CUES[kind].lead; };
  if (had?.game === g() && had.skill === p.skill && had.locked && !locked) cue('open');
  if (fired) cue('fire');
}
const skillLead = () => Math.max(0, ...skillCues.filter(c => c.fresh).map(c => c.at + CUES[c.kind].lead - Date.now()));
/** Puts off the ones the latest render started. */
function holdSkill(ms: number) {
  for (const c of skillCues) if (Date.now() - c.made < 100) { c.at += ms; c.made = 0; }
  paintSkill();
}
const PADLOCK = '<svg viewBox="0 0 40 48" stroke="#10131c" stroke-linejoin="round"><g class="shackle" fill="none" stroke-linecap="round"><path d="M11 24V14a9 9 0 0 1 18 0V24" stroke-width="9"/><path d="M11 24V14a9 9 0 0 1 18 0V24" stroke="#dfe5f2" stroke-width="4.5"/></g><rect x="4" y="22" width="32" height="23" rx="4" fill="#ffc83d" stroke-width="3"/><path d="M20 30v7" stroke-width="5" stroke-linecap="round"/></svg>';
function paintSkill() {
  const now = Date.now();
  skillCues = skillCues.filter(c => now < c.at + c.ms);
  for (const who of ['you', 'foe'] as const) {
    const el = app.querySelector<HTMLElement>(`.trainer-card.${who} .skill`);
    if (!el) continue;
    const mine = skillCues.filter(c => c.who === who);
    el.querySelectorAll('.skill-fx').forEach(x => x.remove());
    el.classList.toggle('opening', mine.some(c => c.kind === 'open'));
    el.style.animation = mine.map(c => `skill-${c.kind} ${c.ms}ms ${c.at - now}ms ease-out ${c.kind === 'open' ? 'backwards' : 'none'}`).join(', ');
    for (const c of mine) {
      const time = `--d:${c.at - now}ms;--ms:${c.ms}ms`;
      if (c.kind === 'open') el.style.cssText += `;${time}`;
      el.append(h('i', { class: `skill-fx ${c.kind}`, 'aria-hidden': 'true', style: time }, c.kind === 'open' ? h('i', { class: 'lock', html: PADLOCK }) : h('i', { class: 'ring' }),
        c.kind === 'open' ? Array.from({ length: 8 }, (_, i) => h('i', { class: 'spark', style: `--a:${i * 45 + 20}deg` })) : null));
    }
  }
}

// ───────────────────────── Training ─────────────────────────
// When a Pokémon completes its Training, the counter leaves its corner full and swells over the card, and a dial
// around it closes the last of the way. The reward follows it.
const TRAIN = 1200, TRAIN_LEAD = 450;
/** By uid, on the board or in a fight. `fresh` until the render that first shows it. */
const trained = new Map<number, { at: number; was: number; goal: number; made: number; fresh: boolean }>();

function noteTrained(u: Unit, was: number, goal: number) {
  if (ui.view !== 'recruit' || still()) return;
  // One that filled the field comes in first.
  const now = Date.now(), entered = Math.max(0, ...[...births.values()].map(b => b.at + b.ms - now));
  const sending = [...sendOuts.values()].some(s => s.fresh) ? SEND_OPEN : 0;
  trained.set(u.uid, { at: now + Math.max(fallLead(), entered, sending), was, goal, made: now, fresh: true });
}
/** How long the rewards of the Trainings just completed wait, in ms. */
const trainLead = () => Math.max(0, ...[...trained.values()].filter(t => t.fresh).map(t => t.at + TRAIN_LEAD - Date.now()));

/** The counter bursting, `ms` long in all. */
const trainMark = (t: { at: number; was: number; goal: number }, ms: number) => h('i', { class: 'trained', style: `--d:${t.at - Date.now()}ms;--ms:${ms}ms`, 'aria-hidden': 'true' },
  h('i', { class: 'dial', html: `<svg viewBox="0 0 100 100"><circle class="track" cx="50" cy="50" r="42"/><circle class="fill" cx="50" cy="50" r="42" pathLength="1" style="--from:${1 - t.was / t.goal}"/></svg>` }), h('b', { class: 'full-count', onanimationend: (e: Event) => (e.target as Element).closest('.trained')?.remove() }, `✓ ${t.goal}/${t.goal}`), h('b', { class: 'prog' }, `${t.was}/${t.goal}`));

/** Draws every one still playing, from wherever it has got to. */
function paintTrained() {
  for (const [uid, t] of trained) {
    t.fresh = false;
    const el = ui.view === 'recruit' ? landingEl(uid) : null;
    el?.querySelector('.trained')?.remove();
    if (Date.now() >= t.at + TRAIN) trained.delete(uid); else el?.append(trainMark(t, TRAIN));
  }
}
/** Puts off the ones the latest render started. */
function holdTrained(ms: number) {
  for (const t of trained.values()) if (Date.now() - t.made < 100) { t.at += ms; t.made = 0; }
  paintTrained();
}

// ───────────────────────── Incinerate ─────────────────────────
// A copy of the Mart card burns away from the bottom up, and its embers fly to the Pokémon that Incinerated it,
// which flares as they go in. Several burn one after another; the stats come once the last has gone in.
const BURN = 820, BURN_GAP = 380, EMBERS = 12, FED = 900;
interface Burn { into: number; box: HTMLElement; from: { x: number; y: number; w: number }; at: number; made: number; fresh: boolean; anims: Animation[] }
let burns: Burn[] = [];
/** Set when Mart cards have burned: how long the row waits before it closes up, in ms. */
let closing: number | null = null;
/** How long the stats of a Pokémon wait for what it just Incinerated, or null if it hasn't. */
function burnWait(id: string) {
  const last = burns.filter(b => b.fresh && String(b.into) === id).pop();
  return last ? last.at + FED - Date.now() : null;
}

/** Called while the page still shows the card in the Mart. */
function noteBurn(slotId: number, into: Unit) {
  if (ui.view !== 'recruit') return;
  const from = liftCard(app.querySelector(`.field > .shop [data-deal="slot-${slotId}"]`), null);
  if (!from) return;
  const now = Date.now(), before = burns[burns.length - 1];
  const start = now + Math.max(fallLead(), [...sendOuts.values()].some(s => s.fresh) ? SEND_OPEN : 0);
  const at = Math.max(start, before ? before.at + BURN_GAP : 0);
  const { left, top } = from.ghost.style;
  from.ghost.classList.remove('flying', 'iced');
  from.ghost.style.left = from.ghost.style.top = ''; // The box has its place.
  const ash = h('div', { class: 'ash' }, from.ghost);
  const box = h('div', { class: 'burn', 'aria-hidden': 'true', style: `left:${left};top:${top};--w:${from.w}px` }, ash, h('i', { class: 'fire-line' }));
  const time = { duration: BURN, delay: at - now, fill: 'both' as const };
  const b: Burn = { into: into.uid, box, from: { x: from.x, y: from.y, w: from.w }, at, made: now, fresh: true, anims: [
    ash.animate([{ maskPosition: '0 0', filter: 'none' }, { filter: 'sepia(.7) saturate(3) brightness(1.2)', offset: .35 }, { maskPosition: '0 100%', filter: 'sepia(1) saturate(2) brightness(.4)' }], time),
    box.lastElementChild!.animate([{ backgroundPosition: '0 0' }, { backgroundPosition: '0 100%' }], time),
  ] };
  b.anims[0].onfinish = () => box.remove();
  burns.push(b);
  document.body.append(box);
  closing = at + BURN * .8 - now;
}

/** Sends the embers of the latest burns, once the Pokémon they go to is drawn. */
function sendEmbers() {
  const now = Date.now();
  for (const b of burns) {
    if (!b.fresh) continue;
    b.fresh = false;
    const to = ui.view === 'recruit' ? spotOf(landingEl(b.into)) : null;
    if (!to) continue;
    const { x, y, w } = b.from, tall = w / .74;
    for (let i = 0; i < EMBERS; i++) {
      // They come off the burning edge as it climbs, spread over its width.
      const t = i / (EMBERS - 1), sx = x + (((i * 5) % EMBERS) / (EMBERS - 1) - .5) * w * .8, sy = y + (.45 - t * .85) * tall, size = w * (.1 + (i % 3) * .035);
      const dx = to.x - sx + ((i % 5) - 2) * w * .07, dy = to.y - sy, sway = (i % 2 ? 1 : -1) * w * .22;
      const ember = h('i', { class: 'ember', 'aria-hidden': 'true', style: `left:${sx - size / 2}px;top:${sy - size / 2}px;width:${size}px;height:${size}px` });
      document.body.append(ember);
      const a = ember.animate([
        { transform: 'scale(.2)', opacity: 0, easing: 'ease-out' },
        { transform: `translate(${sway}px, ${-w * .18}px) scale(1.2)`, opacity: 1, offset: .35, easing: 'ease-in' },
        { transform: `translate(${dx}px, ${dy}px) scale(.6)`, opacity: .9 },
      ], { duration: 460, delay: b.at - now + 60 + t * (FED - 520), fill: 'both' });
      a.onfinish = () => ember.remove();
      b.anims.push(a);
    }
    const flare = h('i', { class: 'flare', 'aria-hidden': 'true', style: `left:${to.x - to.w}px;top:${to.y - to.w}px;width:${to.w * 2}px;height:${to.w * 2}px` });
    document.body.append(flare);
    const a = flare.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(.85)', opacity: .9, offset: .4 }, { transform: 'scale(1.1)', opacity: 0 }], { duration: 420, delay: b.at - now + FED - 220, fill: 'both' });
    a.onfinish = () => flare.remove();
    b.anims.push(a);
  }
  burns = burns.filter(b => now < b.at + FED);
}

/** Puts off the ones the latest render started. Call before holdFalls, which puts off the rows too. */
function holdBurns(ms: number) {
  const now = Date.now(), late = burns.filter(b => now - b.made < 100);
  for (const b of late) {
    b.at += ms; b.made = 0;
    for (const a of b.anims) a.effect!.updateTiming({ delay: Number(a.effect!.getTiming().delay) + ms });
  }
  if (late.length && !falls.some(f => now - f.made < 100)) holdSlides(ms);
}

function endBurns() {
  document.querySelectorAll('.burn, .ember, .flare').forEach(x => x.remove());
  burns = []; closing = null;
}

// ───────────────────────── Runaway ─────────────────────────
// Only some cards have an effect of their own here (docs/animations-todo.md). The Deerling and Sawsbuck:
// as one is sold, a light gust crosses your field with the leaves of its Summer Form or the snow of its Winter Form.
const GUSTS: Record<string, string[]> = { 'Deerling (Summer Form)': ['leaf'], 'Deerling (Winter Form)': ['snow'], Sawsbuck: ['leaf', 'snow'] };
const GUST = 900, GUST_LEAD = 240, FLECKS = 16;
let gusts: { at: number; made: number; fresh: boolean; box: HTMLElement; anims: Animation[] }[] = [];
/** How long the stats wait for a gust that just started, in ms. The stats run along the field from the left, as it does. */
const gustLead = () => Math.max(0, ...gusts.filter(x => x.fresh).map(x => x.at + GUST_LEAD - Date.now()));

function noteRunaway(u: Unit) {
  const kinds = GUSTS[u.card], row = app.querySelector('.field > .board')?.getBoundingClientRect();
  if (!kinds || !row || still() || ui.view !== 'recruit') return;
  const now = Date.now();
  const box = h('div', { class: 'gust', 'aria-hidden': 'true', style: `left:${row.left}px;top:${row.top}px;width:${row.width}px;height:${row.height}px` });
  const anims: Animation[] = [];
  document.body.append(box);
  for (let i = 0; i < FLECKS; i++) {
    const size = 10 + (i * 7) % 9, y = row.height * (.12 + ((i * 5) % FLECKS) / FLECKS * .72), turn = i % 2 ? 1 : -1, rise = row.height * .1 * turn;
    const el = h('i', { class: kinds[i % kinds.length], style: `top:${y}px;width:${size}px;height:${size}px` });
    box.append(el);
    const at = (x: number, dy: number, deg: number) => `translate(${row.width * x}px, ${dy}px) rotate(${deg * turn}deg)`;
    anims.push(el.animate([
      { transform: at(-.02, 0, 0), opacity: 0 },
      { transform: at(.25, -rise, 130), opacity: .9, offset: .25 },
      { transform: at(.7, rise, 300), opacity: .9, offset: .7 },
      { transform: at(1, -rise * .5, 430), opacity: 0 },
    ], { duration: GUST * .72, delay: i * GUST * .28 / FLECKS, easing: 'ease-in-out', fill: 'both' }));
  }
  Promise.allSettled(anims.map(a => a.finished)).then(() => box.remove());
  gusts = gusts.filter(x => now < x.at + GUST);
  gusts.push({ at: now, made: now, fresh: true, box, anims });
}

// Tadbulb: it pops like a bubble where it stood, and a small spark runs to each item in the Mart, which its Runaway makes better.
// Nothing runs if the Mart has no items, and with reduced motion the effect only shows in the text.
const POP = 340, ZAP = 420, ZAP_GAP = 110;
function noteBubble(u: Unit) {
  if (still() || ui.view !== 'recruit') return;
  const from = spotOf(landingEl(u.uid)) ?? (dropAt ? { x: dropAt.x, y: dropAt.y, w: 90 } : spotOf(app.querySelector('.field > .board')));
  if (!from) return;
  const size = Math.round(from.w * .9), now = Date.now(), anims: Animation[] = [];
  const box = h('div', { class: 'gust bubble-fx', 'aria-hidden': 'true', style: 'left:0;top:0;width:100vw;height:100vh;overflow:visible' });
  const at = (x: number, y: number, s: number) => `translate(${x - size / 2}px, ${y - size / 2}px) scale(${s})`;
  const bubble = h('i', { class: 'bubble', style: `width:${size}px;height:${size}px` });
  box.append(bubble);
  anims.push(bubble.animate([
    { transform: at(from.x, from.y, .35), opacity: 0 },
    { transform: at(from.x, from.y, .95), opacity: 1, offset: .55 },
    { transform: at(from.x, from.y, 1.3), opacity: 0 },
  ], { duration: POP, easing: 'ease-out', fill: 'both' }));
  const items = [...app.querySelectorAll<HTMLElement>('.field > .shop .card.item')].map(el => spotOf(el)).filter((x): x is Spot => !!x);
  items.forEach((to, k) => {
    const delay = POP * .6 + k * ZAP_GAP, spark = h('i', { class: 'spark' }), flash = h('i', { class: 'spark-ring', style: `width:${to.w}px;height:${Math.round(to.w / .74)}px` });
    box.append(spark, flash);
    const dot = (x: number, y: number, s: number) => `translate(${x - 7}px, ${y - 7}px) scale(${s})`;
    anims.push(spark.animate([
      { transform: dot(from.x, from.y, .4), opacity: 0 },
      { transform: dot(from.x, from.y, 1), opacity: 1, offset: .15 },
      { transform: dot(to.x, to.y, 1), opacity: 1, offset: .85 },
      { transform: dot(to.x, to.y, .3), opacity: 0 },
    ], { duration: ZAP, delay, easing: 'ease-in-out', fill: 'both' }));
    anims.push(flash.animate([
      { transform: `translate(${to.x - to.w / 2}px, ${to.y - to.w / .74 / 2}px) scale(.5)`, opacity: 0 },
      { transform: `translate(${to.x - to.w / 2}px, ${to.y - to.w / .74 / 2}px) scale(.7)`, opacity: 1, offset: .3 },
      { transform: `translate(${to.x - to.w / 2}px, ${to.y - to.w / .74 / 2}px) scale(1.15)`, opacity: 0 },
    ], { duration: 360, delay: delay + ZAP * .85, easing: 'ease-out', fill: 'both' }));
  });
  document.body.append(box);
  Promise.allSettled(anims.map(a => a.finished)).then(() => box.remove());
  gusts = gusts.filter(x => now < x.at + GUST);
  gusts.push({ at: now, made: now, fresh: true, box, anims });
}
/** Puts off the ones the latest action started. */
function holdGusts(ms: number) {
  for (const x of gusts) if (Date.now() - x.made < 100) {
    x.at += ms; x.made = 0;
    for (const a of x.anims) a.effect!.updateTiming({ delay: Number(a.effect!.getTiming().delay) + ms });
  }
}
function endGusts() { gusts.forEach(x => x.box.remove()); gusts = []; }

// ───────────────────────── discards ─────────────────────────
// A discarded card comes apart where it was on the bench: it lifts, pales, and its pieces drift off as they fade.
// The bench closes up behind it, and what the discard gives (stats, a card, a glow) shows as it breaks.
// Several go one after another, from the left.
const DISCARD = 760, DISCARD_GAP = 90, BREAK = .3, SHARD_COLS = 3, SHARD_ROWS = 4;
let discards: { at: number; made: number; fresh: boolean; box: HTMLElement; anims: Animation[] }[] = [];
/** Each bench card as last drawn. By the card, because items have no id and the bench has already changed when a discard is told. */
const handEls = new WeakMap<HandCard, HTMLElement>();
/** How long what a discard gives waits for the card to break, in ms. */
const discardLead = () => Math.max(0, ...discards.filter(d => d.fresh).map(d => d.at + DISCARD * BREAK - Date.now()));

/** The pieces of a card, as the corners of each in % of it. The outer ones reach past its edge, for the badges that stick out. */
const SHARDS = (() => {
  const at = (c: number, r: number) => {
    const edge = (i: number, n: number, off: number) => (i === 0 ? -25 : i === n ? 125 : i / n * 100 + off);
    return [edge(c, SHARD_COLS, (r * 5 + c * 3) % 4 * 6 - 9), edge(r, SHARD_ROWS, (c * 7 + r * 3) % 5 * 4 - 8)];
  };
  return Array.from({ length: SHARD_COLS * SHARD_ROWS }, (_, i) => {
    const c = i % SHARD_COLS, r = Math.floor(i / SHARD_COLS);
    return { x: (c + .5) / SHARD_COLS - .5, y: (r + .5) / SHARD_ROWS - .5, shape: [at(c, r), at(c + 1, r), at(c + 1, r + 1), at(c, r + 1)].map(([x, y]) => `${x}% ${y}%`).join(',') };
  });
})();

/** Called while the page still shows the card on the bench. */
function noteDiscard(c: HandCard) {
  if (ui.view !== 'recruit') return;
  const el = handEls.get(c);
  if (!el?.isConnected || !el.offsetWidth) return;
  const from = liftCard(el, null);
  if (!from) return;
  const now = Date.now(), before = discards.filter(d => d.fresh).pop();
  const at = before ? before.at + DISCARD_GAP : now;
  const { left, top } = from.ghost.style;
  from.ghost.classList.remove('flying', 'inflight', 'aimed', 'doomed');
  from.ghost.style.left = from.ghost.style.top = ''; // The box has its place.
  const w = from.w, tall = el.offsetHeight, faded = Number(getComputedStyle(el).opacity); // A linked one may have faded already.
  const time = { duration: DISCARD, delay: at - now, fill: 'both' as const };
  const glow = h('i', { class: 'husk' }), pieces = h('div', { class: 'shards' });
  const box = h('div', { class: 'discard', 'aria-hidden': 'true', style: `left:${left};top:${top};width:${w}px;height:${tall}px` }, glow, pieces);
  const anims = [
    pieces.animate([{ transform: 'none', filter: 'none', easing: 'ease-out' }, { transform: `translateY(${-w * .08}px)`, filter: 'saturate(.35) brightness(1.35)', offset: BREAK }, { transform: `translateY(${-w * .14}px)`, filter: 'saturate(.2) brightness(1.2)' }], time),
    glow.animate([{ opacity: 0, transform: 'scale(.7)' }, { opacity: .9, transform: 'scale(1)', offset: BREAK }, { opacity: 0, transform: 'scale(1.2)', offset: .7 }, { opacity: 0, transform: 'scale(1.2)' }], time),
  ];
  SHARDS.forEach((s, i) => {
    const piece = h('div', { class: 'shard', style: `clip-path:polygon(${s.shape});transform-origin:${(s.x + .5) * 100}% ${(s.y + .5) * 100}%` }, i ? from.ghost.cloneNode(true) as HTMLElement : from.ghost);
    pieces.append(piece);
    const turn = ((i * 7) % 5 - 2) * 14;
    anims.push(piece.animate([
      { transform: 'none' },
      { transform: 'none', offset: BREAK, easing: 'cubic-bezier(.2, .7, .5, 1)' },
      { transform: `translate(${s.x * w * .9}px, ${s.y * w * .7 - w * (.1 + (i % 3) * .07)}px) rotate(${turn}deg) scale(.45)` },
    ], time), piece.animate([{ opacity: faded }, { opacity: Math.max(faded, .9), offset: BREAK }, { opacity: 0 }], time));
  });
  const d = { at, made: now, fresh: true, box, anims };
  anims[0].onfinish = () => { box.remove(); discards = discards.filter(x => x !== d); };
  discards.push(d);
  document.body.append(box);
}

/** Where each bench card stands on the page as it is now. */
const handSpots = () => new Map(me().hand.flatMap(c => { const el = handEls.get(c); return el?.isConnected && el.offsetWidth ? [[c, el.getBoundingClientRect().left] as const] : []; }));
/** The cards left on the bench close up once the discarded ones break. */
function closeHand(before: Map<HandCard, number>) {
  const delay = discardLead();
  for (const [c, was] of before) {
    const el = handEls.get(c);
    if (!el?.isConnected) continue;
    const dx = was - el.getBoundingClientRect().left;
    if (Math.abs(dx) > 1) el.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: SLIDE, delay, fill: 'backwards', easing: 'ease-out', id: 'close' });
  }
}

/** Puts off the ones the latest action started: a linked card goes once the one played lands. */
function holdDiscards(ms: number) {
  const late = discards.filter(d => Date.now() - d.made < 100);
  if (!late.length) return;
  for (const d of late) { d.at += ms; d.made = 0; }
  for (const a of [...late.flatMap(d => d.anims), ...document.getAnimations().filter(x => x.id === 'close')]) a.effect!.updateTiming({ delay: Number(a.effect!.getTiming().delay) + ms });
}
function endDiscards() { discards.forEach(d => d.box.remove()); discards = []; }

// ───────────────────────── Shiny Charm ─────────────────────────
// A Pokémon turning Shiny on the field: its old colors go white, the Shiny ones come out of the flash, and stars
// ring out as they do when a Shiny appears in the games. The stats follow the flash.
const SHINE = 1500, SHINE_LEAD = 420;
const shines = new Map<number, { card: string; at: number; made: number; fresh: boolean }>();
/** How long the stats of the ones that just turned wait, in ms. */
const shineLead = () => Math.max(0, ...[...shines.values()].filter(s => s.fresh).map(s => s.at + SHINE_LEAD - Date.now()));

function paintShines() {
  for (const [uid, s] of shines) {
    s.fresh = false;
    const el = ui.view === 'recruit' ? landingEl(uid) : null;
    if (el) clearShine(el);
    if (Date.now() >= s.at + SHINE) { shines.delete(uid); continue; }
    if (!el) continue;
    el.classList.add('shining');
    el.style.setProperty('--shine', `${s.at - Date.now()}ms`);
    el.querySelector('.sprite')?.after(h('i', { class: 'was-plain', 'aria-hidden': 'true' }, sprite(card(s.card).dex, false, s.card)));
    el.append(h('i', { class: 'shine', 'aria-hidden': 'true', onanimationend: (e: Event) => { if ((e.target as Element).matches('.star:last-child')) clearShine(el); } },
      h('i', { class: 'glow' }), Array.from({ length: 8 }, (_, i) => h('i', { class: 'star', style: `--a:${i * 45}deg;--n:${i * 35}ms` }))));
  }
}
function clearShine(el: HTMLElement) {
  el.classList.remove('shining');
  el.querySelectorAll('.was-plain, .shine').forEach(x => x.remove());
}
/** Puts off the ones the latest render started. */
function holdShines(ms: number) {
  for (const s of shines.values()) if (Date.now() - s.made < 100) { s.at += ms; s.made = 0; }
  paintShines();
}

// ───────────────────────── Choose One ─────────────────────────
// A seam opens down the card that asks, and it parts in two lights, one to each side, and its options come out of it. The one picked goes
// back into the card it is for, and what it does follows.
const FORK = 700, FORK_OPEN = 420;
const forks = new Map<number, { at: number; made: number }>();
function paintForks() {
  for (const [uid, f] of forks) {
    const el = landingEl(uid);
    el?.querySelector('.fork')?.remove();
    if (Date.now() >= f.at + FORK) forks.delete(uid);
    else el?.append(h('i', { class: 'fork', 'aria-hidden': 'true', style: `--d:${f.at - Date.now()}ms`, onanimationend: (e: Event) => { const x = e.currentTarget as Element; if (e.target === x.lastChild) x.remove(); } }, h('i', { class: 'seam' }), h('i', { class: 'left' }), h('i', { class: 'right' })));
  }
}
/** Puts off the ones the latest render started. */
function holdForks(ms: number) {
  for (const f of forks.values()) if (Date.now() - f.made < 100) { f.at += ms; f.made = 0; }
  paintForks();
}
/** Starts each option of a Choose One that is opening from the card that asks. */
function splitOptions() {
  const pd = ui.view === 'recruit' ? me().pending[0] : undefined;
  const at = pd?.kind === 'option' && pd.art && pd.uid !== undefined ? spotOf(landingEl(pd.uid)) : null;
  if (at) for (const el of app.querySelectorAll<HTMLElement>('.modal-back.opening .full.fan')) {
    el.classList.remove('fan'); // Its start would hide where it ends.
    const r = el.getBoundingClientRect();
    el.style.setProperty('--fx', `${at.x - r.left - r.width / 2}px`);
    el.style.setProperty('--fy', `${at.y - r.top - r.height / 2}px`);
    el.classList.add('fan', 'split');
  }
}

// ───────────────────────── Send Out ─────────────────────────
// When a Send Out effect triggers, a Poké Ball opens over the Pokémon, which comes out of it in a soft flash of
// its type's color. A ring goes out for each time the effect triggers.
const SEND = 900, SEND_OPEN = 320, SEND_RING = 170;
/** By board uid. `fresh` until the render that first shows it is done. */
const sendOuts = new Map<number, { at: number; times: number; fresh: boolean }>();

/** Puts off the ones the latest render started. */
function holdSendOuts(ms: number) {
  const now = Date.now();
  for (const s of sendOuts.values()) if (now - s.at < 100) s.at += ms;
  paintSendOuts();
}

function clearSendOut(el: HTMLElement) {
  el.classList.remove('sent');
  el.querySelectorAll('.sendout').forEach(x => x.remove());
}

/** Draws every one still playing, from wherever it has got to. */
function paintSendOuts() {
  const now = Date.now();
  for (const [uid, s] of sendOuts) {
    s.fresh = false;
    const el = landingEl(uid);
    if (el) clearSendOut(el);
    if (now >= s.at + SEND + (s.times - 1) * SEND_RING) { sendOuts.delete(uid); continue; }
    if (!el) continue;
    el.classList.add('sent');
    el.style.setProperty('--send', `${s.at - now}ms`);
    el.append(h('i', { class: 'sendout', 'aria-hidden': 'true' },
      h('i', { class: 'flash' }),
      Array.from({ length: s.times }, (_, i) => h('i', { class: 'ring', style: `--n:${i * SEND_RING}ms` })),
      h('i', { class: 'half top' }), h('i', { class: 'half bottom' })));
  }
}

// ───────────────────────── Expert Belt ─────────────────────────
// The neighbours' Gems cross over to the target: they lose the stats as the Gems leave, and it gains them as they arrive.
const SIPHON = 560, MOTE_GAP = 60;
let siphons: { from: Landing; to: Landing; n: number }[] = [];
/** How long a Pokémon's stats wait for Gems on the move, or null if it has no part in it. */
const siphonWait = (id: string) => (siphons.some(s => String(s.from) === id) ? 0 : siphons.some(s => String(s.to) === id) ? SIPHON : null);

function sendSiphons() {
  const list = siphons;
  siphons = [];
  for (const s of list) {
    const a = spotOf(landingEl(s.from)), b = spotOf(landingEl(s.to));
    if (!a || !b || still()) continue;
    const size = a.w * .5, dx = b.x - a.x, dy = b.y - a.y;
    for (let i = 0; i < Math.min(s.n, 5); i++) {
      const mote = h('div', { class: 'gem-mote', 'aria-hidden': 'true', style: `left:${a.x - size / 2}px;top:${a.y - size / 2}px;width:${size}px;height:${size}px` }, itemArt(GEM));
      document.body.append(mote);
      const anim = mote.animate([
        { transform: 'scale(.3)', opacity: 0 },
        { transform: 'translateY(-12%) scale(1.1)', opacity: 1, offset: .25 },
        { transform: `translate(${dx * .55}px, ${dy * .55 - size * .9}px) scale(1)`, opacity: 1, offset: .65 },
        { transform: `translate(${dx}px, ${dy}px) scale(.45)`, opacity: .2 },
      ], { duration: SIPHON, delay: i * MOTE_GAP, easing: 'ease-in-out', fill: 'both', id: 'siphon' });
      anim.onfinish = () => mote.remove();
    }
  }
}
/** Puts off the ones that have not left yet, until the item lands. */
function holdSiphons(ms: number) {
  for (const a of document.getAnimations()) if (a.id === 'siphon' && Number(a.currentTime ?? 0) < 50) a.effect!.updateTiming({ delay: Number(a.effect!.getTiming().delay) + ms });
}

// ───────────────────────── Recoil ─────────────────────────
// Recoil hits your health as a lost fight does, in crimson. HP and armor keep their old values until it lands.
// When it is undone, it shows gray in a blue "no" sign and nothing shakes.
const RECOIL = 1200;
/** `fresh` until the render that first shows it: all the Recoil of one action lands as one hit. */
let recoiled: { n: number; undone: boolean; was: Vitals; at: number; made: number; fresh: boolean } | null = null;
let recoilLands = 0;

/** Called before the damage is taken. */
function noteRecoil(p: Player, n: number, undone: boolean) {
  if (ui.view !== 'recruit' || still()) return;
  if (recoiled?.fresh && recoiled.undone === undone) { recoiled.n += n; return; }
  const now = Date.now(), sending = [...sendOuts.values()].some(s => s.fresh);
  recoiled = { n, undone, was: { hp: p.hp, armor: p.armor }, at: now + (sending ? SEND_OPEN : 0), made: now, fresh: true };
}

function paintRecoil() {
  clearTimeout(recoilLands);
  if (!recoiled) return;
  const r = recoiled, now = Date.now();
  r.fresh = false;
  if (ui.view !== 'recruit' || now >= r.at + RECOIL) { recoiled = null; return; }
  const el = app.querySelector<HTMLElement>('.trainer-card.you .hp-now');
  if (!el) return;
  const v = now < r.at ? r.was : me();
  el.className = `hp-now ${r.undone ? 'undone' : 'struck'}`;
  el.style.setProperty('--d', `${r.at - now}ms`);
  el.replaceChildren(healthBadges(v.hp, v.armor), h('div', { class: `dmg recoil-hit ${r.undone ? 'undone' : ''}`, style: `animation-delay:${r.at - now}ms`, 'aria-hidden': 'true' }, h('span', {}, `-${r.n}`)));
  if (now < r.at) recoilLands = window.setTimeout(paintRecoil, r.at - now);
}

/** Puts off what the latest render started, until the card that causes it lands. */
function holdRecoil(ms: number) {
  if (!recoiled || Date.now() - recoiled.made >= 100) return;
  recoiled.at += ms; recoiled.made = 0;
  paintRecoil();
}

// ───────────────────────── money and armor gained ─────────────────────────
// What went up since the last render shows where it is kept: coins drop into their slots, a new slot opens, the
// ₽ for next turn pops on its chip, and the shield swells. Until it lands, the old number stays.
const GAIN = 1100, COIN_GAP = 90;
interface Purse { gold: number; max: number; next: number; armor: number }
interface Gain { from: number; to: number; at: number; made: number }
let purse: { game: Game; turn: number; now: Purse } | null = null;
const gains = new Map<keyof Purse, Gain>();
let gainLands = 0;

/** `lead`: how long the screen takes to be ready. */
function noticeGains(lead: number) {
  if (ui.view !== 'recruit') return gains.clear();
  const p = me(), turn = g().turn, now = Date.now();
  const t: Purse = { gold: p.gold, max: g().moneyMax(p), next: p.goldNext, armor: p.armor };
  // A new turn brings the usual money without a show, then what was banked on top of it.
  const was = purse?.game === g() && purse.turn === turn ? purse.now : { ...t, gold: Math.min(t.gold, t.max) };
  purse = { game: g(), turn, now: t };
  for (const k of Object.keys(t) as (keyof Purse)[]) {
    if (t[k] === was[k]) continue;
    const had = gains.get(k);
    gains.delete(k);
    if (t[k] > was[k] && !still()) gains.set(k, { from: had && now < had.at && had.from < t[k] ? had.from : was[k], to: t[k], at: now + lead, made: now });
  }
  paintGains();
}

/** Draws what is still playing, from wherever it has got to. `done` ends it all at once. */
function paintGains(done = false) {
  clearTimeout(gainLands);
  app.querySelectorAll('.gain-n, .bump.of-armor').forEach(x => x.remove());
  const now = Date.now(), bar = app.querySelector<HTMLElement>('.money-bar'), health = app.querySelector<HTMLElement>('.trainer-card.you .stats.health');
  const chip = app.querySelector<HTMLElement>('.prank-chip.banked'), shield = health?.querySelector<HTMLElement>('.armor');
  bar?.querySelectorAll('.gained, .opened').forEach(x => x.classList.remove('gained', 'opened'));
  chip?.classList.remove('gained');
  shield?.classList.remove('bumped', 'up', 'fresh');
  for (const [k, x] of gains) if (done || now >= x.at + GAIN + Math.min(x.to - x.from, COIN_SLOTS) * COIN_GAP) gains.delete(k);
  if (!purse || ui.view !== 'recruit') return;
  const shown = (k: keyof Purse) => { const x = gains.get(k); return x && now < x.at ? x.from : purse!.now[k]; };
  if (bar) {
    const gold = shown('gold');
    bar.querySelector('.money-count b')!.lastChild!.textContent = `${gold}`;
    bar.querySelector('.money-count small')!.textContent = ` / ${Math.max(gold, shown('max'))}`;
  }
  const coins = [...bar?.querySelectorAll<HTMLElement>('.coins span') ?? []];
  const note = (x: Gain, cls: string, text: string) => bar?.querySelector('.money-count')!.append(h('i', { class: `gain-n ${cls}`, style: `--d:${x.at - now}ms`, 'aria-hidden': 'true' }, text));
  const gold = gains.get('gold'), max = gains.get('max'), next = gains.get('next'), armor = gains.get('armor');
  if (max) {
    coins.slice(Math.max(max.from, purse.now.gold), max.to).forEach(c => { c.classList.add('opened'); c.style.setProperty('--d', `${max.at - now}ms`); });
    note(max, 'of-max', `+${max.to - max.from} max`);
  }
  if (gold) {
    coins.slice(gold.from, gold.to).forEach((c, i) => { c.classList.add('gained'); c.style.setProperty('--d', `${gold.at - now + i * COIN_GAP}ms`); });
    note(gold, 'of-gold', `+${gold.to - gold.from}`);
  }
  if (next && chip) { chip.classList.add('gained'); chip.style.setProperty('--d', `${next.at - now}ms`); }
  if (armor && shield) {
    const time = `--d:${armor.at - now}ms;--ms:${GAIN}ms`;
    shield.textContent = `${now < armor.at ? armor.from : armor.to}`;
    shield.classList.add('bumped', 'up');
    if (!armor.from) shield.classList.add('fresh');
    shield.style.cssText = time;
    health!.append(h('i', { class: 'bump of-armor up', style: time, 'aria-hidden': 'true' }, h('b', {}, `+${armor.to - armor.from}`)));
  }
  const waits = [...gains.values()].map(x => x.at - now).filter(ms => ms > 0);
  if (waits.length) gainLands = window.setTimeout(() => paintGains(), Math.min(...waits));
}

/** Puts off what the latest render started, until the card that causes it lands. */
function holdGains(ms: number) {
  const now = Date.now();
  let any = false;
  for (const x of gains.values()) if (now - x.made < 100) { x.at += ms; x.made = 0; any = true; }
  if (any) paintGains();
}

// ───────────────────────── summons ─────────────────────────
// A summoned Pokémon hops out of the place of the one that summoned it and lands in its own, kicking up dust.
// One that Sturdy brings back rises where it fell, in the same spirit flames that Sturdy has on the card.
const BIRTH = 460, BIRTH_GAP = 160;
/** The dust and the flames last this much longer than the way in. */
const BIRTH_FX = 1.6;
/** By uid, on the board or in a fight. `from` is the middle of the place it comes out of. */
const births = new Map<number, { at: number; ms: number; from: { x: number; y: number } | null; rise: boolean }>();
/** Set when the rows are about to change, so the next render slides the cards apart: how long that waits, in ms. */
let parting: number | null = null;

// Outside combat the one knocked out has already left the field, so a copy of it faints where it stood. What it
// summoned, its own return and what the others gain from it all wait for that.
const DOWN = 560;
type Fall = { uid: number; ghost: HTMLElement; spot: { x: number; y: number }; at: number; next: number; fresh: boolean; made: number };
let falls: Fall[] = [];
const faintAt = (f: Fall) => { f.ghost.style.animation = `faint ${FAINT}ms ${f.at - Date.now()}ms both`; f.ghost.style.setProperty('--lit-delay', `${f.at - Date.now()}ms`); };
/** How long what the latest knock-outs cause has to wait, in ms. */
const fallLead = () => { const f = falls.filter(x => x.fresh).pop(); return f ? Math.max(0, f.at + DOWN - Date.now()) : 0; };

/** Called while the page still shows the Pokémon, or its card in the hand if it was only just played. */
function noteKnockOut(u: Unit) {
  if (ui.view !== 'recruit') return;
  const row = boardRow()?.getBoundingClientRect(), shown = landingEl(u.uid);
  const from = liftCard(shown ?? app.querySelector(`.hand [data-key="hand-${u.uid}"]`), shown || !row ? null : dropAt ?? { x: row.left + row.width / 2, y: row.top + row.height / 2, h: row.height });
  if (!from) return;
  const before = falls.filter(x => x.fresh).pop();
  const at = before ? before.next : Date.now() + ([...sendOuts.values()].some(s => s.fresh) ? SEND_OPEN : 0);
  const f: Fall = { uid: u.uid, ghost: from.ghost, spot: { x: from.x, y: from.y }, at, next: at + DOWN, fresh: true, made: Date.now() };
  from.ghost.addEventListener('animationend', e => { if (e.target === from.ghost) { from.ghost.remove(); falls = falls.filter(x => x !== f); } });
  falls.push(f);
  faintAt(f);
  document.body.append(from.ghost);
  parting = fallLead();
}

function noteEnter(u: Unit, by: Unit) {
  const f = falls.find(x => x.uid === by.uid && x.fresh);
  if (!f) return;
  births.set(u.uid, { at: f.next, ms: BIRTH, from: f.spot, rise: u === by });
  f.next += BIRTH_GAP;
}

/** Puts off the ones the latest render started: the card that knocks out has to land first. */
function holdFalls(ms: number) {
  const now = Date.now();
  const late = falls.filter(f => now - f.made < 100);
  if (!late.length) return;
  for (const f of late) { f.at += ms; f.next += ms; f.made = 0; faintAt(f); }
  for (const b of births.values()) if (b.at > now) b.at += ms;
  holdSlides(ms);
  paintBirths();
}
function holdSlides(ms: number) {
  for (const a of document.getAnimations()) if (a.id === 'slide') a.effect!.updateTiming({ delay: Number(a.effect!.getTiming().delay) + ms });
}

function paintBirths() {
  const now = Date.now();
  for (const [uid, b] of births) {
    if (now >= b.at + b.ms * BIRTH_FX) { births.delete(uid); continue; }
    const el = ui.view === 'combat' ? fighter(0, uid) ?? fighter(1, uid) : landingEl(uid);
    if (!el) continue;
    el.classList.remove('born', 'risen');
    el.querySelectorAll('.birth').forEach(x => x.remove());
    const r = el.getBoundingClientRect();
    const x = b.from ? b.from.x - r.left - r.width / 2 : 0, y = b.from ? b.from.y - r.top - r.height / 2 : 0;
    if (now < b.at + b.ms) el.classList.add(b.rise ? 'risen' : 'born');
    el.style.cssText += `;--bx:${x}px;--by:${y}px;--birth:${b.at - now}ms;--birth-ms:${b.ms}ms`;
    el.append(h('i', { class: `birth ${b.rise ? 'spirit' : 'dust'}`, 'aria-hidden': 'true' }, Array.from({ length: b.rise ? 5 : 6 }, (_, i) => h('i', { style: `--i:${i}` }))));
  }
}

// ───────────────────────── field transitions ─────────────────────────
// The far side of the field holds the shop, or the opponent in combat. A reroll flips its cards over;
// going into or out of combat, one side slides off and the other drops in. Cards that leave are copies
// on top of the page, since the render has already thrown the originals away.
const STAGGER = 45;
const TRANSITIONS = {
  /** `wait` is how long the new cards hold back while the old ones leave. */
  flip: { out: 160, wait: 130, in: 260, to: 'perspective(600px) rotateY(90deg)' },
  drop: { out: 260, wait: 200, in: 340, to: 'translateY(-45%) scale(.85)' },
  /** Your own Pokémon that fainted, coming back after combat. Nothing leaves. */
  rise: { out: 0, wait: 200, in: 340, to: 'none' },
};
type Transition = keyof typeof TRANSITIONS;
let farSide: 'shop' | 'foe' | null = null;
let farCards = new Set<string>();
/** Cards on their way in, by `data-deal` (far side) or `data-key` (your board). */
const dealt = new Map<string, { at: number; kind: Transition }>();
const farEls = (root: ParentNode) => [...root.querySelectorAll<HTMLElement>('.field > .shop [data-deal]')];

/**
 * Where the far cards are now. Taken before the next screen is built, because combat moves the panels
 * around the field into the new screen, which squashes the old one.
 */
const measureFar = () => farEls(app).map(el => {
  const r = el.getBoundingClientRect(), w = el.offsetWidth;
  return { el, w, left: r.left + r.width / 2 - w / 2, top: r.top + r.height / 2 - el.offsetHeight / 2 };
});
type Measured = ReturnType<typeof measureFar>;

function sweepOut(cards: Measured, kind: Transition) {
  const { out, to } = TRANSITIONS[kind];
  cards.forEach(({ el, w, left, top }, i) => {
    const ghost = copyCard(el, w);
    ghost.classList.replace('flying', 'leaving');
    Object.assign(ghost.style, { left: `${left}px`, top: `${top}px` });
    document.body.append(ghost);
    ghost.animate([{ transform: 'none', opacity: 1 }, { transform: to, opacity: 0 }],
      { duration: out, delay: i * STAGGER / 2, easing: 'ease-in', fill: 'forwards' }).onfinish = () => ghost.remove();
  });
}

/**
 * Compares the screen about to be shown with the one on the page, so call it before replacing that.
 * True when the shop and the opponent are trading places.
 */
function planTransition(next: HTMLElement, old: Measured) {
  if (ui.dex) return false; // The shop is only covered, so it isn't dealt again when it comes back.
  const side = ui.view === 'combat' ? 'foe' : ui.view === 'recruit' || ui.view === 'trainer' ? 'shop' : null;
  const cards = farEls(next).map(el => el.dataset.deal!);
  const before = farCards, from = farSide;
  farSide = side;
  farCards = new Set(cards);
  if (!side) { dealt.clear(); document.querySelectorAll('.leaving').forEach(x => x.remove()); return false; }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;

  const swapped = from !== null && from !== side;
  const fresh = swapped ? cards : cards.filter(k => !before.has(k));
  // A shop card that just vanishes was bought or incinerated. Only new cards arriving means a refresh.
  if (!swapped && (side !== 'shop' || !fresh.length)) return false;

  const kind: Transition = swapped ? 'drop' : 'flip';
  const gone = old.filter(({ el }) => swapped || !farCards.has(el.dataset.deal!));
  sweepOut(gone, kind);
  const start = Date.now() + (gone.length ? TRANSITIONS[kind].wait : 0);
  fresh.forEach((k, i) => dealt.set(k, { at: start + i * STAGGER, kind }));

  if (swapped && side === 'shop') {
    const standing = new Set([...app.querySelectorAll<HTMLElement>('.field > .board [data-key]')].map(el => el.dataset.key!.split('-').pop()));
    for (const u of me().board) if (!standing.has(String(u.uid))) dealt.set(`board-${u.uid}`, { at: start, kind: 'rise' });
  }
  return swapped;
}

/** Every render rebuilds the cards, so this picks each entrance up where it had got to. */
function dealIn() {
  for (const el of app.querySelectorAll<HTMLElement>('[data-deal], [data-key^="board-"]')) {
    const d = dealt.get(el.dataset.deal ?? el.dataset.key!);
    if (!d || Date.now() >= d.at + TRANSITIONS[d.kind].in) continue;
    el.classList.add(`deal-${d.kind}`);
    el.style.animationDuration = `${TRANSITIONS[d.kind].in}ms`;
    el.style.animationDelay = `${d.at - Date.now()}ms`;
  }
}

// ───────────────────────── evolutions ─────────────────────────
// The copies that combine fly up to the middle of the field, circle each other and merge in a flash. The
// evolved Pokémon bursts out with its Present, and both go to the hand. The game has already moved on by
// then, so the real cards wait hidden, as they do for a flight. Nothing here blocks a click.
const GATHER = 500, REVEAL = 450, DELIVER = 250;
interface Spot { x: number; y: number; w: number }
interface Combo { from: { card: () => HTMLElement; spot: Spot | null }[]; to: Unit; present: HandCard | null; tc: string }
/** Evolutions the next shop screen will show. One that happens as a turn ends waits for the fight to finish. */
let combos: Combo[] = [];
/** Where a card that isn't in the hand or on the board yet comes from: the shop, or a Discover. */
let comboOrigin: Spot | null = null;
/** When the last evolution on screen makes way for the next. */
let comboFree = 0;

const spotOf = (el: Element | null | undefined): Spot | null => {
  const r = el?.getBoundingClientRect();
  return r?.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2, w: (el as HTMLElement).offsetWidth } : null;
};

/** One that combines as soon as it is summoned comes from there. */
const birthSpot = (uid: number): Spot | null => { const at = births.get(uid)?.from; return at ? { ...at, w: app.querySelector<HTMLElement>('.field > .board .card')?.offsetWidth ?? 90 } : null; };

/** Called while the page still shows the cards that are about to combine. */
function noteEvolution(e: { from: Unit[]; item?: string; to: Unit; present: HandCard | null }) {
  const name = e.item;
  combos.push({
    from: [
      ...e.from.map(u => ({ card: () => unitCard(u, 'hand'), spot: spotOf(app.querySelector(`:is(.hand, .field) :is([data-key="hand-${u.uid}"], [data-key="board-${u.uid}"])`)) ?? birthSpot(u.uid) ?? comboOrigin })),
      ...(name ? [{ card: () => itemCard(name, ''), spot: spotOf([...app.querySelectorAll<HTMLElement>('.hand .card.item')].find(x => x.dataset.key?.endsWith(`-${name}`))) ?? comboOrigin }] : []),
    ],
    to: e.to, present: e.present, tc: hue(card(e.to.card)),
  });
}

const isEvolving = (c: HandCard) => combos.some(q => q.present === c || (c.kind === 'unit' && c.unit === q.to));

/** Starts every evolution waiting, one after another. `lead` holds back the first. */
function startCombos(lead: number) {
  const list = combos;
  combos = [];
  const field = app.querySelector('.field')?.getBoundingClientRect();
  if (!field || still()) return;
  for (const c of list) {
    const now = Date.now(), at = Math.max(now + lead, comboFree);
    comboFree = at + GATHER + REVEAL;
    playCombo(c, at - now, { x: field.left + field.width / 2, y: field.top + field.height / 2 });
  }
}

function endCombos() {
  document.querySelectorAll('.combo').forEach(x => x.remove());
  comboFree = 0;
}

const burst = () => [h('i', { class: 'rays' }), h('i', { class: 'ring' }), h('i', { class: 'ring', style: '--n:80ms' }),
  ...Array.from({ length: 14 }, (_, i) => h('i', { class: 'spark', style: `--a:${i * 360 / 14 + (i % 2) * 9}deg;--far:${i % 2 ? 2.1 : 2.8}` }))];

function playCombo(c: Combo, wait: number, mid: { x: number; y: number }) {
  const hc = me().hand.find(x => x.kind === 'unit' && x.unit === c.to);
  const landings: Landing[] = [hc ?? c.to.uid, ...(c.present ? [c.present] : [])];
  for (const l of landings) { inFlight.add(l); landingEl(l)?.classList.add('inflight'); }
  const handEl = landings.map(landingEl).find(Boolean) ?? app.querySelector<HTMLElement>('.hand .row > .card');
  const w = handEl?.offsetWidth || 90;
  const row = app.querySelector('.hand')!.getBoundingClientRect();
  const home: Spot = { x: row.left + row.width / 2, y: row.top + row.height / 2, w };

  const box = h('div', { class: `combo tb-${c.tc}`, style: `left:${mid.x}px;top:${mid.y}px;--w:${w}px;--d:${wait}ms;--gather:${GATHER}ms` }, h('i', { class: 'glow' }));
  document.body.append(box);
  /** Puts a newly made card on the stage, centered on the middle. */
  const place = (el: HTMLElement) => {
    delete el.dataset.key; // It stands for no card on the page.
    el.classList.add('flying');
    el.style.setProperty('--w', `${w}px`);
    box.append(el);
    Object.assign(el.style, { left: `${mid.x - w / 2}px`, top: `${mid.y - el.offsetHeight / 2}px` });
    return el;
  };

  // Each copy leaves its place for a ring around the middle, which spins faster as it closes in.
  const n = c.from.length, STEPS = 24;
  c.from.forEach(({ card: make, spot }, i) => {
    const el = place(make());
    // Copies from the same place fan out, so each one shows.
    const s = spot ?? home, same = c.from.slice(0, i).filter(o => (o.spot ?? home) === s).length;
    const sx = s.x - mid.x + same * w * .3, sy = s.y - mid.y, size = s.w / w;
    el.animate(Array.from({ length: STEPS + 1 }, (_, k) => {
      const t = k / STEPS, go = Math.min(1, t / .42), ease = go * go * (3 - 2 * go), close = Math.max(0, (t - .5) / .5);
      const a = (-90 + i * 360 / n + 560 * t * t) * Math.PI / 180, r = w * 1.2 * (1 - close * close);
      const x = sx + (Math.cos(a) * r - sx) * ease, y = sy + (Math.sin(a) * r * .8 - sy) * ease;
      return { transform: `translate(${x}px, ${y}px) scale(${size + (1 - .45 * close - size) * ease})`, filter: `brightness(${1 + close * close * 5})`, opacity: 1 };
    }), { duration: GATHER, delay: wait, fill: 'both' }).onfinish = () => el.remove();
    // While it waits its turn, its place on the page may be taken, so it stays out of sight.
    if (wait) el.animate([{ opacity: 0 }, { opacity: 0, offset: .999 }, { opacity: 1 }], { duration: wait });
  });

  const evolved = place(unitCard(c.to, 'hand'));
  const gift = c.present?.kind === 'present' ? place(presentCard(c.present, '')) : null;
  const apart = gift ? w * .62 : 0;
  const shown = [
    { el: evolved, x: -apart, big: 1.35, late: 0 },
    ...(gift ? [{ el: gift, x: apart * 1.3, big: 1.1, late: 150 }] : []),
  ];
  for (const { el, x, big, late } of shown) {
    el.animate([
      { transform: `scale(.3)`, filter: 'brightness(6)', opacity: 0 },
      { transform: `translate(${x}px, ${late ? -w * .5 : 0}px) scale(${big * 1.15})`, filter: 'brightness(2.2)', opacity: 1, offset: .4 },
      { transform: `translate(${x}px, 0) scale(${big * .96})`, filter: 'brightness(1)', offset: .7 },
      { transform: `translate(${x}px, 0) scale(${big})`, filter: 'brightness(1)', opacity: 1 },
    ], { duration: 300, delay: wait + GATHER + late, easing: 'ease-out', fill: 'both' });
  }

  window.setTimeout(() => {
    if (!box.isConnected) return;
    box.append(...burst(), h('div', { class: 'combo-name', role: 'status' }, `${c.to.shiny ? 'Shiny ' : ''}${c.to.card}!`));
  }, wait + GATHER);

  window.setTimeout(() => {
    if (!box.isConnected) return;
    shown.forEach(({ el, x, big }, i) => {
      const to = landings[i], end = landingEl(to), spot = spotOf(end) ?? { ...home, w: w * .3 };
      el.animate([
        { transform: `translate(${x}px, 0) scale(${big})`, opacity: 1 },
        { transform: `translate(${spot.x - mid.x}px, ${spot.y - mid.y}px) scale(${spot.w / w})`, opacity: end ? 1 : 0 },
      ], { duration: DELIVER, delay: i * 50, easing: 'ease-in-out', fill: 'both' }).onfinish = () => {
        el.remove();
        inFlight.delete(to);
        landingEl(to)?.classList.remove('inflight');
        if (i === shown.length - 1) box.remove();
      };
    });
  }, wait + GATHER + REVEAL);
}

// ───────────────────────── opening a Discover ─────────────────────────
// A Present or item that Discovers flies to the middle, shakes and bursts into blank cards, and the choices fan out of it.
// Any other Discover dims the table first and then fans out. Nothing can be picked until the choices are out.
const UNWRAP = 900, DEAL_OUT = 420, DEAL_GAP = 90;
/** How long the next Discover waits for what brings it: a card bursting, a Pokémon landing, a ribbon passing. */
let openLead = 0;

/** Works out when a Discover opens, the first time it is drawn. */
function noteOpening(of: object) {
  if (ui.opening.of === of) return;
  ui.opening = { of, at: Date.now() + openLead + trainLead(), over: !openLead && !trainLead() && !!app.querySelector('.modal-back') };
}

const blanks = () => Array.from({ length: 9 }, (_, i) => h('i', { class: 'blank', style: `--a:${(i - 4) * 21}deg;--far:${i % 2 ? 2.7 : 2.1};--spin:${(i - 4) * 70}deg` }));

function burstOpen(from: NonNullable<ReturnType<typeof liftCard>>) {
  const el = from.ghost, mid = { x: innerWidth / 2, y: innerHeight / 2 };
  const box = h('div', { class: 'combo opener', style: `left:${mid.x}px;top:${mid.y}px;--w:${from.w * 1.3}px` }, el);
  document.body.append(box);
  const at = `translate(${mid.x - from.x}px, ${mid.y - from.y}px)`;
  el.animate([
    { transform: 'none', filter: 'brightness(1)', easing: 'ease-in-out' },
    { transform: `${at} scale(1.7)`, offset: .42 },
    ...[-9, 9, -11, 11].map((deg, i) => ({ transform: `${at} scale(${1.7 + i * .05}) rotate(${deg}deg)`, filter: `brightness(${1 + i * .2})`, offset: .52 + i * .09 })),
    { transform: `${at} scale(1.5)`, filter: 'brightness(2)', opacity: 1, offset: .88 },
    { transform: `${at} scale(2.5)`, filter: 'brightness(6)', opacity: 0 },
  ], { duration: UNWRAP, fill: 'both' }).onfinish = () => el.remove();
  window.setTimeout(() => { if (box.isConnected) box.append(...blanks()); }, UNWRAP * .88);
  window.setTimeout(() => box.remove(), UNWRAP + 1000);
}

// ───────────────────────── play flows ─────────────────────────
function probeUnit(): Unit {
  return { uid: -1, card: '', atk: 0, hp: 0, shiny: false, kw: [], taught: [], copies: {}, prog: {}, done: {}, temp: { atk: 0, hp: 0, kw: [] } };
}

function startPlay(handIdx: number, pos?: number, merge?: Unit) {
  const p = me();
  const hc = p.hand[handIdx];
  if (!hc) return;
  if (hc.kind === 'unit' && hc.boxed) return toast(`${hc.unit.card} is Boxed. It opens in ${turnsLeft(hc.boxed)}.`);
  if (hc.kind === 'site') return toast(`The Excavation Site opens ${siteWhen(hc.left)}.`);
  const others = p.hand.some((c, i) => i !== handIdx && !g().isBoxed(c));
  if (hc.kind === 'unit') {
    // Magnet Pull: dropped just left of a Pokémon it can join, it merges onto it and takes no slot. Anywhere else it is a normal card.
    if (merge) return runFlow({ kind: 'unit', handIdx, args: { target: merge.uid }, steps: [], label: hc.unit.card, valid: () => false });
    if (p.board.length >= RULES.boardSize) return toast('Field is full (7). Sell a Pokémon first.');
    const fx = CARD_FX[hc.unit.card];
    const ctx = g().ctx(p, hc.unit, 1);
    const valid = (u: Unit) => !!fx?.target && fx.target(ctx, u);
    const steps: Step[] = [];
    if (fx?.target && p.board.some(valid)) steps.push('target');
    return runFlow({ kind: 'unit', handIdx, args: { pos }, steps, label: hc.unit.card, valid });
  }
  const anyMart = () => p.shop.some(Boolean);
  if (hc.kind === 'gem') {
    if (!p.board.length && !anyMart()) return toast('No Pokémon to use it on.');
    return runFlow({ kind: 'gem', handIdx, args: {}, steps: ['target'], label: 'Gem', valid: () => true, mart: () => true });
  }
  if (hc.kind === 'present') return runFlow({ kind: 'item', handIdx, args: {}, steps: [], label: 'Present', valid: () => false });
  if (hc.kind === 'move') {
    const mv = moveOf(hc.from);
    if (mv.mart && !anyMart()) return toast('No Mart Pokémon to use it on.');
    if (mv.aimed && !p.board.length && !anyMart()) return toast('No Pokémon to use it on.');
    return runFlow({ kind: 'item', handIdx, args: {}, steps: mv.aimed ? ['target'] : [], label: mv.name, valid: () => !mv.mart, mart: mv.aimed ? () => true : undefined });
  }
  const d = item(hc.item);
  if (d.kind === 'Evolution') return toast('Evolution items work automatically: own 2 copies of a Pokémon that uses it.');
  const fx = ITEM_FX[hc.item];
  const ctx = g().ctx(p, probeUnit(), 1);
  const valid = (u: Unit) => !!fx.target && fx.target(ctx, u);
  const mart = fx.target && fx.mart ? (s: ShopSlot) => g().withMart(s, u => valid(u)) : undefined;
  const steps: Step[] = [];
  if (fx.discard1) { if (!others) return toast(`${hc.item} needs another card on your bench to discard.`); steps.push('discard'); }
  if (fx.target) {
    if (!p.board.some(valid) && !(mart && p.shop.some(s => s && mart(s)))) return toast(`No valid target for ${hc.item}.`);
    steps.push('target');
  }
  runFlow({ kind: 'item', handIdx, args: {}, steps, label: hc.item, valid, mart });
}

/** What the player is being asked to pick, if anything. */
function currentFlow(): Flow | null {
  if (ui.flow) return ui.flow;
  const pd = ui.view === 'recruit' ? me().pending[0] : undefined;
  return pd?.kind === 'incinerate' ? { kind: 'pending', handIdx: -1, source: pd.uid, args: {}, steps: ['shop'], label: pd.title, valid: () => false } : null;
}

function cancelFlow() {
  ui.flow = null;
  render();
}

function runFlow(f: Flow) {
  if (!f.steps.length) return finishFlow(f);
  const hc = me().hand[f.handIdx];
  if (f.kind === 'unit' && hc?.kind === 'unit') f.source = hc.unit.uid;
  ui.flow = f;
  render();
}

function finishFlow(f: Flow) {
  ui.flow = null;
  if (f.kind === 'skill') return act(take(['skill', f.args.target ?? null, f.args.discard ?? null, f.args.mart ?? null]));
  if (f.kind === 'activate') return act(take(['activate', f.source!, f.args.target ?? null, f.args.discard ?? null]));
  const hc = me().hand[f.handIdx];
  const from = liftCard(f.source === undefined ? app.querySelectorAll('.hand .row > *')[f.handIdx] : landingEl(f.source));
  const before = new Set(me().board.map(u => u.uid));
  const asked = me().pending[0];
  const r = take(['play', f.handIdx, f.args]);
  const asks = me().pending[0], splits = asks?.kind === 'option' && !!asks.art;
  const opens = !!from && !!asks && asks !== asked && (asks.kind === 'discover' || splits);
  if (opens) openLead = hc?.kind !== 'unit' ? UNWRAP : (f.source === undefined ? FLIGHT : 0) + (splits ? FORK_OPEN : SEND_OPEN);
  if (opens && hc?.kind !== 'unit') burstOpen(from);
  act(r);
  openLead = 0;
  if (!r.ok || !hc) return;
  if (hc.kind !== 'unit') {
    if (opens && splits) return; // It burst open into its options, and the one picked goes to the target.
    if (f.args.target !== undefined) fly(from, f.args.target, true);
    else if (f.args.mart !== undefined) fly(from, `slot-${f.args.mart}`, true);
    return;
  }
  // Magnet Pull: the card never reached the board, it slid under its target.
  if (f.args.target !== undefined && !me().board.some(u => u.uid === hc.unit.uid)) return slideUnder(from, f.args.target);
  if (falls.some(f => f.uid === hc.unit.uid)) return; // Spell Tag: it fainted as it was played.
  // If it evolved on arrival, the card lands on what it turned into.
  const landed = me().board.find(u => u.uid === hc.unit.uid) ?? me().board.find(u => !before.has(u.uid));
  const sent = sendOuts.get(hc.unit.uid);
  if (sent && landed && landed.uid !== hc.unit.uid) { sendOuts.delete(hc.unit.uid); sendOuts.set(landed.uid, sent); paintSendOuts(); }
  if (landed && landed.uid !== f.source && !inFlight.has(landed.uid)) fly(from, landed.uid);
}

function flowPick(kind: Step, value: number | null) {
  const f = currentFlow();
  if (!f || f.steps[0] !== kind) return;
  if (f.kind === 'pending') return act(take(['choose', value]));
  // A played card has left the hand by the time of its discard; a skill takes no card with it.
  if (kind === 'discard') f.args.discard = value === null ? null : f.handIdx >= 0 && value > f.handIdx ? value - 1 : value;
  if (kind === 'target' && value !== null) f.args.target = value;
  if (kind === 'mart' && value !== null) f.args.mart = value;
  f.steps.shift();
  if (!f.steps.length) finishFlow(f); else render();
}

/** Picks a Mart Pokémon as the target. */
function pickMart(slotId: number) {
  const f = currentFlow();
  if (!f || f.steps[0] !== 'target' || !f.mart) return;
  f.args.mart = slotId;
  f.steps.shift();
  if (!f.steps.length) finishFlow(f); else render();
}

/** Dawn and Taunie skip their first turns: nothing to do but end the turn and fight. */
function skipBanner(): HTMLElement | null {
  const p = me(), game = g();
  if (game.phase !== 'recruit' || !game.skipping(p)) return null;
  return h('div', { class: 'flow-banner' }, `${trainer(p.skill).skill}: you skip this turn. End your turn to go straight to combat.`);
}

function flowBanner(): HTMLElement | null {
  const f = currentFlow();
  if (!f) return null;
  const step = f.steps[0];
  const text = f.kind === 'pending' ? f.label : step === 'discard' ? `${f.label}: choose a card on your bench to discard.${f.near ? ' The cards on both sides of it go too.' : ''}`
    : step === 'mart' ? `${f.label}: choose a ${f.pokemonOnly ? 'Pokémon' : 'card'} in the Mart.`
    : `${f.label}: choose a Pokémon on your field${f.mart ? ' or in the Mart' : ''}.`;
  return h('div', { class: `flow-banner ${step === 'shop' ? 'low' : ''}` }, text,
    step === 'shop' ? h('button', { onclick: () => flowPick('shop', null) }, 'Best one for me') : null,
    step === 'target' && f.optional ? h('button', { onclick: () => flowPick('target', null) }, f.optional) : null,
    f.kind === 'pending' ? null : h('button', { class: 'ghost', onclick: cancelFlow }, 'Cancel'));
}

// ───────────────────────── drag and drop ─────────────────────────
type DragData = { from: 'hand'; idx: number } | { from: 'board'; idx: number } | { from: 'shop'; idx: number } | { from: 'itemShop'; idx: number };
/** What a card needs to be picked up, by mouse or finger. */
function draggable(d: DragData) {
  return {
    'data-grab': true,
    onpointerdown: (e: PointerEvent) => {
      if (ui.view === 'recruit' && e.isPrimary && e.button === 0 && !holding()) press = { d, el: e.currentTarget as HTMLElement, id: e.pointerId, x: e.clientX, y: e.clientY, held: null, aiming: false };
    },
    oncontextmenu: (e: Event) => { if (pointer.touch) e.preventDefault(); }, // A long press is not a right click.
  };
}
/** The drop zone lit now. It is only touched when another takes over: lighting a zone again repaints all of it. */
let lit: Element | null = null;
function lightUp(zone: Element | null) {
  if (lit !== zone) lit?.classList.remove('drop-hot');
  zone?.classList.add('drop-hot');
  lit = zone;
}

// A held card leaves its place: a copy follows the pointer and the row closes up behind it. On the
// board, the other cards part where it would land. Drop zones get the events `sendDrag` makes up.
const SLOP = 8, SLIDE = 180, GLIDE = 220;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** What a card is, however the screen is rebuilt around it: a board uid, or the hand card or shop slot itself. */
type Ref = number | object;
interface Held { ghost: HTMLElement; ref: Ref; left: number; top: number; w: number; h: number }
/** A pointer down on a card that can be dragged. Once it moves, it holds the card or aims it. */
let press: { d: DragData; el: HTMLElement; id: number; x: number; y: number; held: Held | null; aiming: boolean } | null = null;
const holding = () => !!(press?.held || press?.aiming);
/** Where on the board the held Pokémon would land, counted without it. */
let gapAt: number | null = null;
/** Cards on their way home after being let go. */
const gliding = new Map<Ref, DragData>();
let swallowClick = false;

const refOf = (d: DragData): Ref => (d.from === 'hand' ? me().hand[d.idx] : d.from === 'board' ? me().board[d.idx].uid : d.from === 'shop' ? me().shop[d.idx]! : me().itemShop[d.idx]!);
function cardOf(d: DragData, ref: Ref): HTMLElement | null {
  if (d.from === 'board') return app.querySelector<HTMLElement>(`[data-key="board-${ref}"]`);
  if (d.from === 'hand') return app.querySelectorAll<HTMLElement>('.hand .row > .card:not(.gap)')[me().hand.indexOf(ref as HandCard)] ?? null;
  return app.querySelector<HTMLElement>(`[data-deal="slot-${(ref as { id: number }).id}"]`);
}

const slideItems = () => [...app.querySelectorAll<HTMLElement>('.row.fit > :is([data-key], [data-deal], [data-slide])')];
const slideId = (el: HTMLElement) => el.dataset.deal ?? el.dataset.key ?? el.dataset.slide!;
const rowSpots = () => new Map(slideItems().filter(el => el.offsetWidth).map(el => [slideId(el), el.getBoundingClientRect().left]));
/** Makes a change to the rows, then slides every card from where it was to where it now is. */
function slide(change: () => void) {
  const before = rowSpots();
  change();
  slideFrom(before);
}
function slideFrom(before: Map<string, number>, delay = 0) {
  // Every card is measured before any is moved: measuring between two changes makes the browser style the page again each time.
  const items = slideItems().map(el => ({ el, running: el.getAnimations() }));
  for (const { running } of items) for (const a of running) if (a.id === 'slide') a.cancel();
  if (still()) return;
  const moves = items.flatMap(({ el, running }) => {
    const was = before.get(slideId(el));
    if (el.matches('.born, .risen') || running.some(a => a.id === 'close') || was === undefined || !el.offsetWidth) return [];
    return [{ el, dx: was - el.getBoundingClientRect().left }];
  });
  for (const { el, dx } of moves) {
    if (Math.abs(dx) > 1) el.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: SLIDE, delay, fill: 'backwards', easing: 'ease-out', id: 'slide' });
  }
}

const boardRow = () => app.querySelector<HTMLElement>('.field > .board .board-row');
const boardCards = (row: HTMLElement) => [...row.querySelectorAll<HTMLElement>(':scope > .card:not(.held):not(.gap)')];
const clearGap = () => {
  app.querySelectorAll('.gap, .gap-slot').forEach(x => x.remove());
  app.querySelectorAll('.magnetized').forEach(x => x.classList.remove('magnetized')); // The magnet preview goes with the gap.
};

/** Magnet Pull: the Pokémon a hand card would merge onto if let go at this gap, which is the one just to the right of it. */
function magnetAt(handIdx: number, gap: number | null): Unit | null {
  const hc = me().hand[handIdx];
  if (gap === null || hc?.kind !== 'unit' || g().isBoxed(hc)) return null;
  const onto = me().board[gap];
  return onto && g().magnetTargets(me(), hc.unit).includes(onto) ? onto : null;
}

/** Takes held and gliding cards out of the rows as drawn. Every render needs it again. */
function applyHeld() {
  clearGap();
  for (const [ref, d] of gliding) cardOf(d, ref)?.classList.add('inflight');
  if (!press?.held) return;
  const el = cardOf(press.d, press.held.ref);
  el?.classList.add('held');
  if (press.d.from === 'board') el?.nextElementSibling?.classList.add('held'); // The spacer goes with it.
  const row = boardRow();
  const magnet = press.d.from === 'hand' ? magnetAt(press.d.idx, gapAt) : null;
  if (row && magnet) boardCards(row)[gapAt!]?.classList.add('magnetized'); // The cards stay put: it merges instead of taking a slot.
  else if (row && gapAt !== null && boardCards(row).length < RULES.boardSize) {
    const next = boardCards(row)[gapAt] ?? null;
    row.insertBefore(h('div', { class: 'card gap' }), next);
    row.insertBefore(h('div', { class: 'slot gap-slot' }), next);
  }
}

/**
 * The board position under the pointer, worked out from where the cards will settle rather than where
 * they are mid-slide. It leans toward the current gap, so the cards don't flicker between two places.
 */
function gapUnder(e: PointerEvent, under = document.elementFromPoint(e.clientX, e.clientY)): number | null {
  const d = press!.d, ref = press!.held!.ref;
  const unit = d.from === 'board' || (d.from === 'hand' && (ref as HandCard).kind === 'unit' && !g().isBoxed(ref as HandCard));
  const row = boardRow();
  if (!unit || !row || !under?.closest('.field > .board')) return null;
  const cards = boardCards(row), k = cards.length;
  if (!k) return 0;
  const spacer = row.querySelector<HTMLElement>(':scope > .slot:not(.held):not(.gap-slot)')!;
  const pitch = cards[0].offsetWidth + spacer.offsetWidth + 2 * parseFloat(getComputedStyle(row).columnGap);
  const r = row.getBoundingClientRect();
  const at = (e.clientX - r.left - r.width / 2) / pitch + k / 2;
  return gapAt !== null && gapAt <= k && Math.abs(at - gapAt) < .65 ? gapAt : Math.max(0, Math.min(k, Math.round(at)));
}

/** Sends a drag event to whatever is under the pointer. True if a drop zone takes it. */
function sendDrag(type: 'dragover' | 'drop', e: PointerEvent, under = document.elementFromPoint(e.clientX, e.clientY)) {
  return under?.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY })) === false;
}

// ── Aiming: while the player picks a target, an arrow runs from the card that asks to the pointer. ──
// An item or Gem is never carried: dragging it pulls the arrow out, and letting go picks what's under it.
const HEAD = 34;
const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
arrow.setAttribute('class', 'aim-arrow');
arrow.setAttribute('aria-hidden', 'true');
arrow.innerHTML = '<path class="shaft"/><path class="flow"/><path class="head"/>';

/** An item, Gem or TM that asks for a pick: a Pokémon to use it on, or a card to discard. */
const isAimed = (hc: HandCard) => hc.kind === 'gem' || (hc.kind === 'move' && moveOf(hc.from).aimed) || (hc.kind === 'item' && !!(ITEM_FX[hc.item]?.target || ITEM_FX[hc.item]?.discard1));

function startAim(e: PointerEvent) {
  const p = press!;
  closePop();
  // The render below replaces the touched card, and a finger's events could be lost with it.
  if (e.pointerType !== 'mouse') document.documentElement.setPointerCapture(e.pointerId);
  startPlay(p.d.idx);
  if (!ui.flow) { press = null; return; } // Nothing to aim at.
  p.aiming = true;
  drag = p.d;
}

/** Ends an aim. With the pointer's last event over a valid pick, that is picked; anywhere else cancels. */
function endAim(e?: PointerEvent) {
  swallowClick = true; // Letting go is not also a click.
  drag = null;
  const hit = e && pickUnder(e.clientX, e.clientY);
  if (!hit) {
    ui.flow = null;
    if (ui.view === 'recruit') render();
    return;
  }
  const unit = me().board.find(u => hit.dataset.key === `board-${u.uid}`);
  const slot = hit.closest('.shop') ? me().shop.find(s => s && hit.dataset.deal === `slot-${s.id}`) : undefined;
  if (unit) flowPick('target', unit.uid);
  else if (slot) pickMart(slot.id);
  else flowPick('discard', [...app.querySelectorAll('.hand .row > .card')].indexOf(hit));
}

const pickUnder = (x: number, y: number) => document.elementFromPoint(x, y)?.closest<HTMLElement>('.recruit .card.pickable') ?? null;

/** The card or button the arrow starts from. */
function aimSource(f: Flow): HTMLElement | null {
  if (f.source !== undefined) return landingEl(f.source);
  if (f.kind === 'skill') return app.querySelector<HTMLElement>('.you .skill');
  return app.querySelectorAll<HTMLElement>('.hand .row > .card')[f.handIdx] ?? null;
}

/** Points the arrow at the pointer, or hides it. Every render needs it again. */
function drawArrow() {
  const f = ui.view === 'recruit' && !ui.dex ? currentFlow() : null;
  // A finger only points while it is down.
  const on = f && (!pointer.touch || press?.aiming) && pointer.x >= 0 && !document.querySelector('.modal-back');
  const el = on ? aimSource(f) : null;
  document.body.classList.toggle('aiming', !!el && !pointer.touch);
  if (!el) return arrow.remove();
  const { x, y } = pointer;
  const hit = pickUnder(x, y);
  app.querySelectorAll('.aimed').forEach(c => { if (c !== hit) c.classList.remove('aimed'); });
  hit?.classList.add('aimed');
  arrow.classList.toggle('locked', !!hit);

  // A curve that leaves the card and leans over toward the pointer, widening up to the head.
  const r = el.getBoundingClientRect();
  const sx = r.left + r.width / 2, sy = r.top + r.height * .4;
  const dx = x - sx, dy = y - sy;
  const cx = sx + dx * .2, cy = sy + dy * .7 - Math.abs(dx) * .15;
  const len = Math.hypot(x - cx, y - cy) || 1;
  const ux = (x - cx) / len, uy = (y - cy) / len; // The way the head points.
  const bx = x - ux * HEAD * .8, by = y - uy * HEAD * .8;
  const left: string[] = [], right: string[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24, k = 1 - t;
    const px = k * k * sx + 2 * k * t * cx + t * t * bx, py = k * k * sy + 2 * k * t * cy + t * t * by;
    const tx = k * (cx - sx) + t * (bx - cx), ty = k * (cy - sy) + t * (by - cy), n = Math.hypot(tx, ty) || 1;
    const w = 3 + 6 * t;
    left.push(`${px - ty / n * w} ${py + tx / n * w}`);
    right.unshift(`${px + ty / n * w} ${py - tx / n * w}`);
  }
  const at = (back: number, side: number) => `${x - ux * back - uy * side} ${y - uy * back + ux * side}`;
  const far = Math.hypot(dx, dy) > HEAD * 1.5; // Any closer, and only the head fits.
  const [shaft, flow, head] = arrow.children;
  shaft.setAttribute('d', far ? `M${[...left, ...right].join('L')}Z` : '');
  flow.setAttribute('d', far ? `M${sx} ${sy}Q${cx} ${cy} ${bx} ${by}` : '');
  head.setAttribute('d', `M${at(0, 0)}L${at(HEAD, HEAD * .62)}L${at(HEAD * .74, 0)}L${at(HEAD, -HEAD * .62)}Z`);
  if (!arrow.isConnected) document.body.append(arrow);
}

function pickUp(e: PointerEvent) {
  const p = press!;
  if (p.d.from === 'hand' && isAimed(me().hand[p.d.idx])) return startAim(e);
  closePop();
  const r = p.el.getBoundingClientRect(), w = p.el.offsetWidth, ht = p.el.offsetHeight;
  const left = r.left + r.width / 2 - w / 2, top = r.top + r.height / 2 - ht / 2;
  const ghost = copyCard(p.el);
  ghost.classList.replace('flying', 'dragged');
  Object.assign(ghost.style, { left: `${left}px`, top: `${top}px` });
  document.body.append(ghost);
  app.classList.add('carrying');
  if (e.pointerType === 'mouse') document.body.classList.add('holding'); // Only for the cursor, and it styles the whole page again.
  drag = p.d;
  slide(() => {
    p.held = { ghost, ref: refOf(p.d), left, top, w, h: ht };
    applyHeld();
    gapAt = gapUnder(e);
    applyHeld();
  });
}

/** The let-go card goes to where it now belongs, or fades if it was used up. */
function settle(d: DragData, { ghost, ref, left, top, w, h: ht }: Held) {
  const f = ui.flow;
  // A Pokémon still choosing its target waits on the board.
  if (f?.source !== undefined && d.from === 'hand' && me().hand[f.handIdx] === ref) { d = { from: 'board', idx: 0 }; ref = f.source; }
  const home = cardOf(d, ref);
  if (still() || (!home && document.querySelector('.card.flying'))) return ghost.remove(); // A flight has taken over.
  if (!home) {
    ghost.animate([{ opacity: 1 }, { transform: `${ghost.style.transform} scale(.4)`, opacity: 0 }], { duration: GLIDE, fill: 'forwards' }).onfinish = () => ghost.remove();
    return;
  }
  const r = home.getBoundingClientRect();
  gliding.set(ref, d);
  home.classList.add('inflight');
  const to = `translate(${r.left + r.width / 2 - left - w / 2}px, ${r.top + r.height / 2 - top - ht / 2}px) scale(${home.offsetWidth / w})`;
  ghost.animate([{ transform: ghost.style.transform }, { transform: to }], { duration: GLIDE, easing: 'ease-out', fill: 'forwards' }).onfinish = () => {
    ghost.remove();
    gliding.delete(ref);
    cardOf(d, ref)?.classList.remove('inflight');
  };
}

/** Ends a drag. With the pointer's last event, the card is dropped there; without, it goes home. */
function letGo(e?: PointerEvent) {
  const p = press;
  press = null;
  if (p?.aiming) return endAim(e);
  if (!p?.held) return;
  const held = p.held;
  swallowClick = true; // Letting go is not also a tap.
  app.classList.remove('carrying');
  document.body.classList.remove('holding');
  if (ui.view !== 'recruit') { held.ghost.remove(); drag = null; gapAt = null; return; }
  slide(() => {
    const at = gapAt;
    gapAt = null;
    clearGap();
    app.querySelectorAll('.held').forEach(x => x.classList.remove('held'));
    if (e) {
      const r = held.ghost.getBoundingClientRect();
      dropAt = { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height };
      dropPos = at;
      // Only a zone that takes the dragover gets the drop.
      if (sendDrag('dragover', e)) sendDrag('drop', e);
      dropAt = dropPos = null;
    }
    drag = null;
    lightUp(null);
    settle(p.d, held);
  });
}

document.addEventListener('pointermove', e => {
  if (!press || e.pointerId !== press.id) return;
  const dx = e.clientX - press.x, dy = e.clientY - press.y;
  // The button came up somewhere we didn't hear about it.
  if (e.pointerType === 'mouse' && !e.buttons) return letGo();
  if (!holding()) {
    if (Math.hypot(dx, dy) < SLOP) return;
    pickUp(e);
  }
  if (!press?.held) return; // Aiming: the arrow follows by itself.
  // What is under the pointer is looked up first, while nothing has changed since the last frame.
  const under = document.elementFromPoint(e.clientX, e.clientY), at = gapUnder(e, under);
  press.held.ghost.style.transform = `translate(${dx}px, ${dy}px) scale(1.08)`;
  if (at !== gapAt) slide(() => { gapAt = at; applyHeld(); });
  overZone = null;
  sendDrag('dragover', e, under);
  lightUp(overZone);
});
document.addEventListener('pointermove', e => {
  if (press?.aiming && e.pointerId === press.id) { pointer.x = e.clientX; pointer.y = e.clientY; }
  if (ui.game) drawArrow();
});
document.addEventListener('pointerup', e => { if (press?.id === e.pointerId) letGo(e); });
document.addEventListener('pointercancel', e => { if (press?.id === e.pointerId) letGo(); });
document.addEventListener('contextmenu', e => {
  if (holding()) { e.preventDefault(); letGo(); }
  else if (ui.flow && !pointer.touch) { e.preventDefault(); cancelFlow(); }
});
addEventListener('blur', () => letGo());
document.addEventListener('pointerdown', () => { swallowClick = false; }, true);
document.addEventListener('click', e => { if (swallowClick) { swallowClick = false; e.stopPropagation(); } }, true);

/** What the last dragover asked to light. */
let overZone: Element | null = null;
/** `light` is what lights up while a card is held over the zone: the zone itself, another element, or nothing. */
function dropZone(onDrop: (d: DragData) => void, accept: (d: DragData) => boolean, light: (zone: HTMLElement) => Element | null = z => z) {
  return {
    ondragover: (e: DragEvent) => { if (drag && accept(drag)) { e.preventDefault(); overZone = light(e.currentTarget as HTMLElement); } },
    ondrop: (e: DragEvent) => { e.preventDefault(); const d = drag; if (d && accept(d)) { drag = null; onDrop(d); } },
  };
}

/** Bought cards always go to the hand first, so the board takes nothing straight from the shop. */
const fromShop = (d: DragData) => d.from === 'shop' || d.from === 'itemShop';
const ontoBoard = (d: DragData) => !fromShop(d);

// Letting go of a shop card outside the shop buys it. It is out once the pointer is, or once a third of the
// card is below the line: held by its top, a card can be well onto the board with the pointer still above.
function leftShop(e: DragEvent) {
  if (!drag || !fromShop(drag)) return false;
  if (!(e.target as Element).closest?.('.shop')) return true;
  const line = app.querySelector('.midline')?.getBoundingClientRect();
  return !!line && !!dropAt && dropAt.y + dropAt.h / 2 - line.bottom > dropAt.h / 3;
}
document.addEventListener('dragover', e => {
  if (leftShop(e)) e.preventDefault();
});
document.addEventListener('drop', e => {
  if (!leftShop(e)) return;
  e.preventDefault();
  const d = drag!;
  drag = null;
  if (d.from === 'shop' || d.from === 'itemShop') buy(d.from, d.idx);
});

/** The gap the card was let go over, for the board's drop. */
let dropPos: number | null = null;
function dropOnBoard(d: DragData) {
  if (d.from === 'board') { if (dropPos !== null) act(take(['move', d.idx, dropPos])); return; }
  if (d.from === 'hand') return startPlay(d.idx, dropPos ?? undefined, magnetAt(d.idx, dropPos) ?? undefined);
}

// ───────────────────────── screens ─────────────────────────
/** The playing field: one zone, with the far side (shop or opponent) and your board split by a line. */
const playField = (far: HTMLElement, near: HTMLElement, onLine: Kid, over: Kid = null) =>
  h('div', { class: 'field' }, far, h('div', { class: 'midline' }, onLine), near, over);
const table = (...parts: Kid[]) => h('div', { class: 'main' }, parts[0], h('div', { class: 'center' }, parts.slice(1)));
const RULES_TEXT = [
  'Buy Pokémon (₽3) by dragging them out of the Mart. They go to your bench; drag them onto your field (7 slots) to play them.',
  'When a card needs a target, an arrow points from it to your cursor. Drag an item, Gem or TM straight onto its target; right-click or Esc cancels.',
  'TMs are free cards some Pokémon give you each turn. Use them before the turn ends, or they are lost.',
  'Three copies of the same Pokémon evolve, or turn into one Shiny (your choice), and you get a Present: play it now or later to Discover a Pokémon from one Badge higher.',
  'Earn Gym Badges to unlock stronger Pokémon. A Badge gets ₽1 cheaper each turn.',
  'Each game has 5 types, drawn at random, plus Normal. They are listed when you choose your trainer, and under the player list after that (on a phone, tap Log).',
  'With Trinkets on, everyone chooses 1 of 4 on turn 6 and again on turn 9, and keeps its effect for the rest of the game. Yours are beside your field, and the others\' are in the player list. Raifort and Lisia buy one more, and have it with Trinkets off too.',
  'Combat is automatic. There are no type weaknesses: each type is a family of cards that work together.',
  'Drag a Pokémon on your field to reorder it, or onto the Mart to sell it (₽1). Hover any card to read it.',
];

/** The nine trainers on the menu: drawn at random from those with art, and kept until a game starts, so typing a name doesn't reshuffle them. */
let menuLineup: typeof TRAINERS | null = null;
function drawLineup() {
  const pool = TRAINERS.filter(t => trainerArt('portraits', t.name));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, 9);
}

function titleScreen() {
  // The trainers stand side by side; the middle one leads until another is pointed at.
  const lineup = (menuLineup ??= drawLineup());
  const lead = Math.floor((lineup.length - 1) / 2);
  return h('div', { class: 'screen title' },
    h('header', {},
      h('div', { class: 'logo' }, h('span', {}, 'Pokémon'), ' Auto Battler'),
      h('p', { class: 'tag' }, 'Recruit, evolve and outlast seven other trainers.')),
    h('div', { class: 'lineup' }, lineup.map((t, i) => h('div', { class: `lineup-trainer ${i === lead ? 'lead' : ''}`, style: `--tc:var(--t-${t.type ?? 'None'}, #8a93ad)` },
      h('img', { src: trainerArt('portraits', t.name)!, alt: '', draggable: 'false' }), h('span', {}, t.name)))),
    h('div', { class: 'title-actions' },
      h('button', { class: 'play', onclick: newGame }, h('span', {}, 'Play'), h('i', { class: 'knob' }), h('span', {}, 'Battle')),
      ui.saved ? h('button', { class: 'continue', disabled: ui.restoring, onclick: continueGame },
        h('b', {}, ui.restoring ? 'Restoring…' : 'Continue'), h('span', {}, ui.saved.label)) : null,
      h('div', { class: 'title-chips' },
        h('label', { class: 'chip' }, h('span', {}, 'Trainer name'),
          h('input', { value: ui.name, maxlength: '16', placeholder: 'You', oninput: (e: Event) => { ui.name = (e.target as HTMLInputElement).value; localStorage.setItem('pkm-name', ui.name); } })),
        h('label', { class: 'chip', title: `From turn ${RULES.hardGold.from}, the other trainers' money grows by ₽${RULES.hardGold.step} a turn, up to ₽${RULES.hardGold.cap}` }, h('span', {}, 'Hard mode'),
          h('input', { type: 'checkbox', class: 'toggle', checked: ui.hard, onchange: (e: Event) => { ui.hard = (e.target as HTMLInputElement).checked; localStorage.setItem('pkm-hard', ui.hard ? 'on' : 'off'); } })),
        h('label', { class: 'chip', title: `Everyone buys a Lesser Trinket on turn ${RULES.trinkets.turns.Lesser} and a Greater one on turn ${RULES.trinkets.turns.Greater}, each an effect for the rest of the game` }, h('span', {}, 'Trinkets'),
          h('input', { type: 'checkbox', class: 'toggle', checked: ui.trinkets, onchange: (e: Event) => { ui.trinkets = (e.target as HTMLInputElement).checked; localStorage.setItem('pkm-trinkets', ui.trinkets ? 'on' : 'off'); } })),
        h('label', { class: 'chip', title: 'Turns last until you end them, instead of 45s to 90s' }, h('span', {}, 'No time limit'),
          h('input', { type: 'checkbox', class: 'toggle', checked: ui.untimed, onchange: (e: Event) => { ui.untimed = (e.target as HTMLInputElement).checked; localStorage.setItem('pkm-timer', ui.untimed ? 'off' : 'on'); } })),
        h('label', { class: 'chip' }, h('span', {}, 'Seed'),
          h('input', { class: 'seed', value: ui.seed, type: 'number', oninput: (e: Event) => { ui.seed = +(e.target as HTMLInputElement).value; } }),
          h('button', { class: 'reseed', 'aria-label': 'New seed', onclick: () => { ui.seed = newSeed(); render(); } }, '⟳'))),
      h('div', { class: 'title-links' },
        h('button', { class: 'how', onclick: () => { ui.howTo = true; render(); } }, 'How to play'),
        h('button', { class: 'how', onclick: () => { ui.dex = true; render(); } }, 'Pokédex'),
        h('button', { class: 'how', onclick: () => { ui.history = true; render(); } }, 'Match history'))),
    h('p', { class: 'legal' }, 'Fan-made and non-commercial. Pokémon and all related names and sprites belong to Nintendo, Game Freak and The Pokémon Company. Sprites load from the PokeAPI sprite repository.'),
    ui.howTo ? howToModal() : null,
    ui.dex ? dexModal() : null,
    ui.history ? historyModal() : null,
  );
}

/** The games kept, newest first. Each can be exported as a log or deleted. */
function historyModal() {
  const games = loadHistory(), close = () => { ui.history = false; render(); };
  return h('div', { class: 'modal-back', onclick: (e: Event) => { if (e.target === e.currentTarget) close(); } },
    h('div', { class: 'modal history-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Match history' },
      h('h3', { class: 'ribbon' }, 'Match history'),
      h('button', { class: 'small ghost history-close', 'aria-label': 'Close', onclick: close }, '✕'),
      h('p', { class: 'muted' }, games.length ? `Your last ${MAX_GAMES} games are kept in this browser. An exported log replays the whole game, so the bots can be tuned on it.` : 'No games yet. Finish one, or leave one after its first fight, and it shows here.'),
      games.length ? h('ol', { class: 'history' }, games.map(historyRow)) : null,
      games.length > 1 ? h('button', { onclick: () => exportGames(games) }, `Export all ${games.length}`) : null));
}
function historyRow(l: GameLog) {
  let armed = 0;
  const known = TRAINERS.some(t => t.name === l.trainer), turns = `${l.turn} turn${l.turn === 1 ? '' : 's'}`;
  const del = h('button', { class: 'small ghost', 'aria-label': 'Delete this game', onclick: () => {
    if (armed) { clearTimeout(armed); removeGame(l.id); keepScroll('.history', render); return; }
    del.textContent = 'Sure?';
    armed = window.setTimeout(() => { armed = 0; del.textContent = 'Delete'; }, 3000);
  } }, 'Delete');
  return h('li', { class: l.place === 1 ? 'won' : '' },
    h('div', { class: 'history-face' }, portrait(known ? l.trainer : null)),
    h('b', { class: 'history-place', title: l.rounds !== null ? `Champion, then ${l.rounds} rounds of Keep going` : l.ended === 'dropped' ? 'The game was updated, or a week went by, before it was finished' : null }, resultText(l)),
    h('div', { class: 'history-what' }, h('span', {}, l.trainer), h('span', { class: 'muted' }, `${turns} · ${new Date(l.id).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}${l.hard ? ' · Hard' : ''}${l.trinkets ? ' · Trinkets' : ''}`)),
    h('div', { class: 'history-field' }, l.field.map(u => h('span', { title: `${u.shiny ? 'Shiny ' : ''}${u.card} ${u.atk}/${u.hp}` }, isCard(u.card) ? sprite(card(u.card).dex, u.shiny, u.card) : u.card.slice(0, 2)))),
    h('div', { class: 'history-acts' }, h('button', { class: 'small', onclick: () => exportGames([l]) }, 'Export log'), del));
}
/** Runs a render without losing how far a list was scrolled. */
function keepScroll(sel: string, draw: () => void) {
  const at = app.querySelector(sel)?.scrollTop ?? 0;
  draw();
  const el = app.querySelector(sel);
  if (el) el.scrollTop = at;
}

function dexModal() {
  const close = () => { closePop(); ui.dex = false; render(); };
  return h('div', { class: 'modal-back', onclick: (e: Event) => { if (e.target === e.currentTarget) close(); } },
    h('div', { class: 'modal dex-modal' }, h('h3', { class: 'ribbon' }, 'Pokédex'), dexPanel(),
      h('button', { class: 'small ghost dex-close', 'aria-label': 'Close', onclick: close }, '✕')));
}

function howToModal() {
  const close = () => { ui.howTo = false; render(); };
  return h('div', { class: 'modal-back', onclick: (e: Event) => { if (e.target === e.currentTarget) close(); } },
    h('div', { class: 'modal how-to' }, h('h3', { class: 'ribbon' }, 'How to play'),
      h('ul', {}, RULES_TEXT.map(r => h('li', {}, r))),
      h('button', { class: 'big', onclick: close }, 'Got it')));
}

function newGame() {
  if (ui.saved) keepGame(ui.saved); // The game it replaces was left unfinished.
  clearSave();
  ui.saved = null;
  journal = Journal.start(ui.seed, ui.name || 'You', ui.hard, ui.trinkets);
  gameId = Date.now();
  ended = null;
  setUp(journal);
  ui.view = 'trainer';
  render();
  persist();
}

/**
 * The title screen's Continue: the saved steps play again on a fresh game, with nothing animating.
 * If they don't reach the saved game, the save is dropped. A fight cut off by the refresh is skipped to its result.
 */
function continueGame() {
  const s = ui.saved;
  if (!s || ui.restoring) return;
  ui.restoring = true;
  render();
  setTimeout(() => { // Lets "Restoring…" show: a long game takes a moment to replay.
    let j: Journal | null = null;
    try { j = Journal.replay(s.seed, s.name, s.steps, s.hard, s.trinkets); } catch { j = null; }
    ui.restoring = false;
    if (!j || checksum(j.game) !== s.check || !keepable(j.game)) {
      clearSave();
      ui.saved = null;
      return toast('The saved game couldn\'t be restored.');
    }
    journal = j;
    gameId = s.id;
    ended = null;
    ui.saved = null;
    ui.seed = s.seed;
    setUp(j);
    const game = j.game, last = s.steps.at(-1)?.[0];
    if (game.phase === 'trainer') { ui.view = 'trainer'; return render(); }
    if (game.phase === 'over') { ui.view = 'recruit'; return showEnding(); }
    // A fight that hadn't started, or was playing: skip to its result.
    if (last === 'endShop' || last === 'fight') {
      const mine = (last === 'endShop' ? fightStep() : game.lastPairings).find(pr => pr.a === 0 || pr.b === 0);
      afterCombat();
      if (mine) toast(mine.result.winner === null ? 'Your last fight was a draw.' : (mine.result.winner === 0) === (mine.a === 0) ? 'You won your last fight.' : 'You lost your last fight.');
      return;
    }
    if (last === 'trainer' || last === 'keepGoing') return openTurn(); // The next turn hadn't opened.
    ui.view = 'recruit';
    ui.timerEnd = Date.now() + (s.timerLeft ?? RULES.timer(game.turn) * 1000);
    render();
    persist();
  }, 30);
}

/** Everything the screen keeps about a game, fresh for this one, and the engine's hooks that animate it. */
function setUp(j: Journal) {
  menuLineup = null;
  ui.game = j.game;
  sendOuts.clear(); lights.clear(); dawn.clear(); births.clear(); falls = []; recoiled = null; siphons = []; skillCues = []; passiveFired = false; endBurns(); endGusts(); endDiscards();
  ui.arrived.clear(); ui.seen.clear();
  itemArt(GEM); // Loads the art, so the first Gem doesn't arrive blank.
  combos = [];
  g().onEvolve = (p, e) => { if (p.human) noteEvolution(e); };
  g().onTrigger = (p, u, kind, times) => {
    if (!p.human) return;
    const fell = kind === 'aftermath' && falls.find(f => f.uid === u.uid && f.fresh);
    if (fell) { fell.ghost.classList.add('lit-aftermath'); return; } // It has left the field, so its copy shows it.
    if (kind === 'chooseOne') { if (!still()) forks.set(u.uid, { at: Date.now(), made: Date.now() }); return; }
    if (kind === 'rest') restShown = true;
    if (kind === 'runaway') return u.card === 'Tadbulb' ? noteBubble(u) : noteRunaway(u);
    if (kind === 'anticipation') dawn.add(u.uid);
    else if (kind === 'debut' && !still()) sendOuts.set(u.uid, { at: Date.now(), times, fresh: true });
    else light(u.uid, kind);
  };
  g().onTrained = (p, u, was, goal) => { if (p.human) noteTrained(u, was, goal); };
  g().onShiny = (p, u) => { if (p.human && !still()) shines.set(u.uid, { card: u.card, at: Date.now(), made: Date.now(), fresh: true }); };
  g().onIncinerate = (p, s, into) => { if (p.human) noteBurn(s.id, into); };
  g().onDiscard = (p, c) => { if (p.human) noteDiscard(c); };
  g().onGemsMoved = (p, from, to, n) => { const at = (x: Unit | ShopSlot): Landing => ('frozen' in x ? `slot-${x.id}` : x.uid); if (p.human) siphons.push({ from: at(from), to: at(to), n }); };
  g().onRecoil = (p, n, undone) => { if (p.human) noteRecoil(p, n, undone); };
  g().onKnockOut = (p, u) => { if (p.human) noteKnockOut(u); };
  g().onEnter = (p, u, by) => { if (p.human) noteEnter(u, by); };
  g().onTake = (p, s, to, by) => { if (p.human) noteTaken(s.id, to, by); };
  g().onHealing = (p, s) => { if (p.human) lastStats.set(`slot-${s.id}`, { atk: card(s.card).atk + s.atk, hp: card(s.card).hp + s.hp }); };
  g().onPassive = p => { if (p.human) passiveFired = restShown = true; };
  g().onReact = (p, u) => { if (p.human) light(u.uid, 'react'); };
}

function startTimer() { ui.timerEnd = Date.now() + RULES.timer(g().turn) * 1000; }

/** A player's HP as a heart, which shows how much of the starting HP is left, then any armor as a shield. The heart never moves. */
const healthBadges = (hp: number, armor: number) => h('div', { class: 'stats health', style: `--full:${fullness(hp, RULES.startHp)}` },
  h('span', { class: 'hp' }, hp), armor ? h('span', { class: 'armor' }, armor) : null);

function lobby() {
  const ps = [...g().players].sort((a, b) => (b.alive ? 1 : 0) - (a.alive ? 1 : 0) || b.hp + b.armor - (a.hp + a.armor));
  const last = new Map<number, string>();
  for (const pr of g().lastPairings) {
    const name = (id: number | 'ghost') => (id === 'ghost' ? 'ghost' : g().players[id].name);
    const res = pr.result.winner === null ? 'draw' : pr.result.winner === 0 ? `beat ${name(pr.b)}` : `lost to ${name(pr.b)}`;
    last.set(pr.a, res);
    if (pr.b !== 'ghost') last.set(pr.b, pr.result.winner === null ? 'draw' : pr.result.winner === 1 ? `beat ${name(pr.a)}` : `lost to ${name(pr.a)}`);
  }
  // The next opponent: the fights are drawn as each turn opens. A ghost is marked on the row of the player it was.
  const pair = g().nextPairs?.find(([a, b]) => a === me() || b === me());
  const foe = !pair ? null : pair[0] === me() ? pair[1] : pair[0];
  const nextId = foe === 'ghost' ? g().players.find(p => `${p.name} (ghost)` === g().ghost?.name)?.id : foe?.id;
  // The log takes the player list's place. It is switched on the page itself, not by a render,
  // because combat keeps this panel as it was so that nothing gives the result away.
  const toggle = h('button', { class: 'small ghost log-btn', onclick: () => showLog(!ui.log) });
  const log = h('div', { class: 'log' }, [...me().log].reverse().map(l => h('div', {}, l)));
  const el = h('div', { class: 'lobby' },
    h('h4', {}, `Turn ${g().turn}`, toggle),
    log,
    ps.map(p => inspectable(h('div', {
      class: `lobby-row ${p.alive ? '' : 'dead'} ${p.human ? 'me' : ''} ${p.id === nextId ? 'next' : ''}`,
    },
    h('div', { class: 'lobby-name' }, p.alive ? '' : '☠ ', p.name, p.id === nextId ? h('span', { class: 'next-tag' }, foe === 'ghost' ? 'Next: ghost' : 'Next') : null),
    h('div', { class: 'lobby-meta' }, !p.trainer ? (p.human ? 'Choosing…' : 'Waiting…') : p.human ? `${p.trainer} · B${p.badge}` : `Badge ${p.badge}${g().endlessGold(p) ? ` · +₽${g().endlessGold(p)}` : ''}`),
    h('div', { class: 'lobby-health', role: 'img', 'aria-label': `${Math.max(0, p.hp)} HP, ${p.armor} armor` }, healthBadges(Math.max(0, p.hp), p.armor)),
    last.has(p.id) ? h('div', { class: 'lobby-last' }, last.get(p.id)!) : null), `lobby-${p.id}`, { detail: { kind: 'trainer', name: p.trainer, player: p }, player: { title: fullName(p), badge: p.badge, health: { hp: Math.max(0, p.hp), armor: p.armor } }, types: commonTypes(p), deity: deityAtRest(p) ?? undefined, trinkets: p.trinkets, fights: [...p.fights] })),
  );
  markLog(el);
  return el;
}

function markLog(lobby: Element) {
  lobby.classList.toggle('show-log', ui.log);
  lobby.querySelector('.log-btn')!.textContent = ui.log ? 'Players' : 'Log';
}
function showLog(on: boolean) {
  ui.log = on;
  const el = app.querySelector('.lobby');
  if (el) { markLog(el); el.scrollTop = 0; }
}

/** The types drawn for this game. Normal is in every game, so it isn't listed as one of them. */
const gameTypes = () => h('div', { class: 'game-types', title: 'Normal Pokémon are in every game' },
  h('span', { class: 'game-types-label' }, 'Types this game'), typeChips(g().rotation));

/** Below the player list. Leaving a game takes a second press, since it can't be undone. */
function menu() {
  const dex = h('button', { class: `dex-btn ${ui.dex ? 'on' : ''}`, 'aria-pressed': String(ui.dex), onclick: () => showDex(!ui.dex) }, 'Pokédex');
  let armed = 0;
  const quit = h('button', {
    onclick: () => {
      if (armed) { clearTimeout(armed); return leaveGame(); }
      quit.textContent = 'Quit this one?';
      quit.classList.add('armed');
      armed = window.setTimeout(() => { armed = 0; quit.textContent = 'New game'; quit.classList.remove('armed'); }, 3000);
    },
  }, 'New game');
  return h('div', { class: 'menu' }, quit, dex);
}

/** Back to the title screen, with a fresh seed and nothing left over from the last game. */
function leaveGame() {
  if (journal && !ended) keepGame(logOf(journal, gameId, BUILD)); // Left before the end.
  else if (journal?.game.endless) noteEnded(); // Left while going on: the rounds so far.
  clearSave();
  journal = null;
  stopCombat();
  hushRibbon();
  clearCombatFx();
  clearTimeout(ui.picked?.timer);
  Object.assign(ui, { view: 'title', seed: newSeed(), picked: null, flow: null, log: false, dex: false, howTo: false, history: false, dexScroll: 0, toast: '' });
  ui.money.turn = 0;
  render();
}

/**
 * All a player gives away about their board: the type most of it shares, or every type tied for that.
 * A dual type counts for both.
 */
function commonTypes(p: Player) {
  const count = new Map<string, number>();
  for (const u of p.board) for (const t of card(u.card).clay ? [...g().rotation, ...NEUTRAL_TYPES] : card(u.card).types) count.set(t, (count.get(t) ?? 0) + 1);
  const most = Math.max(...count.values());
  return [...count.keys()].filter(t => count.get(t) === most);
}
function typeLine(top: string[]) {
  return h('div', { class: 'detail-row' }, h('span', { class: 'muted' }, 'Most common type'),
    !top.length ? h('span', {}, 'None yet') : top.length > 1 ? h('span', { class: 'type mixed' }, 'Mixed') : typeChips(top));
}

const pickCard = (d: Detail, key: string, onclick: () => void, cls = '') => inspectable(fullCard(d, `pickable ${cls}`, { onclick }), key, { detail: d, kwOnly: true });
const holdHint = () => h('div', { class: 'muted hold-hint' }, 'Tap a card to pick it. Hold it to read its keywords.');

const LINGER = 1000, UNBOX = 1700;
/** Discover: the other options vanish at once, the picked one stays for a second, then it goes to the hand. */
function pickOption(i: number) {
  if (ui.picked) return;
  ui.picked = { i, at: Date.now(), timer: window.setTimeout(finishPick, LINGER) };
  render();
}
function finishPick() {
  if (!ui.picked) return;
  const { i, timer } = ui.picked;
  clearTimeout(timer);
  ui.picked = null;
  if (ui.view === 'trainer') {
    take(['trainer', g().offers[0][i]]); // You choose first; the bots share out the rest.
    return openTurn();
  }
  const pd = me().pending[0];
  if (pd?.kind === 'option' && pd.art) {
    const to = whereIs(pd.art[i]?.uid ?? pd.uid)?.at, from = to === undefined ? null : liftCard(app.querySelector('.full.picked'), null);
    act(take(['choose', i])); // What it adds to the hand comes in as any effect's does.
    if (to !== undefined) fly(from, to, true);
    return;
  }
  const before = new Set(me().hand);
  comboOrigin = spotOf(app.querySelector('.full.picked'));
  if (comboOrigin) comboOrigin.w = app.querySelector<HTMLElement>('.hand .row > .card')?.offsetWidth ?? comboOrigin.w;
  const result = take(['choose', i]);
  comboOrigin = null;
  for (const c of me().hand) if (!before.has(c) && !isEvolving(c)) ui.arrived.set(c, { at: Date.now(), gained: false, fresh: false });
  act(result);
  // Acerola: whether the guess was right, or which of the two it was.
  if (pd?.kind === 'option' && pd.cards) announce(me().log[me().log.length - 1].includes('Premonition: right') ? 'Right!' : `It was ${pd.options[1 - i]}`);
}
/** Keeps a CSS animation going across re-renders. */
const since = (at: number) => `animation-delay:${at - Date.now()}ms;--d:${at - Date.now()}ms`;

/** One option of a pick-one. Once one is picked, it lingers and the others vanish. */
function option(d: Detail, i: number, key: string, cls = '') {
  if (ui.picked) return ui.picked.i === i ? fullCard(d, 'picked', { style: since(ui.picked.at) }) : fullCard(d, 'passed');
  return pickCard(d, key, () => pickOption(i), cls);
}
/** Whether the choice being asked is put aside. The next choice is a new object, so it always shows. */
const peeking = () => ui.view === 'recruit' && !!ui.peek && me().pending[0] === ui.peek;
/** Puts the choice aside to look at the table, or with null brings it back. */
function peekAt(of: object | null) {
  if (ui.picked) return;
  ui.peek = of;
  ui.dex = false;
  closePop();
  render();
}
/** Over a choice: on while it is put aside. It stays in one place, so the same spot turns it on and off. */
function peekToggle(): HTMLElement | null {
  const pd = ui.view === 'recruit' ? me().pending[0] : undefined;
  if (!pd || pd.kind === 'incinerate' || ui.picked) return null;
  const on = peeking(), wait = still() || on ? 0 : ui.opening.at - Date.now();
  return h('button', { class: `peek ${on ? 'on' : ''}`, 'aria-pressed': String(on), style: `--d:${wait}ms`, onclick: () => peekAt(on ? null : pd) }, h('i', { class: 'switch' }), 'View board',
    ui.untimed ? null : h('span', { class: 'peek-time' })); // The End turn button's timer is under it.
}

/** Lays the toggle over the End turn button, which can't be used until the choice is made, whatever the size of the screen. */
function placePeek() {
  const el = app.querySelector<HTMLElement>('.peek'), spot = app.querySelector('.end')?.getBoundingClientRect();
  if (el && spot) Object.assign(el.style, { left: `${spot.left}px`, top: `${spot.top}px`, width: `${spot.width}px`, height: `${spot.height}px` });
}
addEventListener('resize', placePeek);

/** A pick-one has no window: just the choices over the dimmed table, under a ribbon. */
function pickModal(of: object, ribbon: string, options: HTMLElement[], cls = '', intro: Kid = null) {
  noteOpening(of);
  const { at, over } = ui.opening, end = at + DEAL_OUT + (options.length - 1) * DEAL_GAP, left = end - Date.now();
  const opening = !ui.picked && !still() && left > 0;
  if (opening) options.forEach((el, i) => {
    el.classList.add('fan');
    el.style.cssText += `;--from:${(options.length - 1) / 2 - i};animation-delay:${at + i * DEAL_GAP - Date.now()}ms`;
  });
  const el = h('div', { class: `modal-back ${opening ? 'opening' : ''} ${over ? 'over' : ''}`, style: opening ? `--d:${at - Date.now()}ms` : null }, h('div', { class: 'modal pick' }, h('h3', { class: 'ribbon' }, ribbon), intro, holdHint(), h('div', { class: `row ${cls}` }, options)));
  if (opening) window.setTimeout(() => el.classList.remove('opening'), left);
  return el;
}

/** The first pick of the game: a Discover over the empty board. */
function trainerModal() {
  return pickModal(g(), 'Choose your trainer', g().offers[0].map((n, i) => {
    const el = option({ kind: 'trainer', name: n }, i, `pick-${n}`);
    el.querySelector('.muted')!.remove(); // Only the skill matters here: its tile already tells an active one from a passive.
    return addTrainerHead(el, n, n, { hp: RULES.startHp, armor: trainer(n).armor });
  }), 'trainers', gameTypes());
}

function pendingModal(p: Player) {
  const pd = p.pending[0];
  if (!pd || pd.kind === 'incinerate' || peeking()) return null; // A Pokémon to Incinerate is picked from the shop itself.
  return pickModal(pd, pd.kind === 'option' || pd.kind === 'form' || pd.kind === 'trinket' ? pd.title : 'Choose one', pd.options.map((n, i) => {
    const d: Detail = pd.kind === 'trinket' ? { kind: 'trinket', id: n, cost: pd.costs[i] } : pd.kind === 'option' && !pd.cards ? { kind: 'option', from: pd.card, text: n, art: pd.art?.[i] } : pd.kind === 'discover' && pd.what === 'item' ? { kind: 'item', name: n }
      : { kind: 'card', name: n, bonus: pd.kind === 'discover' ? pd.bonus : undefined, shiny: pd.kind === 'form' && pd.shinies[i] };
    // A Pokémon that would complete a triple glows, as it does in the Mart.
    return option(d, i, `pick-${i}-${n}`, pd.kind === 'discover' && pd.what === 'pokemon' && g().wouldEvolve(p, n) ? 'evo-ready' : '');
  }), pd.kind === 'trinket' ? 'trinkets' : '');
}

function handCardEl(hc: HandCard, i: number, props: Record<string, unknown>, cls = '', actions?: Action[], opening = false) {
  if (hc.kind === 'unit') return unitCard(hc.unit, 'hand', props, cls, actions, hc.boxed, opening);
  if (hc.kind === 'gem') return gemCard(`hand-gem-${i}`, cls, props, actions);
  if (hc.kind === 'move') return moveCard(hc, `hand-move-${hc.id}`, cls, props, actions);
  if (hc.kind === 'site') return siteCard(hc, `hand-site-${hc.id}`, cls, props);
  if (hc.kind === 'present') return presentCard(hc, `hand-present-${hc.id}`, cls, props, actions);
  return itemCard(hc.item, `hand-${i}-${hc.item}`, cls, props, actions);
}

/** The most coins the strip draws. Money past this shows only in the count. */
const COIN_SLOTS = 10;

/**
 * Your money in its own strip: up to ten coins, and "now / most this turn" beside them. Spent coins stay
 * as empty slots. Only a coin among the first ten fades when it is spent: spending down from 12 to 10
 * changes the count but no coin.
 */
function moneyBar(p: Player) {
  const m = ui.money, turn = g().turn;
  if (m.turn !== turn) ui.money = { turn, now: p.gold, from: p.gold, at: 0 };
  else if (m.now !== p.gold) ui.money = { turn, now: p.gold, from: Math.max(m.now, p.gold), at: Date.now() };
  const { from, at } = ui.money;
  const max = Math.max(p.gold, g().moneyMax(p));
  const elapsed = Date.now() - at;
  const shown = Math.min(max, COIN_SLOTS);
  return h('div', { class: 'ctrl money-bar', role: 'img', 'aria-label': `${p.gold} of ${max} Pokédollars` },
    h('div', { class: 'coins' }, Array.from({ length: shown }, (_, i) => {
      const fading = i >= p.gold && i < from && elapsed < 700;
      return h('span', { class: i < p.gold ? '' : fading ? 'spent fading' : 'spent', style: fading ? `animation-delay:${-elapsed}ms` : null });
    })),
    h('div', { class: 'money-count' }, h('b', {}, rub(), `${p.gold}`), h('small', {}, ` / ${max}`)));
}

/** Your status above your money, as one cell of the right-hand column. */
const youColumn = (you: Kid, money: Kid) => h('div', { class: 'you-col' }, you, money);

/** Whether the player has a Pokémon that grows with the items they have used. */
const countsUses = (p: Player) => [...p.board, ...g().handUnits(p)].some(u => /items you've used/.test(card(u.card).text + (CARD_FX[u.card]?.move?.text(myCounter, 0, 1) ?? '')));

/** A Mart Pokémon as it is now, with what it has gained. */
function cardNow(s: ShopSlot) {
  const atk = card(s.card).atk + s.atk, hp = card(s.card).hp + s.hp;
  return { atk, hp, maxHp: hp, shiny: alwaysShiny(s.card), kw: [...(CARD_FX[s.card]?.kw ?? []), ...(s.kw ?? [])].filter(k => !s.lost?.includes(k)), taught: s.taught ?? [] };
}

function recruitScreen() {
  const game = g(), p = me();
  noticeSkill(p);
  noticeArrivals();
  const f = currentFlow();
  const step = f?.steps[0];
  // With the Pokédex open the shop and board are out of sight, and a Pokémon's question comes first.
  const skipped = game.phase === 'recruit' && game.skipping(p);
  const peeks = peeking();
  const locked = ui.dex || f?.kind === 'pending' || skipped || peeks;
  // Before the trainer pick there is no skill and nothing in the shop yet.
  const skill = p.skill ? trainer(p.skill) : null;
  const pinfo = skill ? game.skillInfo(p) : null;
  const frozen = game.isFrozen(p);

  const usable = !!pinfo?.usable && !locked;
  const useSkill = () => {
    if (!skill || !usable) return;
    if (pinfo.needsDiscard) return runFlow({ kind: 'skill', handIdx: -1, args: {}, steps: ['discard'], label: skill.skill, valid: () => false });
    if (pinfo.needsSlot) {
      const ok = p.skill === 'Serena' ? new Set(g().upgradeSlots(p).map(x => x.id)) : null;
      return runFlow({ kind: 'skill', handIdx: -1, args: {}, steps: ['mart'], label: skill.skill, valid: () => false, pokemonOnly: pinfo.pokemonOnly, martOk: ok ? x => ok.has(x.id) : undefined });
    }
    if (!pinfo.needsTarget) return act(take(['skill', null, null, null]));
    const valid = (u: Unit) => game.canTarget(p, u);
    runFlow({ kind: 'skill', handIdx: -1, args: {}, steps: ['target'], label: skill.skill, valid });
  };

  const price = game.rerollPrice(p);
  const shopPanel = h('div', { class: 'ctrl' },
    h('button', { class: 'upgrade', disabled: locked || p.badge >= 6 || p.gold < p.badgeCost, onclick: () => act(take(['buyBadge'])), 'aria-label': p.badge >= 6 ? 'Top Badge' : `Earn Badge ${p.badge + 1} for ₽${p.badgeCost}` },
      tierGem(p.badge), p.badge >= 6 ? h('span', {}, 'Top Badge') : [h('span', { class: 'arrow' }, '➜'), tierGem(p.badge + 1), coin(p.badgeCost)]),
    h('button', { disabled: locked, onclick: () => act(take(['reroll'])), title: price === 'recoil' ? 'This reroll costs Recoil 1 instead of ₽' : game.outbreakReady(p) ? 'Free reroll: plain copies of the Pokémon on your field' : price === 'free' ? `Free reroll (${p.counters.freeRerolls} left)` : null },
      'Reroll ', price === 'recoil' ? h('span', { class: 'recoil' }, '−1 HP') : price === 'free' ? h('span', { class: 'free' }, 'Free') : coin(RULES.rerollCost)),
    h('button', { class: frozen ? 'on' : '', disabled: locked, onclick: () => act(take(['freeze'])) }, frozen ? '❄ Frozen' : '❄ Freeze'));

  const growth = p.skill === 'Erika' ? `${game.overgrowth(p)}/${RULES.overgrowthGrass}`
    : p.skill === 'Gardenia' ? `${game.solarPower(p)}/${RULES.solarPowerBuys}`
    : p.skill === 'Elesa' ? `${game.highway(p)}/${RULES.highwaySells}`
    : p.skill === 'Whitney' ? (game.bargainDone(p) ? 'Done' : `${p.bargain.length}/${RULES.bargainBuys}`)
    : p.skill === 'Mallow' ? `${p.pot.length}/${RULES.potSize}`
    : p.skill === 'Rosa' ? `${RULES.encourageTurns - game.encourageLeft(p)}/${RULES.encourageTurns}`
    : p.skill === 'Lillie' ? (p.counters.determined ? 'Used' : `+₽${game.determination(p)}`)
    : p.skill === 'Hapu' && p.trial ? p.trial
    : p.skill === 'Briar' && p.wager ? 'Bet placed' : skillLock(p);
  const youPanel = trainerCard('you', p.trainer || null, p.trainer || 'Trainer', vitals(p),
    skill ? inspectable(skillTile(p.skill, { usable, onclick: useSkill, tag: growth, cost: pinfo?.cost, locked: skillLock(p) !== null }),
      'skill', { detail: { kind: 'trainer', name: p.skill, player: p }, actions: usable ? [{ label: 'Use', run: useSkill, main: true }] : [] })
      : h('button', { class: 'skill off', disabled: true }, h('span', { class: 'skill-label' }, 'Trainer skill')));
  const youCol = youColumn(youPanel, moneyBar(p));

  const shopZone = dropZone(d => { if (d.from === 'board') act(take(['sell', p.board[d.idx].uid])); }, d => d.from === 'board');
  const unfilled = game.phase === 'trainer';
  const goods = unfilled ? [...Array<null>(game.shopSize(p)).fill(null)] : p.shop;
  const items = unfilled ? [...Array<null>(RULES.itemSlots[p.badge - 1]).fill(null)] : p.itemShop;
  const switcher = ui.view === 'recruit' && builds.builds.length > 0;
  const shop = h('div', { class: `shop ${frozen ? 'frozen' : ''}`, ...shopZone },
    h('div', { class: 'zone-label' }, 'Mart', h('span', { class: 'muted' }, ' · drag a Pokémon here to sell it'), switcher ? buildChip('mart') : null),
    switcher ? buildMenu('mart') : null,
    h('div', { class: 'row fit', style: `--n:${goods.length + items.length}` },
      goods.map((s, i) => s
        ? pokemonCard({
          name: s.card, atk: card(s.card).atk + s.atk, hp: card(s.card).hp + s.hp,
          cls: `${step === 'shop' || (step === 'mart' && (f?.martOk?.(s) ?? true)) || (step === 'target' && f?.mart?.(s)) ? 'pickable' : step === 'target' || step === 'mart' ? 'dim' : ''} ${s.frozen ? 'iced' : ''} ${!unfilled && game.completesEvolution(p, 'shop', i) ? 'evo-ready' : ''} ${wanted(s.card) ? 'bp-want' : ''}`,
          kw: s.kw && cardNow(s).kw, taught: s.taught,
          key: `shop-${i}-${s.card}`,
          info: { detail: { kind: 'card', name: s.card, bonus: [s.atk, s.hp], gems: s.gems,
            now: s.kw || s.taught ? cardNow(s) : undefined } },
          extra: [wanted(s.card) ? [h('i', { class: 'bp-glow' }), ribbon()] : null, gemChip(s.gems), game.buysWithRecoil(s) ? h('div', { class: 'cost recoil-cost', title: `Costs Recoil ${game.buyCost(p, s)} instead of ₽` }, `−${game.buyCost(p, s)}`) : costCoin(game.buyCost(p, s))],
          props: { 'data-deal': `slot-${s.id}`, ...(step || peeks ? {} : draggable({ from: 'shop', idx: i })), onclick: () => { if (step === 'shop') flowPick('shop', i); else if (step === 'mart' && (f?.martOk?.(s) ?? true)) flowPick('mart', s.id); else if (step === 'target' && f?.mart?.(s)) pickMart(s.id); } },
        })
        : unfilled ? h('div', { class: 'card empty' }) : null), // A bought card's place closes up.
      items.map((s, i) => s
        ? itemCard(s.item, `item-${i}-${s.item}`, `${s.frozen ? 'iced' : ''} ${step === 'mart' && !f?.pokemonOnly ? 'pickable' : step ? 'dim' : ''} ${game.completesEvolution(p, 'itemShop', i) ? 'evo-ready' : ''}`, { 'data-deal': `slot-${s.id}`, ...(step || peeks ? {} : draggable({ from: 'itemShop', idx: i })), onclick: () => { if (step === 'mart' && !f?.pokemonOnly) flowPick('mart', s.id); } }, undefined, game.itemBuysWithRecoil(s.item) ? -item(s.item).cost : game.itemCost(p, s.item))
        : unfilled ? h('div', { class: 'card empty item' }) : null),
    ));

  const boardSlots: HTMLElement[] = [];
  const slot = () => h('div', { class: 'slot' });
  boardSlots.push(slot());
  const shown = [...p.board];
  const entering = f?.kind === 'unit' ? p.hand[f.handIdx] : null;
  if (entering?.kind === 'unit') shown.splice(f!.args.pos ?? shown.length, 0, entering.unit);
  shown.forEach((u, i) => {
    const source = u.uid === f?.source;
    const valid = step === 'target' && !source && f!.valid(u);
    const props = {
      ...(step || peeks ? {} : draggable({ from: 'board', idx: i })),
      onclick: () => {
        if (step && valid) flowPick('target', u.uid);
      },
    };
    // Activate: a button on the card; on a touch screen, in its details.
    const ability = game.activateInfo(p, u), canUse = !!ability?.usable && !locked && !step;
    // Audino asks which Electric Pokémon's Debut to trigger.
    const aim = CARD_FX[u.card]?.activateTarget, pays = CARD_FX[u.card]?.activateDiscard;
    const asks: Step[] = [...(pays ? ['discard' as const] : []), ...(aim ? ['target' as const] : [])];
    const use = () => (asks.length ? runFlow({ kind: 'activate', handIdx: -1, source: u.uid, args: {}, steps: asks, label: u.card, valid: x => !!aim?.(game.ctx(p, u, 1), x), near: pays === 'near' }) : act(take(['activate', u.uid])));
    const button = ability ? h('button', { class: 'activate', disabled: !canUse, title: ability.reason, onpointerdown: (e: Event) => { if (!pointer.touch) e.stopPropagation(); }, onclick: use }, 'Activate', coin(ability.cost)) : undefined;
    boardSlots.push(unitCard(u, 'board', props, `${source ? 'active' : valid ? 'pickable' : step === 'target' ? 'dim' : ''} ${inFlight.has(u.uid) ? 'inflight' : ''}`,
      canUse ? [{ label: 'Activate', run: use, main: true }] : undefined, undefined, false, button));
    boardSlots.push(slot());
  });
  // Pokémon show where they'll land by parting the cards; an item lights the whole board.
  const board = h('div', { class: 'board', ...dropZone(dropOnBoard, ontoBoard, z => (gapAt === null && drag?.from === 'hand' ? z : null)) },
    h('div', { class: 'zone-label' }, `Field ${shown.length}/${RULES.boardSize}`,
      deityChip(ui.view === 'over' ? null : deityAtRest(p), 'mine'), trinketStrip(p.trinkets, 'mine', p), ...waitingStrips(p)),
    h('div', { class: 'row fit board-row', style: `--n:${RULES.boardSize}` }, boardSlots));

  const endPanel = h('div', { class: 'ctrl' },
    h('button', { class: 'end', onclick: endTurn, disabled: game.rested }, h('span', { class: 'end-label' }, 'End turn'), ui.untimed ? null : h('span', { class: 'time', id: 'timer' })));

  // A linked card being aimed: its others go once it is played.
  const aimed = f && f.kind !== 'skill' ? p.hand[f.handIdx] : undefined, aimedLink = aimed && game.linkedTo(p, aimed);
  const doomed = (hc: HandCard) => aimedLink?.picks === 1 && aimedLink.cards.includes(hc);
  const hand = h('div', { class: 'hand' },
    h('div', { class: 'zone-label' }, `Bench ${p.hand.length}/${RULES.handSize}`, h('span', { class: 'muted' }, ' · drag onto the field to play'), revivingStrip(p), lastingStrip(p)),
    h('div', { class: `row fit ${step === 'discard' && f?.near ? 'near' : ''}`, style: `--n:${Math.max(RULES.boardSize, p.hand.length)}` }, p.hand.map((hc, i) => {
      const isActive = f && f.handIdx === i && f.kind !== 'skill';
      const boxed = game.isBoxed(hc);
      const discardable = step === 'discard' && !isActive && !boxed;
      if (boxed) ui.boxes.set(hc, 0);
      else if (ui.boxes.get(hc) === 0) ui.boxes.set(hc, Date.now());
      const openedAt = ui.boxes.get(hc) ?? 0;
      const opening = !boxed && Date.now() - openedAt < UNBOX;
      const isNew = ui.arrived.get(hc), linked = game.linkedTo(p, hc);
      const el = handCardEl(hc, i, {
        style: opening ? since(openedAt) : isNew ? since(isNew.at) : null,
        ...(step || boxed || peeks ? {} : draggable({ from: 'hand', idx: i })),
        onclick: () => { if (discardable) flowPick('discard', i); },
      }, `${inFlight.has(hc) ? 'inflight' : ''} ${isNew ? `arrived ${isNew.gained ? 'gained' : ''}` : ''} ${boxed ? 'boxed' : opening ? 'unboxing' : ''} ${isActive ? (f.source === undefined ? 'active' : 'held') : ''} ${discardable ? 'pickable' : step ? 'dim' : ''} ${linked ? 'linked' : ''} ${doomed(hc) ? 'doomed' : ''}`, undefined, opening);
      handEls.set(hc, el);
      if (linked) { fleeting(el, hc, linked.picks); infos.get(el)!.linked = linked; el.append(h('i', { class: 'link', 'aria-label': `Linked with ${listed(linked.cards.map(handName), 'and')}`, html: CHAIN })); }
      return el;
    })));

  const side = h('div', { class: 'side' }, lobby(), gameTypes(), menu());

  return h('div', { class: 'recruit' },
    ui.dex ? table(side, dexPanel(), shopPanel, endPanel, youCol)
      : table(side, playField(shop, board, h('i', { class: 'ball' })), shopPanel, endPanel, hand, youCol, peeks ? null : flowBanner() ?? skipBanner()),
    ui.view === 'trainer' ? trainerModal() : ui.view === 'over' ? null : pendingModal(p),
    peekToggle()); // After the modal, which works out when the choice opens.
}

/** A trainer's picture, or their initial until there is one. */
function portrait(name: string | null, missing = '?') {
  const src = name ? trainerArt('portraits', name) : undefined;
  return src ? h('img', { src, alt: '', draggable: 'false' }) : h('span', { 'aria-hidden': 'true' }, name ? name[0] : missing);
}

/** A trainer's panel: the portrait fills it, with the name, health and skill on top. */
const trainerCard = (cls: string, name: string | null, title: Kid, health: Kid, skill: Kid, missing?: string) =>
  h('div', { class: `ctrl trainer-card ${cls} ${name && trainer(name).type ? `tb-${trainer(name).type}` : ''}` },
    h('div', { class: 'portrait' }, portrait(name, missing)), h('div', { class: 'trainer-name' }, title), health, skill);

/** Tops a trainer's full card with their portrait and name, and ends it with their armor, health and skill, so the portrait stays clear. */
function addTrainerHead(el: HTMLElement, name: string, title: Kid, health: Vitals, cost?: number) {
  el.querySelector('h3')!.remove();
  el.prepend(h('div', { class: 'trainer-card trainer-head' },
    h('div', { class: 'portrait' }, portrait(name)), h('div', { class: 'trainer-name' }, title)));
  el.append(h('div', { class: 'trainer-card trainer-foot' }, vitals(health), skillTile(name, { show: true, cost })));
  return el;
}

/** The skill as a tile: its price on the corner, or a bolt (or progress) when it works by itself. */
function skillTile(name: string, o: { usable?: boolean; onclick?: () => void; tag?: string | null; /** Not open yet, so a passive is dimmed too. */ locked?: boolean; /** Its price now, when that changes (Ariana). */ cost?: number; /** Only shows the skill: it isn't yours to use here. */ show?: boolean } = {}) {
  const t = trainer(name), src = trainerArt('skills', name), active = t.kind === 'active', cost = o.cost ?? t.cost;
  const state = !active ? `passive ${o.locked ? 'off' : ''}` : o.usable ? 'ready' : o.show ? '' : 'off';
  return h(o.show ? 'div' : 'button', { class: `skill ${state}`, role: o.show ? 'img' : null, 'aria-label': `${t.skill}, ${active ? `costs ${cost}` : 'passive'}${o.tag ? `, ${o.tag}` : ''}`, 'aria-disabled': !o.show && active && !o.usable ? 'true' : null, onclick: o.onclick },
    src ? h('img', { src, alt: '', draggable: 'false' }) : h('span', { class: 'skill-label' }, t.skill),
    // A locked active skill (Nessa's Ambitions) shows its progress where its cost goes.
    active && !o.tag ? coin(cost) : h('span', { class: `skill-tag ${o.tag ? '' : 'bolt'}` }, o.tag || '⚡'));
}

/** HP and armor. With `damage`, the hit from a lost fight: armor soaks it first, and a burst shows the number. */
function vitals(v: Vitals, damage?: number) {
  const soaked = Math.min(v.armor, damage ?? 0), armor = v.armor - soaked;
  const hp = Math.max(0, v.hp - ((damage ?? 0) - soaked));
  const since = ui.blow - Date.now();
  return h('div', { class: `hp-now ${damage === undefined ? '' : 'struck'}`, style: damage === undefined ? null : `--d:${since}ms`, role: 'status', 'aria-label': `${damage === undefined ? '' : `${damage} damage taken. `}${hp} HP, ${armor} armor` },
    healthBadges(hp, armor),
    damage === undefined ? null : h('div', { class: 'dmg', style: `animation-delay:${since}ms` }, h('span', {}, `-${damage}`)));
}

// ───────────────────────── combat viewer ─────────────────────────
function endTurn() {
  if (g().rested) return; // Rest is showing; the fight comes next.
  if (me().pending.length) return toast('Make your choice first.');
  ui.flow = null; ui.dex = false; // The fight needs the field.
  endCombos();
  inFlight.clear();
  // End of Turn (Rest) closes the Mart phase, on the Mart field: it shows there before the fight.
  restShown = false;
  take(['endShop']);
  render();
  if (restShown) setTimeout(startFight, Math.max(REST_PAUSE, showLeft() + REST_BEAT)); else startFight();
}
/** Whether a Rest effect of yours, or a passive skill (Rosa's), triggered as the Mart phase ended. The fight waits until all it caused has played, and a beat more. */
let restShown = false;
const REST_PAUSE = 900, REST_BEAT = 250;
/** How long until everything now playing on the page is over, in ms. What loops forever doesn't count. */
const showLeft = () => Math.max(0, ...document.getAnimations().map(a => Number(a.effect?.getComputedTiming().endTime ?? 0) - Number(a.currentTime ?? 0)).filter(Number.isFinite));

function startFight() {
  if (!g().rested) return;
  render();
  keepTable();
  handDeals.length = 0;
  const pairings = fightStep();
  ui.mine = pairings.find(pr => pr.a === 0 || pr.b === 0) ?? null;
  if (ui.mine && ui.mine.result.frames.length) {
    ui.view = 'combat'; ui.frame = 0; ui.blow = 0; clearCombatFx(); playCombat(INTRO);
    render();
    announce('Combat begins!');
  } else afterCombat();
}

// A combat is recorded one change at a time. The viewer plays some of them together: an attack is a
// lunge, every hit landing at contact, and the way back; faints wait for their animation to finish.
const LUNGE = 260, RETURN = 420, SPLAT = 1200, FAINT = 800, CLAW = 600, GUARD = 560;
/** Damage numbers on screen, and the Pokémon playing their faint. Both by uid. */
const splats = new Map<number, { amount: number; at: number }>();
const fainting = new Map<number, number>();
/** Pokémon a Spread attack just clawed, by uid. */
const claws = new Map<number, number>();
/** Resilient Pokémon an attack just landed on. Other damage isn't halved, so it doesn't show. */
const guards = new Map<number, number>();
/** Pokémon whose Stalwart just blocked a hit, and ones whose Toxic just worked, by uid. */
const blocks = new Map<number, number>(), toxics = new Map<number, number>();
/** Pokémon a Toxic just made faint, by uid: venom bubbles up over them. */
const venoms = new Map<number, number>();
const VENOM = 1000;
const CUE = 500;
/** Where the Pokémon that fainted in this fight stood. */
const stood = new Map<number, { x: number; y: number }>();

/**
 * The game moves on to the next turn before the fight is shown, so combat keeps the lobby, hand and
 * your panel exactly as they were: redrawing them would give the result away.
 */
let kept: HTMLElement[] = [];
function keepTable() {
  paintGains(true); // These stay on screen through the fight, so nothing on them may play again.
  kept = ['.side', '.hand', '.you', '.money-bar'].map(q => app.querySelector<HTMLElement>(q)!);
  kept.forEach(el => el.querySelectorAll('[data-grab]').forEach(x => x.removeAttribute('data-grab')));
  const skill = kept[2].querySelector<HTMLButtonElement>('.skill')!;
  skill.disabled = true;
  kept[0].querySelector<HTMLButtonElement>('.dex-btn')!.disabled = true;
  const info = infos.get(skill);
  if (info) infos.set(skill, { detail: info.detail });
}

/** The cards dropped into the hand during this fight, and when each arrives. */
const handDeals: { el: HTMLElement; at: number }[] = [];
/** Every render puts the hand back in the page, which would play an arrival again, so it picks up where it was. */
function resumeDealt() {
  const now = Date.now();
  for (const d of handDeals) {
    if (now >= d.at + ARRIVE) d.el.classList.remove('arrived', 'gained');
    else d.el.style.cssText = since(d.at);
  }
}
/** Drops cards an effect added into the hand on screen as the fight reaches them, instead of when it is over. */
function dealIntoHand(cards: HandCard[]) {
  const row = kept[1].querySelector<HTMLElement>('.row')!, label = kept[1].querySelector('.zone-label')!.firstChild!;
  const now = Date.now();
  cards.forEach((hc, k) => {
    ui.seen.add(hc); // The next shop screen has nothing left to announce for it.
    if (row.children.length >= RULES.handSize) return;
    const el = handCardEl(hc, row.children.length, { style: since(now + k * ARRIVE_GAP) }, 'arrived gained');
    handDeals.push({ el, at: now + k * ARRIVE_GAP });
    row.append(el);
  });
  row.style.setProperty('--n', String(Math.max(RULES.boardSize, row.children.length)));
  label.textContent = `Bench ${row.children.length}/${RULES.handSize}`;
}

/**
 * A ribbon across the field for the moments that matter. It lives outside the app, so it plays through
 * renders, and it never blocks a click.
 */
function announce(text: string, cls = '') {
  hushRibbon();
  const r = app.querySelector('.field')?.getBoundingClientRect();
  if (!r) return;
  const el = h('div', { class: `announce ${cls}`, role: 'status', style: `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px` }, h('div', { class: 'ribbon' }, text));
  el.addEventListener('animationend', () => el.remove());
  document.body.append(el);
}
function hushRibbon() { document.querySelectorAll('.announce').forEach(x => x.remove()); }

/** The first attack waits for the opponent to arrive and the ribbon to pass, whatever the playback speed. */
const INTRO = 1700;
function playCombat(lead = 600 / ui.speed) {
  stopCombat();
  ui.playing = window.setTimeout(playNext, lead);
}
function later(ms: number, then: () => void) { ui.playing = window.setTimeout(then, ms / ui.speed); }

/** The last frame of the run, starting at `i`, that `same` accepts. */
function runEnd(i: number, same: (ev: CombatEvent) => boolean) {
  const frames = ui.mine!.result.frames;
  while (i + 1 < frames.length && same(frames[i + 1].ev)) i++;
  return i;
}
const isImpact = (ev: CombatEvent) => ev.t === 'damage' || ev.t === 'shield' || (ev.t === 'trigger' && ev.what === 'toxic');

/** Shows frame `to`, with a number on everyone hurt since frame `from`. */
function land(from: number, to: number) {
  const hurt = new Map<number, number>();
  for (const { ev } of ui.mine!.result.frames.slice(from, to + 1)) if (ev.t === 'damage') hurt.set(ev.uid, (hurt.get(ev.uid) ?? 0) + ev.amount);
  for (const [uid, amount] of hurt) splats.set(uid, { amount, at: Date.now() });
  // Several things can land at once, so each shows on its own Pokémon, not only the last.
  let last: number | null = null; // Toxic comes right after the damage that set it off.
  for (const { ev } of ui.mine!.result.frames.slice(from, to + 1)) {
    if (ev.t === 'damage') last = ev.uid;
    if (ev.t === 'trigger' && ev.what === 'toxic' && last !== null && !still()) venoms.set(last, Date.now());
    if (ev.t === 'shield') blocks.set(ev.uid, Date.now());
    if (ev.t === 'trigger' && ev.what === 'toxic') toxics.set(ev.uid, Date.now());
  }
  const atk = ui.mine!.result.frames[from].ev;
  if (atk.t === 'attack') {
    for (const uid of atk.spread) if (hurt.has(uid)) claws.set(uid, Date.now());
    const tough = new Set(ui.mine!.result.frames[from].boards.flat().filter(u => u.kw.includes('resilient')).map(u => u.uid));
    for (const uid of [atk.to, ...atk.spread]) if (tough.has(uid) && hurt.has(uid)) guards.set(uid, Date.now());
  }
  ui.frame = to;
  render();
}

function playNext() {
  const frames = ui.mine!.result.frames;
  const i = ui.frame + 1;
  if (i >= frames.length) return finishCombat();
  const ev = frames[i].ev;
  if (ev.t === 'attack') {
    ui.frame = i;
    render();
    const { move, lean } = contact(ev);
    const hit = move === 'none' ? 'none' : `${move} rotate(${lean}deg)`;
    const windUp = move === 'none' ? 'none' : `rotate(${-lean * .4}deg)`;
    lunge(ev, [{ transform: 'none' }, { transform: windUp, offset: .3 }, { transform: hit }], LUNGE, 'cubic-bezier(.5, 0, 1, .6)');
    later(LUNGE, () => {
      land(i, runEnd(i, isImpact));
      lunge(ev, [{ transform: hit }, { transform: hit, offset: .3 }, { transform: 'none' }], RETURN, 'ease-in-out');
      later(RETURN + 180, playNext);
    });
  } else if (ev.t === 'faint') {
    // The frames from here on no longer hold these Pokémon, so stay on the one before while they go.
    const to = runEnd(i, e => e.t === 'faint');
    for (const f of frames.slice(i, to + 1)) if (f.ev.t === 'faint') {
      const at = spotOf(fighter(0, f.ev.uid) ?? fighter(1, f.ev.uid));
      if (at) stood.set(f.ev.uid, at);
      fainting.set(f.ev.uid, Date.now());
    }
    render();
    later(FAINT, () => { fainting.clear(); ui.frame = to; parting = 0; render(); later(220, playNext); });
  } else if (isImpact(ev)) {
    land(i, runEnd(i, isImpact));
    later(520, playNext);
  } else if (ev.t === 'summon' || ev.t === 'revive') {
    const by = ev.t === 'summon' ? ev.by : ev.uid;
    // From the hand, `by` is a card there: yours is lit as the copy leaves it, and a rival's hand is out of sight, so theirs comes in from their edge.
    const handFrom = ev.t === 'summon' && ev.hand ? fromHand(by, frames[i].boards[ui.mine!.a === 0 ? 0 : 1].some(u => u.uid === ev.uid)) : null;
    if (!still()) births.set(ev.uid, { at: Date.now(), ms: BIRTH / ui.speed, from: ev.t === 'summon' && ev.hand ? handFrom : spotOf(fighter(0, by) ?? fighter(1, by)) ?? stood.get(by) ?? null, rise: ev.t === 'revive' });
    ui.frame = i;
    parting = 0;
    render();
    const ascent = ev.t === 'summon' && ev.ascent, awaken = ev.t === 'summon' && ev.awaken;
    if (awaken) announce(`${frames[i].boards.flat().find(u => u.uid === ev.uid)!.card} awakens`, 'awaken');
    if (ascent) {
      announce('Dragon Ascent', 'ascent');
      const mine = frames[i].boards[ui.mine!.a === 0 ? 0 : 1].some(u => u.uid === ev.uid), now = Date.now();
      if (!still()) skillCues.push({ kind: 'fire', who: mine ? 'you' : 'foe', at: now, ms: CUES.fire.ms / ui.speed, made: 0, fresh: false });
      paintSkill();
    }
    // Several from one Pokémon come out in quick succession.
    later(ascent || awaken ? 1200 : frames[i + 1]?.ev.t === 'summon' ? BIRTH_GAP : BIRTH + 60, playNext);
  } else if (ev.t === 'destroy') {
    const away = shoot(ev.by, ev.uid, i);
    later(away ? SHOT : 0, () => {
      ui.frame = i;
      render();
      if (away) struck(ev.uid, away);
      later(away ? 480 : 320, playNext);
    });
  } else if (ev.t === 'secret') {
    // One of Jasmine's Secrets: the ribbon names it, her skill beats, and what it does follows.
    ui.frame = i;
    render();
    announce(ev.name, 'secret');
    if (!still()) skillCues.push({ kind: 'fire', who: (ui.mine!.a === 0) === (ev.side === 0) ? 'you' : 'foe', at: Date.now(), ms: CUES.fire.ms / ui.speed, made: 0, fresh: false });
    paintSkill();
    later(1000, playNext);
  } else if (ev.t === 'gain') {
    ui.frame = i;
    render();
    dealIntoHand(ev.cards);
    later(520, playNext);
  } else if (ev.t === 'trigger' && ev.what === 'training') {
    const goal = CARD_FX[frames[i].boards.flat().find(u => u.uid === ev.uid)?.card ?? '']?.training?.goal ?? 1;
    if (!still()) trained.set(ev.uid, { at: Date.now(), was: goal - 1, goal, made: 0, fresh: false });
    ui.frame = i;
    render();
    later(TRAIN_LEAD + 150, playNext);
  } else {
    ui.frame = i;
    // A Prankster from the hand (Shinx): no Pokémon on the field fired it, so its card in your hand lights.
    if (ev.t === 'trigger' && !frames[i].boards.flat().some(u => u.uid === ev.uid)) litHand(ev.uid);
    render();
    later(ev.t === 'end' ? 0 : turnsKeyword(i) ? 480 : 320, playNext);
  }
}

/** Your card in the hand, which stays on the page through the fight. */
const handEl = (uid: number) => kept[1]?.querySelector<HTMLElement>(`[data-key="hand-${uid}"]`) ?? null;
/** The card glows for a moment: it is doing something from the hand. */
function litHand(uid: number) {
  const el = handEl(uid);
  if (!el || still()) return;
  el.animate([
    { boxShadow: '0 0 0 0 #ffe45a00', filter: 'none' },
    { boxShadow: '0 0 0 3px #ffe45a, 0 0 20px 4px #ffe45acc', filter: 'brightness(1.35)', offset: .3 },
    { boxShadow: '0 0 0 0 #ffe45a00', filter: 'none' },
  ], { duration: 480 / ui.speed, easing: 'ease-out' });
}
/**
 * Where a copy summoned from a hand comes out of. Yours leaves the card in your hand, which stays there and lights.
 * A rival's hand isn't shown, so the copy drops in from the edge of the field on their side.
 */
function fromHand(by: number, mine: boolean): { x: number; y: number } | null {
  const at = mine ? spotOf(handEl(by)) : null;
  if (at) { litHand(by); return at; }
  const field = app.querySelector('.field')?.getBoundingClientRect();
  return field ? { x: field.left + field.width / 2, y: mine ? field.bottom : field.top } : null;
}

const fighter = (side: number, uid: number) => app.querySelector<HTMLElement>(`[data-key="fight-${side}-${uid}"]`);
type Attack = Extract<CombatEvent, { t: 'attack' }>;
const attackSide = (ev: Attack) => (fighter(0, ev.from) ? 0 : 1);

/** The move that puts the attacker up against its target, overlapping its near edge a little, and the
 *  tilt (degrees) that leads with a top corner, so the card headbutts its target. */
function contact(ev: Attack): { move: string; lean: number } {
  const s = attackSide(ev);
  const a = fighter(s, ev.from)?.getBoundingClientRect(), t = fighter(1 - s, ev.to)?.getBoundingClientRect();
  if (!a || !t || matchMedia('(prefers-reduced-motion: reduce)').matches) return { move: 'none', lean: 0 };
  const dx = t.left - a.left, dy = t.top - a.top;
  // Lean toward the target's side; straight ahead still dips one corner in. The top row leads with its
  // bottom edge, so it turns the other way.
  const toward = Math.abs(dx) < a.width * .25 ? (s === 0 ? 1 : -1) : Math.sign(dx) * (dy < 0 ? 1 : -1);
  return { move: `translate(${dx}px, ${dy - Math.sign(dy) * a.height * .72}px)`, lean: 18 * toward };
}

function lunge(ev: Attack, keys: Keyframe[], ms: number, easing: string) {
  const el = fighter(attackSide(ev), ev.from);
  if (!el) return;
  el.parentElement!.classList.add('striking'); // Lifts this row over the other one.
  el.classList.add('lunging');
  el.animate(keys, { duration: ms / ui.speed, easing, fill: 'forwards' });
}

// A shot from one Pokémon to another, for any effect in a fight that picks out a single target. It gathers where the
// source is, or where it stood if it has fainted, and flies in the color of the source's type.
const SHOT = 560;
/** Fires it. Returns the way it flies and its color class, or null if there is nothing to show. */
function shoot(by: number, uid: number, frame: number): { x: number; y: number; tint: string } | null {
  const from = spotOf(fighter(0, by) ?? fighter(1, by)) ?? stood.get(by), to = spotOf(fighter(0, uid) ?? fighter(1, uid));
  const source = ui.mine!.result.frames.slice(0, frame).reverse().flatMap(f => f.boards.flat()).find(u => u.uid === by);
  if (!from || !to || !source || still()) return null;
  const dx = to.x - from.x, dy = to.y - from.y, far = Math.hypot(dx, dy) || 1, w = to.w * .62, tint = `tb-${hue(card(source.card))}`;
  const el = h('div', { class: `shot ${tint}`, 'aria-hidden': 'true', style: `left:${from.x - w / 2}px;top:${from.y - w / 2}px;width:${w}px;height:${w}px` }, h('i', { class: 'tail' }), h('i', { class: 'orb' }));
  document.body.append(el);
  const turn = `rotate(${Math.atan2(dy, dx)}rad)`, time = { duration: SHOT / ui.speed, fill: 'both' as const };
  // Turned first, so it always flies along its own x.
  el.animate([
    { transform: `${turn} scale(.1)`, opacity: 0, easing: 'ease-out' },
    { transform: `${turn} scale(1.2)`, opacity: 1, offset: .4, easing: 'ease-in-out' },
    { transform: `${turn} translateX(${-w * .35}px) scale(1)`, opacity: 1, offset: .55, easing: 'cubic-bezier(.6, 0, 1, .8)' },
    { transform: `${turn} translateX(${far}px) scale(1)`, opacity: 1 },
  ], time).onfinish = () => el.remove();
  el.firstElementChild!.animate([{ transform: 'scaleX(0)', opacity: 0 }, { transform: 'scaleX(0)', opacity: 0, offset: .58 }, { transform: 'scaleX(1)', opacity: 1, offset: .85 }, { transform: 'scaleX(1)', opacity: 1 }], time);
  return { x: dx / far, y: dy / far, tint };
}
/** It lands: an X in the shot's color on the one it hits, which is knocked back the way the shot went. */
function struck(uid: number, way: { x: number; y: number; tint: string }) {
  const el = fighter(0, uid) ?? fighter(1, uid), at = spotOf(el);
  if (!el || !at) return;
  const burst = h('i', { class: `shot-hit ${way.tint}`, 'aria-hidden': 'true', style: `left:${at.x - at.w}px;top:${at.y - at.w}px;width:${at.w * 2}px;height:${at.w * 2}px;animation-duration:${460 / ui.speed}ms` });
  burst.addEventListener('animationend', () => burst.remove());
  document.body.append(burst);
  const push = (n: number, deg: number) => `translate(${way.x * at.w * n}px, ${way.y * at.w * n}px) rotate(${deg}deg)`, turn = way.x < 0 ? -1 : 1;
  el.animate([{ transform: 'none', filter: 'brightness(2.2)' }, { transform: push(.32, 9 * turn), filter: 'brightness(1.3)', offset: .22 }, { transform: push(.1, -4 * turn), offset: .55 }, { transform: 'none', filter: 'none' }], { duration: 460 / ui.speed, easing: 'ease-out' });
}

/** Three claw marks that rake across a Pokémon a Spread attack hit, one after another. */
function clawMarks(delay: number) {
  const slash = (i: number) => `<path class="slash" style="animation-delay:${i * 70 / ui.speed + delay}ms" d="M${22 + i * 26},6 Q${30 + i * 26},50 ${16 + i * 26},96" pathLength="1"/>`;
  const el = h('div', { class: 'claws', style: `animation-duration:${CLAW / ui.speed}ms;animation-delay:${delay}ms;--speed:${ui.speed}` });
  el.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${[0, 1, 2].map(slash).join('')}</svg>`;
  return el;
}

function stopCombat() { if (ui.playing !== null) { clearTimeout(ui.playing); ui.playing = null; } }
function clearCombatFx() { splats.clear(); fainting.clear(); claws.clear(); guards.clear(); blocks.clear(); toxics.clear(); venoms.clear(); births.clear(); stood.clear(); trained.clear(); skillCues = []; document.querySelectorAll('.shot, .shot-hit').forEach(x => x.remove()); }

/** How long the final board stays before the hit, and how long the hit shows before the shop returns. */
const BEAT = 700, HIT = 1900;
function finishCombat() {
  stopCombat();
  const { winner } = ui.mine!.result;
  const drawn = winner === null, won = winner === (ui.mine!.a === 0 ? 0 : 1);
  ui.playing = window.setTimeout(() => {
    if (drawn) return afterCombat();
    ui.blow = Date.now();
    render();
    ui.playing = window.setTimeout(afterCombat, HIT);
  }, drawn ? 2 * BEAT : BEAT);
  render();
  announce(drawn ? 'Draw' : won ? 'Victory!' : 'Defeat', drawn ? '' : won ? 'won' : 'lost');
}

function afterCombat() {
  stopCombat();
  const game = g();
  if (!me().alive || game.phase === 'over') return showEnding();
  openTurn();
}

/** A new recruit phase. The AI players make their moves at once, so the lobby shows what they have now. */
function openTurn() {
  take(['open']);
  if (g().phase === 'over') return showEnding();
  ui.view = 'recruit';
  startTimer();
  persist(); // Now with the turn's time.
  lightDawn();
  openLead = still() ? 0 : AFTER_FIGHT; // A Discover lets the ribbon pass.
  render();
  openLead = 0;
  const e = g().endless;
  announce(e?.rounds === 0 ? 'Your rivals are back: +₽1 and rising' : 'Mart phase begins');
}

/** Whether this frame is a keyword coming or going that needs no ring: its own art shows it. Losing only Resilient shows nothing. */
function turnsKeyword(i: number): boolean {
  const frames = ui.mine!.result.frames, ev = frames[i]?.ev;
  if (ev?.t !== 'trigger') return false;
  if (ev.what !== 'lose') return !still() && isDrawn(ev.what);
  const kw = (n: number) => frames[n]?.boards.flat().find(u => u.uid === ev.uid)?.kw ?? [], now = kw(i);
  const lost = kw(i - 1).filter(k => !now.includes(k));
  return lost.length > 0 && (!still() || lost.every(k => k === 'resilient'));
}

function combatScreen() {
  const pr = ui.mine!;
  const frames = pr.result.frames;
  const fr = frames[Math.min(ui.frame, frames.length - 1)];
  const mySide = pr.a === 0 ? 0 : 1;
  const foeSide = 1 - mySide;
  const foeId = mySide === 0 ? pr.b : pr.a;
  const foe = foeId === 'ghost' ? null : g().players[foeId];
  const foeName = foe ? foe.name : g().ghost?.name ?? 'Ghost';
  const ev = fr.ev;
  const cued = (m: Map<number, number>, uid: number) => Date.now() - (m.get(uid) ?? 0) < CUE / ui.speed;
  const turning = turnsKeyword(ui.frame);
  const cls = (uid: number) => {
    const c: string[] = [];
    if (ev.t === 'attack' && ev.from === uid) c.push('attacking');
    if (ev.t === 'attack' && ev.to === uid) c.push('targeted');
    if (splats.has(uid) && Date.now() - splats.get(uid)!.at < 250) c.push('hit');
    if (cued(blocks, uid)) c.push('blocked');
    if (cued(toxics, uid)) c.push(...(still() ? ['triggering'] : []), 'lit-poisonous');
    if (ev.t === 'revive' && ev.uid === uid) c.push('revived');
    if (ev.t === 'destroy' && ev.uid === uid && still()) c.push('triggering');
    const fired = ev.t === 'trigger' && ev.what !== 'toxic' && ev.uid === uid;
    if (fired && !turning) c.push('triggering');
    const lit = fired ? emblemOf(ev.what) : null;
    if (lit) c.push(`lit-${lit}`);
    return c.join(' ');
  };
  const row = (s: number) => h('div', { class: 'row fit board-row combat-row', style: `--n:${Math.max(RULES.boardSize, fr.boards[s].length)};--speed:${ui.speed}` }, fr.boards[s].map(u => {
    const el = pokemonCard({ name: u.card, atk: u.atk, hp: Math.max(0, u.hp), maxHp: u.maxHp, shiny: u.shiny, kw: cued(toxics, u.uid) ? [...u.kw, 'poisonous'] : u.kw, taught: u.taught, magnets: u.magnets, cls: cls(u.uid), onBoard: true, key: `fight-${s}-${u.uid}`, props: s === foeSide ? { 'data-deal': `foe-${u.uid}` } : {}, info: { detail: { kind: 'card', name: u.card, now: { atk: u.atk, hp: Math.max(0, u.hp), maxHp: u.maxHp, shiny: u.shiny, kw: u.kw, taught: u.taught, magnets: u.magnets } } } });
    if (cued(toxics, u.uid)) el.style.setProperty('--lit-delay', `${toxics.get(u.uid)! - Date.now()}ms`); // Toxic is spent, but its emblem stays to glow.
    const dying = fainting.get(u.uid);
    if (dying) {
      el.classList.add('fainting');
      el.style.animation = `faint ${FAINT / ui.speed}ms ${dying - Date.now()}ms both`;
    }
    const tr = trained.get(u.uid);
    if (tr && Date.now() - tr.at < TRAIN / ui.speed) el.append(trainMark(tr, TRAIN / ui.speed));
    const guard = guards.get(u.uid);
    if (guard && Date.now() - guard < GUARD / ui.speed) el.append(h('i', { class: 'guard', 'aria-hidden': 'true', html: stoneGuard(), style: `animation-duration:${GUARD / ui.speed}ms;animation-delay:${guard - Date.now()}ms` }));
    const claw = claws.get(u.uid);
    if (claw && Date.now() - claw < CLAW / ui.speed) el.append(clawMarks(claw - Date.now()));
    const venom = venoms.get(u.uid);
    if (venom && Date.now() - venom < VENOM / ui.speed) el.append(h('i', { class: 'venom', 'aria-hidden': 'true', style: `--d:${venom - Date.now()}ms;--ms:${VENOM / ui.speed}ms` }, Array.from({ length: 9 }, (_, i) => h('i', { style: `--x:${(i * 37) % 86}%;--s:${.14 + (i * 5 % 4) * .05};--n:${(i * 4 % 9) / 24}` }))));
    const sp = splats.get(u.uid), life = SPLAT / ui.speed;
    // A fainting Pokémon keeps its number until it is gone.
    if (sp && (dying || Date.now() - sp.at < life)) {
      el.append(h('div', { class: 'dmg', style: dying ? 'animation:none' : `animation-duration:${life}ms;animation-delay:${sp.at - Date.now()}ms` }, h('span', {}, `-${crunch(sp.amount)}`)));
    }
    return el;
  }));
  const done = ui.frame >= frames.length - 1;
  const lost = pr.result.winner === foeSide, won = pr.result.winner === mySide;
  const zone = (cls: string, label: Kid, s: number) => h('div', { class: cls }, h('div', { class: 'zone-label' }, label, deityChip(fr.deities?.[s], s === mySide ? 'fight-mine' : 'fight-foe'),
    s === mySide ? trinketStrip(me().trinkets, 'fight-mine', me()) : trinketStrip(foe ? foe.trinkets : g().ghost?.side.trinkets ?? [], 'fight-foe', foe ?? undefined)), row(s));
  const [side, hand, you, money] = kept;
  resumeDealt();

  // Both health totals are from the start of the fight until the loser takes the hit.
  const [mine, theirs] = mySide === 0 ? pr.vitals : [pr.vitals[1]!, pr.vitals[0]];
  const hit = (on: boolean) => (on && ui.blow && pr.damage ? pr.damage : undefined);
  you.querySelector('.hp-now')!.replaceWith(vitals(mine, hit(lost)));

  const badge = foe ? foe.badge : g().ghost?.badge ?? 1;
  const foePanel = trainerCard('foe', foe?.trainer ?? null, [tierGem(badge), h('span', {}, foeName)],
    // The ghost has no health to lose, but a win against it still shows what it was worth.
    theirs ? vitals(theirs, hit(won)) : h('div', { class: `hp-now ${hit(won) ? 'struck' : ''}`, style: `--d:${ui.blow - Date.now()}ms` },
      hit(won) ? h('div', { class: 'dmg', style: `animation-delay:${ui.blow - Date.now()}ms` }, h('span', {}, `-${pr.damage}`)) : null),
    foe ? inspectable(skillTile(foe.trainer, { show: true, cost: priceNow(foe, foe.trainer), tag: secretsNow(foe) ? `${secretsNow(foe)} set` : null }), 'foe-skill', { detail: { kind: 'trainer', name: foe.trainer, player: foe } }) : null, '☠');

  const playback = h('div', { class: 'ctrl' },
    h('div', { class: 'speeds' }, [1, 2, 4].map((s, i) => h('button', { class: ui.speed === s ? 'on' : '', disabled: done, 'aria-label': `Speed ×${s}`, onclick: () => { ui.speed = s; if (ui.playing !== null) playCombat(); render(); } },
      h('span', { class: 'glyph' }, Array.from({ length: i + 1 }, () => h('i', { class: 'tri' }))), h('span', { class: 'rate' }, `×${s}`)))),
    h('button', { class: 'skip', disabled: done, onclick: () => { clearCombatFx(); ui.frame = frames.length - 1; finishCombat(); } },
      h('span', { class: 'glyph' }, h('i', { class: 'tri' }), h('i', { class: 'tri' }), h('i', { class: 'bar' })), 'Skip'));

  return h('div', { class: 'recruit combat' },
    table(side, playField(
      zone('shop', '\u00a0', foeSide),
      zone('board', me().name, mySide),
      h('i', { class: 'ball' }), null),
    foePanel, playback, hand, youColumn(you, money)));
}

// ───────────────────────── game over ─────────────────────────
function showEnding() {
  persist(); // Removed, unless the champion can still keep going.
  ui.endedInFight = ui.view === 'combat';
  ui.view = 'over'; ui.flow = null; ui.dex = false;
  closePop();
  hushRibbon();
  render();
}

function keepGoing() {
  if (take(['keepGoing']).ok) openTurn();
}

const LETTER = { won: 'W', lost: 'L', drew: 'D' } as const;
const roundText = (r: Round) => `Turn ${r.turn}: ${r.result === 'drew' ? 'drew with' : r.result === 'won' ? 'beat' : 'lost to'} ${r.opponent}${r.damage ? ` (${r.damage} damage)` : ''}. ${r.hp} HP left.`;

/** A phone has no room for more bars than this. Only an endless run has more fights. */
const MAX_BARS = 30;
/** Your HP after each fight (the latest, in a long run), as a bar with the result's letter under it. */
function hpChart(all: readonly Round[]) {
  const rounds = all.slice(-MAX_BARS);
  if (!rounds.length) return null;
  const top = Math.max(RULES.startHp, ...rounds.map(r => r.hp + r.armor));
  return h('div', { class: 'hp-chart', role: 'img', 'aria-label': `Your HP after each fight: ${rounds.map(r => r.hp).join(', ')}` },
    rounds.map(r => h('div', { class: `hp-col ${r.result}`, title: roundText(r) },
      h('div', { class: 'hp-bar' }, h('span', {}, r.hp), r.armor ? h('i', { class: 'arm', style: `height:${(r.armor / top) * 100}%` }) : null, h('i', { style: `height:${(r.hp / top) * 100}%` })),
      h('b', {}, LETTER[r.result]), h('small', {}, r.turn))));
}
const highlight = (n: Kid, label: string, more?: string) => h('div', { class: 'hl' }, h('b', {}, n), h('span', {}, label), more ? h('small', {}, more) : null);

/** A popup with your result and your field, over the table as the game left it. */
function overScreen() {
  const game = g(), p = me(), e = game.endless, rounds = journal?.rounds ?? [], r = recapOf(rounds);
  const finished = game.phase === 'over', canGo = game.canKeepGoing(p), place = e ? 1 : p.placement;
  const standings = [...game.players].sort((a, b) => a.placement - b.placement); // Those still playing have no place yet, and come first.
  const simulate = () => { for (let i = 0; i < 60 && game.phase === 'recruit'; i++) game.endTurn(aiTurn); render(); };
  const title = h('h3', { class: `ribbon ${place === 1 ? 'gold' : ''}` }, e ? 'Your endless run is over' : place === 1 ? 'You are the champion!' : `You finished ${ordinal(place)}`);
  const buttons = h('div', { class: 'ending-buttons' },
    canGo ? h('button', { class: 'big', onclick: keepGoing }, 'Keep going') : null,
    !finished ? h('button', { onclick: simulate }, 'Simulate the rest') : null,
    ended?.log.checks.length ? h('button', { onclick: () => exportGames([ended!.log]) }, 'Export log') : null,
    h('button', { class: canGo ? '' : 'big', onclick: leaveGame }, 'New game'));
  const hls = [
    highlight(r.streak, 'Longest winning streak', `${r.won} won, ${r.lost} lost, ${r.drew} drawn`),
    r.best ? highlight(r.best.damage, 'Biggest hit', `On ${r.best.opponent}, turn ${r.best.turn}`) : null,
    r.worst ? highlight(r.worst.damage, 'Hardest hit taken', `From ${r.worst.opponent}, turn ${r.worst.turn}`) : null,
    highlight(p.stats.triples, p.stats.triples === 1 ? 'Triple' : 'Triples', `${p.stats.pokemonBought} Pokémon bought, ${p.stats.rerolls} rerolls`),
  ];
  const turns = ended?.log.turn ?? game.turn; // Yours: "Simulate the rest" plays on.
  // The places were settled before Keep going, so an endless run shows its score instead.
  const side = e ? h('div', { class: 'score' }, h('b', {}, e.rounds), h('span', {}, `round${e.rounds === 1 ? '' : 's'} survived`))
    : h('ol', { class: 'places' }, standings.map(x => {
      const on = x.alive && !finished;
      return h('li', { class: x.human ? 'me' : '', title: `${fullName(x)}${on ? ' (still playing)' : ''}` }, h('b', {}, on ? '–' : x.placement), h('div', { class: 'face' }, portrait(x.trainer)), h('span', {}, x.name), on ? h('small', {}, 'Playing') : null);
    }));
  return h('div', { class: 'ending' },
    h('div', { inert: 'true' }, ui.endedInFight ? combatScreen() : recruitScreen()),
    h('div', { class: 'modal-back' }, h('div', { class: `modal ending-modal ${place === 1 ? 'won' : ''}`, role: 'dialog', 'aria-label': 'Game over' },
      title,
      h('div', { class: 'report' },
        h('div', { class: 'who' }, h('div', { class: 'who-face' }, portrait(p.trainer)),
          h('div', { class: 'facts' }, h('b', {}, p.trainer), h('span', {}, `Badge ${p.badge}`), h('span', {}, `${turns} turn${turns === 1 ? '' : 's'}`), journal?.hard ? h('span', {}, 'Hard') : null, h('span', { class: 'muted' }, `Seed ${ui.seed}`))),
        h('div', { class: 'mid' }, p.board.length ? h('div', { class: 'row' }, p.board.map(u => unitCard(u, 'board'))) : null, h('div', { class: 'hls' }, hls), hpChart(rounds)),
        side),
      canGo ? h('div', { class: 'muted go-note' }, 'Keep going and last as long as you can. #2 and #3 can\'t be hurt, and get more ₽ every turn.') : null,
      buttons)));
}

// ───────────────────────── render loop ─────────────────────────
/** An evolution from the end or start of a turn lets the shop come back and the ribbon pass. */
const AFTER_FIGHT = 1600;
function render() {
  if (!ui.dex) plan.dialog = null;
  // The menu goes with its screen, and gives way to a choice.
  if (plan.menu && (plan.menu === 'dex' ? !ui.dex : ui.dex || ui.view !== 'recruit' || (me().pending.length > 0 && !peeking()))) plan.menu = null;
  const old = measureFar();
  const part = parting ?? closing, spots = part === null ? null : rowSpots(); // Before the next screen is built, like the far cards.
  if (parting === null) for (const k of spots?.keys() ?? []) if (!k.startsWith('slot-')) spots!.delete(k); // Only the Mart's row closes up after a burn.
  parting = closing = null;
  const bench = discards.some(d => d.fresh) ? handSpots() : null;
  let view: HTMLElement;
  switch (ui.view) {
    case 'title': view = titleScreen(); break;
    case 'trainer':
    case 'recruit': view = recruitScreen(); break;
    case 'combat': view = combatScreen(); break;
    default: view = overScreen();
  }
  if (ui.view !== 'recruit') { letGo(); endCombos(); endBurns(); endGusts(); endDiscards(); document.querySelectorAll('.flying, .dragged').forEach(x => x.remove()); inFlight.clear(); gliding.clear(); }
  const swapped = planTransition(view, old);
  keepPlan(() => app.replaceChildren(view, ui.toast ? h('div', { class: 'toast' }, ui.toast) : ''));
  dealIn();
  paintBirths();
  if (spots && !swapped) slideFrom(spots, part!);
  if (bench && !swapped) closeHand(bench);
  noticeStats();
  paintSendOuts();
  paintLights();
  sendSiphons();
  sendEmbers();
  paintRecoil();
  noticeGains(swapped ? AFTER_FIGHT : 0);
  paintTrained();
  paintForks();
  paintShines();
  paintSkill();
  splitOptions();
  if (ui.view === 'recruit' && combos.length) startCombos(swapped ? AFTER_FIGHT : Math.max(fallLead(), discardLead()));
  for (const x of [...falls, ...gusts, ...skillCues, ...discards]) x.fresh = false;
  flyTaken();
  applyHeld();
  drawArrow();
  const list = app.querySelector('.dex-list');
  if (list) list.scrollTop = ui.dexScroll;
  if (swapped) app.querySelector('.field > .shop > .zone-label')?.classList.add('swapped');
  placePeek();
  refreshPop();
  updateTimer();
}

function updateTimer() {
  const el = document.getElementById('timer');
  if (!el || ui.view !== 'recruit') return;
  const left = Math.max(0, Math.ceil((ui.timerEnd - Date.now()) / 1000));
  el.textContent = `${left}`;
  const over = app.querySelector('.peek-time');
  if (over) { over.textContent = `${left}`; over.classList.toggle('low', left <= 10); }
  // The ring around the count drains with the time left.
  const end = el.parentElement!;
  end.style.setProperty('--left', String(Math.max(0, Math.min(1, (ui.timerEnd - Date.now()) / (RULES.timer(g().turn) * 1000)))));
  end.classList.toggle('low', left <= 10);
}

setInterval(() => {
  if (ui.view !== 'recruit' || ui.untimed || !ui.game || ui.game.rested) return;
  updateTimer();
  if (Date.now() >= ui.timerEnd) {
    if (holding()) return letGo();
    if (gliding.size) return; // A card let go gets home before the turn ends.
    finishPick();
    while (me().pending.length) take(['choose', null]);
    endTurn();
  }
}, 250);

document.addEventListener('keydown', e => {
  // Nothing may change the rows under a held card.
  if (holding()) { if (e.key === 'Escape') letGo(); return; }
  if (planKey(e)) return;
  if (ui.view === 'recruit' && ui.dex) { if (e.key === 'Escape') showDex(false); return; }
  if (ui.view === 'title' && (ui.howTo || ui.dex || ui.history)) { if (e.key === 'Escape') { closePop(); ui.howTo = ui.dex = ui.history = false; render(); } return; }
  if (ui.view === 'recruit' && !(e.target instanceof HTMLInputElement)) {
    if (e.key === 'Escape' && peeking()) return peekAt(null);
    const asked = me().pending.length > 0;
    if (e.key === 'r' && !asked) act(take(['reroll']));
    if (e.key === 'f' && !asked) act(take(['freeze']));
    if (e.key === 'Escape') { ui.flow = null; ui.log = false; render(); }
  }
});

loadSpriteManifest().finally(render);

// Dev builds only: expose state for debugging and browser tests.
if (import.meta.env.DEV) Object.assign(window, { pkm: { ui, render, journal: () => journal } });
