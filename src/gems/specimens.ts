export type CrystalForm = 'quartz-points' | 'flat-hexagonal-prism' | 'rhombic-dodecahedron' | 'wedge-prism'
  | 'grooved-trigonal-prism' | 'slanted-prism' | 'hexagonal-barrel' | 'octahedron'
  | 'flattened-prism' | 'cyclic-twin' | 'botryoidal' | 'cube-cluster'
  | 'hexagonal-column' | 'garnet-trapezohedron' | 'rhombohedron' | 'needle-spray';

export interface SpecimenFacts {
  name: string;
  color: number;
  form: CrystalForm;
  description: string;
  colors: string;
  shape: string;
  material: string;
  formula: string;
  locations: readonly string[];
  property: string;
  sources: readonly { label: string; url: string }[];
}

const handbook = (mineral: string) => ({
  label: 'Handbook of Mineralogy',
  url: `https://www.handbookofmineralogy.org/pdfs/${mineral}.pdf`,
});
const gia = (topic: string, article: string) => ({ label: 'GIA ' + topic, url: `https://www.gia.edu/${article}` });

export const specimens = {
  amethyst: {
    form: 'quartz-points',
    name: 'Amethyst', color: 0x9254bf,
    description: 'Amethyst is purple quartz. Its points can grow inside a hollow rock.',
    colors: 'Light lavender to deep purple',
    shape: 'Six-sided prisms with pointed tips, often in groups',
    material: 'Silicon and oxygen make quartz. Tiny amounts of iron help give amethyst its purple color.',
    formula: 'SiO₂', locations: ['Brazil', 'Bolivia'],
    property: 'Hardness 7 on the Mohs scale.',
    sources: [handbook('quartz'), gia('amethyst guide', 'amethyst')],
  },
  aquamarine: {
    form: 'flat-hexagonal-prism',
    name: 'Aquamarine', color: 0x55bacd,
    description: 'Aquamarine gets its name from the color of seawater.',
    colors: 'Pale blue to greenish blue',
    shape: 'Long six-sided prisms, commonly with a flat end',
    material: 'This blue variety of beryl contains beryllium, aluminum, silicon, and oxygen.',
    formula: 'Be₃Al₂Si₆O₁₈', locations: ['Shigar Valley, Pakistan', 'Brazil'],
    property: 'Hardness 7½ to 8 on the Mohs scale.',
    sources: [handbook('beryl'), gia('aquamarine crystal study', 'gems-gemology/spring-2018-gemnews-aquamarine-from-pakistan'), gia('aquamarine guide', 'aquamarine')],
  },
  almandine: {
    form: 'rhombic-dodecahedron',
    name: 'Almandine Garnet', color: 0x982f3e,
    description: 'This garnet can grow with twelve faces shaped like diamonds.',
    colors: 'Deep red, brownish red, or purplish red',
    shape: 'Often a twelve-faced crystal called a rhombic dodecahedron',
    material: 'A garnet made of iron, aluminum, silicon, and oxygen.',
    formula: 'Fe₃Al₂(SiO₄)₃', locations: ['Rajasthan, India', 'Tyrol, Austria'],
    property: 'Hardness 7 to 7½ on the Mohs scale.',
    sources: [handbook('almandine'), { label: 'Mindat specimen guide', url: 'https://www.mindat.org/a/best_almandine' }],
  },
  peridot: {
    form: 'wedge-prism',
    name: 'Peridot', color: 0x90ad42,
    description: 'Some peridot traveled to Earth inside meteorites.',
    colors: 'Yellow-green to olive green and brownish green',
    shape: 'Short, angular prisms when well formed; rounded grains are also common',
    material: 'Peridot is gem-quality olivine. It contains magnesium, iron, silicon, and oxygen.',
    formula: '(Mg,Fe)₂SiO₄', locations: ['Zabargad Island, Egypt', 'Kaghan Valley, Pakistan'],
    property: 'Iron is part of the mineral itself and gives it its green color.',
    sources: [handbook('forsterite'), gia('peridot guide', 'peridot'), { label: 'Mindat specimen guide', url: 'https://www.mindat.org/a/best_forsterite' }],
  },
  rubellite: {
    form: 'grooved-trigonal-prism',
    name: 'Pink Tourmaline', color: 0xca5c89,
    description: 'Look for tiny lines running up the long sides of this pink crystal.',
    colors: 'This rubellite ranges from strong pink to purplish red. Tourmaline as a group comes in many more colors.',
    shape: 'A long prism with a rounded triangular outline and lengthwise grooves',
    material: 'This specimen is elbaite, a tourmaline containing sodium, lithium, aluminum, boron, silicon, oxygen, and hydrogen.',
    formula: 'Na(Li₁.₅Al₁.₅)Al₆(Si₆O₁₈)(BO₃)₃(OH)₄', locations: ['Brazil', 'Madagascar'],
    property: 'Pink to red colors can come from small amounts of manganese.',
    sources: [handbook('elbaite'), gia('tourmaline guide', 'tourmaline-description'), { label: 'GIA pink tourmaline colors', url: 'https://4cs.gia.edu/en-us/blog/pink-gemstone-buying-guide/' }],
  },
  topaz: {
    form: 'slanted-prism',
    name: 'Imperial Topaz', color: 0xe8a44d,
    description: 'This golden-orange topaz can grow with slanted faces at its tip.',
    colors: 'Golden orange in this specimen. Imperial topaz can also show pink or reddish tones.',
    shape: 'A many-sided prism with slanted faces at the end',
    material: 'An aluminum silicate containing fluorine and hydroxyl groups.',
    formula: 'Al₂SiO₄(F,OH)₂', locations: ['Ouro Preto, Brazil'],
    property: 'It is hard enough to scratch quartz, but it can split along a flat plane.',
    sources: [handbook('topaz'), gia('topaz guide', 'topaz-description'), gia('Brazilian topaz research', 'cn/reading-list-imperial-topaz')],
  },
  ruby: {
    form: 'hexagonal-barrel',
    name: 'Ruby', color: 0xbc344c,
    description: 'A little chromium gives ruby its red color.',
    colors: 'Orangey red to purplish red',
    shape: 'This six-sided corundum crystal is wider in the middle, like a barrel.',
    material: 'Ruby is aluminum oxide called corundum, with a little chromium.',
    formula: 'Al₂O₃', locations: ['Mogok, Myanmar', 'Northern Vietnam'],
    property: 'Hardness 9. Some rubies also glow red under ultraviolet light.',
    sources: [handbook('corundum'), gia('ruby guide', 'ruby-description')],
  },
  spinel: {
    form: 'octahedron',
    name: 'Blue Spinel', color: 0x4568c4,
    description: 'Spinel can grow like two little pyramids joined at their bases.',
    colors: 'Bright blue in this specimen. Other spinels can be pink, red, orange, or violet.',
    shape: 'An eight-faced crystal called an octahedron',
    material: 'Magnesium, aluminum, and oxygen form spinel. Tiny amounts of cobalt can make it bright blue.',
    formula: 'MgAl₂O₄', locations: ['Lục Yên, Vietnam', 'Sri Lanka'],
    property: 'The eight faces of this crystal are triangles.',
    sources: [handbook('Spinel'), gia('spinel guide', 'spinel-description'), gia('blue spinel study', 'gems-gemology/spring-2015-blue-spinel-luc-yen-district-vietnam')],
  },
  tanzanite: {
    form: 'flattened-prism',
    name: 'Tanzanite', color: 0x6660cf,
    description: 'Turn tanzanite and it can look blue from one side and violet from another.',
    colors: 'Violet-blue to blue-violet, with other tones possible in different viewing directions',
    shape: 'A long, sometimes flattened prism',
    material: 'Tanzanite is a kind of zoisite containing calcium, aluminum, silicon, oxygen, and hydrogen.',
    formula: 'Ca₂Al₃(SiO₄)(Si₂O₇)O(OH)', locations: ['Merelani Hills, Tanzania'],
    property: 'Showing different colors in different directions is called pleochroism.',
    sources: [handbook('zoisite'), gia('tanzanite guide', 'tanzanite-description')],
  },
  chrysoberyl: {
    form: 'cyclic-twin',
    name: 'Chrysoberyl', color: 0xc3ae50,
    description: 'Three crystals can grow together to make this star-like shape.',
    colors: 'Golden yellow to yellow-green and brown',
    shape: 'Flat crystals can grow together in a six-sided pattern called a cyclic twin.',
    material: 'Chrysoberyl contains beryllium, aluminum, and oxygen.',
    formula: 'BeAl₂O₄', locations: ['Espírito Santo, Brazil', 'Ratnapura, Sri Lanka'],
    property: 'Hardness 8½ on the Mohs scale.',
    sources: [handbook('chrysoberyl'), { label: 'Mindat cyclic twin specimens', url: 'https://www.mindat.org/gl/6832' }, { label: 'Mindat Sri Lanka specimens', url: 'https://www.mindat.org/gl/29867' }],
  },
  malachite: {
    form: 'botryoidal',
    name: 'Malachite', color: 0x228657,
    description: 'Some malachite grows in little round bumps, like a bunch of grapes.',
    colors: 'Light to dark green, often in stripes',
    shape: 'Round clusters are called botryoidal. Individual crystals can also be needle-like.',
    material: 'A copper carbonate containing copper, carbon, oxygen, and hydrogen.',
    formula: 'Cu₂CO₃(OH)₂', locations: ['Democratic Republic of the Congo', 'Arizona, United States'],
    property: 'Its green powder has been used as a paint pigment.',
    sources: [handbook('malachite'), gia('malachite pigments', 'gems-gemology/fall-2022-gems-on-canvas'), { label: 'Mindat round specimens', url: 'https://www.mindat.org/article.php/4600/Richaard%2BGunter%2BCatalogue%2BMalachite%2BCongo' }],
  },
  fluorite: {
    form: 'cube-cluster',
    name: 'Fluorite', color: 0x509c83,
    description: 'Fluorite can grow in cubes that look like little building blocks.',
    colors: 'Green in this specimen. Purple, yellow, blue, and clear fluorite also occur.',
    shape: 'Cubes and eight-faced octahedra are common.',
    material: 'Fluorite contains calcium and fluorine.',
    formula: 'CaF₂', locations: ['Weardale, England', 'Illinois, United States'],
    property: 'Some fluorite glows when ultraviolet light shines on it.',
    sources: [handbook('fluorite'), { label: 'Geoscience Australia crystal guide', url: 'https://artsandculture.google.com/story/identifying-minerals-geoscience-australia/QgXh9pyyxhIYKQ?hl=en' }],
  },
  emerald: {
    form: 'hexagonal-column',
    name: 'Emerald', color: 0x149761,
    description: 'Emerald and aquamarine are cousins. Both are crystals of a mineral called beryl.',
    colors: 'Rich green to bluish green',
    shape: 'A six-sided column, shown here with a flat top',
    material: 'Beryl contains beryllium, aluminum, silicon, and oxygen. Tiny amounts of chromium or vanadium can make it green.',
    formula: 'Be₃Al₂Si₆O₁₈', locations: ['Coscuez, Colombia', 'Kafubu, Zambia'],
    property: 'Hardness 7½ to 8 on the Mohs scale.',
    sources: [handbook('beryl'), gia('emerald guide', 'emerald-description'), gia('emerald origins', 'gems-gemology/winter-2019-emerald-geographic-origin-determination')],
  },
  spessartine: {
    form: 'garnet-trapezohedron',
    name: 'Spessartine Garnet', color: 0xe47723,
    description: 'Garnets can be orange, too. This kind gets its color from manganese.',
    colors: 'Vivid orange here. It can also look yellow, red, or brown.',
    shape: 'This crystal has 24 faces shaped like kites. Some spessartines have twelve diamond-shaped faces instead.',
    material: 'A garnet made of manganese, aluminum, silicon, and oxygen.',
    formula: 'Mn₃Al₂(SiO₄)₃', locations: ['Ramona, California', 'Minas Gerais, Brazil'],
    property: 'Hardness 7 to 7½ on the Mohs scale.',
    sources: [handbook('spessartine'), gia('spessartine research', 'gems-gemology/winter-2001-spessartine-garnet-california-laurs')],
  },
  rhodochrosite: {
    form: 'rhombohedron',
    name: 'Rhodochrosite', color: 0xd9507c,
    description: 'This rosy crystal looks like a cube that has been pushed sideways.',
    colors: 'Pink, rose-red, or cherry-red, sometimes in pale bands',
    shape: 'A slanted block whose six faces are diamond-shaped, called a rhombohedron',
    material: 'Manganese carbonate contains manganese, carbon, and oxygen.',
    formula: 'MnCO₃', locations: ['Alma, Colorado', 'Cavnic, Romania'],
    property: 'Hardness 3½ to 4. Quartz can scratch it.',
    sources: [handbook('rhodochrosite'), { label: 'Denver Museum of Nature & Science', url: 'https://www.dmns.org/media/bkhfnvxq/state-symbols-scavenger-hunt-english.pdf' }],
  },
  aragonite: {
    form: 'needle-spray',
    name: 'Aragonite', color: 0xf1dfad,
    description: 'Some sea animals use aragonite to build their shells.',
    colors: 'Creamy white here. It can be clear or pale yellow, blue, green, or pink.',
    shape: 'This cluster has slender, needle-like crystals. Thicker prisms can also grow.',
    material: 'Calcium carbonate contains calcium, carbon, and oxygen.',
    formula: 'CaCO₃', locations: ['Molina de Aragón, Spain', 'Bisbee, Arizona'],
    property: 'Aragonite and calcite have the same ingredients, but the pieces are arranged in different patterns.',
    sources: [handbook('aragonite')],
  },
} satisfies Record<string, SpecimenFacts>;

export type GemId = keyof typeof specimens;
export const specimenIds = Object.keys(specimens) as GemId[];

export interface GemPlacement {
  id: GemId;
  x: number;
  z: number;
  landmark: string;
  hunt: 'trail' | 'hidden';
}

export const pinecrestGems: readonly GemPlacement[] = [
  { id: 'amethyst', x: 1.9, z: 31, landmark: 'Wildflower Meadow trail', hunt: 'trail' },
  { id: 'aquamarine', x: 1.35, z: 5.7, landmark: 'Fernwater River bridge', hunt: 'trail' },
  { id: 'almandine', x: -19, z: -28, landmark: 'Fernwood Trail entrance', hunt: 'trail' },
  { id: 'rubellite', x: -66.4, z: -55, landmark: 'Upper Fernwood Trail', hunt: 'trail' },
  { id: 'topaz', x: -80.5, z: -110.4, landmark: 'Pinecrest mountain switchback', hunt: 'trail' },
  { id: 'ruby', x: -34, z: -146.5, landmark: 'High mountain trail', hunt: 'trail' },
  { id: 'spinel', x: 14.3, z: -105, landmark: 'Valley View lookout path', hunt: 'trail' },
  { id: 'tanzanite', x: 63, z: -121.5, landmark: 'Downhill trail toward Willow Lake', hunt: 'trail' },
  { id: 'fluorite', x: 23, z: 27, landmark: 'Behind the meadow cabin', hunt: 'hidden' },
  { id: 'spessartine', x: -27, z: -14, landmark: 'Past the fallen log in Fernwood', hunt: 'hidden' },
  { id: 'peridot', x: -46.2, z: -35.6, landmark: 'Woods beyond the Lookout stump', hunt: 'hidden' },
  { id: 'emerald', x: -81, z: -68, landmark: 'Pines above the fern patch', hunt: 'hidden' },
  { id: 'rhodochrosite', x: -5, z: -117, landmark: 'Beyond the summit boulders', hunt: 'hidden' },
  { id: 'aragonite', x: 105, z: -56, landmark: 'Willow Lake’s north shore', hunt: 'hidden' },
  { id: 'chrysoberyl', x: 81.5, z: -44.5, landmark: 'Shoreline grove north of the pier', hunt: 'hidden' },
  { id: 'malachite', x: 64, z: 37, landmark: 'Tall grass beyond the return trail', hunt: 'hidden' },
];
