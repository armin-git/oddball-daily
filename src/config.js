export const APP_KEY = "pk_8hdDoQsnCnebWH3s";

export const MODELS = {
  "openai/gpt-6-luna": {
    label: "gpt-6-luna",
    inputPerMillion: 0.075,
    outputPerMillion: 0.375,
  },
  "tencent/hy4-flash": {
    label: "hy4-flash",
    inputPerMillion: 0.07,
    outputPerMillion: 0.281,
  },
  "deepseek/deepseek-v4.1-flash-1017": {
    label: "deepseek-v4.1-flash",
    inputPerMillion: 0.225,
    outputPerMillion: 0.9,
  },
};

export const DEFAULT_MODEL = "openai/gpt-6-luna";

export const QUESTION_BANK = [
  "Name a landlocked country.",
  "Name a fruit that is usually green inside.",
  "Name a chemical element whose symbol doesn't match its English name.",
  "Name a mammal that cannot jump.",
  "Name a world capital city that starts with the letter B.",
  "Name a musical instrument played without electricity or strings.",
  "Name a sport played with a net that does not use a ball.",
  "Name a vegetable that grows completely underground.",
  "Name an animal that lays eggs but is not a bird.",
  "Name a country that spans more than one continent.",
  "Name a yellow flower.",
  "Name a board game invented before 1950.",
  "Name a spice made from tree bark or dried flower buds.",
  "Name a sea or ocean bordered by at least 4 countries.",
  "Name a dog breed originally bred for cold weather.",
  "Name a planet's moon in our solar system.",
  "Name a cheese that originated outside France and Italy.",
  "Name a language written right-to-left.",
  "Name a flightless bird.",
  "Name a unit of measurement named after a scientist.",
  "Name a city famous for having more canals or bridges than usual.",
  "Name a nut or seed commonly pressed into cooking oil.",
  "Name a famous painting completed before 1900.",
  "Name a tree that stays green all winter.",
  "Name a mineral or gemstone that is naturally blue.",
  "Name a country whose flag has NO red, white, or blue.",
  "Name a percussion instrument made of metal.",
  "Name a nocturnal animal.",
  "Name a berry that isn't red or purple.",
  "Name a mountain range outside Europe and North America.",
];

export function getUtcDateKey(date = new Date()) {
  return date.toISOString().slice(0, 10); // Strictly UTC so every player shares the exact same day!
}

export function getDailyPrompts(dateKey = getUtcDateKey(), count = 3) {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const indices = new Set();
  let step = 0;
  while (indices.size < Math.min(count, QUESTION_BANK.length)) {
    const pick = ((hash >>> 0) + step * 7919) % QUESTION_BANK.length;
    indices.add(pick);
    step++;
  }
  return Array.from(indices).map((i) => QUESTION_BANK[i]);
}
