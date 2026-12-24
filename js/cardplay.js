// D'une photo à la carte postale qu'on écrit : la formule du jour, le mot du joueur, et de quoi la garder.
import { drawCard, keeperOf } from './postcard.js';
import { greetings } from './greetings.js';
import { saved } from './save.js';

// `photo` : un canvas aux dimensions de PHOTO. `words` : ce qui est écrit en bas tant que le joueur n'y met pas son mot.
export async function writeCard(app, photo, { words = '' } = {}) {
  const { ui, world: { seaId } } = app;
  const { page } = ui;
  const hellos = greetings(seaId, app.feast());
  const draw = async (text) => {
    const card = await drawCard(photo, { saved: saved().seas[seaId].saved, keeper: saved().keeper, day: app.today(), feast: app.feast(), ...text, words: text.words || words });
    return { src: card.toDataURL('image/jpeg', 0.92), keep: await keeperOf(card).catch(() => null) };
  };
  const { src, keep } = await draw({ hello: hellos[0] });
  if (ui.page === page) ui.postcard(src, keep, { hellos, draw });
}
