// Tout ce qui s'affiche par-dessus la mer : compteurs, conseils, écrans et repères.
import { nextBox } from './gamepad.js';
import { ICONS, POWERS, lanternSvg, pauseSvg, arrowSvg, balloonSvg, chevronSvg, wheelsSvg } from './icons.js';
import { SEAS, SEA_IDS, WEATHER, beaten, gates, hazards, isOpen, needed } from './seas.js';
import { WONDERS, byId, partnerOf } from './upgrades.js';
import { DEALS, VISITORS } from './visitors.js';
import { FLEET, hullName, isRegular, wordOf } from './fleet.js';
import { DUEL_STARS, PENALTY, TOP_STARS, clock, duelOpen, starsIn, starsNow, trialsOf } from './trials.js';
import { TALE, taleOpen } from './epilogue.js';
import { FAMILY, familyOpen } from './family.js';
import { RUSH, RUSH_KIT, rushOpen } from './rush.js';
import { TOP_WIND, WINDS, windName } from './winds.js';
import { NATIVE, SPECIAL_IDS } from './specials.js';
import { KEEPERS, KEEPER_IDS } from './keepers.js';
import { armed } from './arts.js';
import { ART_SCREENS } from './artui.js';
import { portrait } from './portraits.js';
import { VOICES, say } from './voices.js';
import { LETTERS, letterCount } from './letters.js';
import { VILLAGE, GOALS, builtFor } from './village.js';
import { ISLES } from './models.js';
import { decors } from './feasts.js';
import { COATS, LIGHTS, coatOf, earned, lampOf, progress, swatch } from './paint.js';
import { ROBES_MOST, coatFrom } from './facade.js';
import { MAX_LIVES } from './sim.js';
import { GUEST_TIME } from './surprises.js';
import { FOES, MASTERS } from './bestiary.js';
import { nudgeFor } from './nudges.js';
import { tourOpen } from './tour.js';
import { TOUR_SCREENS } from './tourui.js';
import { WORLD_SCREENS } from './worldmap.js';
import { VEILLEE_SCREENS } from './veilleeui.js';
import { HELM_SCREENS } from './helmui.js';
import { HAUL_SCREENS } from './haului.js';
import { RIDE_SCREENS } from './rideui.js';
import { FOG_SCREENS } from './fogui.js';
import { STAR_SCREENS } from './starui.js';
import { SAFARI_SCREENS } from './safariui.js';
import { SEEK_SCREENS } from './seekui.js';
import { FRAY_SCREENS } from './frayui.js';
import { FOLK_SCREENS } from './folkui.js';
import { TODAY_SCREENS } from './todayui.js';
import { CONTENTS_SCREENS } from './contentsui.js';
import { RELAY_SCREENS } from './relayui.js';
import { CHORES, doneToday } from './today.js';
import { LAMPARO_SCREENS } from './lamparoui.js';
import { ALMANAC_SCREENS } from './almanacui.js';
import { RIVAL_SCREENS, markOf, named } from './rivals.js';
import { canCarry } from './transfer.js';
import { WORDS_LONG, cleanWords } from './greetings.js';
import { LATER, stars, door } from './bits.js';
import { PIECES, ROOMS, voyages } from './cabinet.js';
import { ended, fmt, lower, many, minutes, plural, seconds, typo } from './text.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, html) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html !== undefined) n.innerHTML = html;
  return n;
};

// Les dangers d'une mer, dans l'ordre où on les rencontre.
function foesOf(sea) {
  const { nights, extra, boss } = SEAS[sea];
  const met = nights.flatMap((n) => [...hazards(n, SEAS[sea]), ...Object.keys(n.foes)]);
  return [...new Set([...met, ...extra, boss])];
}

export class UI {
  constructor(on) {
    this.page = 0; // change avec l'écran : une image prête trop tard ne s'affiche pas par-dessus le suivant
    this.lines = []; // phrases en attente
    this.telling = false;
    this.on = on;
    this.marks = new Map();
    this.last = {};
    this.toasts = [];
    this.floats = [];
    $('btn-pause').innerHTML = pauseSvg;
    $('btn-pause').addEventListener('click', () => on.pause());
    this.power(KEEPERS.rosalie);
    $('btn-eclat').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      on.flash();
    });
    $('btn-eclat').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') on.flash();
    });
    this.screen = $('ecran');
    this.screen.addEventListener('click', (e) => {
      const b = e.target.closest('[data-do]');
      if (b) on.action(b.dataset.do, b.dataset.arg);
    });
  }

  // Le bouton et les lanternes du gardien de la partie.
  power(keeper, lives = keeper.lives ?? MAX_LIVES) {
    const b = $('btn-eclat');
    b.innerHTML = `${POWERS[keeper.icon]}<em hidden></em>`;
    b.setAttribute('aria-label', `${keeper.power} : ${keeper.text}`);
    $('lanternes').innerHTML = lanternSvg.repeat(lives);
  }

  // Écrit seulement ce qui a changé.
  set(id, value) {
    if (this.last[id] === value) return;
    this.last[id] = value;
    $(id).textContent = value;
  }

  hud(show) {
    $('hud').hidden = !show;
    $('jauge').hidden = true;
    $('jauge').className = '';
    $('btn-eclat').hidden = !show;
    if (!show) {
      for (const f of $('reperes').querySelectorAll('.points')) f.remove();
      $('boss').hidden = true;
      $('voeu').hidden = true;
      $('legendes').textContent = '';
      this.clearMarks();
    }
  }

  // L'en-tête d'une épreuve : son but, sa montre, et les étoiles encore à portée.
  trialHud(n) {
    const { trial } = n;
    const { goal, oil, candle, by } = trial;
    if (goal) this.set('nuit-reste', `${Math.min(n.tally, goal.count)} ${goal.label} sur ${goal.count}`);
    this.set('score-val', by === 'temps' ? minutes(clock(n)) : '');
    const now = starsNow(n);
    if (this.last.stars !== now) $('serie').innerHTML = stars((this.last.stars = now));
    const fuel = oil ? n.oil / oil : candle ? n.wick : 0;
    if (this.last.gauge !== !!(oil || candle)) $('jauge').hidden = !(this.last.gauge = !!(oil || candle));
    if (!this.last.gauge) return;
    $('jauge').firstChild.style.width = `${(fuel * 100).toFixed(1)}%`;
    $('jauge').classList.toggle('bas', fuel < 0.25);
  }

  // La hauteur de la mer. La jauge clignote quand la marée va tourner.
  tideHud({ phase, level, t }) {
    const g = $('jauge');
    if (this.last.tide !== phase) {
      this.last.tide = phase;
      g.hidden = false;
      g.className = 'maree';
      g.setAttribute('role', 'img');
      g.setAttribute('aria-label', { haute: 'Marée haute', jusant: 'La mer descend', basse: 'Marée basse', flot: 'La mer monte' }[phase]);
    }
    const fill = Math.round(level * 50) / 50;
    if (this.last.level !== fill) g.firstChild.style.width = `${(this.last.level = fill) * 100}%`;
    const soon = t < 3 && (phase === 'haute' || phase === 'basse');
    if (this.last.soon !== soon) g.classList.toggle('bientot', (this.last.soon = soon));
  }

  // `rush` : la Grande Veille en cours, qui compte le temps et pas les points.
  nightHud(n, score, rush) {
    this.set('nuit-nom', n.tale ? this.story.name : rush ? `Maître ${rush.stage + 1} sur ${RUSH.length}` : n.trial ? (n.trial.duel && !n.trial.drawn ? 'Duel' : n.trial.name) : n.place ?? (n.night <= 7 ? `Nuit ${n.night}` : `Veille ${n.night}`));
    const left = n.remaining;
    if (n.trial) this.trialHud(n);
    if (n.fog) this.fogHud(n);
    if (n.helm) this.helmHud(n);
    else if (!n.trial?.goal) this.set('nuit-reste', n.concert ? this.songTime(n) : n.lamparo ? this.tideTime(n.tale) : n.fog ? this.fogTime(n.tale) : n.tale ? this.taleTime(n.tale) : n.plan.boss ? ({ tour: 'Abats la tour', ermitage: 'Vaincs l’Ermite', nuee: 'Fais-le pleuvoir', ver: 'Brûle ses anneaux', narcisse: 'Éclaire son reflet', minuit: 'Retiens ses aiguilles' }[n.plan.boss] ?? 'Vaincs la bête') : left > 1 ? `encore ${left} navires` : left ? 'dernier navire' : '');
    if (n.tide) this.tideHud(n.tide);
    if (rush) {
      this.set('score-val', minutes(rush.time + n.time));
      this.set('serie', '');
    } else if (!n.trial && !n.helm) {
      this.set('score-val', fmt(score + n.score));
      this.set('serie', n.lamparo ? plural(n.count, 'poisson', 'poissons') : n.combo > 1 ? `série × ${n.combo}` : '');
    }
  }

  // L'en-tête, puis ce que toutes les nuits partagent : les lanternes et le bouton du pouvoir.
  updateHud(n, score, rush) {
    if (n.relay) this.relayHud(n);
    else this.nightHud(n, score, rush);
    if (this.last.lives !== n.lives) {
      const kids = $('lanternes').children;
      for (let i = 0; i < kids.length; i++) {
        const dead = i >= n.lives;
        if (dead && this.last.lives > i) {
          kids[i].classList.remove('perd');
          void kids[i].getBoundingClientRect();
          kids[i].classList.add('perd');
        }
        kids[i].classList.toggle('morte', dead);
      }
      $('lanternes').setAttribute('aria-label', plural(n.lives, 'lanterne', 'lanternes'));
      this.last.lives = n.lives;
    }
    const ready = n.flash >= 1;
    if (this.last.sealed !== (n.mods.flashMax < 1)) $('btn-eclat').classList.toggle('scelle', (this.last.sealed = n.mods.flashMax < 1));
    const fill = ready ? 1 : Math.round((n.flash % 1) * 20) / 20;
    const active = n.busy;
    if (this.last.active !== active) $('btn-eclat').classList.toggle('actif', (this.last.active = active));
    if (this.last.flash !== n.flash) {
      this.last.flash = n.flash;
      const b = $('btn-eclat');
      b.classList.toggle('pret', ready);
      b.style.setProperty('--plein', fill);
    }
    // La pastille : les coups qu'il reste, ou les poissons au-dessus du filet.
    const pill = n.lamparo ? n.inside : n.flash < 2 ? 0 : Math.floor(n.flash);
    if (this.last.pill !== pill) {
      const em = $('btn-eclat').querySelector('em');
      em.hidden = !pill;
      em.textContent = this.last.pill = pill;
    }
    const boss = n.boss && n.boss.state !== 'dead';
    if ($('boss').hidden === !!boss) $('boss').hidden = !boss;
    if (boss) this.set('boss-nom', FOES[n.boss.type].name);
    if (boss) $('boss').querySelector('b').style.width = `${(100 * n.boss.hp) / n.boss.maxHp}%`;
  }

  // Les sons écrits. La flèche part du phare et montre d'où vient le son, à l'écran.
  captions(said, world) {
    if (said.rev === this.saidRev) return;
    this.saidRev = said.rev;
    const from = world.project(0, 0, 0);
    $('legendes').innerHTML = said.lines.map(({ rank, text, x, y }) => {
      const to = x === null ? null : world.project(x, y, 0);
      const arrow = to ? `<svg viewBox="-10 -10 20 20" style="rotate:${Math.round((Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI)}deg"><path d="M-7-6 8 0-7 6-3 0z"/></svg>` : '';
      return `<p class="${rank === 3 ? 'fort' : ''}">${arrow}<span>${typo(text)}</span></p>`;
    }).join('');
  }

  hint(text, ms = 4200) {
    const p = $('conseil');
    clearTimeout(this.hintTimer);
    if (!text) return p.classList.remove('vu');
    p.textContent = typo(text);
    p.classList.add('vu');
    if (ms) this.hintTimer = setTimeout(() => p.classList.remove('vu'), ms);
  }

  // Les phrases de la dernière nuit, l'une après l'autre. `i` : la première ou la seconde d'un maître.
  tell(key, i) {
    // Pour la photo, un conseil n'attend pas derrière les petites remarques.
    const aside = this.story === FAMILY && i === 1;
    if (this.story === FAMILY && !aside) this.lines = this.lines.filter((l) => !l.aside);
    this.lines.push({ text: i === undefined ? this.story[key] : this.story[key][i], aside });
    if (!this.telling) this.nextLine();
  }
  nextLine() {
    const text = this.lines.shift()?.text;
    this.telling = !!text;
    if (!text) return;
    const ms = 1800 + text.length * (this.lines.length ? 34 : 52);
    this.hint(text, ms);
    this.lineTimer = setTimeout(() => this.nextLine(), ms + 260);
  }
  // Cette nuit-là, ni lanternes, ni points, ni pouvoir. `story` : ses phrases, ou rien quand elle est finie.
  taleHud(story = null) {
    this.story = story;
    document.body.classList.toggle('conte', !!story && !story.helm && !story.fish && !story.fog);
    document.body.classList.toggle('peche', !!story?.fish);
    document.body.classList.toggle('vivier', !!story?.calm);
    document.body.classList.toggle('barre', !!story?.helm);
    document.body.classList.toggle('mains', !!story?.pair);
    clearTimeout(this.lineTimer);
    [this.lines, this.telling] = [[], false];
  }
  // L'heure de l'histoire, sous son titre.
  taleTime({ act, placed, left }) {
    return {
      retour: '24 décembre', minuit: 'minuit', noir: 'dix minutes', fin: '25 décembre',
      place: `31 décembre, ${placed} sur 8`, pret: 'souriez', pose: plural(Math.ceil(left), 'seconde', 'secondes'), clic: 'clic', douze: 'minuit moins une', an: '1er janvier',
    }[act];
  }
  taleIntro(ms = 6200) {
    this.introAt = performance.now();
    this.announce(this.story.name, this.story.text, ms, true);
    return ms;
  }

  announce(title, html, ms = 2600, great = false, more = '') {
    const a = $('annonce');
    clearTimeout(this.announceTimer);
    a.innerHTML = typo(`<h2>${title}</h2>${html ? `<p>${html}</p>` : ''}${more}`);
    a.classList.toggle('grande', great);
    a.classList.add('vu');
    this.announceTimer = setTimeout(() => this.unannounce(), ms);
  }
  unannounce() {
    clearTimeout(this.announceTimer);
    $('annonce').classList.remove('vu');
    this.toast();
  }
  quiet() {
    this.toasts = [];
    this.dropToast();
    $('annonce').classList.remove('vu');
    this.places(0);
    this.hint('');
  }

  // --- Repères -------------------------------------------------------------

  mark(key, cls, html, x, y, rot) {
    let m = this.marks.get(key);
    if (!m) {
      m = { node: el('div', cls, html) };
      $('reperes').append(m.node);
      this.marks.set(key, m);
    }
    m.used = true;
    m.node.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${rot !== undefined ? ` rotate(${rot.toFixed(2)}rad)` : ''}`;
    return m.node;
  }

  updateMarks(night, world) {
    for (const m of this.marks.values()) m.used = false;
    const pad = 22;
    for (const s of night.ships) {
      if (s.state !== 'sail' || s.ghost) continue;
      if (s.guest > 0) {
        // L'invité : sa patience, autour de sa couronne.
        const q = world.project(s.x, s.y, 9);
        const m = this.mark(`g${s.id}`, 'canot invite', ICONS.couronne, Math.max(pad, Math.min(world.w - pad, q.x)), Math.max(world.insets.top + 14, Math.min(world.h - pad, q.y - 24)));
        m.style.setProperty('--reste', Math.round((s.guest / GUEST_TIME) * 40) / 40);
        m.classList.toggle('presse', s.guest < 8);
      }
      if (s.raft) {
        const q = world.project(s.x, s.y, 5);
        const m = this.mark(`c${s.id}`, 'canot', ICONS.ring, q.x, q.y - 22);
        m.style.setProperty('--reste', Math.round((s.left / s.total) * 40) / 40);
        m.classList.toggle('presse', s.left < 7);
        continue;
      }
      const p = world.project(s.x, s.y, 0);
      const out = p.x < pad / 2 || p.x > world.w - pad / 2 || p.y < world.insets.top - 6 || p.y > world.h - pad / 2;
      if (!s.entered && out) {
        const x = Math.max(pad, Math.min(world.w - pad, p.x));
        const y = Math.max(world.insets.top + 14, Math.min(world.h - pad, p.y));
        this.mark(`a${s.id}`, 'arrive', s.air ? balloonSvg : night.plan.dry ? wheelsSvg : arrowSvg, x, y);
      } else if (s.danger < 2.6 && !s.lit) {
        const q = world.project(s.x, s.y, 7);
        this.mark(`d${s.id}`, 'alerte', '<i>!</i>', q.x, q.y - (s.order ? 48 : 18));
      }
      if (s.order && !(out && !s.entered)) {
        const q = world.project(s.x, s.y, 7);
        this.mark(`n${s.id}`, 'numero', s.order, q.x, q.y - 16).classList.toggle('tour', s.order === night.due);
      }
    }
    for (const [key, m] of this.marks) if (!m.used) {
      m.node.remove();
      this.marks.delete(key);
    }
  }
  clearMarks() {
    for (const m of this.marks.values()) m.node.remove();
    this.marks.clear();
  }

  // Un temps de passage, sous la montre.
  split(text, cls) {
    const { left, width, bottom } = $('score').getBoundingClientRect();
    this.float(text, left + width / 2, bottom + 46, `${cls} ecart`);
  }

  float(text, x, y, cls = '') {
    const n = el('div', `points ${cls}`);
    n.append(el('span'));
    n.firstChild.textContent = text;
    $('reperes').append(n);
    const half = n.firstChild.offsetWidth / 2 + 10;
    x = Math.max(half, Math.min(innerWidth - half, x));
    // Deux gains au même endroit s'empilent au lieu de se recouvrir.
    const now = performance.now();
    this.floats = this.floats.filter((f) => f.until > now);
    while (this.floats.some((f) => Math.abs(f.x - x) < f.half + half - 16 && Math.abs(f.y - y) < 26)) y += 28;
    this.floats.push({ x, y, half, until: now + 900 });
    n.style.transform = `translate(${x}px,${y}px)`;
    setTimeout(() => n.remove(), 1900);
  }

  // --- Écrans -----------------------------------------------------------------

  show(cls, html) {
    // Le même écran, redessiné : qui tenait un bouton au clavier ou à la manette le retrouve.
    const { do: name, arg } = (this.screen.classList.contains(cls.split(' ')[0]) && document.activeElement?.dataset) || {};
    this.page++;
    this.screen.className = `${cls} vu`;
    this.screen.innerHTML = typo(html);
    this.screen.scrollTop = 0;
    this.measure();
    if (name) [...this.screen.querySelectorAll(`[data-do="${name}"]`)].find((b) => b.dataset.arg === arg)?.focus({ preventScroll: true, focusVisible: true });
  }
  // Un écran plus haut que le téléphone garde son bouton de retour sous les yeux.
  measure() {
    // Les grands caractères du téléphone ne poussent pas le titre hors de l'écran.
    for (const h of this.screen.querySelectorAll('h1, h2')) {
      h.style.fontSize = '';
      const over = h.scrollWidth / h.clientWidth;
      if (over > 1.005) h.style.fontSize = `${Math.floor(parseFloat(getComputedStyle(h).fontSize) / over)}px`;
    }
    this.screen.classList.toggle('long', this.screen.scrollHeight > this.screen.clientHeight + 8);
  }
  // Une longue liste a ses raccourcis, qui restent en haut : `items` = [ancre, nom, dessin].
  jumps(items) {
    return items.length < 3 ? '' : `<nav class="sauts" aria-label="Aller à">${items.map(([id, name, icon]) => `<button data-do="aller" data-arg="${id}"${icon ? ` aria-label="${name}"` : ''}>${icon ?? name}</button>`).join('')}</nav>`;
  }
  jump(id, smooth) {
    const to = $(id);
    if (!to) return;
    to.scrollIntoView({ block: 'start', behavior: smooth ? 'smooth' : 'auto' });
  }
  // Le raccourci de la partie que l'on a sous les yeux s'allume.
  watchJumps() {
    this.jumping?.disconnect();
    const bar = this.screen.querySelector('.sauts');
    if (!bar) return;
    const button = (id) => bar.querySelector(`[data-arg="${id}"]`);
    this.jumping = new IntersectionObserver((seen) => {
      for (const { target, isIntersecting } of seen) button(target.id)?.toggleAttribute('aria-current', isIntersecting);
    }, { root: this.screen, rootMargin: '-28% 0px -71%' });
    for (const b of bar.children) this.jumping.observe($(b.dataset.arg));
  }
  // Met l'écran de côté tel qu'il est, le temps d'autre chose. Renvoie de quoi le remettre.
  park() {
    const { className } = this.screen;
    const kept = [...this.screen.childNodes];
    this.screen.replaceChildren();
    return () => {
      this.screen.className = className;
      this.screen.replaceChildren(...kept);
      this.measure();
    };
  }
  backButton() {
    return this.screen.querySelector('[data-retour]');
  }
  hide() {
    this.page++;
    this.screen.className = '';
    this.screen.innerHTML = '';
  }

  // Le milieu du vide entre le titre et le menu, quand l'un est au-dessus de l'autre : la lampe s'y montre.
  clearing() {
    const [a, b] = ['header', 'nav'].map((tag) => this.screen.querySelector(tag)?.getBoundingClientRect());
    return a && b && b.top > a.bottom && b.width > innerWidth / 2 ? (a.bottom + b.top) / 2 : null;
  }
  // `noel` : c'est la saison, et le monsieur en rouge attend.
  title(data, day, motto, noel) {
    const { sea, seas, daily, totals, tale, family, tour } = data;
    const known = totals.runs > 0 || gates.open;
    // À la première visite, la place revient à la règle du jeu.
    const nudge = known ? nudgeFor(data, day) : null;
    const { run, best, night, won, wind } = seas[sea];
    const { name, level, text, after = [] } = SEAS[sea];
    // Une mer fermée montre ce qui la garde, et mène au prochain maître.
    const guards = isOpen(sea, seas) ? [] : after.filter((id) => !seas[id].won);
    const record = best ? `Record : ${fmt(best)} points, nuit ${night}` : '';
    const line = known ? motto : 'Guide les navires jusqu’au port, sept nuits de suite.';
    const arrow = (step, label) => `<button class="fleche" data-do="mer" data-arg="${step}" aria-label="${label}">${chevronSvg}</button>`;
    this.show('titre', `
      <header><h1>Le Phare</h1>${line ? `<p>${line}</p>` : ''}${nudge ? `<button class="lien essai${nudge.line ? ' paquet' : ''}" data-do="${nudge.do}">${nudge.line ?? `À essayer : ${nudge.name}`}</button>` : ''}</header>
      <nav>
        <div class="mers">
          ${arrow(-1, 'Mer précédente')}
          <div aria-live="polite"${known ? ' data-do="mers"' : ''}><b>${name}</b><span>${won ? `Maître vaincu${wind ? `, force ${wind}` : ''}` : guards.length ? `Maîtres vaincus : ${beaten(sea, seas)} sur ${needed(sea)}` : level}</span>
            <i>${SEA_IDS.map((id) => `<u class="${id === sea ? 'ici' : ''}${seas[id].won ? ' gagnee' : ''}"></u>`).join('')}</i></div>
          ${arrow(1, 'Mer suivante')}
          <p>${text}</p>
        </div>
        ${guards.length ? `<button class="gros" data-do="mer-suivante" data-arg="${guards[0]}">D’abord, ${SEAS[guards[0]].to}</button>` : run ? `<button class="gros" data-do="reprendre">Reprendre la nuit ${run.night + (run.dawn ? 1 : 0)}</button>`
    : '<button class="gros" data-do="nouvelle">Allumer le phare</button>'}
        ${noel && data.noel.stars < 3 ? this.rideButton() : taleOpen(seas) && !tale ? `<button class="fin conte" data-do="conte">${ICONS.bougie}<span><b>${TALE.name}</b>Un dernier soir au Cap</span></button>` : familyOpen(seas) && !family.won ? `<button class="fin conte" data-do="famille">${ICONS.famille}<span><b>${FAMILY.name}</b>Ils sont tous venus</span></button>` : ''}
        <div class="deux">
          ${run && !guards.length ? '<button class="fin" data-do="nouvelle">Nouvelle partie</button>' : ''}
          ${tourOpen(seas) ? `<button class="fin" data-do="${tour.run ? 'reprendre-tournee' : 'tournee'}">${tour.run ? 'Reprendre la Tournée' : 'La Tournée'}</button>` : ''}
          ${known ? '<button class="fin" data-do="aujourdhui">Aujourd’hui</button>' : ''}
          ${known ? '<button class="fin" data-do="traversees">À la barre</button><button class="fin" data-do="epreuves">Épreuves</button>' : ''}
          ${known ? '<button class="fin" data-do="atelier">Atelier des mers</button>' : ''}
          ${known && !guards.length ? '<button class="fin" data-do="duo">À plusieurs</button>' : ''}
          ${won || gates.open ? '<button class="fin" data-do="veille">Veille sans fin</button>' : ''}
        </div>
        <footer>
          ${known ? '<button class="lien" data-do="sommaire">Sommaire</button>' : '<button class="lien" data-do="guide">Comment jouer</button><button class="lien" data-do="duo">À plusieurs</button>'}
          ${known && !guards.length ? '<button class="lien" data-do="ile">L’île</button>' : ''}
          ${known ? '<button class="lien" data-do="mers">Carte</button><button class="lien" data-do="carnet">Carnet</button>' : ''}
          <button class="lien" data-do="reglages">Réglages</button>
        </footer>
        ${record || known ? `<p>${record}${record && known ? '<br>' : ''}${known ? `Aujourd’hui : ${doneToday(data, day)} sur ${CHORES.length}${daily.streak > 1 && daily.day >= day ? `, ${daily.streak} jours d’affilée` : ''}` : ''}</p>` : ''}
      </nav>`);
  }

  onTitle() {
    return this.screen.classList.contains('titre');
  }

  // Annonce de début de nuit : météo et nouveaux dangers.
  // Le vœu du port, en bas de l'écran : le texte, le compte, puis le résultat.
  wish(w) {
    const p = $('voeu');
    p.hidden = !w;
    if (!w) return;
    p.className = w.state;
    p.innerHTML = typo(`${ICONS.jeton}<span>${w.text}${w.goal > 1 && w.state === 'cours' ? ` <b>${w.count}/${w.goal}</b>` : ''}</span>`);
  }

  // Ce qu'il faut savoir de la nuit, puis les dangers jamais vus, chacun avec son portrait. Le vœu, lui, reste affiché en bas.
  nightIntro(night, fresh, { note, wind, place, touch }) {
    const w = WEATHER[night.plan.weather];
    const lines = [];
    if (night.night === 1 && night.plan.sea !== 'cap') lines.push(`<b>${SEAS[night.plan.sea].name}.</b> ${SEAS[night.plan.sea].text} ${SEAS[night.plan.sea].first ?? ''}`);
    // Une grande nuit porte son nom en titre
    const great = !!night.plan.special;
    if (night.night > 1) lines.push(great && !place ? w.text : `<b>${w.name}.</b> ${w.text}`);
    if (night.plan.turn) lines.push('<b>Le baromètre bouge.</b> Le temps va tourner cette nuit.');
    if (wind) lines.push(`<b>${wind}`);
    if (note) lines.push(`<b>${note}</b>`);
    const cards = fresh.map((f) => `<div class="danger">${ICONS[f]}<p><b>${FOES[f].name}</b>${FOES[f].text}</p></div>`);
    // Le temps de lire. Qui a fini avant touche la mer.
    const words = [...lines, ...fresh.map((f) => FOES[f].text)].join('').length;
    const ms = Math.min(12000, 2400 + words * 34);
    this.introAt = performance.now();
    this.announce(place ?? (great ? w.name : night.night <= 7 ? `Nuit ${night.night}` : `Veille ${night.night}`), lines.join('<br>'), ms, great || !!place, cards.length ? `<div class="dangers">${cards.join('')}</div><p class="passe">${this.padded() ? 'Appuie sur A' : touch ? 'Touche la mer' : 'Clique'} pour commencer</p>` : '');
    return ms;
  }

  // Un maître de la Grande Veille : son nom, son rang, et comment le battre.
  stageIntro(stage, boss) {
    const { text } = FOES[boss];
    this.introAt = performance.now();
    const ms = 2600 + text.length * 28;
    this.announce(MASTERS[boss], `<b>Maître ${stage + 1} sur ${RUSH.length}.</b> ${text}`, ms, true);
    return ms;
  }

  trialIntro(trial, touch, rival) {
    const best = rival ? `${named(rival.who)} te défie : ${markOf(rival).toLowerCase()}.`
      : trial.by === 'temps' ? `Trois étoiles en ${plural(trial.best[0], 'seconde', 'secondes')}.` : 'Une étoile par lanterne encore allumée.';
    const text = (!touch && trial.mouse) || trial.text;
    this.introAt = performance.now();
    this.announce(trial.name, `${text}<br><b>${best}</b>`, 2600 + (text.length + best.length) * 28);
    return 2600 + (text.length + best.length) * 28;
  }

  introAge() {
    return (performance.now() - (this.introAt ?? 0)) / 1000;
  }

  // Un exploit à la fois, et jamais par-dessus une annonce ; ceux qui restent à montrer passent sur l'écran suivant.
  toast(feat) {
    if (feat) this.toasts.push(feat);
    if (this.toastNode || !this.toasts.length || $('annonce').classList.contains('vu')) return;
    const next = this.toasts.shift();
    const n = el('div', 'exploit', `${next.svg ?? ICONS[next.icon]}<p>${next.label ?? 'Exploit'}<b>${next.name}</b></p>`);
    n.setAttribute('role', 'status');
    $('boss').after(n);
    this.toastNode = n;
    this.toastTimer = setTimeout(() => {
      this.dropToast();
      this.toast();
    }, 3600);
  }

  dropToast() {
    clearTimeout(this.toastTimer);
    this.toastNode?.remove();
    this.toastNode = null;
  }

  feats(list) {
    if (!list.length) return '';
    const kind = (f) => (f.keeper ? 'Nouveau gardien' : f.art ? 'Second pouvoir' : f.paint ? 'Teinte à essayer' : f.page ? 'Page finie' : f.full ? 'Journée pleine' : 'Exploit');
    return `<div class="possede gagnes">${list.map((f) => `<span>${f.svg ?? ICONS[f.icon]}<em>${kind(f)}<b>${f.name}</b></em></span>`).join('')}</div>`;
  }

  // `sort` : tous les exploits, ou seulement ceux qui restent à faire.
  log(data, feats, sort = 'tous', papers = false, gift = '') {
    const t = data.totals;
    const got = feats.filter((f) => data.feats[f.id]).length;
    this.show('panneau', `<section class="carte etroite"><header><h2>Carnet de bord</h2></header>
      <div class="chiffres"><div><b>${fmt(t.runs)}</b><span>${many(t.runs, 'partie')}</span></div><div><b>${fmt(t.saved)}</b><span>${many(t.saved, 'navire sauvé')}</span></div><div><b>${fmt(t.kills)}</b><span>${many(t.kills, 'monstre chassé')}</span></div></div>
      <header><p>${got} ${many(got, 'exploit')} sur ${feats.length}</p></header>
      <div class="pile"><button class="fin" data-do="almanach">${ICONS.almanach}L’almanach du gardien</button><button class="fin" data-do="cabinet">${ICONS.eye}Cabinet de curiosités</button></div>
      <div class="pile rayons"><button class="fin" data-do="lettres">${ICONS.lettre}Lettres</button><button class="fin" data-do="merveilles">${ICONS.rose}Merveilles</button><button class="fin" data-do="grandes">${ICONS.plancton}Grandes nuits</button>${tourOpen(data.seas) ? `<button class="fin" data-do="trouvailles">${ICONS.sextant}Trouvailles</button>` : ''}${papers ? `<button class="fin" data-do="kiosque">${ICONS.gazette}La Gazette</button>` : ''}<button class="fin" data-do="registre">${ICONS.navire}Registre</button>${Object.keys(data.peche.book).length ? `<button class="fin" data-do="album" data-arg="carnet">${ICONS.poisson}Album de pêche</button>` : ''}<button class="fin" data-do="radio">${ICONS.phono}Radio-Port</button><button class="fin" data-do="fenetre">${ICONS.fenetre}La fenêtre</button>${gift ? `<button class="fin" data-do="boule">${gift === 'ouvert' ? `${ICONS.boulette}Boule à neige` : `${ICONS.cadeau}Un paquet`}</button>` : ''}${taleOpen(data.seas) ? `<button class="fin" data-do="conte">${ICONS.bougie}${TALE.name}</button>` : ''}${familyOpen(data.seas) ? `<button class="fin" data-do="famille">${ICONS.famille}${FAMILY.name}</button>` : ''}</div>
      ${got && got < feats.length ? `<nav class="sauts" aria-label="Exploits">${[['tous', 'Tous'], ['faits', `Réussis (${got})`], ['restants', `À faire (${feats.length - got})`]].map(([id, name]) => `<button data-do="exploits" data-arg="${id}" aria-pressed="${id === sort}">${name}</button>`).join('')}</nav>` : ''}
      <ul class="guide" id="exploits">${feats.filter((f) => sort === 'tous' || !!data.feats[f.id] === (sort === 'faits')).map((f) => `<li class="${data.feats[f.id] || sort === 'restants' ? '' : 'verrou'}">${ICONS[f.icon]}<p><b>${ended(f.name)}</b> ${f.text}</p></li>`).join('')}</ul>
      <div class="pile bas"><button class="gros" data-do="retour" data-retour>Retour</button></div></section>`);
  }

  // Les épreuves, mer par mer. `sea` : celle qu'on montre d'abord.
  // La Grande Veille, en tête des épreuves : fermée, à commencer ou à reprendre.
  rushCard({ won, stage, time, run }, open) {
    const best = won ? `Record :\u00a0${minutes(time)}.` : stage ? `Meilleur essai : ${plural(stage, 'maître', 'maîtres')} sur ${RUSH.length}.` : '';
    const go = !open ? '' : `<div class="deux">${run ? `<button class="gros" data-do="reprendre-rush">Reprendre au maître ${run.stage + 1}</button><button class="fin" data-do="rush">Recommencer</button>` : '<button class="gros" data-do="rush">Commencer</button>'}</div>`;
    return `<section class="veillee${open ? '' : ' ferme'}">${ICONS.girouette}<div><h3>La Grande Veille</h3><p>${open ? `Les cinq maîtres à la suite, sans changer de lanternes. ${best}` : 'Les cinq maîtres à la suite. Elle s’ouvre quand ceux des trois premières mers sont vaincus.'}</p></div>${go}</section>`;
  }

  // `waiting` : les défis reçus, pas encore relevés.
  trials({ trials, seas, rush, songs, peche, brume, voute, album, cache, batailles }, sea, waiting) {
    const card = (t) => {
      if (t.duel && !duelOpen(trials, seas, t.sea)) return `<li class="ferme"><b>${t.name}</b><small>${DUEL_STARS} étoiles ici, ou sept nuits tenues, pour le défier</small></li>`;
      return `<li><button data-do="epreuve" data-arg="${t.id}"><b>${t.name}</b>${stars(trials[t.id]?.stars ?? 0)}</button></li>`;
    };
    const part = (id) => `<section id="mer-${id}"><h3>${SEAS[id].name}</h3>${isOpen(id, seas) ? `<ul class="epreuves">${trialsOf(id).map(card).join('')}</ul>` : '<p class="ferme">Ses épreuves s’ouvrent avec la mer.</p>'}</section>`;
    this.show('panneau', `<section class="carte"><header><h2>Épreuves</h2><p>Une minute, une règle. ${plural(starsIn(trials), 'étoile', 'étoiles')} sur ${TOP_STARS}.</p></header>
      <div class="cote">${canCarry() ? this.challengeCard(waiting) : ''}${this.songCard(songs)}${this.fishCard(peche)}${this.fogCard(brume)}${this.skyCard(voute)}${this.safariCard(album)}${this.seekCard(cache)}${this.frayCard(batailles)}${door('relais-seul', ICONS.hourglass, 'Chacun son quart', 'Des jeux de trente secondes, seul contre les gardiens du phare.')}</div>
      ${this.rushCard(rush, rushOpen(seas))}
      ${this.jumps(SEA_IDS.filter((id) => isOpen(id, seas)).map((id) => [`mer-${id}`, SEAS[id].name, ICONS[SEAS[id].boss]]))}
      ${SEA_IDS.map(part).join('')}
      <div class="pile bas"><button class="gros" data-do="titre" data-retour>Retour à l’accueil</button></div></section>`);
    this.watchJumps();
    if (sea !== SEA_IDS[0]) this.jump(`mer-${sea}`);
  }

  trialEnd({ trial, stars: n, value, lost, record, faster, best, next, late, feats, against }) {
    if (against?.duel) return this.duelEnd({ trial, stars: n, late, feats, against });
    const timed = trial.by === 'temps';
    const [three, two] = trial.best ?? [];
    const failed = late ? (timed ? 'Le jour s’est levé avant toi.' : 'Aucun navire n’est rentré.') : 'La dernière lanterne s’est éteinte.';
    const lights = ['Pas une lanterne perdue.', 'Une lanterne perdue.', 'Deux lanternes perdues.'][lost];
    const goal = !timed ? '' : n === 3 ? '' : ` ${n === 2 ? 'Trois' : 'Deux'} étoiles en ${n === 2 ? three : two} secondes.<br>`;
    const old = timed && best ? (record || faster ? `C’est ton record${against?.gain >= 0.1 ? `, ${seconds(against.gain)} de mieux` : ''}.` : `Ton record : ${seconds(best.best)}.`) : '';
    this.show(n ? 'panneau jour' : 'panneau', `<section class="carte etroite epreuve">
      <header><h2>${n ? trial.name : 'Raté'}</h2></header>
      <div class="gagnees n${n}">${stars(n)}</div>
      ${timed && n ? `<div class="chiffres"><div><b>${seconds(value)}</b><span>${lost ? `dont ${lost * PENALTY} s pour ${plural(lost, 'naufrage', 'naufrages')}` : 'sans naufrage'}</span></div></div>` : ''}
      <header><p>${n ? (timed ? `${goal}${old}` : lights) : failed}</p></header>
      ${this.feats(feats)}
      <div class="pile">
        ${n === 3 ? `<button class="gros" data-do="epreuve" data-arg="${next.id}">Suivante : ${next.name}</button><button class="fin" data-do="epreuve" data-arg="${trial.id}">Rejouer</button>`
    : `<button class="gros" data-do="epreuve" data-arg="${trial.id}">Réessayer</button>${n ? `<button class="fin" data-do="epreuve" data-arg="${next.id}">Suivante : ${next.name}</button>` : ''}`}
        ${n && against?.send ? `<button class="fin" data-do="defi-envoyer" data-arg="${trial.id}">Défier quelqu’un</button>` : ''}
        <button class="fin" data-do="carte-nuit">Revoir la nuit</button>
        <button class="fin" data-do="epreuves">Toutes les épreuves</button>
      </div></section>`);
  }

  // Deux joueurs, deux lumières, un seul écran.
  duo({ duo: { run, best, night }, sea }, touch) {
    const how = touch
      ? ['Chacun pose un doigt sur la mer. Le doigt prend la lumière libre la plus proche.', 'Le pouvoir et les lanternes sont à vous deux : prévenez avant de vous en servir.']
      : ['L’un joue à la souris, l’autre avec les flèches du clavier ou une manette. Sur un écran tactile, chacun son doigt.', 'Le pouvoir et les lanternes sont à vous deux. Clic droit ou Espace pour le pouvoir.'];
    this.show('panneau', `<section class="carte etroite"><header><h2>À plusieurs</h2></header>
      ${door('relais', ICONS.hourglass, 'Chacun son quart', touch ? 'De deux à six, un téléphone qu’on se passe et des jeux de trente secondes.' : 'De deux à six, chacun son tour, et des jeux de trente secondes.')}
      <header><h3>À deux, en même temps</h3><p>Deux gardiens, deux lumières, un seul écran. La mer aussi se remplit.</p></header>
      <ul class="guide deuxiemes"><li><i class="lueur"></i><div><b>Lumière dorée, lumière bleue</b><p>${how[0]}</p></div></li>
      <li>${ICONS.lantern}<div><b>Même phare</b><p>${how[1]}</p></div></li></ul>
      <div class="pile">
        ${run ? `<button class="gros" data-do="reprendre" data-arg="duo">Reprendre la nuit ${run.night + (run.dawn ? 1 : 0)}, ${SEAS[run.sea].name}</button>` : ''}
        <button class="${run ? 'fin' : 'gros'}" data-do="duo-jouer">${run ? 'Nouvelle partie' : 'Jouer'}, ${SEAS[sea].name}</button>
        <button class="fin" data-do="quatre-mains">${ICONS.wheel}À quatre mains sur la Bernique</button>
        <button class="fin" data-do="titre">Retour à l’accueil</button>
      </div>
      ${best ? `<header><p>Record à deux : ${fmt(best)} points, nuit ${night}</p></header>` : ''}</section>`);
  }

  // Le vent, une fois le maître vaincu : chaque force garde les règles des précédentes.
  winds({ force, open }) {
    if (!open) return '';
    const arrow = (step, off, label) => `<button class="fleche" data-do="vent" data-arg="${step}" aria-label="${label}" ${off ? 'disabled' : ''}>${chevronSvg}</button>`;
    const next = force === open && force < TOP_WIND ? `<i>Vaincs le maître par ce vent pour ouvrir la force ${force + 1}.</i>` : '';
    return `<div class="mers vent">${arrow(-1, force === 0, 'Moins de vent')}<div aria-live="polite"><b>${windName(force)}</b><span>${force ? `Points + ${force * 15} %` : 'La mer comme tu la connais'}</span></div>${arrow(1, force === open, 'Plus de vent')}
      <p>${WINDS.slice(0, force).map((w) => w.text).join(' ')}${next}</p></div>`;
  }

  // Qui garde le phare ?
  keepers(data, wind) {
    this.show('panneau', `<section class="carte"><header><h2>Qui garde le phare ?</h2></header>
      ${wind ? this.winds(wind) : ''}
      <div class="gardiens">${KEEPER_IDS.map((id) => this.post(id, data)).join('')}</div>
      <div class="pile bas"><button class="fin" data-do="titre" data-retour>Retour à l’accueil</button></div></section>`);
    this.screen.querySelector('.choisi')?.focus({ preventScroll: true });
  }

  // Une lettre repêchée se lit par-dessus l'écran du matin, sans le perdre.
  found(letter) {
    if (!letter) return '';
    return `<button class="fin pli" data-do="lettre" data-arg="${letter.sea}-${letter.i}">${ICONS.lettre}Lire la lettre repêchée</button>`;
  }

  // Ce que les navires de cette nuit ont permis de bâtir.
  raised(built) {
    if (!built) return '';
    return `<button class="fin pli" data-do="ile" data-arg="${built.i}">${ICONS.maison}<span>L’île grandit : ${lower(VILLAGE[built.sea][built.i].name)}</span></button>`;
  }

  // Promenade autour de l'île : `i` vaut -1 pour la vue d'ensemble.
  isle(sea, saved, i, hour) {
    const list = VILLAGE[sea];
    const n = builtFor(saved);
    const left = GOALS[n] - saved;
    const more = n < list.length ? `Encore ${left} ${many(left, 'navire')} à sauver pour la prochaine construction.` : 'Tout est bâti. L’île te remercie.';
    const [name, sub, text] = i < 0
      ? [SEAS[sea].name, `${fmt(saved)} ${many(saved, 'navire sauvé')} ici`, more]
      : i < n ? [list[i].name, `Construction ${i + 1} sur ${list.length}`, list[i].text] : ['Terrain libre', `Construction ${i + 1} sur ${list.length}`, `Il faut ${GOALS[i]} navires sauvés dans cette mer. Tu en es à ${fmt(saved)}.`];
    const html = `
      <div class="mers autour">
        <button class="fleche" data-do="ile-voir" data-arg="${i < 0 ? list.length - 1 : i - 1}" aria-label="Construction précédente">${chevronSvg}</button>
        <div aria-live="polite"><b>${name}</b><span>${sub}</span>
          <i>${list.map((_, k) => `<u class="${k === i ? 'ici' : ''}${k < n ? ' gagnee' : ''}"></u>`).join('')}</i></div>
        <button class="fleche" data-do="ile-voir" data-arg="${i === list.length - 1 ? -1 : i + 1}" aria-label="Construction suivante">${chevronSvg}</button>
        <p>${text}</p>
      </div>
      <div class="deux"><button class="fin" data-do="peindre">${ICONS.pinceau}Peindre</button><button class="fin" data-do="promenade">${ICONS.bottes}À pied</button><button class="fin" data-do="cache">${ICONS.cache}Cache-cache</button><button class="fin" data-do="ile-heure">${LATER[hour]}</button><button class="fin" data-do="photo">Carte postale</button><button class="fin" data-do="ile-retour">Retour</button></div>`;
    this.legend(html);
  }

  // La légende sous l'île, réécrite sans perdre le bouton qu'on tenait au clavier.
  legend(html) {
    if (!this.screen.classList.contains('ile')) return this.show('ile', `<nav>${html}</nav>`);
    const at = [...this.screen.querySelectorAll('button')].indexOf(document.activeElement);
    const { scrollLeft = 0 } = this.screen.querySelector('.teintes') ?? {};
    this.screen.firstElementChild.innerHTML = typo(html);
    const row = this.screen.querySelector('.teintes');
    if (row) row.scrollLeft = scrollLeft;
    row?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (at >= 0) this.screen.querySelectorAll('button')[at]?.focus({ preventScroll: true });
  }

  // L'atelier du peintre : on essaie tout, on garde ce qu'on a gagné.
  painter(data, { tab, coat, light }, sea, hour) {
    if (tab === 'decor') return this.decorator(data.paint.decor, hour);
    const tower = tab === 'robe';
    const now = tower ? coatOf(coat) : lampOf(light);
    const open = earned(now, data);
    const count = progress(now, data);
    const state = now.own ? 'Peinte par toi' : open ? (tower ? 'La robe du phare' : 'La lumière du phare') : `À gagner${count ? ` : ${count[0]} sur ${count[1]}` : ''}`;
    this.legend(`
      <div class="mers atelier">
        <div aria-live="polite"><b>${now.name}</b><span>${state}</span></div>
        ${now.own ? `<div class="soi">${[['peindre', 'Retoucher'], ['envoyer', 'Envoyer'], ['nommer', 'Nommer'], ['jeter', 'Jeter']].map(([id, name]) => `<button data-do="facade-${id}" data-arg="${now.id}">${name}</button>`).join('')}</div>` : `<p>${open ? now.text : now.how}</p>`}
        <div class="teintes">${tower ? '<button class="neuve" data-do="facade-neuf" aria-label="À ma façon : peindre la tour soi-même"></button>' : ''}${(tower ? [...data.robes.map(coatFrom), ...COATS] : LIGHTS).map((p) => `<button class="${earned(p, data) ? '' : 'verrou'}" data-do="teinte" data-arg="${p.id}" aria-pressed="${p.id === now.id}" aria-label="${p.name}${earned(p, data) ? '' : ', à gagner'}" style="--teinte: ${swatch(p, ISLES[sea].bands)}"></button>`).join('')}</div>
      </div>
      ${this.painterTabs(tab, hour)}`);
  }
  // Peindre la tour soi-même : par où commencer.
  facadeStart(full) {
    this.legend(`
      <div class="mers atelier">
        <div aria-live="polite"><b>À ma façon</b><span>Repeins la tour toi-même</span></div>
        <p>${full ? `Tu gardes déjà ${ROBES_MOST} robes. Jettes-en une pour en peindre une autre.` : 'Seize pots, cinq outils et onze pochoirs. Le phare portera ta robe toutes les nuits.'}</p>
      </div>
      <div class="deux"><button class="gros" data-do="facade-peindre" ${full ? 'disabled' : ''}>Peindre</button><button class="fin" data-do="facade-coller" ${full ? 'disabled' : ''}>Coller une robe</button><button class="fin" data-do="peindre" data-retour>Retour</button></div>`);
  }
  painterTabs(tab, hour) {
    const tabs = [['robe', 'pinceau', 'La tour'], ['lumiere', 'lens', 'La lumière'], ['decor', 'fanions', 'Le décor']].filter(([id]) => id !== tab);
    return `<div class="deux">${tabs.map(([id, icon, name]) => `<button class="fin" data-do="peindre" data-arg="${id}">${ICONS[icon]}${name}</button>`).join('')}<button class="fin" data-do="ile-heure">${LATER[hour]}</button><button class="fin" data-do="ile-voir" data-arg="-1">Retour à l’île</button></div>`;
  }
  // Le décor de l'île : celui du calendrier, ou n'importe quelle fête, n'importe quand.
  decorator(choice, day) {
    const list = decors();
    const now = list.find((f) => f.id === choice) ?? list[0];
    this.legend(`
      <div class="mers atelier">
        <div aria-live="polite"><b>${now.name}</b><span>Le décor de l’île</span></div>
        <p>${now.text}</p>
        <div class="teintes">${list.map((f) => `<button data-do="decorer" data-arg="${f.id}" aria-pressed="${f === now}" aria-label="${f.name}" style="--teinte: ${f.swatch}"></button>`).join('')}</div>
      </div>
      ${this.painterTabs('decor', day)}`);
  }

  letter(sea, i) {
    const [date, text] = LETTERS[sea].list[i];
    this.sheet(`<h3>${date}</h3><p>${text}</p><i>${LETTERS[sea].title}, ${i + 1} sur ${LETTERS[sea].list.length}</i>`);
  }

  // Une feuille de papier par-dessus l'écran.
  sheet(html) {
    const d = el('dialog', 'lettre', typo(`${html}<button class="fin" autofocus>Refermer</button>`));
    document.body.append(d);
    d.addEventListener('close', () => d.remove());
    d.addEventListener('click', (e) => {
      if (e.target === d || e.target.tagName === 'BUTTON') d.close();
    });
    d.showModal();
    return d;
  }

  // La feuille ouverte, s'il y en a une.
  paper() {
    return document.querySelector('dialog[open]');
  }

  // La carte postale. `keep` la garde sur l'appareil ; sans lui, un appui long sur l'image suffit souvent.
  // `hellos` et `draw` : les formules à feuilleter, et de quoi la redessiner avec ce qu'on y écrit.
  postcard(src, keep, { alt = 'Carte postale de ton île', w = 1080, h = 1350, hellos, draw } = {}) {
    const turn = (by, label) => `<button class="fleche" data-by="${by}" aria-label="${label}">${chevronSvg}</button>`;
    const pen = hellos ? `<div class="formule">${turn(-1, 'Formule précédente')}<b aria-live="polite">${hellos[0]}</b>${turn(1, 'Formule suivante')}</div><input class="mot" type="text" maxlength="${WORDS_LONG}" autocomplete="off" enterkeyhint="done" placeholder="Ton mot, si tu veux" aria-label="Ton mot, si tu veux">` : '';
    const d = this.sheet(`<img src="${src}" alt="${alt}" width="${w}" height="${h}">${pen}${keep ? '<button class="gros">Enregistrer</button>' : '<i>Appuie longuement sur l’image pour la garder.</i>'}`);
    d.classList.add('carte-postale');
    const save = d.querySelector('.gros');
    let latest = keep;
    this.keeps(save, () => latest());
    if (!hellos) return;
    d.classList.add('a-ecrire');
    const [title, field] = [d.querySelector('.formule b'), d.querySelector('.mot')];
    let [at, turnNo, wait] = [0, 0, 0];
    const redraw = async () => {
      const mine = ++turnNo;
      const next = await draw({ hello: hellos[at], words: cleanWords(field.value) });
      if (mine !== turnNo) return; // une autre version est déjà partie
      d.querySelector('img').src = next.src;
      if (next.keep) latest = next.keep;
      if (save) save.textContent = 'Enregistrer';
    };
    d.querySelector('.formule').addEventListener('click', (e) => {
      e.stopPropagation();
      const b = e.target.closest('button');
      if (!b) return;
      at = (at + Number(b.dataset.by) + hellos.length) % hellos.length;
      title.textContent = hellos[at];
      redraw();
    });
    field.addEventListener('input', () => {
      clearTimeout(wait);
      wait = setTimeout(redraw, 250);
    });
    field.addEventListener('keydown', (e) => e.key === 'Enter' && (e.preventDefault(), field.blur()));
  }
  // Un bouton « Enregistrer », qui ne referme pas la feuille.
  keeps(b, keep) {
    b?.addEventListener('click', (e) => {
      e.stopPropagation();
      Promise.resolve().then(keep).then(() => (b.textContent = 'C’est fait'), () => {});
    });
  }

  // La Gazette : la page entière d'abord ; un appui l'agrandit à l'endroit touché, un autre la repose.
  gazette(canvas, keep, alt) {
    const d = this.sheet(`<div class="page" role="button" tabindex="0" aria-label="${alt}"></div><i></i>${keep ? '<button class="gros">Enregistrer</button>' : ''}`);
    d.classList.add('carte-postale', 'gazette');
    d.setAttribute('aria-label', 'La Gazette du port');
    const page = d.querySelector('.page');
    page.append(canvas);
    page.focus();
    const near = (on) => {
      page.classList.toggle('pres', on);
      d.querySelector('i').textContent = on ? 'Touche le journal pour le voir en entier.' : 'Touche le journal pour le lire de près.';
      return on;
    };
    near(page.clientWidth > 480); // sur un grand écran, ou couché, on le lit tout de suite
    const read = (x, y) => {
      const box = canvas.getBoundingClientRect();
      const [u, v] = [(x - box.left) / box.width, (y - box.top) / box.height];
      if (near(!page.classList.contains('pres'))) page.scrollTo(u * canvas.clientWidth - page.clientWidth / 2, v * canvas.clientHeight - page.clientHeight / 2);
    };
    page.addEventListener('click', (e) => read(e.clientX, e.clientY));
    page.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      const box = canvas.getBoundingClientRect();
      read(box.left + box.width / 2, box.top);
    });
    this.keeps(d.querySelector('.gros'), keep);
  }
  newsstand(list) {
    this.show('panneau', `<section class="carte etroite"><header><h2>La Gazette du port</h2><p>Une édition après chaque partie, et une spéciale quand ta photo fait la une. Le kiosque garde les douze dernières.</p></header>
      <div class="plis">${list.map(({ i, no, title, place, day }) => `<button data-do="gazette" data-arg="${i}">${ICONS.gazette}<span>${title}<small>Nº ${no}, ${day}. ${place}</small></span></button>`).join('')}</div>
      <div class="pile bas"><button class="gros" data-do="carnet" data-retour>Retour</button></div></section>`);
  }

  // Pendant le film : seulement de quoi l'arrêter.
  film(recording) {
    this.show('film', `<button class="fin" data-do="film-stop" data-retour>${recording ? '<i></i>Arrêter' : 'Passer'}</button>`);
  }
  // `state` : 'vu' (on peut le garder), 'pris' (il est prêt), 'rate' ou '' (pas d'enregistrement possible ici).
  filmEnd(state, seconds) {
    const main = {
      vu: '<button class="gros" data-do="film-garder">Garder le film</button>',
      pris: '<button class="gros" data-do="film-sauver">Enregistrer la vidéo</button>',
    }[state] ?? '';
    const words = {
      vu: `Pour le garder, il repasse une fois en entier : ${seconds} secondes.`,
      pris: 'La vidéo est prête.',
      rate: 'La vidéo n’a pas pu se faire ici.',
    }[state] ?? '';
    this.show('panneau film-fini', `<section class="carte etroite"><header><h2>Fin</h2>${words ? `<p>${words}</p>` : ''}</header>
      <div class="pile">${main}<button class="${main ? 'fin' : 'gros'}" data-do="film">Revoir</button><button class="fin" data-do="film-fin" data-retour>Retour</button></div></section>`);
  }
  filmSaved() {
    const b = this.screen.querySelector('[data-do="film-sauver"]');
    if (b) b.textContent = 'C’est fait';
  }

  // La carte de la nuit se dessine sous les yeux, puis reste ; la toucher la redessine.
  // `chart` : voir `nightchart.js` ; `keep` donne le moyen de la garder ; `film` passe le film de la nuit.
  nightChart(chart, seconds, keep, film) {
    const d = this.sheet('<button class="gros">Voir le film</button><button class="fin">Enregistrer</button>');
    d.classList.add('carte-postale', 'carte-nuit');
    d.classList.toggle('couchee', chart.w > chart.h);
    d.setAttribute('aria-label', 'La carte de la nuit');
    d.prepend(chart.canvas);
    chart.canvas.setAttribute('role', 'img');
    chart.canvas.setAttribute('aria-label', `La route des navires. ${chart.log.home} rentrés, ${chart.log.lost} perdus.`);
    let start = 0;
    const show = (now) => {
      if (!d.isConnected) return;
      start ||= now;
      const k = Math.min(1, (now - start) / 1000 / seconds);
      chart.draw(k);
      if (k < 1) requestAnimationFrame(show);
    };
    const again = () => {
      if (start === 0 || chart.now === 1) requestAnimationFrame(show);
      start = 0;
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      chart.draw(1);
      start = 1;
    } else again();
    chart.canvas.addEventListener('click', again);
    const [play, save] = d.querySelectorAll('button');
    play.addEventListener('click', film);
    save.addEventListener('click', async (e) => {
      e.stopPropagation();
      if (await keep()) save.textContent = 'C’est fait';
    });
  }

  letters(data) {
    const got = Object.values(data.letters).reduce((n, v) => n + v, 0);
    const part = (sea) => {
      const { title, list } = LETTERS[sea];
      const n = data.letters[sea] ?? 0;
      return `<header><p>${n ? title : SEAS[sea].name} : ${n} sur ${list.length}</p></header><div class="plis">${list.map(([date], i) => (i < n
        ? `<button data-do="lettre" data-arg="${sea}-${i}">${ICONS.lettre}<span>${date}</span></button>`
        : `<div class="verrou">${ICONS.lettre}<span>Encore en mer</span></div>`)).join('')}</div>`;
    };
    this.show('panneau', `<section class="carte etroite"><header><h2>Lettres</h2><p>${got ? `${got} ${many(got, 'lettre')} sur ${letterCount}` : 'Des bouteilles dérivent la nuit. Garde la lumière dessus pour les repêcher.'}</p></header>
      ${Object.keys(LETTERS).map(part).join('')}
      <div class="pile bas"><button class="gros" data-do="carnet" data-retour>Retour</button></div></section>`);
  }

  // Le gardien et sa phrase du matin.
  voice(id, text) {
    return `<figure class="voix">${portrait(id)}<blockquote>${text}</blockquote></figure>`;
  }

  // Le mot d'un capitaine, le matin où son navire devient un habitué.
  captain(name) {
    return `<figure class="voix"><i class="portrait">${ICONS.navire}</i><blockquote><b>${name}, un habitué du port</b>« ${wordOf(name)} »</blockquote></figure>`;
  }

  // Le registre : les habitués d'abord, avec leur mot, puis les autres navires déjà vus.
  fleet(book) {
    const seen = FLEET.filter((s) => book[s.name]).sort((a, b) => book[b.name].saved - book[a.name].saved);
    const regulars = seen.filter((s) => isRegular(book, s.name)).length;
    const row = ({ name, word }) => {
      const { saved, lost } = book[name];
      const known = isRegular(book, name);
      return `<li class="${known ? 'habitue' : ''}">${ICONS.navire}<p><b>${hullName(name, lost)}.</b> ${plural(saved, 'retour', 'retours')}${lost ? `, ${plural(lost, 'naufrage', 'naufrages')}` : ''}${known ? `<br>« ${word} »` : ''}</p></li>`;
    };
    this.show('panneau', `<section class="carte etroite"><header><h2>Registre du port</h2><p>${seen.length ? `${seen.length} navires inscrits sur ${FLEET.length}, dont ${plural(regulars, 'habitué', 'habitués')}. ` : ''}Au troisième retour, un capitaine laisse un mot. Un navire coulé est reconstruit, avec un numéro de plus.</p></header>
      <ul class="guide registre">${seen.map(row).join('')}</ul>
      <div class="pile bas"><button class="gros" data-do="carnet" data-retour>Retour</button></div></section>`);
  }

  // Un visiteur et son marché : ce qu'on gagne, ce que ça coûte, et deux réponses.
  visit(v, owned) {
    const d = DEALS[v.deal];
    const { name, role } = VISITORS[d.who];
    const gain = d.gain(v);
    const cost = d.cost?.(v);
    const pair = v.get && !owned.includes(v.get) && partnerOf(v.get) && owned.includes(partnerOf(v.get).id);
    const small = [gain[2], pair && `Avec ${partnerOf(v.get).name.toLowerCase()} : une merveille.`].filter(Boolean).join(' ');
    this.show('panneau jour', `<section class="carte etroite visite">
      <header>${portrait(d.who)}<h2>${name}</h2><p>${role}</p></header>
      <blockquote>${d.say}</blockquote>
      <ul>
        <li class="gain">${ICONS[gain[0]]}<p><b>${gain[1]}</b>${small ? `<small>${small}</small>` : ''}</p></li>
        ${cost ? `<li class="prix">${ICONS[cost[0]]}<p>${cost[1]}</p></li>` : ''}
      </ul>
      <div class="pile"><button class="gros" data-do="repondre" data-arg="0">${d.yes}</button>
      ${d.no ? `<button class="${d.both ? 'gros vert' : 'fin'}" data-do="repondre" data-arg="1">${d.no}</button>` : ''}</div></section>`);
  }

  // Les cartes à choisir. `picks` : les améliorations proposées ; `owned` : celles qu'on a déjà.
  cards(picks, owned) {
    return `<div class="choix">${picks.map((u) => {
      const have = owned.filter((o) => o === u.id).length;
      // Réunie avec une amélioration déjà prise, celle-ci ouvrira une merveille.
      const pair = !have && owned.includes(partnerOf(u.id)?.id);
      const tag = u.wonder ? `<em>Merveille</em>` : have ? `<em>Niveau ${have + 1}</em>` : pair ? `<em class="paire">Avec ${ICONS[partnerOf(u.id).icon]} : une merveille</em>` : '';
      return `<button ${u.wonder ? 'class="merveille" ' : ''}data-do="choisir" data-arg="${u.id}">${ICONS[u.icon]}<b>${u.name}</b><span>${u.text}</span>${tag}</button>`;
    }).join('')}</div>`;
  }

  // Entre deux maîtres : le temps passé, les lanternes qui restent, et une carte.
  rushDawn({ run, swap, kit, split, built, picks, feats }) {
    const { stage, time, lives, owned } = run;
    this.show('panneau jour', `<section class="carte">
      <header><h2>${kit ? 'La Grande Veille' : ['Et d’un !', 'Et de deux !', 'Et de trois !', 'Et de quatre !'][stage - 1]}</h2>${kit === RUSH_KIT ? '<p>Une nuit par an, les cinq maîtres se réveillent ensemble. Tu n’as qu’un jeu de lanternes.</p>' : ''}</header>
      ${kit ? '' : `<div class="chiffres"><div><b>${minutes(split)}</b><span>ce duel</span></div><div><b>${minutes(time)}</b><span>en tout</span></div><div><b>${lives}</b><span>${many(lives, 'lanterne')}</span></div></div>${this.raised(built)}`}
      ${this.feats(feats)}
      <header><p>${kit ? `Choisis trois améliorations avant de partir. ${RUSH_KIT + 1 - kit} sur ${RUSH_KIT}.` : `Prochain maître : ${lower(MASTERS[SEAS[RUSH[stage]].boss])}. Choisis une amélioration.`}</p></header>
      ${this.cards(picks, owned)}
      ${this.swap(swap)}
      ${this.ownedList(owned)}
    </section>`);
  }

  rushEnd({ won, first, best, run, book, built, feats }) {
    const { stage, time, lives, splits, keeper, owned } = run;
    const text = won ? `Les cinq maîtres sont repartis au fond.${first ? ' Une girouette d’or tourne maintenant sur tous tes phares.' : ''}` : `${MASTERS[SEAS[RUSH[stage]].boss]} a soufflé ta dernière lanterne. ${stage ? `${plural(stage, 'maître vaincu', 'maîtres vaincus')} sur ${RUSH.length}.` : ''}`;
    const old = best ? 'C’est ton meilleur essai.' : book.won ? `Ton record : ${minutes(book.time)}.` : book.stage ? `Ton meilleur essai : ${plural(book.stage, 'maître', 'maîtres')}.` : '';
    this.show(won ? 'panneau jour' : 'panneau', `<section class="carte etroite">
      <header><h2>${won ? 'Grande Veille tenue' : 'Le phare s’éteint'}</h2><p>${text}</p></header>
      <div class="chiffres"><div><b>${minutes(time)}</b><span>en tout</span></div>${won ? `<div><b>${lives}</b><span>${many(lives, 'lanterne')}</span></div>` : ''}</div>
      ${old ? `<header><p>${old}</p></header>` : ''}
      <ol class="manches">${RUSH.map((sea, i) => `<li class="${i < stage ? 'battu' : ''}"><b>${FOES[SEAS[sea].boss].name}</b><span>${splits[i] ? minutes(splits[i]) : ''}</span></li>`).join('')}</ol>
      ${this.voice(keeper, won ? VOICES[keeper].victoire : VOICES[keeper].fin)}
      ${this.raised(built)}${this.feats(feats)}${this.ownedList(owned)}
      <div class="pile"><button class="gros" data-do="rush">Recommencer la Veille</button><button class="fin" data-do="gazette" data-arg="0">Lire la Gazette du port</button><button class="fin" data-do="titre">Retour à l’accueil</button></div></section>`);
  }

  dawn({ chart, tour, swap, forge, mended, tokens, captain, prize, of = 2, night, sea, saved, total, points, perfect, kit, extra, visitor, keeper, letter, built, picks, owned, feats }) {
    this.show('panneau jour', `<section class="carte">
      ${forge ? `<header><h2>${forge === 'mer' ? 'À fond de cale' : 'L’atelier du port'}</h2></header>` : kit ? `<header><h2>Veille sans fin</h2></header>` : `<header><h2>${perfect ? 'Nuit parfaite' : 'L’aube se lève'}</h2></header>
      <div class="chiffres"><div><b>${saved}/${total}</b><span>navires sauvés</span></div><div><b>${fmt(points)}</b><span>${many(points, 'point gagné')}</span></div>${chart ? `<button data-do="carte-nuit"><b>${ICONS.map}</b><span>revoir la nuit</span></button>` : ''}</div>${visitor ? this.voice(visitor.who, visitor.text) : captain ? this.captain(captain) : this.voice(keeper, say(keeper, { perfect, saved, total }, night))}${mended ? '<header><p>Pas un naufrage : le pot de calfat a rallumé une lanterne.</p></header>' : ''}${this.raised(built)}${this.found(letter)}`}
      ${this.feats(feats)}
      <header><p>${kit ? `Choisis trois améliorations avant de commencer. ${4 - kit} sur 3.` : extra ? `${prize ? 'La Souveraine est au port : choisis' : 'Choisis'} ${['deux', 'trois', 'quatre'][of - 2]} améliorations. ${of === extra ? 'La première' : extra > 1 ? 'La deuxième' : 'La dernière'}.` : tour ? 'Choisis une amélioration pour la suite.' : `Choisis une amélioration pour la nuit ${night + 1}.`}</p></header>
      ${this.cards(picks, owned)}
      ${tokens ? `<button class="fin pli relance" data-do="relancer">${ICONS.jeton}Changer les cartes, ${plural(tokens, 'jeton', 'jetons')}</button>` : ''}
      ${this.swap(swap)}
      ${this.ownedList(owned, sea)}
    </section>`);
  }

  // `sea` : pendant une partie, chaque amélioration montre la moitié qui lui manque.
  ownedList(owned, sea) {
    const ids = [...new Set(owned)];
    if (!ids.length) return '';
    return `<div class="possede">${ids.map((id) => {
      const n = owned.filter((o) => o === id).length;
      const half = sea && partnerOf(id);
      return `<span class="${byId[id].wonder ? 'merveille' : ''}">${ICONS[byId[id].icon]}${byId[id].name}${n > 1 ? ` × ${n}` : ''}${half && !owned.includes(half.id) ? `<i role="img" aria-label="Va avec ${half.name}">+${ICONS[half.icon]}</i>` : ''}</span>`;
    }).join('')}</div>`;
  }

  wonders(data) {
    const got = WONDERS.filter((w) => data.wonders[w.id]).length;
    const row = (w) => {
      const [a, b] = w.needs.map((id) => byId[id]);
      const pair = `<small>${ICONS[a.icon]}${a.name} + ${ICONS[b.icon]}${b.name}</small>`;
      return data.wonders[w.id] ? `<li>${ICONS[w.icon]}<p><b>${w.name}.</b> ${w.text}${pair}</p></li>` : `<li class="verrou">${ICONS.mystere}<p><b>À découvrir</b>${pair}</p></li>`;
    };
    this.show('panneau', `<section class="carte etroite"><header><h2>Merveilles</h2><p>Deux améliorations faites l’une pour l’autre en ouvrent une troisième, à l’aube. ${got} sur ${WONDERS.length}.</p></header>
      <ul class="guide merveilles">${WONDERS.map(row).join('')}</ul>
      <div class="pile bas"><button class="gros" data-do="carnet" data-retour>Retour</button></div></section>`);
  }

  // Le cabinet de curiosités : tout ce que l'on a croisé en mer, rangé par vitrine.
  // `thumbs` : les vignettes déjà prises ; les autres arrivent une à une.
  cabinet(list, thumbs, at) {
    const icon = (p) => (p.room === 'navires' && !ICONS[p.id] ? (SEAS[p.sea].air ? ICONS.colonne : SEAS[p.sea].dry ? ICONS.sillon : SEAS[p.sea].glass ? ICONS.reflet : SEAS[p.sea].gears ? ICONS.rouage : ICONS.navire) : ICONS[p.id] ?? ICONS.lettre);
    const card = (p) => (list.includes(p)
      ? `<li><button data-do="piece" data-arg="${p.id}"><i id="vue-${p.id}">${thumbs.has(p.id) ? '' : icon(p)}</i><b>${p.name}</b></button></li>`
      : `<li class="ferme">${ICONS.mystere}<small>${SEAS[p.sea].name}</small></li>`);
    this.show('panneau plein', `<section class="carte"><header><h2>Cabinet de curiosités</h2><p>Tout ce que tu as croisé en mer, à regarder de près. ${plural(list.length, 'pièce', 'pièces')} sur ${PIECES.length}.</p></header>
      ${this.jumps(Object.entries(ROOMS).map(([id, name]) => [`salle-${id}`, name.split(' ')[0]]))}
      ${Object.entries(ROOMS).map(([id, name]) => `<section id="salle-${id}"><h3>${name}</h3><ul class="epreuves vitrine">${PIECES.filter((p) => p.room === id).map(card).join('')}</ul></section>`).join('')}
      <div class="pile bas"><button class="gros" data-do="carnet" data-retour>Retour</button></div></section>`);
    for (const p of list) if (thumbs.has(p.id)) this.thumb(p.id, thumbs.get(p.id));
    this.watchJumps();
    if (at) $(`vue-${at}`).scrollIntoView({ block: 'center' }); // on revient où l'on était
  }
  thumb(id, canvas) {
    $(`vue-${id}`)?.replaceChildren(canvas);
  }

  // Le viseur : le sujet, la teinte et le déclencheur.
  viewfinder({ name, tint, touch }) {
    const arrow = (step, label) => `<button class="fleche" data-do="cadrer" data-arg="${step}" aria-label="${label}">${chevronSvg}</button>`;
    this.legend(`
      <div class="mers viseur">${arrow(-1, 'Sujet précédent')}<div aria-live="polite"><b>${name}</b><span>${touch ? 'Un doigt tourne, deux doigts cadrent' : 'Glisse pour tourner, molette pour approcher'}</span></div>${arrow(1, 'Sujet suivant')}</div>
      <button class="gros" data-do="declic">Prendre la photo</button>
      <div class="deux"><button class="fin" data-do="teinter">${tint}</button><button class="fin" data-do="viseur-fin">Retour</button></div>`);
  }

  // Une pièce du cabinet, en grand sur sa mer.
  piece({ piece, pose, i, list, book, hour }) {
    const go = (k) => list[(i + k + list.length) % list.length].id;
    const { saved, lost } = voyages(piece, book);
    const trips = saved ? `${plural(saved, 'retour', 'retours')}${lost ? `, ${plural(lost, 'naufrage', 'naufrages')}` : ''}` : SEAS[piece.sea].name;
    this.legend(`
      <div class="mers piece">
        <button class="fleche" data-do="piece" data-arg="${go(-1)}" aria-label="Pièce précédente">${chevronSvg}</button>
        <div aria-live="polite"><b>${piece.name}</b><span>${piece.room === 'navires' ? trips : SEAS[piece.sea].name}</span></div>
        <button class="fleche" data-do="piece" data-arg="${go(1)}" aria-label="Pièce suivante">${chevronSvg}</button>
        <p>${piece.note}</p>
      </div>
      <div class="deux">${piece.poses.length > 1 ? `<button class="fin" data-do="pose">${piece.poses[(piece.poses.indexOf(pose) + 1) % piece.poses.length].name}</button>` : ''}<button class="fin" data-do="piece-heure">${LATER[hour]}</button><button class="fin" data-do="cabinet">Retour au cabinet</button></div>`);
  }

  // Les grandes nuits déjà tenues. Les autres gardent leur surprise.
  greatNights(held) {
    const got = SPECIAL_IDS.filter((id) => held[id]).length;
    const home = (id) => SEAS[Object.keys(NATIVE).find((sea) => NATIVE[sea] === id)]?.to;
    const row = (id) => (held[id]
      ? `<li>${ICONS[id]}<p><b>${WEATHER[id].name}.</b> ${WEATHER[id].text}<small>${plural(held[id], 'nuit tenue', 'nuits tenues')}</small></p></li>`
      : `<li class="verrou">${ICONS.mystere}<p><b>À découvrir</b>${home(id) ? `<small>Seulement dans ${home(id)}</small>` : ''}</p></li>`);
    this.show('panneau', `<section class="carte etroite"><header><h2>Grandes nuits</h2><p>La cinquième nuit de chaque partie, la mer fait quelque chose d’unique. ${got} sur ${SPECIAL_IDS.length}.</p></header>
      <ul class="guide merveilles">${SPECIAL_IDS.map(row).join('')}</ul>
      <div class="pile bas"><button class="gros" data-do="carnet" data-retour>Retour</button></div></section>`);
  }

  // La partie en un coup d'œil : un signe par nuit.
  trace(trail = []) {
    if (!trail.length) return '';
    const words = { p: 'sans perte', o: 'tenue', x: 'naufrage' };
    return `<ol class="trace">${trail.map((k, i) => `<li class="${k}" aria-label="Nuit ${i + 1} : ${words[k]}"></li>`).join('')}</ol>`;
  }

  taleEnd({ data, feats }) {
    const { totals } = data;
    const [date, ...lines] = TALE.letter;
    const signed = lines.pop();
    this.show('panneau jour', `<section class="carte etroite epilogue">
      <article class="lettre"><h3>${date}</h3>${lines.map((p) => `<p>${p}</p>`).join('')}<p class="signe">${signed}</p></article>
      <div class="chiffres"><div><b>${fmt(totals.saved)}</b><span>${many(totals.saved, 'navire ramené')}</span></div><div><b>4</b><span>maîtres endormis</span></div></div>
      ${this.feats(feats)}
      <header><p>« Le Phare », imaginé, dessiné, codé et mis en musique par Claude, du 23 au 24 décembre 2026.<br>Merci d’avoir veillé.</p></header>
      <div class="pile"><button class="gros" data-do="titre">Laisser la lampe allumée</button><button class="fin" data-do="generique">Le générique</button><button class="fin" data-do="conte">Revivre cette nuit</button></div></section>`);
  }

  // La photo sort de l'appareil et reste un instant à l'écran.
  polaroid(src) {
    const p = document.createElement('figure');
    p.className = 'polaroid';
    p.innerHTML = `<img src="${src}" alt="">`;
    document.body.append(p);
    setTimeout(() => p.remove(), 5200);
  }
  // `words` : ceux qui ont bougé, dits un par un. `keep` garde la photo sur l'appareil.
  familyEnd({ src, words, keep, feats }) {
    const [date, ...lines] = FAMILY.letter;
    const signed = lines.pop();
    this.show('panneau jour', `<section class="carte etroite epilogue">
      ${src ? `<button class="cadre" data-do="tirage" aria-label="Voir la photo en grand"><img src="${src}" alt="La photo de famille : huit maîtres autour du phare"><span>${words.length ? `${8 - words.length} sur 8 n’ont pas bougé` : 'Personne n’a bougé'}</span></button>` : ''}
      ${words.length ? `<ul class="bougeurs">${words.map((w) => `<li>${w}</li>`).join('')}</ul>` : ''}
      <article class="lettre"><h3>${date}</h3>${lines.map((p) => `<p>${p}</p>`).join('')}<p class="signe">${signed}</p></article>
      ${this.feats(feats)}
      <header><p>« Le Phare », neuf mers, une lampe.<br>Bonne année.</p></header>
      <div class="pile">${keep ? '<button class="gros" data-do="tirage">Garder la photo</button>' : ''}<button class="${keep ? 'fin' : 'gros'}" data-do="titre">Laisser la lampe allumée</button><button class="fin" data-do="famille">Refaire la photo</button></div></section>`);
  }

  copied(ok, text, by = 'copier') {
    const b = this.screen.querySelector(`[data-do="${by}"]`);
    if (ok && b) b.textContent = 'Copié';
    else if (!ok) this.sheet(`<h3>Ton score</h3><p class="brut">${text}</p>`);
  }

  end({ chart, tale, family, opened, won, sea, keeper, letter, built, others, next, tip, night, score, record, stats, owned, trail, streak, day, duo, dayRecord, dayBest, feats }) {
    const again = duo ? 'duo-jouer' : 'nouvelle';
    const title = won ? 'Le jour se lève' : 'Le phare s’éteint';
    const text = won ? SEAS[sea].victory : `La mer a gagné à la nuit ${night}.`;
    this.show(won ? 'panneau jour' : 'panneau', `<section class="carte etroite">
      <header><h2>${title}</h2><p>${text}${day ? `<br>${dayRecord ? 'Meilleur essai du défi du jour.' : `Défi du jour : ${fmt(dayBest)} points à battre.`}${streak > 1 ? ` ${streak} jours d’affilée.` : ''}` : ''}</p></header>
      ${this.trace(trail)}
      <div class="chiffres"><div><b>${fmt(score)}</b><span>${many(score, 'point')}${record ? ', nouveau record' : ''}</span></div>
      <div><b>${stats.saved}</b><span>${many(stats.saved, 'navire sauvé')}</span></div><div><b>${stats.kills}</b><span>${many(stats.kills, 'monstre chassé')}</span></div></div>
      ${this.voice(keeper, won ? VOICES[keeper][sea] ?? VOICES[keeper].victoire : VOICES[keeper].fin)}
      ${opened ? `<header class="ouvert"><p>${ICONS.vent}Un vent plus fort s’est levé : ${lower(WINDS[opened - 1].name)}, force ${opened}. Il t’attend dans une nouvelle partie.</p></header>` : ''}
      ${this.raised(built)}
      ${this.found(letter)}
      ${this.feats(feats)}
      ${tip ? '<header><p>Trop rapide ? « Mer tranquille », dans les réglages, ralentit tout.</p></header>' : ''}
      ${this.ownedList(owned)}
      <div class="pile">
        ${won ? `${tale ? `<button class="gros" data-do="conte">${TALE.name}</button>` : family ? `<button class="gros" data-do="famille">${FAMILY.name}</button>` : ''}<button class="${tale || family ? 'fin' : 'gros'}" data-do="continuer">Continuer la veille</button>${next ? `<button class="fin" data-do="mer-suivante" data-arg="${next}">Découvrir ${SEAS[next].to}</button>` : `<button class="fin" data-do="${again}">Nouvelle partie</button>`}` : `<button class="gros" data-do="${day ? 'defi' : 'garder'}" data-arg="${keeper}">Rallumer le phare</button>${others && !day ? `<button class="fin" data-do="${again}">Changer de gardien</button>` : ''}`}
        ${chart ? '<button class="fin" data-do="carte-nuit">Revoir la nuit</button>' : ''}
        <button class="fin" data-do="gazette" data-arg="0">Lire la Gazette du port</button>
        ${day || record ? '<button class="fin" data-do="copier">Copier mon score</button>' : ''}
        <button class="fin" data-do="titre">Retour à l’accueil</button>
      </div></section>`);
  }

  untick(key) {
    const box = this.screen.querySelector(`[data-set="${key}"]`);
    if (box) box.checked = false;
  }

  card(i) {
    return this.screen.querySelectorAll('.choix button, .visite .pile button')[i];
  }

  // Passe d'un bouton au plus proche, aux flèches ou à la manette. Renvoie faux s'il n'y en a pas de ce côté.
  move(way) {
    const list = [...(this.paper() ?? this.screen).querySelectorAll('button:not(:disabled), input, canvas[tabindex]')].filter((b) => b.offsetParent);
    const from = list.indexOf(document.activeElement);
    if (from < 0 && this.onTitle() && (way === 'gauche' || way === 'droite')) return false;
    const boxes = list.map((b) => b.getBoundingClientRect());
    const first = this.card(0) ?? this.screen.querySelector('.gros:not([data-retour])');
    const to = from < 0 ? list[Math.max(0, list.indexOf(first))] : list[nextBox(boxes, boxes[from], way)];
    to?.focus({ focusVisible: true });
    return !!to;
  }
  // Le bouton principal de la manette : ce qui est choisi, ou à défaut ce que l'écran propose.
  press() {
    const now = document.activeElement;
    if (now && now !== document.body && now.offsetParent && (this.paper() ?? this.screen).contains(now)) now.click();
    else if (this.card(0) || !this.mainButton()) this.move('bas');
    else this.mainButton().click();
  }

  mainButton() {
    return this.screen.querySelector('.gros');
  }

  // L'écran de pause est-il celui qu'on voit ?
  paused() {
    return !!$('ecran').querySelector('[data-do="continuer-nuit"]');
  }

  pause({ settings, owned, sea, turned, trial, tale, song, helm, fish, fog, rush, tour, relay }) {
    if (relay) [trial, helm, fish] = [];
    const again = relay?.drill ? 'ce jeu' : relay ? 'ce tour' : song ? 'cet air' : fish?.known ? 'la baignade' : fish ? 'la marée' : fog ? 'ce quart' : helm?.ride ? 'la tournée' : helm?.lap ? 'le tour' : helm ? 'la traversée' : tale || trial?.drawn ? 'cette nuit' : trial ? 'l’épreuve' : rush ? 'ce duel' : 'la nuit';
    $('conseil').classList.remove('vu');
    this.show('panneau', `<section class="carte etroite"><header><h2>Pause</h2></header>
      ${turned ? `<header><p>L’écran a tourné. Recommence ${again} pour retrouver une mer à sa taille.</p></header>` : ''}
      <div class="pile">${turned ? `<button class="gros" data-do="refaire-nuit">Recommencer ${again}</button>` : ''}
      <button class="${turned ? 'fin' : 'gros'}" data-do="continuer-nuit">Reprendre</button>
      ${(relay || trial || song || (fish && !fish.known) || fog || (helm && !helm.haul)) && !turned ? `<button class="fin" data-do="refaire-nuit">Recommencer ${again}</button>` : ''}
      <button class="fin" data-do="viseur">Mode photo</button></div>
      ${this.toggles(settings)}
      ${tour ? this.findList({ tour }) : ''}${helm?.haul || helm?.route ? this.haulParts(helm.haul ?? helm.route) : ''}${this.ownedList(owned, sea)}
      <div class="pile"><button class="fin" data-do="guide">Comment jouer</button>
      ${song?.own ? '<button class="fin" data-do="boite-revoir">Revenir à la boîte à musique</button>' : ''}${song ? '<button class="fin" data-do="veillee">Tous les airs</button>' : ''}${fish?.known ? this.tankMoves(fish) : fish || fog ? `<button class="fin" data-do="${fog ? 'puree' : 'lamparo'}">Choisir une autre mer</button>` : ''}${helm?.lap ? '<button class="fin" data-do="plan-revoir">Revenir à la carte</button>' : helm && !helm.ride ? `<button class="fin" data-do="traversees">${helm.haul ? 'Garder le voyage pour plus tard' : 'Toutes les traversées'}</button>` : ''}${trial ? `<button class="fin" data-do="${trial.drawn ? 'plan-revoir' : 'epreuves'}">${trial.drawn ? 'Revenir à la carte' : 'Toutes les épreuves'}</button>` : ''}${relay?.drill ? '<button class="fin" data-do="relais-liste">Tous les jeux</button>' : ''}<button class="fin" data-do="titre">${relay && !relay.drill ? 'Arrêter là pour ce soir' : 'Quitter vers l’accueil'}</button></div></section>`);
    this.bindToggles();
  }

  toggles(settings) {
    const s = { ...settings, plein: !!document.fullscreenElement };
    const row = (key, label) => `<label class="regle" for="r-${key}">${label}<input type="checkbox" id="r-${key}" data-set="${key}" ${s[key] ? 'checked' : ''}></label>`;
    return `<div class="pile">${row('son', 'Sons')}${row('musique', 'Musique')}${row('legendes', '<span>Sons écrits<small>Ce qu’on entend s’affiche en bas, avec une flèche.</small></span>')}${row('secousses', 'Secousses de l’écran')}${(navigator.vibrate && matchMedia('(pointer: coarse)').matches) || this.padded() ? row('vibrations', 'Vibrations') : ''}${row('gauche', 'Bouton du pouvoir à gauche')}${document.fullscreenEnabled ? row('plein', 'Plein écran') : ''}</div>`;
  }
  bindToggles() {
    for (const i of this.screen.querySelectorAll('[data-set]')) i.addEventListener('change', () => this.on.setting(i.dataset.set, i.checked));
  }

  // Joue-t-on à la manette, en ce moment ?
  padded() {
    return document.body.classList.contains('manette');
  }

  onSettings() {
    return !!this.screen.querySelector('#r-tranquille');
  }
  settings(settings, { install, carry }) {
    this.show('panneau', `<section class="carte etroite"><header><h2>Réglages</h2></header>
      <div class="pile"><label class="regle" for="r-tranquille"><span>Mer tranquille<small>Tout ralentit, les points comptent moitié moins.</small></span><input type="checkbox" id="r-tranquille" data-set="tranquille" ${settings.tranquille ? 'checked' : ''}></label>
        <label class="regle" for="r-ouvert"><span>Tout ouvrir<small>Mers, gardiens et modes, tout de suite.</small></span><input type="checkbox" id="r-ouvert" data-set="ouvert" ${settings.ouvert ? 'checked' : ''}></label></div>
      ${this.toggles(settings)}
      <div class="pile hote"><claude-share hidden><button type="button" class="fin">Partager le jeu</button></claude-share><claude-comment hidden><button type="button" class="fin">Laisser un commentaire</button></claude-comment></div>
      ${install ? '<div class="pile"><button class="fin" data-do="installer">Installer sur l’écran d’accueil</button></div>' : ''}
      ${carry ? '<div class="pile"><button class="fin" data-do="transfert">Changer d’appareil</button><button class="fin" data-do="generique" data-arg="reglages">Le générique</button></div>' : ''}
      <div class="pile bas"><button class="gros" data-do="retour" data-retour>Retour</button></div></section>`);
    this.bindToggles();
  }

  // La partie tient dans un code : on le copie ici, on le colle là-bas.
  transfer(cloud) {
    const how = cloud
      ? 'Ta partie te suit toute seule sur tes appareils quand tu ouvres le jeu dans Claude. Ce code sert à l’emporter ailleurs.'
      : 'Ta partie reste dans ce navigateur. Pour la continuer ailleurs, copie son code, envoie-le-toi, puis ouvre cette page sur l’autre appareil et colle-le.';
    this.show('panneau', `<section class="carte etroite"><header><h2>Changer d’appareil</h2><p>${how}</p></header>
      <div class="pile"><button class="fin" data-do="emporter">Copier le code de ma partie</button></div>
      <label class="colis" for="colis">Un code venu d’ailleurs<textarea id="colis" rows="3" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="PHARE…"></textarea></label>
      <p id="colis-dit" role="status"></p>
      <div class="pile bas"><button class="gros" data-do="reglages" data-retour>Retour</button></div></section>`);
    $('colis').addEventListener('input', () => this.on.action('coller'));
  }
  pasted() {
    return $('colis').value;
  }
  carried(ok, code) {
    const b = this.screen.querySelector('[data-do="emporter"]');
    if (!b) return;
    b.textContent = ok ? 'Code copié' : 'Copie le code ci-dessous';
    if (ok) return;
    $('colis').value = code;
    $('colis').select();
  }
  // Ce que contient le code collé, avant de l'accepter.
  parcel(data) {
    if (!$('colis')) return;
    const { totals, feats, seas } = data ?? {};
    $('colis-dit').innerHTML = !this.pasted().trim() ? '' : typo(data
      ? `${plural(totals.saved, 'navire sauvé', 'navires sauvés')}, ${plural(Object.keys(feats).length, 'exploit', 'exploits')}, ${plural(SEA_IDS.filter((id) => seas[id].won).length, 'maître vaincu', 'maîtres vaincus')}. Cette partie remplacera celle d’ici.<button class="gros" data-do="adopter">Reprendre cette partie</button>`
      : 'Ce code n’est pas complet. Copie-le en entier, du premier au dernier signe.');
    if (data) $('colis-dit').scrollIntoView({ block: 'end' });
  }

  guide(touch, sea, keeper, art) {
    const { icon, power, text } = armed(keeper, art);
    const [hold, flash] = this.padded() ? ['Pousse le stick', 'Appuie sur A, ou sur la gâchette droite.']
      : touch ? ['Pose le doigt', 'Touche le bouton rond, ou pose un deuxième doigt.'] : ['Place la souris', 'Clique sur le bouton rond, ou appuie sur Espace.'];
    const list = (rows) => `<ul class="guide">${rows.map(([i, t, d]) => `<li>${ICONS[i]}<p><b>${t}.</b> ${d}</p></li>`).join('')}</ul>`;
    const basics = [
      ['navire', 'Navires', `${hold} devant un navire : il suit la lumière. Sans elle, il garde son cap.`],
      ['lens', 'Port', 'Mène chaque navire entre les feux rouge et vert, au sud de l’île.'],
      [icon, power, `${text} ${flash} Les navires rentrés au port le rechargent.`],
      ['lantern', 'Lanternes', 'Chaque naufrage en éteint une. À zéro, la partie est perdue.'],
      ['ring', 'Naufragés', 'Ramène leur canot au port avant qu’il coule : la lanterne perdue se rallume.'],
    ];
    const port = [
      ['coin', 'Points', 'Chaque retour sans naufrage fait monter la série, qui multiplie les points. Écarter un navire juste avant le choc en rapporte aussi.'],
      ['jeton', 'Vœu du port', 'Un but facultatif, affiché en bas de l’écran. Exaucé, il donne un jeton pour changer les cartes à l’aube.'],
      ['maison', 'Aubes', 'Chaque matin, choisis une amélioration. Un visiteur passe parfois avec un marché.'],
      ['plancton', 'Grandes nuits', 'La cinquième nuit, la mer fait quelque chose d’unique. Il y en a dix, une seule par partie.'],
      ['rose', 'Merveilles', 'Certaines améliorations vont par deux. Avec la bonne paire, une troisième s’ouvre à l’aube.'],
      ['map', 'Atelier des mers', 'Depuis l’accueil, dessine ta propre mer, joue-la, puis envoie-la par un code.'],
      ['vent', 'Vents contraires', 'Une fois un maître vaincu, choisis un vent plus fort avant de partir : la mer se durcit, les points montent.'],
    ];
    this.show('panneau', `<section class="carte etroite"><header><h2>Comment jouer</h2></header>
      ${list(basics)}
      <h3>${SEAS[sea].name}</h3>${list(foesOf(sea).map((k) => [k, FOES[k].name, FOES[k].text]))}
      <h3>Au fil des nuits</h3>${list(port)}
      <div class="pile bas"><button class="gros" data-do="retour" data-retour>Retour</button></div></section>`);
  }
}

Object.assign(UI.prototype, TOUR_SCREENS, WORLD_SCREENS, VEILLEE_SCREENS, RIVAL_SCREENS, ART_SCREENS, HELM_SCREENS, HAUL_SCREENS, RIDE_SCREENS, LAMPARO_SCREENS, FOG_SCREENS, STAR_SCREENS, SAFARI_SCREENS, SEEK_SCREENS, FRAY_SCREENS, FOLK_SCREENS, ALMANAC_SCREENS, TODAY_SCREENS, CONTENTS_SCREENS, RELAY_SCREENS);
