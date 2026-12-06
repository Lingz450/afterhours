import mara from "./mara.mjs";
import ellis from "./ellis.mjs";
import tobi from "./tobi.mjs";
import jules from "./jules.mjs";
import noa from "./noa.mjs";
export const personas = Object.freeze([mara, ellis, tobi, jules, noa]);
export const getPersona = (key) => personas.find((p) => p.key === key) ?? null;
export const publicPersonas = () =>
  personas.map(
    ({ key, name, age, avatar, color, bio, bestAt, flirtLevel }) => ({
      key,
      name,
      age,
      avatar,
      color,
      bio,
      bestAt: [...bestAt],
      flirtLevel,
    }),
  );
