export const LINEAR_ROUTE = [
  'irkutsk',
  'taiga',
  'baikal_coast',
  'olkhon',
  'baikal_ice',
  'retrowave',
  'vaporwave',
];

export const ROUTE_PYRAMID = [
  ['irkutsk'],
  ['taiga', 'baikal_coast'],
  ['olkhon', 'baikal_ice'],
  ['retrowave', 'vaporwave'],
];

export const ROUTE_GRAPH = {
  irkutsk: { left: 'taiga', right: 'taiga' },
  taiga: { left: 'baikal_coast', right: 'baikal_coast' },
  baikal_coast: { left: 'olkhon', right: 'olkhon' },
  olkhon: { left: 'baikal_ice', right: 'baikal_ice' },
  baikal_ice: { left: 'retrowave', right: 'retrowave' },
  retrowave: { left: 'vaporwave', right: 'vaporwave' },
  vaporwave: { left: 'irkutsk', right: 'irkutsk' },
  serpentine: { left: 'baikal_coast', right: 'baikal_coast' },
};

export function getNextBiome(biomeId, stage = 1, mode = 'ARCADE') {
  const idx = LINEAR_ROUTE.indexOf(biomeId);
  if (idx === -1) return LINEAR_ROUTE[0];
  if (mode === 'ARCADE' && (stage >= LINEAR_ROUTE.length || idx >= LINEAR_ROUTE.length - 1)) {
    return null;
  }
  return LINEAR_ROUTE[(idx + 1) % LINEAR_ROUTE.length];
}

// Legacy export kept safe (no forks used in linear mode)
export function getForkChoices() {
  return null;
}
