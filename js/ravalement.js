// Peindre soi-même la tour : les pots et les outils, le doigt qui peint et celui qui tourne autour, les robes qu'on garde
// et celles qu'on envoie. Les règles sont dans facade.js. `app` est le jeu (main.js), `isle()` ramène chez le peintre.
import { AROUND, COLS, POTS, ROBES_MOST, ROBE_LONG, ROWS, STENCILS, TOOLS, bareRobe, blankRobe, centre, dab, drawRobe, gridOf, plainRobe, reach, readRobe, robeSwatch, rowsOf, touched, wash } from './facade.js';
import { ICONS } from './icons.js';
import { shade } from './models.js';
import { undoSvg } from './bits.js';
import { cleanTitle } from './airs.js';
import { copy } from './share.js';
import { pack, unpack } from './transfer.js';
import { save, saved } from './save.js';
import { typo } from './text.js';

const HEAD = 'ROBE1';
const PAST = 40; // gestes qu'on peut défaire
const LOW = 6; // jusqu'où la caméra descend et monte le long de la tour
const HIGH = 18;

export function makeFacade(app) {
  const $ = (q) => app.ui.screen.querySelector(q);
  let work = null; // le chantier : { robe, grid, past, stroke, ghost, spot, fingers, dawn }
  let found = null; // la robe lue dans un code
  const kit = { pot: 4, tool: 'rouleau', stencil: 'coeur', around: 1 }; // ce qu'on a en main, gardé d'un chantier à l'autre

  const mine = (id) => saved().robes.find((r) => r.id === id);
  const full = () => saved().robes.length >= ROBES_MOST;
  const freshId = () => `r${Date.now().toString(36)}`;
  function freshName() {
    const taken = new Set(saved().robes.map((r) => r.name));
    let n = 1;
    while (taken.has(n > 1 ? `Ma tour ${n}` : 'Ma tour')) n++;
    return n > 1 ? `Ma tour ${n}` : 'Ma tour';
  }
  function wear(robe) {
    saved().paint.coat = robe.id;
    save();
    app.world.setPaint(saved().paint);
  }

  // --- Le chantier ------------------------------------------------------------------------

  function open(robe) {
    if (!mine(robe.id)) saved().robes.push(robe);
    wear(robe);
    const { world } = app;
    work = { robe, grid: gridOf(robe.rows), past: [], stroke: null, ghost: [], spot: null, fingers: new Map(), dawn: world.dawnGoal, tip: 0 };
    world.dawnGoal = 1; // les couleurs se voient mieux de jour
    world.lookAtSpot(-1, 'facade');
    world.openYard(true);
    world.cradle.color.set(POTS[kit.pot].color);
    Object.assign(world.visit, { still: true, lift: 11.5, zoom: 1, whole: !app.touch });
    draw();
  }
  function leave() {
    if (!work) return;
    const { robe, dawn } = work;
    app.world.dawnGoal = dawn;
    app.world.openYard(false);
    work = null;
    // Une tour restée blanche n'est pas une robe.
    if (plainRobe(robe) && robe.rows[0][0] === '1' && robe.cap === 4) {
      saved().robes.splice(saved().robes.indexOf(robe), 1);
      saved().paint.coat = 'mer';
      save();
    }
    app.world.setPaint(saved().paint);
  }
  function close() {
    leave();
    app.isle();
  }

  const TIPS = {
    pinceau: (t) => `${t ? 'Glisse le doigt sur la tour' : 'Peins en gardant le bouton enfoncé'}. À côté, tu la fais tourner.`,
    rouleau: () => 'Neuf carreaux à la fois. Le toit se repeint aussi : touche-le.',
    anneau: () => 'Tout le tour, d’un seul geste.',
    seau: () => 'Il recouvre tout ce qui se touche et porte la même couleur.',
    pochoir: (t) => (t ? 'Pose le doigt, place le dessin, puis lève le doigt.' : 'Vise, puis clique pour le poser.'),
  };
  const icon = (id) => (id === 'pochoir' ? stencilSvg(STENCILS.find((s) => s.id === kit.stencil)) : TOOL_ICONS[id]);
  function draw() {
    const held = (is) => `aria-pressed="${is}"`;
    app.ui.legend(`
      <div class="mers chantier">
        <div class="pots">${POTS.map((p, i) => `<button data-do="facade-pot" data-arg="${i}" ${held(i === kit.pot)} aria-label="${p.name}" style="--pot: ${p.color}"></button>`).join('')}</div>
        <div class="outillage">${Object.entries(TOOLS).map(([id, name]) => `<button data-do="facade-outil" data-arg="${id}" ${held(id === kit.tool)}>${icon(id)}<span>${name}</span></button>`).join('')}</div>
        ${kit.tool === 'pochoir' ? `<div class="pochoirs">${STENCILS.map((s) => `<button data-do="facade-pochoir" data-arg="${s.id}" ${held(s.id === kit.stencil)} aria-label="${s.name}">${stencilSvg(s)}</button>`).join('')}</div>` : ''}
        <p role="status">${TIPS[kit.tool](app.touch)}</p>
      </div>
      <div class="manoeuvres">
        <button data-do="facade-autour" aria-label="Répéter autour de la tour : ${kit.around} fois"><b>× ${kit.around}</b><span>autour</span></button>
        <button data-do="facade-defaire" aria-label="Défaire" ${work.past.length ? '' : 'disabled'}>${undoSvg}<span>Défaire</span></button>
        <button data-do="facade-tirer">${ICONS.de}<span>Hasard</span></button>
        <button data-do="facade-vue">${ICONS.eye}<span>${app.world.visit.whole ? 'De près' : 'De loin'}</span></button>
        <button class="gros" data-do="facade-fin" data-retour>Fini</button>
      </div>`);
    $('.pochoirs [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  // La couleur d'un carreau à l'écran : la sienne, ou celle qu'on s'apprête à poser, encore transparente.
  const tone = (n) => shade(POTS[work.grid[n]].color, wash(n));
  const wet = (n) => tone(n).map((v, c) => v * 0.35 + shade(POTS[kit.pot].color, 1)[c] * 0.65);
  function haunt(cells) {
    const old = work.ghost;
    work.ghost = cells;
    app.world.dabTower(old, tone);
    app.world.dabTower(cells, wet);
  }
  const under = (at) => (at && !at.roof ? reach(kit, at.k, at.i, work.grid) : []);

  function remember() {
    work.past.push({ grid: work.grid.slice(), cap: work.robe.cap });
    if (work.past.length > PAST) work.past.shift();
  }
  function keep() {
    work.robe.rows = rowsOf(work.grid);
    save();
    const undo = $('[data-do="facade-defaire"]');
    if (undo) undo.disabled = !work.past.length;
  }
  function lay(at) {
    if (!at) return;
    if (at.roof) {
      if (work.robe.cap === kit.pot) return;
      work.robe.cap = kit.pot;
      app.world.setPaint(saved().paint);
      app.sound.play('pinceau');
      return;
    }
    const fresh = dab(work.grid, reach(kit, at.k, at.i, work.grid), kit.pot);
    if (!fresh.length) return;
    app.world.dabTower(fresh, tone);
    app.sound.play(kit.tool === 'seau' ? 'seau' : 'pinceau');
    drip(at);
  }
  // Quelques gouttes sous le pinceau.
  function drip({ k, i }) {
    const [x, y, z] = centre(k, i, 0.15);
    const { cradle } = app.world;
    Object.assign(cradle, { goal: { y, angle: Math.atan2(z, x) }, work: 0.5 });
    const color = shade(POTS[kit.pot].color, 1);
    for (let n = 0; n < 3; n++) app.world.soft.add({ x, y, z, vx: x * 0.25 + (Math.random() - 0.5) * 0.9, vy: Math.random() * 1.4, vz: z * 0.25 + (Math.random() - 0.5) * 0.9, grav: 9, size: 0.05 + Math.random() * 0.06, life: 1.1, color, alpha: 0.95 });
  }

  // --- Le doigt et la souris ------------------------------------------------------------------------

  const aimed = (x, y) => {
    const { o, d } = app.world.ray(x, y);
    return touched(o, d);
  };
  const local = (e) => {
    const r = app.canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  // Un doigt sur la tour peint ; à côté, il tourne autour. Deux doigts tournent et rapprochent toujours.
  function grab(e) {
    if (!work) return false;
    const [x, y] = local(e);
    work.fingers.set(e.pointerId, [x, y]);
    if (work.fingers.size > 1) {
      if (work.stroke && !work.stroke.done) undo();
      work.stroke = null;
      haunt([]);
      return true;
    }
    const at = e.button === 2 || e.shiftKey ? null : aimed(x, y);
    if (!at) return true;
    haunt([]);
    remember();
    work.stroke = { id: e.pointerId, x, y };
    // Au doigt, le pochoir se place avant de se poser.
    if (kit.tool === 'pochoir' && e.pointerType === 'touch' && !at.roof) haunt(under(at));
    else lay(at);
    return true;
  }
  function drag(e) {
    if (!work) return false;
    const [x, y] = local(e);
    const { stroke, fingers } = work;
    const was = fingers.get(e.pointerId);
    if (!was) {
      if (e.pointerType !== 'touch') haunt(under(aimed(x, y)));
      return true;
    }
    if (stroke?.id === e.pointerId) {
      if (kit.tool === 'pochoir') {
        if (e.pointerType === 'touch') haunt(under(aimed(x, y)));
      } else if (kit.tool !== 'seau') {
        // Un geste vif ne laisse pas de trous.
        const steps = Math.max(1, Math.ceil(Math.hypot(x - stroke.x, y - stroke.y) / 6));
        for (let n = 1; n <= steps; n++) lay(aimed(stroke.x + ((x - stroke.x) * n) / steps, stroke.y + ((y - stroke.y) * n) / steps));
      }
      [stroke.x, stroke.y] = [x, y];
    } else if (!stroke) {
      const others = [...fingers].filter(([id]) => id !== e.pointerId);
      if (others.length) {
        const [, [ox, oy]] = others[0];
        app.world.zoomVisit(Math.hypot(x - ox, y - oy) / (Math.hypot(was[0] - ox, was[1] - oy) || 1));
      }
      const k = others.length ? 0.5 : 1;
      slide((x - was[0]) * k, (y - was[1]) * k);
    }
    fingers.set(e.pointerId, [x, y]);
    return true;
  }
  function slide(dx, dy) {
    const { visit } = app.world;
    visit.yaw -= dx * 0.009;
    visit.lift = Math.max(LOW, Math.min(HIGH, visit.lift + dy * app.world.visitScale()));
    visit.idle = 0;
  }
  function drop(e) {
    if (!work?.fingers.delete(e.pointerId)) return !!work;
    const { stroke } = work;
    if (stroke?.id !== e.pointerId) return true;
    if (kit.tool === 'pochoir' && work.ghost.length) {
      haunt([]);
      lay(aimed(stroke.x, stroke.y));
    }
    work.stroke = null;
    settle();
    return true;
  }
  // Un geste qui n'a rien changé ne se défait pas.
  function settle() {
    const last = work.past.at(-1);
    if (last && last.cap === work.robe.cap && last.grid.every((v, n) => v === work.grid[n])) work.past.pop();
    keep();
  }
  function undo() {
    const last = work.past.pop();
    if (!last) return;
    work.grid = last.grid;
    const roof = work.robe.cap !== last.cap;
    work.robe.cap = last.cap;
    work.ghost = [];
    keep();
    if (roof) app.world.setPaint(saved().paint);
    else app.world.dabTower([...work.grid.keys()], tone);
  }
  // Au clavier : les flèches promènent un carreau, Entrée ou Espace le peint.
  const MOVES = { ArrowLeft: [0, 1], ArrowRight: [0, -1], ArrowUp: [1, 0], ArrowDown: [-1, 0] };
  function key(e) {
    if (!work || app.ui.screen.contains(document.activeElement)) return false;
    const by = MOVES[e.code];
    const { visit } = app.world;
    work.spot ??= { k: Math.round(((visit.lift - 3.4) / 14) * ROWS) - (by ? 1 : 0), i: Math.round(((Math.PI / 2 - visit.yaw) / (Math.PI * 2)) * COLS) };
    if (by) {
      const { spot } = work;
      spot.k = Math.max(0, Math.min(ROWS, spot.k + by[0]));
      spot.i = (spot.i + by[1] + COLS) % COLS;
      follow(spot);
      haunt(under(spot.k === ROWS ? { roof: true } : spot));
    } else if (e.code === 'Enter' || e.code === 'Space') {
      haunt([]);
      remember();
      lay(work.spot.k === ROWS ? { roof: true } : work.spot);
      settle();
    } else return false;
    e.preventDefault();
    return true;
  }
  function follow({ k, i }) {
    const { visit } = app.world;
    const yaw = Math.PI / 2 - ((i + 0.5) / COLS) * Math.PI * 2;
    visit.yaw += Math.atan2(Math.sin(yaw - visit.yaw), Math.cos(yaw - visit.yaw));
    visit.lift = Math.max(LOW, Math.min(HIGH, 3.4 + ((k + 0.5) / ROWS) * 14));
    visit.idle = 0;
  }

  // --- Un code venu d'ailleurs --------------------------------------------------------------------------

  function showPaste() {
    found = null;
    app.ui.show('panneau plein', `<section class="carte etroite"><header><h2>Coller une robe</h2><p>Quelqu’un t’a envoyé la robe de sa tour ? Copie son message en entier et colle-le ici.</p></header>
      <label class="colis" for="colis">Le message<textarea id="colis" rows="4" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="${HEAD}…"></textarea></label>
      <p id="colis-dit" role="status"></p>
      <div class="pile bas"><button class="fin" data-do="peindre" data-retour>Retour</button></div></section>`);
    $('#colis').addEventListener('input', async () => {
      const text = $('#colis').value;
      found = readRobe(await unpack(text, HEAD).catch(() => null));
      const line = $('#colis-dit');
      if (!line || $('#colis').value !== text) return;
      line.innerHTML = !text.trim() ? '' : typo(found ? `<i class="teinte" style="--teinte: ${robeSwatch(found)}"></i><b>${found.name}</b><button class="gros" data-do="facade-lire">L’essayer</button>` : 'Ce code n’est pas complet. Copie le message du premier au dernier signe.');
      if (found) line.scrollIntoView({ block: 'end' });
    });
  }
  async function send(robe, button) {
    const text = `J’ai repeint le phare : « ${robe.name} ». Dans Le Phare, colle ce message chez le peintre, à « À ma façon ».\n${await pack(bareRobe(robe), HEAD)}`;
    if (await copy(text)) {
      if (button) button.textContent = 'Copié !';
      return;
    }
    const d = app.ui.sheet(`<h3>${robe.name}</h3><p>Copie ce message en entier.</p><textarea rows="6" readonly></textarea>`);
    d.classList.add('a-copier');
    const area = d.querySelector('textarea');
    area.value = text;
    area.select();
  }

  const actions = {
    // Les façons de commencer, puis ce qu'on fait d'une robe à soi.
    'facade-neuf': () => app.ui.facadeStart(full()),
    'facade-peindre': (id) => open(mine(id) ?? blankRobe(freshId(), freshName())),
    'facade-coller': showPaste,
    'facade-lire': () => {
      if (!found || full()) return;
      const robe = { ...found, id: freshId() };
      saved().robes.push(robe);
      wear(robe);
      actions['facade-choisie']();
    },
    'facade-choisie': () => app.isle('robe'),
    'facade-envoyer': (id) => send(mine(id), $('[data-do="facade-envoyer"]')),
    'facade-nommer': (id) => {
      const robe = mine(id);
      const d = app.ui.sheet(`<h3>Le nom de cette robe</h3><input class="titre-robe" type="text" maxlength="${ROBE_LONG}" autocomplete="off" spellcheck="false" enterkeyhint="done" aria-label="Son nom">`);
      const field = d.querySelector('input');
      field.value = robe.name;
      field.select();
      field.addEventListener('keydown', (e) => e.key === 'Enter' && d.close());
      d.addEventListener('close', () => {
        robe.name = cleanTitle(field.value).trim() || robe.name;
        save();
        app.isle('robe');
      });
    },
    'facade-jeter': (id) => {
      const b = $('[data-do="facade-jeter"]');
      if (!b.dataset.sure) {
        b.dataset.sure = 1;
        b.textContent = 'Pour de bon ?';
        return;
      }
      saved().robes.splice(saved().robes.indexOf(mine(id)), 1);
      saved().paint.coat = 'mer';
      save();
      app.world.setPaint(saved().paint);
      app.isle('robe');
    },
    // Sur le chantier
    'facade-pot': (i) => {
      kit.pot = Number(i);
      app.world.cradle.color.set(POTS[kit.pot].color);
      draw();
    },
    'facade-outil': (id) => {
      kit.tool = id;
      haunt([]);
      draw();
    },
    'facade-pochoir': (id) => {
      kit.stencil = id;
      draw();
    },
    'facade-autour': () => {
      kit.around = AROUND[(AROUND.indexOf(kit.around) + 1) % AROUND.length];
      draw();
    },
    'facade-defaire': undo,
    'facade-tirer': () => {
      remember();
      const { rows, cap } = drawRobe((Math.random() * 2 ** 32) >>> 0, work.robe.id, work.robe.name);
      Object.assign(work.robe, { rows, cap });
      work.grid = gridOf(rows);
      work.ghost = [];
      keep();
      app.world.setPaint(saved().paint);
      app.sound.play('seau');
    },
    'facade-vue': () => {
      const { visit } = app.world;
      visit.whole = !visit.whole;
      visit.zoom = 1;
      draw();
    },
    'facade-fin': close,
  };

  return {
    actions, grab, drag, drop, key, leave,
    get busy() { return !!work; },
    back() {
      if (work) close();
    },
    zoom: (k) => app.world.zoomVisit(k),
  };
}

const stencilSvg = ({ wide, tall, lines }) => {
  const side = Math.max(wide, tall, 8);
  return `<svg viewBox="${(wide - side) / 2} ${(tall - side) / 2} ${side} ${side}" aria-hidden="true"><path fill="currentColor" d="${lines.flatMap((l, y) => [...l].map((c, x) => (c === '#' ? `M${x} ${y}h1.050v1.050h-1.050z` : ''))).join('')}"/></svg>`;
};
const tool = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`;
const TOOL_ICONS = {
  pinceau: tool('<path d="M14.500 9.500L20 4M9 13l3-3.500 2.500 2.500L11 15"/><path fill="currentColor" d="M9 13l2 2c0 3-2.500 5-7 5 2-2 1-5 5-7z"/>'),
  rouleau: tool('<rect x="4" y="4" width="13" height="6" rx="1.500" fill="currentColor"/><path d="M17 7h3v5h-8.500v3M11.500 15v5.500"/>'),
  anneau: tool('<path d="M7.500 20L9 4h6l1.500 16"/><path fill="currentColor" d="M8.300 10h7.400l.4 4H7.900z"/>'),
  seau: tool('<path fill="currentColor" d="M4 12l8-7 7.500 7.500-8 7.500z"/><path d="M8.500 8L6.500 3.500M21 17c-1 1.500-1.400 2.300-1.400 3a1.400 1.400 0 0 0 2.800 0c0-.7-.4-1.500-1.400-3z"/>'),
};
