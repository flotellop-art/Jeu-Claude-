// Tout ce qui s'affiche par-dessus la mer : compteurs, conseils, écrans et repères.
import { ICONS, lanternSvg, pauseSvg, flashSvg, arrowSvg } from './icons.js';
import { WEATHER } from './nights.js';
import { byId } from './upgrades.js';
import { MAX_LIVES } from './sim.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, html) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html !== undefined) n.innerHTML = html;
  return n;
};
const fmt = (n) => Math.round(n).toLocaleString('fr-FR');
const many = (n, words) => (n < 2 ? words : words.replace(/(?= |$)/g, 's'));
// Espaces insécables avant la ponctuation double et les pourcentages.
const typo = (s) => s.replace(/ ([:;!?%»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;

export const FOES = {
  ombre: { name: 'Ombres', text: 'Elles pourchassent les navires et les font couler. Garde la lumière dessus.' },
  feu: { name: 'Feux follets', text: 'Leur lueur attire les navires sur les récifs. Éclaire-les pour les éteindre.' },
  kraken: { name: 'Kraken', text: 'Il surgit là où l’eau bouillonne et retient un navire. Éclaire-le pour qu’il lâche prise.' },
  phalene: { name: 'Phalènes', text: 'Elles volent vers la lumière et l’étouffent. Bouge vite, ou brûle-les.' },
  fantome: { name: 'Vaisseaux fantômes', text: 'Ils vont seuls au port, avec un fanal vert. Dissipe-les avant leur arrivée.' },
  leviathan: { name: 'Léviathan', text: 'Il fonce sur ta lumière. Attire-le contre les récifs, puis brûle-le quand il est sonné.' },
};

export class UI {
  constructor(on) {
    this.on = on;
    this.marks = new Map();
    this.last = {};
    this.toasts = [];
    this.floats = [];
    $('btn-pause').innerHTML = pauseSvg;
    $('btn-pause').addEventListener('click', () => on.pause());
    $('btn-eclat').innerHTML = `${flashSvg}<em hidden></em>`;
    $('btn-eclat').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      on.flash();
    });
    $('btn-eclat').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') on.flash();
    });
    $('lanternes').innerHTML = lanternSvg.repeat(MAX_LIVES);
    this.screen = $('ecran');
    this.screen.addEventListener('click', (e) => {
      const b = e.target.closest('[data-do]');
      if (b) on.action(b.dataset.do, b.dataset.arg);
    });
  }

  // Écrit seulement ce qui a changé.
  set(id, value) {
    if (this.last[id] === value) return;
    this.last[id] = value;
    $(id).textContent = value;
  }

  hud(show) {
    $('hud').hidden = !show;
    $('btn-eclat').hidden = !show;
    if (!show) {
      for (const f of $('reperes').querySelectorAll('.points')) f.remove();
      $('boss').hidden = true;
      this.clearMarks();
    }
  }

  updateHud(n, score) {
    this.set('nuit-nom', n.night <= 7 ? `Nuit ${n.night}` : `Veille ${n.night}`);
    const left = n.remaining;
    this.set('nuit-reste', n.plan.boss ? 'Vaincs la bête' : left > 1 ? `encore ${left} navires` : left ? 'dernier navire' : '');
    this.set('score-val', fmt(score + n.score));
    this.set('serie', n.combo > 1 ? `série × ${n.combo}` : '');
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
    const fill = ready ? 1 : Math.round((n.flash % 1) * 20) / 20;
    if (this.last.flash !== n.flash) {
      this.last.flash = n.flash;
      const b = $('btn-eclat');
      b.classList.toggle('pret', ready);
      b.style.setProperty('--plein', fill);
      const em = b.querySelector('em');
      em.hidden = n.flash < 2;
      em.textContent = Math.floor(n.flash);
    }
    const boss = n.boss && n.boss.state !== 'dead';
    if ($('boss').hidden === !!boss) $('boss').hidden = !boss;
    if (boss) $('boss').querySelector('b').style.width = `${(100 * n.boss.hp) / n.boss.maxHp}%`;
  }

  hint(text, ms = 4200) {
    const p = $('conseil');
    clearTimeout(this.hintTimer);
    if (!text) return p.classList.remove('vu');
    p.textContent = typo(text);
    p.classList.add('vu');
    if (ms) this.hintTimer = setTimeout(() => p.classList.remove('vu'), ms);
  }

  announce(title, html, ms = 2600) {
    const a = $('annonce');
    clearTimeout(this.announceTimer);
    a.innerHTML = typo(`<h2>${title}</h2>${html ? `<p>${html}</p>` : ''}`);
    a.classList.add('vu');
    this.announceTimer = setTimeout(() => a.classList.remove('vu'), ms);
  }
  quiet() {
    this.toasts = [];
    this.dropToast();
    $('annonce').classList.remove('vu');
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
        this.mark(`a${s.id}`, 'arrive', arrowSvg, x, y);
      } else if (s.danger < 2.6 && !s.lit) {
        const q = world.project(s.x, s.y, 7);
        this.mark(`d${s.id}`, 'alerte', '<i>!</i>', q.x, q.y - 18);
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

  float(text, x, y, cls = '') {
    // Deux gains au même endroit s'empilent au lieu de se recouvrir.
    const now = performance.now();
    this.floats = this.floats.filter((f) => f.until > now);
    while (this.floats.some((f) => Math.abs(f.x - x) < 70 && Math.abs(f.y - y) < 26)) y += 28;
    this.floats.push({ x, y, until: now + 900 });
    const n = el('div', `points ${cls}`);
    n.append(el('span'));
    n.firstChild.textContent = text;
    n.style.transform = `translate(${x}px,${y}px)`;
    $('reperes').append(n);
    setTimeout(() => n.remove(), 1400);
  }

  // --- Écrans -----------------------------------------------------------------

  show(cls, html) {
    this.screen.className = `${cls} vu`;
    this.screen.innerHTML = typo(html);
    this.screen.scrollTop = 0;
  }
  hide() {
    this.screen.className = '';
    this.screen.innerHTML = '';
  }

  title({ run, best, bestNight, won, daily, totals }, day) {
    const known = totals.runs > 0;
    const record = best ? `Record : ${fmt(best)} points, nuit ${bestNight}` : '';
    this.show('titre', `
      <header><h1>Le Phare</h1><p>Guide les navires jusqu’au port, sept nuits de suite.</p></header>
      <nav>
        ${run ? `<button class="gros" data-do="reprendre">Reprendre la nuit ${run.night + (run.dawn ? 1 : 0)}</button>`
    : '<button class="gros" data-do="nouvelle">Allumer le phare</button>'}
        <div class="deux">
          ${run ? '<button class="fin" data-do="nouvelle">Nouvelle partie</button>' : ''}
          ${known ? '<button class="fin" data-do="defi">Défi du jour</button>' : ''}
          ${won ? '<button class="fin" data-do="veille">Veille sans fin</button>' : ''}
        </div>
        <footer>
          <button class="lien" data-do="guide">Comment jouer</button>
          ${known ? '<button class="lien" data-do="carnet">Carnet de bord</button>' : ''}
          <button class="lien" data-do="reglages">Réglages</button>
        </footer>
        ${record ? `<p>${record}${daily.day === day && daily.best ? `<br>Défi du jour : ${fmt(daily.best)} points` : ''}</p>` : ''}
      </nav>`);
  }

  // Annonce de début de nuit : météo et nouveaux dangers.
  nightIntro(night, fresh) {
    const w = WEATHER[night.plan.weather];
    const lines = [];
    if (night.night > 1) lines.push(`<b>${w.name}.</b> ${w.text}`);
    for (const f of fresh) lines.push(`<b>${FOES[f].name}.</b> ${FOES[f].text}`);
    this.introAt = performance.now();
    const ms = 2400 + lines.join('').length * 26;
    this.announce(night.night <= 7 ? `Nuit ${night.night}` : `Veille ${night.night}`, lines.join('<br>'), ms);
    return ms;
  }

  introAge() {
    return (performance.now() - (this.introAt ?? 0)) / 1000;
  }

  // Un exploit à la fois ; ceux qui restent à montrer passent sur l'écran suivant.
  toast(feat) {
    if (feat) this.toasts.push(feat);
    if (this.toastNode || !this.toasts.length) return;
    const next = this.toasts.shift();
    const n = el('div', 'exploit', `${ICONS[next.icon]}<p>Exploit<b>${next.name}</b></p>`);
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
    return `<div class="possede gagnes"><p>${list.length > 1 ? 'Exploits débloqués' : 'Exploit débloqué'}</p>${list.map((f) => `<span>${ICONS[f.icon]}${f.name}</span>`).join('')}</div>`;
  }

  log(data, feats) {
    const t = data.totals;
    const got = feats.filter((f) => data.feats[f.id]).length;
    this.show('panneau', `<section class="carte etroite"><header><h2>Carnet de bord</h2></header>
      <div class="chiffres"><div><b>${fmt(t.runs)}</b><span>${many(t.runs, 'partie')}</span></div><div><b>${fmt(t.saved)}</b><span>${many(t.saved, 'navire sauvé')}</span></div><div><b>${fmt(t.kills)}</b><span>${many(t.kills, 'monstre chassé')}</span></div></div>
      <header><p>${got} ${many(got, 'exploit')} sur ${feats.length}</p></header>
      <ul class="guide">${feats.map((f) => `<li class="${data.feats[f.id] ? '' : 'verrou'}">${ICONS[f.icon]}<p><b>${f.name}.</b> ${f.text}</p></li>`).join('')}</ul>
      <div class="pile"><button class="gros" data-do="retour">Retour</button></div></section>`);
  }

  dawn({ night, saved, total, points, perfect, kit, picks, owned, count, feats }) {
    const cards = picks.map((u) => {
      const have = count(u.id);
      const tag = have ? `<em>Niveau ${have + 1}</em>` : '';
      return `<button data-do="choisir" data-arg="${u.id}">${ICONS[u.icon]}<b>${u.name}</b><span>${u.text}</span>${tag}</button>`;
    }).join('');
    this.show('panneau jour', `<section class="carte">
      ${kit ? `<header><h2>Veille sans fin</h2></header>` : `<header><h2>${perfect ? 'Nuit parfaite' : 'L’aube se lève'}</h2></header>
      <div class="chiffres"><div><b>${saved}/${total}</b><span>navires sauvés</span></div><div><b>${fmt(points)}</b><span>${many(points, 'point')} cette nuit</span></div></div>`}
      ${this.feats(feats)}
      <header><p>${kit ? `Choisis trois améliorations avant de commencer. ${4 - kit} sur 3.` : `Choisis une amélioration pour la nuit ${night + 1}.`}</p></header>
      <div class="choix">${cards}</div>
      ${this.ownedList(owned)}
    </section>`);
  }

  ownedList(owned) {
    const ids = [...new Set(owned)];
    if (!ids.length) return '';
    return `<div class="possede">${ids.map((id) => {
      const n = owned.filter((o) => o === id).length;
      return `<span>${ICONS[byId[id].icon]}${byId[id].name}${n > 1 ? ` × ${n}` : ''}</span>`;
    }).join('')}</div>`;
  }

  end({ won, tip, night, score, record, stats, owned, day, dayRecord, dayBest, feats }) {
    const title = won ? 'Le jour se lève' : 'Le phare s’éteint';
    const text = won ? 'Le Léviathan est vaincu et la côte est sûre.' : `La mer a gagné à la nuit ${night}.`;
    this.show(won ? 'panneau jour' : 'panneau', `<section class="carte etroite">
      <header><h2>${title}</h2><p>${text}${day ? `<br>${dayRecord ? 'Meilleur essai du défi du jour.' : `Défi du jour : ${fmt(dayBest)} points à battre.`}` : ''}</p></header>
      <div class="chiffres"><div><b>${fmt(score)}</b><span>${many(score, 'point')}${record ? ', nouveau record' : ''}</span></div>
      <div><b>${stats.saved}</b><span>${many(stats.saved, 'navire sauvé')}</span></div><div><b>${stats.kills}</b><span>${many(stats.kills, 'monstre chassé')}</span></div></div>
      ${this.feats(feats)}
      ${tip ? '<header><p>Trop rapide ? « Mer tranquille », dans les réglages, ralentit tout.</p></header>' : ''}
      ${this.ownedList(owned)}
      <div class="pile">
        ${won ? '<button class="gros" data-do="continuer">Continuer la veille</button><button class="fin" data-do="nouvelle">Nouvelle partie</button>' : `<button class="gros" data-do="${day ? 'defi' : 'nouvelle'}">Rallumer le phare</button>`}
        <button class="fin" data-do="titre">Retour à l’accueil</button>
      </div></section>`);
  }

  untick(key) {
    const box = this.screen.querySelector(`[data-set="${key}"]`);
    if (box) box.checked = false;
  }

  card(i) {
    return this.screen.querySelectorAll('.choix button')[i];
  }

  mainButton() {
    return this.screen.querySelector('.gros');
  }

  // L'écran de pause est-il celui qu'on voit ?
  paused() {
    return !!$('ecran').querySelector('[data-do="continuer-nuit"]');
  }

  pause({ settings, owned, turned }) {
    $('conseil').classList.remove('vu');
    this.show('panneau', `<section class="carte etroite"><header><h2>Pause</h2></header>
      ${turned ? '<header><p>L’écran a tourné. Recommence cette nuit pour retrouver une mer à sa taille.</p></header>' : ''}
      <div class="pile">${turned ? '<button class="gros" data-do="refaire-nuit">Recommencer la nuit</button>' : ''}
      <button class="${turned ? 'fin' : 'gros'}" data-do="continuer-nuit">Reprendre</button></div>
      ${this.toggles(settings)}
      ${this.ownedList(owned)}
      <div class="pile"><button class="fin" data-do="guide">Comment jouer</button>
      <button class="fin" data-do="titre">Quitter vers l’accueil</button></div></section>`);
    this.bindToggles();
  }

  toggles(settings) {
    const s = { ...settings, plein: !!document.fullscreenElement };
    const row = (key, label) => `<label class="regle" for="r-${key}">${label}<input type="checkbox" id="r-${key}" data-set="${key}" ${s[key] ? 'checked' : ''}></label>`;
    return `<div class="pile">${row('son', 'Sons')}${row('musique', 'Musique')}${row('secousses', 'Secousses de l’écran')}${document.fullscreenEnabled ? row('plein', 'Plein écran') : ''}</div>`;
  }
  bindToggles() {
    for (const i of this.screen.querySelectorAll('[data-set]')) i.addEventListener('change', () => this.on.setting(i.dataset.set, i.checked));
  }

  settings(settings) {
    this.show('panneau', `<section class="carte etroite"><header><h2>Réglages</h2></header>
      <div class="pile"><label class="regle" for="r-tranquille"><span>Mer tranquille<small>Tout ralentit, les points comptent moitié moins.</small></span><input type="checkbox" id="r-tranquille" data-set="tranquille" ${settings.tranquille ? 'checked' : ''}></label></div>
      ${this.toggles(settings)}
      <div class="pile"><button class="gros" data-do="retour">Retour</button></div></section>`);
    this.bindToggles();
  }

  guide(touch) {
    const flash = touch ? 'Touche le bouton éclair, ou pose un deuxième doigt.' : 'Clique sur l’éclair, ou appuie sur Espace.';
    const rows = [
      ['navire', 'Navires', `${touch ? 'Pose le doigt' : 'Place la souris'} devant un navire : il suit la lumière. Sans elle, il garde son cap.`],
      ['lens', 'Port', 'Mène chaque navire entre les feux rouge et vert, au sud de l’île.'],
      ['flash', 'Éclat', `Il montre tout et fige les monstres. ${flash} Cinq navires au port le rechargent.`],
      ['lantern', 'Lanternes', 'Chaque naufrage en éteint une. À zéro, la partie est perdue.'],
      ['ring', 'Naufragés', 'Ramène leur canot au port avant qu’il coule : la lanterne perdue se rallume.'],
      ...Object.entries(FOES).map(([k, f]) => [k, f.name, f.text]),
    ];
    this.show('panneau', `<section class="carte etroite"><header><h2>Comment jouer</h2></header>
      <ul class="guide">${rows.map(([i, t, d]) => `<li>${ICONS[i]}<p><b>${t}.</b> ${d}</p></li>`).join('')}</ul>
      <div class="pile"><button class="gros" data-do="retour">Retour</button></div></section>`);
  }
}
