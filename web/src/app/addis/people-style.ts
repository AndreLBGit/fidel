import { Color, type Bone } from 'three'
import { type Figure, sides, tau } from './people-geometry'
import { riderStyles } from './rider-style'

const hair = 0x211921
const gold = 0xf5b642
const cream = 0xfff3d5
const ink = 0x18273c
const teal = 0x148a89
const red = 0xb62f31
type Hair = 'fade' | 'braids' | 'puff' | 'beard' | 'scarf' | 'coils' | 'silver' | 'bald'
type Look = [hair: Hair, skin: number, top: number, pants: number, trim: number, height: number, cut: 'sport' | 'coat' | 'tunic' | 'wrap']

function courier(styleIndex: number): Look {
  const { style, skin } = riderStyles[styleIndex] ?? riderStyles[0]
  return [style, skin, 0xef661e, ink, gold, 1, 'sport']
}

const neighbours: Look[] = [
  ['braids', 0x844029, teal, 0x283b59, gold, .95, 'tunic'],
  ['beard', 0x713722, 0x31549c, 0xba915b, cream, 1.05, 'coat'],
  ['scarf', 0x673323, cream, 0x702b4b, red, .97, 'wrap'],
  ['fade', 0x9f5536, gold, 0x26425a, 0x284f42, 1.02, 'sport'],
  ['puff', 0x593024, 0xaf3047, 0x382d53, gold, .98, 'tunic'],
  ['braids', 0x904931, 0x535344, 0x313342, 0xd0c0a3, .99, 'coat'],
  ['coils', 0x773c2c, 0x4c7a52, ink, cream, 1.01, 'sport'],
  ['puff', 0x5a3024, 0xd3e2e6, 0x424258, 0x943d38, .94, 'tunic'],
  ['scarf', 0xa65c3d, 0x563676, 0x222b41, 0xf29444, .94, 'tunic'],
  ['bald', 0x6c3828, 0xedbb75, 0x274252, 0x9d2846, 1.04, 'sport'],
]
const elders: Hair[] = ['scarf', 'beard', 'silver', 'braids', 'bald', 'coils']

export function appearance(seed: number, jacket?: string, styleIndex = 0) {
  const historical = seed >= 11 && seed <= 16
  const index = (seed - 1) % neighbours.length
  const [style, skin, top, pants, trim, height, cut] = seed === 0 ? courier(styleIndex) : neighbours[index]!
  const crowd = seed > 16
  const colors = crowd ? neighbours[Math.floor(seed / 7) % neighbours.length]! : null
  const coat = historical ? 0xfff7e4 : colors?.[2] ?? top
  return {
    seed, hero: seed === 0, historical, height, skin,
    style: historical ? elders[seed - 11]! : style,
    cut: historical ? 'wrap' : cut,
    top: jacket ? new Color(jacket).getHex() : coat,
    pants: historical ? 0xe0ceae : colors?.[3] ?? pants,
    trim: historical ? (seed % 2 ? 0x985b40 : 0x586777) : colors?.[4] ?? trim,
  }
}
export type Outfit = ReturnType<typeof appearance>

function helmet(g: Figure, top: number) {
  g.form(ink, [
    [-.114, .086, .124, -.017], [-.095, .115, .148, -.014], [.025, .128, .148],
    [.094, .115, .128], [.134, .074, .088], [.143, .04, .05],
  ], 14)
  g.form(top, [
    [.034, .131, .15], [.098, .116, .133], [.14, .081, .094], [.154, .038, .045],
  ], 14)
  g.form(0x183c50, [[-.067, .109, .128, -.044], [-.019, .124, .146, -.036], [.047, .122, .143, -.028]], 16)
  g.form(0x73c6cc, [[.02, .125, .146, -.034], [.034, .124, .145, -.033]], 16)
  g.form(top, [[-.106, .111, .153, -.019], [-.077, .124, .162, -.022], [-.056, .116, .155, -.023]], 14)
  g.box(ink, 0, -.081, -.18, .085, .023, .012)
  for (const s of sides) {
    g.rod(0xa2a9a5, [s * .118, .007, -.025], [s * .133, .007, -.025], .028, 10)
    g.rod(ink, [s * .131, .007, -.025], [s * .136, .007, -.025], .017, 8)
    g.rod(cream, [s * .022, .049, .147], [s * .022, .099, .131], .009)
    g.rod(cream, [s * .022, .099, .131], [s * .022, .144, .09], .009)
    g.rod(cream, [s * .022, .144, .09], [s * .022, .155, .041], .009)
    g.rod(cream, [s * .022, .155, .041], [s * .022, .155, -.044], .009)
    g.rod(cream, [s * .022, .155, -.044], [s * .022, .14, -.09], .009)
    g.rod(cream, [s * .022, .14, -.09], [s * .022, .098, -.13], .009)
    g.rod(cream, [s * .022, .098, -.13], [s * .022, .047, -.147], .009)
  }
  g.box(cream, 0, -.019, .146, .087, .025, .01)
  g.box(red, 0, -.018, .153, .053, .013, .006)
}

export function head(g: Figure, look: Outfit, moto: boolean, eyes: Bone | null = null) {
  const bone = g.joint('head')
  if (moto) {
    helmet(g, look.top)
    return bone
  }
  const { style, skin, trim } = look
  const beard = style === 'beard' || style === 'silver'
  const locks = style === 'silver' ? 0x817873 : hair
  const slim = style === 'puff' || style === 'braids' || style === 'scarf'
  bone.scale.x = slim ? .953 : beard ? 1.08 : 1
  const jaw = slim ? .053 : style === 'bald' ? .072 : .065
  const brow = slim ? .027 : beard ? .019 : .023
  g.form(skin, [
    [-.11, .034, .039, -.045], [-.078, jaw, .069, -.02], [-.024, .084, .095, .001],
    [.025, .087, .1, .006], [.078, .079, .091, .011], [.108, .049, .065, .009],
    [.117, .022, .034, .009],
  ], 12)
  for (const s of sides) {
    g.oval(skin, s * .084, -.016, .001, .014, .027, .019)
    if (slim) g.oval(gold, s * .088, -.045, -.006, .008, .013, .007)
    g.rod(locks, [s * .013, brow, -.093], [s * .041, .029, -.087], slim ? .0035 : .0048, 5)
    g.rod(locks, [s * .041, .029, -.087], [s * .059, .021, -.074], .0048, 5, .002)
    if (eyes) g.useJoint(eyes)
    g.oval(0xf6dfbd, s * .033, .004, -.085, .018, .0073, .007)
    g.oval(0x23181c, s * .031, .004, -.091, .007, .0076, .004)
    g.oval(cream, s * .031 + .002, .006, -.095, .0019, .0019, .001, 4)
    g.rod(locks, [s * .016, .009, -.091], [s * .051, .01, -.083], .0025, 5)
    if (eyes) g.useJoint(bone)
  }
  g.form(skin, [[-.039, .012, .012, -.099], [-.03, .019, .016, -.102], [.018, .008, .007, -.092]], 7)
  g.oval(0x693026, 0, -.061, -.092, .023, .007, .006)
  g.oval(0xb05c49, 0, -.066, -.093, .016, .004, .004)
  for (const s of sides) g.rod(0x381b20, [0, -.061, -.099], [s * .024, slim ? -.052 : -.056, -.093], .002)
  if (beard || style === 'bald') {
    g.form(locks, [[-.119, .037, .046, -.04], [-.093, .064, .065, -.032], [-.075, .066, .058, -.029]])
    for (const s of sides) {
      g.rod(locks, [s * .055, -.091, -.053], [s * .076, -.014, -.033], .023, 6, .01)
      g.rod(locks, [0, -.046, -.094], [s * .032, -.056, -.088], .007)
    }
  }
  if (style === 'bald') return bone
  if (style === 'scarf') {
    g.form(look.top, [[-.038, .085, .074, .051], [.035, .101, .114, .019], [.112, .102, .114, .02], [.15, .061, .074, .035]])
    g.form(trim, [[.048, .103, .118, .019], [.065, .104, .118, .019]])
    g.oval(look.top, -.048, .03, .128, .079, .061, .064)
    g.rod(look.top, [-.062, .032, .124], [-.13, -.216, .113], .045, 6, .065)
    return bone
  }
  g.form(locks, [[-.053, .067, .052, .062], [.026, .092, .092, .019], [.073, .091, .103, .005], [.119, .061, .075]])
  if (style === 'braids') {
    for (let i = -4; i <= 4; i++) {
      const x = i * .021
      const z = .107 - i * i * .0041
      g.rod(hair, [x, .077, -.045], [x, .093, z], .016, 6)
      g.rod(hair, [x, .093, z], [x * 1.36, -.18 + Math.abs(x), z + .03], .016, 6, .011)
      g.oval(gold, x * 1.36, -.18 + Math.abs(x), z + .03, .012, .014, .012, 5)
    }
  } else if (style === 'puff') {
    g.oval(trim, 0, .105, .081, .085, .026, .076)
    g.oval(hair, 0, .167, .108, .117, .096, .108, 10)
  } else {
    const full = style === 'coils'
    const radius = full ? .053 : .032
    for (let i = 0; i < 13; i++) {
      const angle = i * tau / 13
      g.oval(i % 3 ? locks : (style === 'silver' ? 0xbfb4a4 : 0x31232a),
        .076 * Math.sin(angle), .087 + .009 * Math.cos(5 * angle), .084 * Math.cos(angle), radius, radius, radius, 5)
    }
    g.oval(locks, 0, .112, .002, .079, full ? .06 : .026, .092)
  }
  if (look.seed === 4) {
    for (const s of sides) {
      g.rod(ink, [0, .152, 0], [s * .086, .131, 0], .012)
      g.rod(ink, [s * .086, .131, 0], [s * .103, 0, 0], .012)
      g.rod(ink, [s * .082, -.006, 0], [s * .119, -.006, 0], .043, 10)
      g.rod(teal, [s * .117, -.006, 0], [s * .127, -.006, 0], .033, 10)
    }
  }
  return bone
}

function satchel(g: Figure) {
  for (const s of sides) {
    g.rod(ink, [s * .154, .105, .062], [s * .16, .136, -.033], .021)
    g.rod(ink, [s * .16, .136, -.033], [s * .109, .142, -.081], .021)
    g.rod(ink, [s * .109, .142, -.081], [s * .136, .473, -.105], .023)
    g.rod(ink, [s * .136, .473, -.105], [s * .126, .541, -.019], .023)
    g.rod(ink, [s * .126, .541, -.019], [s * .094, .448, .153], .023)
    g.box(gold, s * .131, .382, -.125, .043, .021, .009)
  }
  g.form(ink, [[.096, .126, .055, .146], [.13, .151, .081, .15], [.419, .143, .076, .145], [.462, .11, .058, .14]], 12)
  g.box(0x673432, 0, .27, .206, .236, .265, .057)
  g.box(0x913f30, 0, .367, .227, .254, .124, .038)
  g.box(cream, 0, .37, .248, .254, .08, .006)
  g.box(teal, 0, .37, .252, .254, .052, .005)
  for (let i = -2; i <= 2; i++) {
    const x = i * .049
    g.oval(gold, x, .37, .256, .025, .031, .005, 4)
    g.oval(red, x, .37, .261, .014, .018, .004, 4)
  }
  for (const s of sides) {
    g.box(0x492d27, s * .073, .24, .243, .028, .155, .016)
    g.box(gold, s * .073, .271, .254, .036, .03, .011)
    g.box(0x492d27, s * .073, .271, .261, .02, .014, .01)
  }
  g.box(teal, 0, .149, .236, .235, .014, .007)
}

export function trunk(g: Figure, look: Outfit, walking: boolean, running = false) {
  const bone = g.joint('torso')
  const { top, trim, cut, skin, hero } = look
  const tunic = cut === 'tunic'
  const wrap = cut === 'wrap'
  const waist = tunic ? .132 : .16
  g.form(look.pants, [[-.077, .126, .089], [-.025, .165, .12], [.084, .153, .103]])
  g.form(top, [
    [0, .177, .122], [.055, .18, .125], [.19, waist, .108], [.344, .185, .135, -.009],
    [.465, .205, .122], [.5, .19, .109], [.538, .091, .08],
  ], 12)
  g.form(skin, [[.49, .074, .072], [.607, .056, .061, -.008], [.636, .065, .069]])
  if (wrap || tunic) {
    if (wrap) {
      for (const s of sides) {
        g.rod(top, [-.14, .512, s * .045], [.146, .23, s * .106], .086, 8, .063)
        g.rod(trim, [-.139, .512, s * .125], [.159, .228, s * .157], .009)
      }
      g.form(top, [[.475, .204, .14], [.53, .166, .112], [.57, .109, .098]])
    } else {
      g.form(trim, [[.136, .155, .124], [.169, .148, .117]], 12)
      for (const s of sides) g.rod(trim, [s * .079, .518, -.082], [0, .354, -.147], .014)
      g.rod(trim, [0, .368, -.148], [0, .206, -.12], .011)
    }
  } else if (cut === 'coat') {
    g.rod(cream, [0, .515, -.091], [0, .341, -.14], .055, 6, .014)
    for (const s of sides) g.rod(trim, [s * .087, .518, -.082], [0, .306, -.145], .025, 5, .012)
    g.box(trim, -.103, .338, -.133, .066, .012, .014)
  } else {
    g.form(ink, [[.006, .181, .125], [.041, .184, .128]], 12)
    g.form(trim, [[.02, .183, .128], [.03, .185, .13]], 12)
    g.form(ink, [[.5, .113, .097], [.562, .082, .079]])
    g.rod(ink, [0, .55, -.084], [0, .461, -.125], .009)
    g.rod(ink, [0, .461, -.125], [0, .344, -.146], .009)
    g.rod(ink, [0, .344, -.146], [0, .19, -.109], .009)
    g.rod(ink, [0, .19, -.109], [0, .021, -.126], .009)
    if (running) {
      g.box(cream, 0, .307, .124, .244, .18, .016)
      g.box(0x19494f, 0, .37, .134, .24, .04, .006)
      const bib = hero ? '07' : String(look.seed - 37)
      for (const [i, digit] of [...bib].entries()) {
        const x = -.048 + .096 * i
        const mask = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111][Number(digit)]!
        for (const [bit, [sx, sy]] of ([[0, 1], [1, .5], [1, -.5], [0, -1], [-1, -.5], [-1, .5], [0, 0]] as const).entries()) {
          if (mask & (1 << bit)) g.box(ink, x + sx * .028, .284 + sy * .044, .136, sx ? .014 : .063, sx ? .046 : .014, .006)
        }
      }
    } else if (hero) satchel(g)
  }
  if (look.seed === 6 || look.seed === 7) {
    for (const s of sides) {
      g.rod(ink, [s * .093, .524, -.077], [s * .069, .45, -.124], .009)
      g.rod(ink, [s * .069, .45, -.124], [s * .047, .277, -.161], .009)
    }
    if (look.seed === 7) {
      g.box(ink, 0, .257, -.16, .166, .102, .074)
      g.box(0xbac0bf, 0, .297, -.162, .167, .022, .075)
      g.rod(ink, [0, .252, -.194], [0, .252, -.238], .045, 10)
      g.rod(teal, [0, .252, -.236], [0, .252, -.243], .032, 10)
    } else {
      g.box(cream, 0, .243, -.155, .109, .076, .014)
      g.box(teal, 0, .261, -.164, .104, .02, .008)
    }
  }
  const hem = walking && cut !== 'sport' ? g.joint('hem') : null
  if (hem) {
    const length = cut === 'coat' ? .092 : .188
    g.form(top, [[-length, .227, .18], [-.048, .21, .151], [.068, .168, .116]], 12)
    if (cut !== 'coat') g.form(trim, [[-.177, .229, .182], [-.158, .227, .178]], 12)
  }
  return { torso: bone, hem }
}
