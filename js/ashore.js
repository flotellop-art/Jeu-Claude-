// Descendre à terre et en revenir : « Cache-cache » et « Bataille de neige » plantent le même décor, un matin sur l'île.
import { morning } from './daylight.js';
import { saved } from './save.js';

export function land({ world, sound }, sea, light = 0.35) {
  world.clear();
  world.setSea(sea, true);
  world.visit = null;
  world.visiting = world.view = world.viewGoal = 0;
  world.nap = '';
  world.dawnGoal = world.dawn = 1;
  world.noon = 0;
  world.daylight = morning(light);
  sound.scene('aube', sea);
}
export function goHome(app) {
  const { world } = app;
  app.ui.hint('');
  world.clear();
  world.setSea(saved().sea, true);
  world.hour = 0;
  app.mode = 'titre';
  app.sound.scene('titre', saved().sea);
}
