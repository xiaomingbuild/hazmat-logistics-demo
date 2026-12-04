// 3D materials take their colours from the design tokens (CSS variables), so
// the theme stays in tokens.json. Read once per scene.
const VARS = {
  sky: 'map3d-sky',
  skyTop: 'map3d-sky-top',
  cloud: 'map3d-cloud',
  sun: 'map3d-sun',
  outside: 'map3d-outside',
  low: 'map3d-low',
  high: 'map3d-high',
  edge: 'map3d-edge',
  curtain: 'map3d-curtain',
  road: 'map3d-road',
  highway: 'map3d-highway',
  flow: 'map3d-flow',
  asphalt: 'map3d-asphalt',
  roadGrey: 'map3d-road-grey',
  shoulder: 'map3d-shoulder',
  lane: 'map3d-lane',
  treeline: 'map3d-treeline',
  bank: 'map3d-bank',
  block: 'map3d-block',
  wall: 'map3d-wall',
  window: 'map3d-window',
  roof: 'map3d-roof',
  paving: 'map3d-paving',
  street: 'map3d-street',
  factory: 'map3d-factory',
  factoryRoof: 'map3d-factory-roof',
  cityEdge: 'map3d-city-edge',
  river: 'map3d-river',
  park: 'map3d-park',
  hazmat: 'map3d-hazmat',
  building: 'map3d-building',
  cab: 'map3d-cab',
  wheel: 'map3d-wheel',
  steel: 'map3d-steel',
  tank: 'map3d-tank',
  ballast: 'map3d-ballast',
  rail: 'map3d-rail',
  sleeper: 'map3d-sleeper',
  lamp: 'map3d-lamp',
  forbidden: 'map-forbidden',
  hotspot: 'map-hotspot',
  green: 'code-green',
  yellow: 'code-yellow',
  red: 'code-red',
};

// Layer tints of the relief, low to high (分层设色), kept off the code colours.
const RELIEF_STOPS = 7;

export function readPalette(el = document.documentElement) {
  const css = getComputedStyle(el);
  const read = v => css.getPropertyValue(`--hz-${v}`).trim();
  const palette = Object.fromEntries(Object.entries(VARS).map(([k, v]) => [k, read(v)]));
  palette.relief = Array.from({length: RELIEF_STOPS}, (_, i) => read(`map3d-relief-${i}`));
  palette.fields = [0, 1, 2].map(i => read(`map3d-field-${i}`));
  return palette;
}

export const codeColor = (palette, code) =>
  ({绿: palette.green, 黄: palette.yellow, 红: palette.red})[code] || palette.green;
