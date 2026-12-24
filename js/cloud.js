// Ouverte dans Claude, la partie suit le joueur d'un appareil à l'autre, dans un document que lui seul peut lire.
// Ailleurs, ou sans réseau, rien ne se passe : elle reste dans le navigateur, comme toujours.
import { merge } from './merge.js';
import { complete, game, saved } from './save.js';
import { clean } from './transfer.js';

const KEY = 'le-phare.nuage';
const MOST = 200000; // signes : un document ne peut pas être beaucoup plus gros
const parse = (text) => complete(clean(JSON.parse(text)));

export class Cloud {
  // `free` dit si l'on peut changer la partie sans rien interrompre, `take` met en place celle qu'on a réunie.
  constructor({ free, take, wait = 4000, rest = 60000, store = globalThis.localStorage }) {
    Object.assign(this, { free, take, wait, rest, store, doc: null, base: '', pause: rest, busy: false, timer: 0 });
  }

  // Tout peut manquer, ou arriver une minute plus tard : le jeu n'attend jamais.
  async open(claude = globalThis.claude) {
    try {
      const [user, db] = await Promise.all([claude?.use?.('user'), claude?.use?.('db')]);
      const id = await user?.id();
      if (!id || !db) return;
      this.doc = db.doc(`data/users/${id}/partie`);
      this.base = this.recall();
      await this.sync();
    } catch {
      this.doc = null;
    }
  }
  get on() {
    return !!this.doc;
  }

  // Ce que les deux côtés avaient en commun la dernière fois.
  recall() {
    try {
      return this.store.getItem(KEY) ?? '';
    } catch {
      return '';
    }
  }
  agree(text) {
    this.base = text;
    try {
      this.store.setItem(KEY, text);
    } catch {
      // Sans mémoire ici, on réunit simplement les deux parties la prochaine fois.
    }
  }

  // La partie a changé : on l'envoie dès qu'elle se repose un peu.
  touch(wait = this.wait) {
    if (!this.doc) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.sync(), wait);
  }

  // On lit toujours avant d'écrire. Une partie venue d'ailleurs attend l'accueil pour entrer en jeu.
  async sync() {
    if (!this.doc || this.busy) return;
    clearTimeout(this.timer);
    this.busy = true;
    try {
      const snap = await this.doc.get();
      if (!snap.exists && snap.metadata?.fromCache) throw new Error('hors ligne');
      const { save: theirs = '', settings = '' } = (snap.exists && snap.data()) || {};
      if (theirs && theirs !== this.base) {
        if (!this.free()) return;
        const both = merge(saved(), parse(theirs), this.base ? parse(this.base) : null);
        if (game(both) !== game(saved())) this.take(both, settings && clean(JSON.parse(settings)));
        this.agree(theirs);
      }
      this.pause = this.rest;
      const mine = game(saved());
      if (mine === this.base || mine.length > MOST || (!theirs && !saved().totals.runs)) return; // on n'envoie rien avant la première nuit
      await this.doc.set({ save: mine, settings: JSON.stringify(saved().settings) });
      this.agree(mine);
      if (game(saved()) !== mine) this.touch(); // on a joué pendant l'envoi
    } catch {
      this.touch(this.pause); // de moins en moins souvent, si rien ne répond
      this.pause = Math.min(this.pause * 2, 30 * this.rest);
    } finally {
      this.busy = false;
    }
  }
}
