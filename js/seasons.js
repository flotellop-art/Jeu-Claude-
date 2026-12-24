// Les quatre saisons de l'almanach, et leurs pages.
export const SEASONS = { hiver: ['janvier', 'fevrier', 'mars'], printemps: ['avril', 'mai', 'juin'], été: ['juillet', 'aout', 'septembre'], automne: ['octobre', 'novembre', 'decembre'] };
export const seasonOf = (id) => Object.keys(SEASONS).find((s) => SEASONS[s].includes(id));
