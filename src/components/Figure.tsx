import { createContext, useContext, useId, type ReactNode, type Ref } from 'react'
import { AnimatePresence, motion } from 'motion/react'

/* ------------------------------------------------------------------ *
 * The drawn figure: shown only when a browser cannot run the 3D model.
 * Everything is drawn in one coordinate space: x = 0 is the body's centre
 * line, y runs from 0 (above the head) to 1240 (floor). Garments are built
 * from the same arm / torso / leg tables as the body, plus ease.
 * ------------------------------------------------------------------ */

export type Slot = 'hat' | 'eyewear' | 'neck' | 'top' | 'dress' | 'outer' | 'bottom' | 'belt' | 'shoes' | 'bag' | 'wrist'
export type FitType =
  | 'tee' | 'longtee' | 'sweat' | 'hoodie' | 'shirt' | 'knit' | 'poncho'
  | 'bomber' | 'trucker' | 'biker' | 'coat' | 'blazer' | 'puffer' | 'field'
  | 'skinny' | 'straight' | 'bootcut' | 'wide' | 'chino' | 'jogger' | 'shorts' | 'mini' | 'midi'
  | 'shirtdress' | 'wrapdress' | 'gown' | 'minidress'
  | 'trainer' | 'boot' | 'dress-shoe' | 'loafer' | 'heel'
  | 'handbag' | 'crossbody' | 'backpack'
  | 'cap' | 'beanie' | 'fedora' | 'round' | 'square' | 'necklace' | 'belt' | 'watch'
export type Fabric = 'plain' | 'denim' | 'knit' | 'check' | 'stripe' | 'pinstripe' | 'floral' | 'dots' | 'leather' | 'pleat'
export interface Worn { type: FitType; color: string; accent?: string; fabric?: Fabric }
export type Outfit = Partial<Record<Slot, Worn>>

export type Hair = 'bun' | 'long' | 'wavy' | 'bob' | 'ponytail' | 'curls' | 'crop' | 'short' | 'textured'
export interface Body { sex: 'female' | 'male'; skin: string; hair: Hair; hairColor: string; build: 'slim' | 'regular' | 'full' }
export const HAIR: Record<Body['sex'], [Hair, string][]> = {
  female: [['wavy', 'Wavy'], ['long', 'Long'], ['bun', 'Bun'], ['bob', 'Bob'], ['ponytail', 'Ponytail'], ['curls', 'Curls']],
  male: [['textured', 'Textured'], ['short', 'Short'], ['crop', 'Crop'], ['curls', 'Curls'], ['bun', 'Bun'], ['long', 'Long']],
}
export const SKINS = ['#f6d3bd', '#e3b08c', '#c68a62', '#94603f', '#5d3a28']
export const HAIR_COLORS = ['#1d1620', '#4a2c20', '#9a5a2c', '#d9b06f', '#b9402a']
export const defaultBody: Body = { sex: 'female', skin: SKINS[2], hair: 'wavy', hairColor: HAIR_COLORS[1], build: 'regular' }

type P = [number, number]
const mir = (s: P[]): P[] => s.map(([x, y]) => [-x, y] as P).reverse()

/** Catmull-Rom through each segment, straight joins between segments. */
function shape(...segs: P[][]) {
  let d = ''
  segs.forEach((s, k) => {
    d += `${k ? 'L' : 'M'}${s[0][0]} ${s[0][1]}`
    for (let i = 0; i < s.length - 1; i++) {
      const a = s[i - 1] ?? s[i], b = s[i], c = s[i + 1], e = s[i + 2] ?? c
      const f = (n: number) => +n.toFixed(1)
      d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${c[0]} ${c[1]}`
    }
  })
  return d + 'Z'
}
const at = (t: P[], y: number) => {
  for (let i = 0; i < t.length - 1; i++) if (y <= t[i + 1][1]) {
    const [x0, y0] = t[i], [x1, y1] = t[i + 1]
    return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0)
  }
  return t[t.length - 1][0]
}
const cut = (t: P[], y: number): P[] => [...t.filter((p) => p[1] < y - 8), [at(t, y), y]]

const ARM_OUT: P[] = [[92, 258], [105, 284], [110, 340], [114, 420], [124, 500], [133, 582]]
const ARM_IN: P[] = [[74, 326], [80, 372], [86, 430], [97, 500], [112, 582]]
const SIDE: P[] = [[77, 326], [69, 390], [62, 452], [74, 520], [86, 580], [87, 640], [84, 700]]
const LEG_OUT: P[] = [[63, 468], [75, 520], [87, 585], [85, 660], [76, 750], [62, 860], [63, 930], [55, 1010], [40, 1116]]
const LEG_IN: P[] = [[1, 628], [6, 700], [11, 780], [17, 860], [13, 930], [15, 1010], [19, 1116]]

function sleeve(ease: number, end: number, flare = 0): string {
  const grow = (t: P[], s: number): P[] => cut(t, end).map(([x, y]) => [+(x + s * (ease + (flare * (y - 260)) / (end - 260))).toFixed(1), y])
  const out = grow(ARM_OUT, 1), inn = grow(ARM_IN, -0.55)
  out[0] = [80, 250]
  return shape(out, [...inn].reverse(), [[66, 300]])
}
/** Torso block. boxy pulls the waist out towards a straight side seam. */
function torso(ease: number, hem: number, boxy: number, neck: P[]) {
  const side = cut(SIDE, hem).map(([x, y]) => [+(x + (Math.max(x, 86) - x) * boxy + ease).toFixed(1), y] as P)
  const right: P[][] = [[[neck[neck.length - 1][0] + 4, neck[neck.length - 1][1]], [66, 246], [86 + ease * 0.4, 256], [82 + ease, 296], ...side]]
  return shape(neck, ...right, [[side[side.length - 1][0] - 8, hem + 5], [0, hem + 8], [-side[side.length - 1][0] + 8, hem + 5]], mir(right[0]))
}
/** One open front panel for jackets and coats (right side; mirrored for left). */
function panel(ease: number, hem: number, boxy: number, gap: number, hemFlare = 0) {
  const side = cut(SIDE, Math.min(hem, 700)).map(([x, y]) => [+(x + (Math.max(x, 86) - x) * boxy + ease).toFixed(1), y] as P)
  if (hem > 700) side.push([side[side.length - 1][0] + hemFlare * 0.5, (700 + hem) / 2], [side[side.length - 1][0] + hemFlare, hem])
  return shape([[27, 232], [66, 243], [90 + ease * 0.4, 254], [84 + ease, 296], ...side], [[gap + 6, hem + 6], [gap, hem]], [[gap, 470], [gap - 2, 380], [20, 290], [27, 232]])
}
function trousers(hip: number, knee: number, hem: number, end: number, waist = 466) {
  const e = (y: number) => (y < 620 ? hip : y < 860 ? hip + ((knee - hip) * (y - 620)) / 240 : knee + ((hem - knee) * (y - 860)) / 256)
  const out = cut(LEG_OUT, end).map(([x, y]) => [+(x + e(y)).toFixed(1), y] as P)
  const inn = cut(LEG_IN, end).map(([x, y]) => [+Math.max(1.5, x - (y < 640 ? 0 : e(y) * 0.55)).toFixed(1), y] as P)
  out[0] = [64, waist]
  const r = [out, [...inn].reverse()]
  return shape([[-64, waist], [0, waist + 6], [64, waist]], ...r, ...r.map(mir).reverse())
}
function skirt(hemW: number, end: number, waist = 466) {
  const mid = (600 + end) / 2
  const r: P[] = [[64, waist], [80, 530], [92, 590], [92 + (hemW - 92) * 0.5, mid], [hemW, end]]
  return shape([[-64, waist], [0, waist + 6], [64, waist]], r, [[hemW - 12, end + 7], [0, end + 12], [-hemW + 12, end + 7]], mir(r))
}

const CREW: P[] = [[-32, 232], [-20, 253], [0, 260], [20, 253], [32, 232]]
const VEE: P[] = [[-30, 230], [0, 300], [30, 230]]
const COLLAR: P[] = [[-27, 230], [0, 246], [27, 230]]

export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16)
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt))
  return `rgb(${c.join(',')})`
}
const isDark = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 < 95
}

interface PieceProps { d: string; w: Worn; folds?: string; flip?: boolean; clip?: boolean; children?: ReactNode }

/** True inside the mirrored half of <Both>. */
const Mirrored = createContext(false)
/** Mirrors a path made of absolute x y pairs. */
const mirrorPath = (d: string) => { let i = 0; return d.replace(/-?\d*\.?\d+/g, (n) => ` ${i++ % 2 ? n : -n} `) }

/** One cut piece: cloth, weave and folds, lit as a single soft surface. */
function Piece({ d: path, w, folds: creases, flip, clip, children }: PieceProps) {
  // SVG lighting breaks under a negative scale, so the mirrored half is drawn from
  // mirrored coordinates and the parent transform is undone. Light then falls the same way on both sides.
  const inMirror = useContext(Mirrored), turned = inMirror !== !!flip
  const d = turned ? mirrorPath(path) : path, folds = creases && turned ? mirrorPath(creases) : creases
  const id = useId().replace(/[^a-z0-9]/gi, '')
  const dark = isDark(w.color), leather = w.fabric === 'leather'
  const cloth = (
    <>
      <clipPath id={`c${id}`}><path d={d} /></clipPath>
      <g filter={`url(#${leather ? 'lit-leather' : w.fabric === 'knit' ? 'lit-knit' : 'lit-cloth'})`}>
        <path d={d} fill={w.color} />
        <g clipPath={`url(#c${id})`}>
          {w.fabric && w.fabric !== 'plain' && !leather && <path d={d} fill={`url(#weave-${w.fabric})`} color={w.accent ?? shade(w.color, dark ? 0.35 : -0.35)} />}
          {folds && <path d={folds} fill="none" stroke={dark ? '#000' : shade(w.color, -0.7)} strokeOpacity={dark ? 0.42 : 0.2} strokeWidth="9" strokeLinecap="round" filter="url(#blur)" />}
          {folds && <path d={folds} transform="translate(7 2)" fill="none" stroke="#fff" strokeOpacity={dark ? 0.09 : 0.22} strokeWidth="6" strokeLinecap="round" filter="url(#blur)" />}
        </g>
      </g>
      <path d={d} fill="none" stroke={shade(w.color, dark ? -0.5 : -0.55)} strokeOpacity=".28" strokeWidth=".8" strokeLinejoin="round" />
    </>
  )
  const trim = children && (flip ? <g transform="scale(-1 1)">{children}</g> : children)
  return <g>
    {inMirror ? <g transform="scale(-1 1)">{cloth}</g> : cloth}
    {clip && trim ? <><clipPath id={`t${id}`}><path d={inMirror ? mirrorPath(d) : d} /></clipPath><g clipPath={`url(#t${id})`}>{trim}</g></> : trim}
  </g>
}
const Both = ({ children }: { children: ReactNode }) => (<><g>{children}</g><g transform="scale(-1 1)"><Mirrored.Provider value>{children}</Mirrored.Provider></g></>)

function Seam({ d, c, dash = true, w = 1.2, o = 0.6 }: { d: string; c: string; dash?: boolean; w?: number; o?: number }) {
  return <path d={d} fill="none" stroke={c} strokeWidth={w} strokeOpacity={o} strokeDasharray={dash ? '4 2.6' : undefined} strokeLinecap="round" strokeLinejoin="round" />
}

const TORSO_FOLDS = 'M-58 345C-40 380-30 400-34 440M56 350C44 395 34 420 42 470M-52 500C-30 520-20 540-28 585M50 510C34 535 30 560 34 590'
const SLEEVE_FOLDS = 'M84 330C98 342 106 344 116 338M88 424C100 436 110 436 122 426M96 450C106 458 116 456 126 448M106 540C116 548 126 546 136 538'
const LEG_FOLDS = 'M10 640C30 656 52 660 78 648M-10 640C-30 656-52 660-78 648M22 842C36 856 48 856 62 846M-22 842C-36 856-48 856-62 846M40 700C46 760 42 800 40 840M-40 700C-46 760-42 800-40 840M22 1060C32 1072 42 1070 52 1062M-22 1060C-32 1072-42 1070-52 1062'

function Top({ w }: { w: Worn }) {
  const s = shade(w.color, isDark(w.color) ? 0.3 : -0.35)
  const thread = w.accent ?? s
  switch (w.type) {
    case 'longtee':
    case 'tee': {
      const long = w.type === 'longtee'
      return <>
        <Both><Piece d={sleeve(long ? 9 : 7, long ? 430 : 372, 5)} w={w} folds="M80 322C96 336 108 336 122 326" /></Both>
        <Piece d={torso(long ? 9 : 5, long ? 690 : 596, 0.7, CREW)} w={w} folds={TORSO_FOLDS}>
          <Seam d="M-36 236C-26 258-12 266 0 266S26 258 36 236" c={s} dash={false} w={1.6} />
          <Seam d={long ? 'M-94 682C-40 690 40 690 94 682' : 'M-88 588C-40 596 40 596 88 588'} c={s} o={0.55} />
        </Piece>
      </>
    }
    case 'sweat':
    case 'knit':
    case 'hoodie': {
      const knit = w.type === 'knit', rib = { ...w, fabric: undefined, color: w.color } as Worn
      return <>
        <Both>
          <Piece d={sleeve(knit ? 15 : 12, 566, knit ? 6 : 3)} w={w} folds={SLEEVE_FOLDS} />
          <Piece d={shape([[103, 558], [136, 552]], [[139, 582], [134, 590]], [[112, 594], [105, 586]])} w={rib}><Seam d="M111 562l3 28M119 560l3 30M127 558l3 29" c={s} dash={false} o={0.5} /></Piece>
        </Both>
        {w.type === 'hoodie' && <Both><Piece d={shape([[0, 262], [22, 250], [30, 222], [33, 200]], [[50, 212], [64, 238], [52, 262], [26, 284], [0, 292]])} w={w} folds="M36 214C52 236 42 256 18 274" /></Both>}
        <Piece d={torso(knit ? 13 : 11, 590, 0.85, w.type === 'hoodie' ? [[-40, 250], [0, 272], [40, 250]] : CREW)} w={w} folds={TORSO_FOLDS}>
          {w.type !== 'hoodie' && <><Seam d="M-38 236C-28 262-12 270 0 270S28 262 38 236" c={s} dash={false} w={1.6} /><Seam d="M-35 233C-26 256-12 264 0 264S26 256 35 233" c={s} dash={false} o={0.4} w={4} /></>}
        </Piece>
        <Piece d={shape([[-94, 586], [0, 594], [94, 586]], [[90, 612], [0, 620], [-90, 612]])} w={rib}><Seam d={Array.from({ length: 21 }, (_, i) => `M${-80 + i * 8} 591l0 24`).join('')} c={s} dash={false} o={0.35} /></Piece>
        {w.type === 'hoodie' && <>
          <Both><Piece d={shape([[0, 272], [24, 262], [44, 236]], [[62, 240], [50, 268], [24, 292], [0, 302]])} w={w} /></Both>
          <path d="M-14 290C-17 330-15 350-16 372M14 290C17 326 14 344 17 364" stroke={isDark(w.color) ? '#e9ecf6' : '#f7f8fc'} strokeWidth="3.4" fill="none" strokeLinecap="round" />
          <Piece d={shape([[-44, 496], [44, 496]], [[66, 562], [64, 588]], [[-64, 588], [-66, 562]])} w={w}><Seam d="M-42 501L-60 562M42 501L60 562" c={s} /></Piece>
        </>}
      </>
    }
    case 'poncho': {
      const r: P[] = [[30, 236], [78, 262], [128, 380], [148, 470]]
      return <Piece d={shape([[-30, 236], [0, 300], [30, 236]], r, [[90, 540], [0, 640], [-90, 540]], mir(r))} w={w} folds="M-60 300C-80 380-90 420-96 480M60 300C80 380 90 420 96 480M0 320C4 420-4 520 0 610">
        <Seam d={Array.from({ length: 25 }, (_, i) => { const x = -144 + i * 12, y = 640 - Math.abs(x) * 1.12; return `M${x} ${y}l0 ${26}` }).join('')} c={w.color} dash={false} w={3} o={1} />
      </Piece>
    }
    default: {
      // shirt
      const hem = 618
      return <>
        <Both>
          <Piece d={sleeve(8, 560, 2)} w={w} folds={SLEEVE_FOLDS} />
          <Piece d={shape([[103, 552], [134, 546]], [[139, 580], [134, 586]], [[112, 590], [107, 584]])} w={w}><circle cx="122" cy="568" r="2" fill={s} /></Piece>
        </Both>
        <Piece d={torso(6, hem, 0.5, COLLAR)} w={w} folds={TORSO_FOLDS}>
          <Seam d="M-7 256L-7 622M7 256L7 622" c={s} o={0.55} />
          {[290, 335, 380, 425, 470, 515, 560].map((y) => <circle key={y} cx="0" cy={y} r="2.6" fill="#fff" stroke={s} strokeWidth=".8" />)}
          <path d="M28 340h34v34l-17 9-17-9z" fill={w.color} fillOpacity=".5" stroke={s} strokeWidth="1.1" />
        </Piece>
        <Both><Piece d={shape([[0, 250], [16, 240], [26, 218]], [[36, 226], [38, 248]], [[20, 280], [0, 250]])} w={{ ...w, accent: thread }} /></Both>
      </>
    }
  }
}

function Outer({ w }: { w: Worn }) {
  const s = shade(w.color, isDark(w.color) ? 0.32 : -0.38)
  const thread = w.accent ?? s
  const metal = '#d9dbe2'
  const cuffs = (c: Worn = w) => <Piece d={shape([[101, 556], [141, 550]], [[146, 584], [140, 592]], [[112, 597], [104, 588]])} w={c}><Seam d="M111 562l4 29M121 560l4 30M131 558l4 28" c={s} dash={false} o={0.5} /></Piece>
  const folds = 'M60 340C52 390 48 430 56 470M34 480C48 510 50 540 44 580'
  const two = (d: string, kids?: ReactNode, f = folds) => <><Piece clip d={d} w={w} folds={f}>{kids}</Piece><Piece clip d={d} w={w} folds={f} flip>{kids}</Piece></>
  switch (w.type) {
    case 'bomber':
      return <>
        <Both><Piece d={sleeve(17, 564, 2)} w={w} folds={SLEEVE_FOLDS} />{cuffs()}</Both>
        {two(panel(14, 582, 0.9, 12), <><Seam d="M13 300L13 584" c={metal} dash w={3} o={1} /><Seam d="M54 486L72 530" c={s} dash={false} w={3} /></>)}
        <Both><Piece d={shape([[12, 578], [60, 584], [98, 578]], [[94, 606], [60, 612], [12, 608]])} w={w}><Seam d={Array.from({ length: 10 }, (_, i) => `M${20 + i * 8} 584l0 24`).join('')} c={s} dash={false} o={0.4} /></Piece>
          <Piece d={shape([[24, 224], [30, 226]], [[36, 246], [30, 276], [16, 300]], [[14, 286], [22, 256]])} w={w} /></Both>
      </>
    case 'trucker': {
      const collar = { ...w, color: w.accent ?? w.color, fabric: 'plain' as Fabric }
      const st = '#f0a35a'
      return <>
        <Both><Piece d={sleeve(14, 576, 1)} w={w} folds={SLEEVE_FOLDS}><Seam d="M106 560L146 552" c={st} /></Piece></Both>
        {two(panel(11, 574, 0.7, 11), <>
          <Seam d="M26 318L92 314M17 300L17 574M28 322L36 574M66 318L58 574M14 556L96 552" c={st} />
          <path d="M34 330h38v8l-19 12-19-12z" fill={w.color} stroke={st} strokeWidth="1.2" strokeDasharray="4 2.6" />
          <circle cx="53" cy="341" r="3" fill="#c98a4a" />
          {[330, 380, 430, 480, 530, 565].map((y) => <circle key={y} cx="15" cy={y} r="3.2" fill="#c98a4a" stroke="#7a4c22" strokeWidth=".6" />)}
        </>)}
        <Both><Piece d={shape([[24, 220], [38, 226]], [[62, 262], [34, 300]], [[22, 268], [20, 244]])} w={collar} /></Both>
      </>
    }
    case 'biker':
      return <>
        <Both><Piece d={sleeve(13, 582, 0)} w={w} folds={SLEEVE_FOLDS}><Seam d="M132 520L140 578" c={metal} w={2.4} o={1} /></Piece></Both>
        {two(panel(9, 560, 0.45, 14), <><Seam d="M16 330L16 558" c={metal} w={3} o={1} /><Seam d="M44 470L72 440M40 520L74 512" c={metal} w={2.6} o={1} /><Seam d="M14 540L92 534" c={s} dash={false} /></>)}
        <Both><Piece d={shape([[24, 222], [38, 228]], [[72, 286], [60, 300]], [[46, 356], [16, 372]], [[16, 300], [22, 256]])} w={w}><circle cx="62" cy="290" r="3" fill={metal} /><Seam d="M22 262L40 300L64 296" c={s} dash={false} /></Piece></Both>
      </>
    case 'puffer':
      return <>
        <Both><Piece clip d={sleeve(25, 568, -2)} w={w}>{[320, 372, 424, 476, 528].map((y) => <Seam key={y} d={`M${70 + (y - 320) * 0.09} ${y + 6}Q${104 + (y - 320) * 0.1} ${y + 18} ${134 + (y - 320) * 0.11} ${y - 4}`} c={s} dash={false} w={2.4} o={0.6} />)}</Piece>{cuffs()}</Both>
        {two(panel(22, 600, 0.95, 10), <>{[312, 364, 416, 468, 520, 572].map((y) => <Seam key={y} d={`M12 ${y}Q56 ${y + 16} 108 ${y - 2}`} c={s} dash={false} w={2.6} o={0.65} />)}<Seam d="M12 300L12 600" c={metal} w={3} o={1} /></>, '')}
        <Both><Piece d={shape([[22, 206], [46, 212]], [[56, 240], [44, 268], [14, 306]], [[12, 288], [24, 246]])} w={w} /></Both>
      </>
    case 'field':
      return <>
        <Both><Piece d={sleeve(15, 574, 2)} w={w} folds={SLEEVE_FOLDS}><Seam d="M106 556L148 548" c={s} /></Piece></Both>
        {two(panel(13, 662, 0.7, 12), <>
          <path d="M32 338h42v46h-42zM30 530h52v62h-52z" fill={w.color} stroke={s} strokeWidth="1.3" />
          <path d="M30 334h46v12l-23 8-23-8zM28 524h56v14l-28 9-28-9z" fill={w.color} stroke={s} strokeWidth="1.3" />
          <Seam d="M14 474L96 468" c={s} w={2} /><Seam d="M18 300L18 660" c={s} />
          {[320, 390, 440, 520, 590].map((y) => <circle key={y} cx="16" cy={y} r="3.2" fill={shade(w.color, -0.5)} />)}
        </>)}
        <Both><Piece d={shape([[24, 214], [40, 222]], [[60, 260], [36, 296]], [[20, 268], [20, 240]])} w={w} /></Both>
      </>
    case 'blazer':
    default: {
      const coat = w.type === 'coat', hem = coat ? 900 : 654
      return <>
        <Both><Piece d={sleeve(coat ? 17 : 12, 582, 2)} w={w} folds={SLEEVE_FOLDS}>{[546, 556, 566].map((y) => <circle key={y} cx={136 + (y - 546) * 0.14 + (coat ? 6 : 1)} cy={y} r="2" fill={s} />)}</Piece></Both>
        {two(panel(coat ? 15 : 9, hem, coat ? 0.6 : 0.25, coat ? 14 : 12, coat ? 18 : 0), <>
          <path d={coat ? 'M40 566L86 560 88 574 42 580z' : 'M36 540L80 534 81 545 37 551z'} fill={w.color} stroke={s} strokeWidth="1.3" />
          {(coat ? [470, 540] : [452, 496]).map((y) => <circle key={y} cx="24" cy={y} r="4" fill={shade(w.color, -0.45)} />)}
        </>, coat ? 'M56 480C66 620 60 740 70 890M34 600C40 720 34 800 38 895' : folds)}
        <Both><Piece d={shape([[24, 216], [38, 226]], [[66, 302], [52, 314], [58, 332]], [[38, 400], [14, 446]], [[14, 320], [20, 256]])} w={w}><Seam d="M52 314L34 300" c={s} dash={false} /></Piece></Both>
        {coat && thread !== s && <Both><Piece d={shape([[14, 462], [92, 454]], [[94, 482], [14, 490]])} w={{ ...w, color: thread }} /></Both>}
      </>
    }
  }
}

function Bottom({ w }: { w: Worn }) {
  const s = shade(w.color, isDark(w.color) ? 0.34 : -0.35)
  const st = w.fabric === 'denim' ? '#f0a35a' : s
  const pleats = (hemW: number, end: number) => Array.from({ length: 11 }, (_, i) => { const k = -1 + i / 5; return `M${k * 60} 480Q${k * 84} 580 ${k * hemW * 0.96} ${end}` }).join('')
  if (w.type === 'mini' || w.type === 'midi') {
    const [hw, end] = w.type === 'mini' ? [122, 742] : [118, 960]
    return <Piece d={skirt(hw, end)} w={w} folds={pleats(hw, end)}><Seam d="M-65 486Q0 494 65 486" c={s} dash={false} /></Piece>
  }
  const spec: Partial<Record<FitType, [number, number, number, number]>> = {
    skinny: [2, 2, 3, 1096], straight: [4, 8, 16, 1108], bootcut: [4, 6, 26, 1122], wide: [8, 26, 50, 1136], chino: [6, 9, 8, 1084], jogger: [12, 18, 12, 1076], shorts: [9, 26, 26, 752],
  }
  const [h, k, m, end] = spec[w.type] ?? spec.straight!
  return <>
    <Piece d={trousers(h, k, m, end)} w={w} folds={w.type === 'shorts' ? 'M10 640C30 656 52 660 78 648M-10 640C-30 656-52 660-78 648' : LEG_FOLDS}>
      <Seam d="M-66 486Q0 494 66 486" c={st} />
      <Seam d="M0 492L0 628M0 492M14 492Q16 560 2 584" c={st} />
      <Both><Seam d="M30 492Q40 520 74 522" c={st} />{w.fabric === 'denim' && <Seam d={`M79 540Q92 600 ${w.type === 'shorts' ? '100 740' : '80 760'}`} c={st} o={0.5} />}<Seam d="M28 476l0 16M52 474l0 16" c={s} dash={false} w={4} o={0.7} /></Both>
      <circle cx="0" cy="480" r="4" fill={w.fabric === 'denim' ? '#c98a4a' : s} />
    </Piece>
    {w.type === 'jogger' && <>
      <Both><Piece d={shape([[14, 1070], [56, 1068]], [[46, 1100], [16, 1102]])} w={w}><Seam d="M22 1074l1 24M31 1074l0 24M40 1073l-1 24" c={s} dash={false} o={0.5} /></Piece></Both>
      <path d="M-5 490C-10 520-8 536-11 552M5 490C9 514 7 530 11 544" stroke="#f7f8fc" strokeWidth="3" fill="none" strokeLinecap="round" />
    </>}
    {w.type === 'shorts' && <Both><Piece d={shape([[3, 736], [99, 730]], [[100, 754], [3, 760]])} w={{ ...w, color: w.color }} ><Seam d="M5 742L98 736" c={st} /></Piece></Both>}
  </>
}

function Dress({ w }: { w: Worn }) {
  const s = shade(w.color, isDark(w.color) ? 0.3 : -0.35)
  const end = { shirtdress: 800, wrapdress: 1010, gown: 1120, minidress: 720 }[w.type as 'gown'] ?? 860
  const hw = { shirtdress: 134, wrapdress: 124, gown: 168, minidress: 116 }[w.type as 'gown'] ?? 120
  const k = (a: number) => `M${a * 44} 480Q${a * 78} 600 ${a * hw * 0.9} ${end}`
  const folds = [-1, -0.7, -0.42, -0.15, 0.12, 0.4, 0.68, 0.96].map(k).join('')
  const sleeved = w.type !== 'gown'
  const neck = w.type === 'shirtdress' ? COLLAR : w.type === 'wrapdress' ? VEE : w.type === 'gown' ? ([[-46, 240], [-30, 282], [0, 292], [30, 282], [46, 240]] as P[]) : ([[-58, 244], [-34, 272], [0, 280], [34, 272], [58, 244]] as P[])
  return <>
    {sleeved && <Both><Piece d={sleeve(8, w.type === 'wrapdress' ? 396 : 366, 9)} w={w} folds="M80 322C96 336 108 336 122 326" /></Both>}
    <Piece d={skirt(hw, end, 462)} w={w} folds={folds} />
    <Piece d={torso(3, 470, 0, neck)} w={w} folds="M-54 350C-40 390-30 410-38 455M54 350C40 390 30 410 38 455" />
    {w.type === 'shirtdress' && <>
      <Seam d={`M-7 250L-7 ${end}M7 250L7 ${end}`} c={s} o={0.5} />
      {[290, 335, 380, 425, 520, 580, 640, 700, 760].map((y) => <circle key={y} cy={y} r="3" fill="#fff" stroke={s} />)}
      <Both><Piece d={shape([[0, 250], [16, 240], [26, 220]], [[36, 228], [38, 250]], [[18, 280], [0, 250]])} w={w} /></Both>
    </>}
    {w.type === 'wrapdress' && <Seam d={`M0 300L-50 456M20 480Q50 700 42 ${end}`} c={s} dash={false} w={2} />}
    <Piece d={shape([[-66, 456], [0, 464], [66, 456]], [[67, 482], [0, 491], [-67, 482]])} w={{ ...w, color: w.accent ?? w.color, fabric: 'plain' }}>
      {w.type === 'minidress' ? null : <rect x="-11" y="460" width="22" height="28" rx="5" fill="none" stroke={w.type === 'wrapdress' ? 'none' : '#d9b06f'} strokeWidth="3.4" />}
    </Piece>
  </>
}

function Shoes({ w }: { w: Worn }) {
  const s = shade(w.color, isDark(w.color) ? 0.35 : -0.4)
  const sole = w.accent ?? '#f7f6f2'
  const upper: Record<string, P[][]> = {
    trainer: [[[14, 1108], [44, 1106]], [[50, 1136], [68, 1162], [66, 1178]], [[10, 1178], [8, 1160], [14, 1134]]],
    boot: [[[11, 1040], [50, 1038]], [[50, 1110], [56, 1140], [68, 1164], [66, 1178]], [[10, 1178], [8, 1160], [13, 1130]]],
    'dress-shoe': [[[15, 1122], [44, 1120]], [[50, 1142], [62, 1164], [60, 1180]], [[12, 1180], [10, 1162], [14, 1142]]],
    loafer: [[[14, 1136], [46, 1134]], [[54, 1150], [62, 1168], [60, 1180]], [[12, 1180], [9, 1164], [12, 1148]]],
    heel: [[[13, 1140], [50, 1138]], [[61, 1158], [59, 1178], [42, 1197]], [[30, 1197], [12, 1178], [10, 1154]]],
  }
  const d = shape(...(upper[w.type] ?? upper.trainer))
  return <Both>
    <Piece d={d} w={w} folds={w.type === 'boot' ? 'M16 1096C28 1104 40 1102 50 1094' : undefined}>
      {w.type === 'trainer' && <><path d="M8 1168Q38 1178 68 1166L67 1184Q38 1192 9 1184Z" fill={sole} stroke={s} strokeWidth="1" /><Seam d="M22 1120l18 6M40 1119l-18 8M20 1132l24 6M44 1131l-24 9" c="#fff" dash={false} w={2.4} o={0.95} /></>}
      {w.type === 'boot' && <><path d="M7 1168Q38 1180 69 1166L68 1188Q38 1194 9 1188Z" fill={shade(w.color, -0.6)} /><Seam d="M18 1062l24 5M42 1060l-24 9M18 1082l24 5M42 1080l-24 9M18 1102l26 5M44 1100l-26 9M18 1122l28 6" c="#e8c48a" dash={false} w={2.2} o={0.95} /></>}
      {w.type === 'dress-shoe' && <><path d="M10 1174Q36 1184 62 1172L61 1186Q36 1191 12 1186Z" fill="#2b1c16" /><Seam d="M13 1156Q36 1146 57 1156" c={s} /><Seam d="M22 1130l16 3M22 1138l18 3" c={s} dash={false} w={2} /></>}
      {w.type === 'loafer' && <><path d="M10 1176Q36 1186 62 1174L61 1186Q36 1190 12 1186Z" fill={shade(w.color, -0.5)} /><Seam d="M14 1152Q34 1144 56 1152" c="#d9b06f" dash={false} w={4} /></>}
    </Piece>
  </Both>
}

function Bag({ w }: { w: Worn }) {
  const s = shade(w.color, isDark(w.color) ? 0.35 : -0.4)
  const gold = '#d9b06f'
  if (w.type === 'backpack') return <><Both><path d="M50 250C64 300 66 360 78 410" fill="none" stroke={w.color} strokeWidth="15" strokeLinecap="round" /><path d="M50 250C64 300 66 360 78 410" fill="none" stroke={s} strokeWidth="1.4" strokeDasharray="4 2.6" /><rect x="56" y="324" width="18" height="11" rx="2" fill={w.accent ?? gold} transform="rotate(-8 65 330)" /></Both></>
  if (w.type === 'crossbody') return <>
    <path d="M62 246C20 340-60 460-96 560" fill="none" stroke={w.accent ?? s} strokeWidth="6" />
    <g transform="translate(-112 600) rotate(6)"><Piece d="M-46-36Q0-44 46-36L50 32Q0 42-50 32Z" w={w}><path d="M-48-38Q0-46 48-38L44 4Q0 20-44 4Z" fill={w.color} stroke={s} strokeWidth="1.4" /><rect x="-7" y="0" width="14" height="16" rx="3" fill={gold} /></Piece></g>
  </>
  return <g transform="translate(142 700)">
    <path d="M-34 0C-34-66 34-66 34 0" fill="none" stroke={w.accent ?? s} strokeWidth="7" />
    <Piece d="M-50-4Q0-10 50-4L62 84Q0 96-62 84Z" w={w}><path d="M-51-5Q0-11 51-5L46 36Q0 48-46 36Z" fill={w.color} stroke={s} strokeWidth="1.4" /><rect x="-9" y="30" width="18" height="18" rx="4" fill={gold} stroke="#8f6a2c" /><Seam d="M-54 78Q0 90 54 78" c={s} /></Piece>
  </g>
}

function Hat({ w }: { w: Worn }) {
  const s = shade(w.color, isDark(w.color) ? 0.3 : -0.35)
  if (w.type === 'beanie') return <><Piece d={shape([[-52, 108], [-50, 66], [-26, 40], [0, 34], [26, 40], [50, 66], [52, 108]])} w={w}><Seam d={Array.from({ length: 11 }, (_, i) => `M${-40 + i * 8} ${92}Q${-28 + i * 5.6} 60 ${-10 + i * 2} 40`).join('')} c={s} dash={false} o={0.35} /></Piece><Piece d={shape([[-55, 84], [0, 78], [55, 84]], [[55, 110], [0, 105], [-55, 110]])} w={w}><Seam d={Array.from({ length: 17 }, (_, i) => `M${-48 + i * 6} 84l0 22`).join('')} c={s} dash={false} o={0.35} /></Piece></>
  if (w.type === 'fedora') return <><Piece d={shape([[-44, 92], [-40, 50], [-20, 34], [0, 42], [20, 34], [40, 50], [44, 92]])} w={w} /><Piece d="M-45 76Q0 86 45 76L46 94Q0 102-46 94Z" w={{ type: 'cap', color: w.accent ?? '#171a33' }} /><Piece d={shape([[-104, 92], [-50, 88], [0, 96], [50, 88], [104, 92]], [[60, 112], [0, 118], [-60, 112]])} w={w} /></>
  return <><Piece d={shape([[-50, 102], [-49, 66], [-28, 42], [0, 36], [28, 42], [49, 66], [50, 102]])} w={w}><Seam d="M0 36L0 96M-26 43Q-34 70-32 98M26 43Q34 70 32 98" c={s} o={0.7} /><circle cy="37" r="4" fill={s} /></Piece><Piece d={shape([[-50, 98], [-24, 90], [0, 88], [24, 90], [50, 98]], [[46, 112], [0, 120], [-46, 112]])} w={w}><Seam d="M-42 108Q0 114 42 108" c={s} /></Piece></>
}

function Eyewear({ w }: { w: Worn }) {
  const lens = w.accent ?? '#22304a'
  return <g>
    {[-19, 19].map((x) => w.type === 'round'
      ? <circle key={x} cx={x} cy="129" r="15" fill={lens} fillOpacity=".86" stroke={w.color} strokeWidth="2.6" />
      : <rect key={x} x={x - 17} y="117" width="34" height="23" rx="7" fill={lens} fillOpacity=".88" stroke={w.color} strokeWidth="4" />)}
    <path d="M-5 126Q0 121 5 126M-35 125L-44 122M35 125L44 122" fill="none" stroke={w.color} strokeWidth="3" />
    <path d="M-27 124l8-5M11 124l8-5" stroke="#fff" strokeOpacity=".6" strokeWidth="2.4" strokeLinecap="round" />
  </g>
}

function Neck({ w }: { w: Worn }) {
  return <g><path d="M-25 222C-18 272-6 296 0 300C6 296 18 272 25 222" fill="none" stroke={w.color} strokeWidth="2" /><circle cy="306" r="7" fill={w.accent ?? '#fbf7ef'} stroke={w.color} strokeWidth="1.4" /></g>
}

const TORSO_SKIN: P[] = [[24, 176], [25, 206], [31, 226], [50, 239], [74, 246], [90, 259], [80, 322], [69, 390], [62, 452], [74, 520], [86, 580]]
const SKIN_PATHS = {
  arm: shape([[66, 243], [82, 248], [97, 264], [106, 292], [108, 330], [112, 372], [115, 418], [121, 452], [127, 500], [132, 550], [134, 584]], [[138, 602], [137, 622], [131, 636]], [[114, 634], [110, 616], [113, 584]], [[106, 548], [97, 500], [88, 440], [84, 396], [78, 350], [70, 310]]),
  leg: shape(LEG_OUT.slice(1), [[44, 1134], [57, 1158], [56, 1174], [36, 1180], [16, 1176], [13, 1158], [17, 1134]], [...LEG_IN].reverse(), [[0, 540]]),
  torso: shape(TORSO_SKIN, [[60, 630], [-60, 630]], mir(TORSO_SKIN)),
  head: shape([[0, 62], [24, 67], [39, 85], [43.5, 112], [42, 136], [36, 158], [24, 177], [10, 188], [0, 190], [-10, 188], [-24, 177], [-36, 158], [-42, 136], [-43.5, 112], [-39, 85], [-24, 67], [0, 62]]),
}
const FINGERS = 'M115 630L113 655M121 632L119 663M127 631L125 662M132.5 626L131 654'

/** Every visible bit of skin below the chin, lit together so there are no joins. */
function Skin({ skin }: { skin: string }) {
  const sh = shade(skin, -0.6)
  return <g filter="url(#lit-skin)">
    <Both>
      <path d={SKIN_PATHS.leg} fill={skin} />
      <path d={SKIN_PATHS.arm} fill={skin} />
      <path d={FINGERS} stroke={skin} strokeWidth="6.8" strokeLinecap="round" /><path d="M115 602Q106 614 106 636" stroke={skin} strokeWidth="8" strokeLinecap="round" fill="none" />
    </Both>
    <path d={SKIN_PATHS.torso} fill={skin} />
    <Both>
      <g fill="none" stroke={sh} strokeLinecap="round" filter="url(#soft)">
        <path d="M6 246C22 239 46 241 70 247" strokeWidth="4" strokeOpacity=".3" /><path d="M21 204C18 222 10 238 4 246" strokeWidth="4" strokeOpacity=".24" />
        <path d="M82 300C79 316 79 326 82 342" strokeWidth="5" strokeOpacity=".3" /><path d="M96 436Q104 442 112 436" strokeWidth="4" strokeOpacity=".2" />
        <path d="M24 846C30 864 46 866 54 850" strokeWidth="6" strokeOpacity=".24" /><path d="M26 812Q38 800 54 812" strokeWidth="5" strokeOpacity=".14" /><path d="M36 890Q40 980 32 1080" strokeWidth="6" strokeOpacity=".12" />
      </g>
      <path d="M118 636L116.5 656M124 637L122.5 659M129.8 634L128.5 655" stroke={sh} strokeWidth="1.3" strokeOpacity=".5" strokeLinecap="round" />
      <path d="M8 240C24 233 46 235 68 241" fill="none" stroke="#fff" strokeOpacity=".2" strokeWidth="4" filter="url(#soft)" />
    </Both>
    <path d="M-24 178C-16 204 16 204 24 178L25 200C14 222-14 222-25 200Z" fill={sh} fillOpacity=".3" filter="url(#soft)" />
  </g>
}

/** Small seeded generator, so hair looks the same on every render. */
function rng(seed: number) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 } }
function strands(n: number, seed: number, f: (t: number, r: () => number) => string) {
  const r = rng(seed), out = ['', '', '']
  for (let i = 0; i < n; i++) out[i % 3] += f(i / (n - 1), r)
  return out
}
const SWEPT = [-1, 1].map((k) => strands(90, 11 + k, (t, r) => { const y = 50 + t * 40; return `M${(4 + r() * 3) * (k > 0 ? 1 : 0.4)} ${(y - 2).toFixed(1)}C${k * (18 + 10 * (1 - t))} ${(y - 4 + t * 8).toFixed(1)} ${(k * (50 - t * 10)).toFixed(1)} ${(78 + t * 14).toFixed(1)} ${(k * (51 - t * 11 + r() * 2)).toFixed(1)} ${(140 + r() * 8).toFixed(1)}` }))
const PULLED = strands(150, 7, (t, r) => { const a = Math.PI * (0.02 + t * 0.96), x = -46 * Math.cos(a), y = 128 - 42 * Math.sin(a); return `M${x.toFixed(1)} ${(y + r() * 4).toFixed(1)}C${(x * 1.06).toFixed(1)} ${(y - 22).toFixed(1)} ${(x * 0.7).toFixed(1)} ${(58 - r() * 6).toFixed(1)} ${(x * 0.14).toFixed(1)} ${(46 + r() * 4).toFixed(1)}` })
const FALLING = strands(170, 23, (t, r) => { const x = -60 + t * 120, j = r() * 5; return `M${(x * 0.72).toFixed(1)} 70C${(x * 0.96 + j).toFixed(1)} 130 ${(x * 1.05 - j).toFixed(1)} 200 ${(x + j).toFixed(1)} ${(296 + r() * 30).toFixed(0)}` })
const COIL = strands(64, 31, (t, r) => { const a = t * 6.28 * 5, k = 6 + r() * 21; return `M${(Math.cos(a) * k).toFixed(1)} ${(36 + Math.sin(a) * k * 0.86).toFixed(1)}q${(-Math.sin(a) * 12).toFixed(1)} ${(Math.cos(a) * 10).toFixed(1)} ${(-Math.sin(a) * 15 - Math.cos(a) * 6).toFixed(1)} ${(Math.cos(a) * 11 - Math.sin(a) * 6).toFixed(1)}` })
/** A cloud of small curls: [x, y, radius, tone]. */
const curlCloud = (seed: number, n: number, back: boolean) => { const r = rng(seed); return Array.from({ length: n }, () => { const a = back ? r() * 6.283 : Math.PI * (1.02 + r() * 0.96), k = back ? 0.55 + r() * 0.45 : 0.72 + r() * 0.34; return [Math.cos(a) * 62 * k, (back ? 118 : 112) + Math.sin(a) * (back ? 74 : 68) * k, 4 + r() * 4, r()] as const }) }
const CURLS_BACK = curlCloud(5, 380, true), CURLS_FRONT = curlCloud(9, 260, false)

function Hair({ d, color, lines }: { d: string; color: string; lines: string[][] }) {
  const id = useId().replace(/[^a-z0-9]/gi, '')
  const tones = [shade(color, 0.26), shade(color, -0.45), shade(color, 0.1)]
  return <g filter="url(#lit-hair)"><clipPath id={`h${id}`}><path d={d} /></clipPath><path d={d} fill={color} />
    <g clipPath={`url(#h${id})`} fill="none" strokeLinecap="round">{lines.map((g, k) => g.map((l, i) => <path key={`${k}${i}`} d={l} stroke={tones[i]} strokeWidth={i === 1 ? 1.1 : 0.8} strokeOpacity={i === 1 ? 0.6 : 0.5} />))}</g></g>
}
function Curls({ list, color, min = -999 }: { list: typeof CURLS_BACK; color: string; min?: number }) {
  return <g filter="url(#lit-hair)">{list.filter(([, y]) => y > min).map(([x, y, r, t], i) => <g key={i}><circle cx={x} cy={y} r={r} fill={shade(color, t > 0.5 ? (t - 0.5) * 0.22 : (t - 0.5) * 0.5)} /><path d={`M${x - r * 0.6} ${y}a${r * 0.6} ${r * 0.6} 0 1 1 ${r * 0.9} ${r * 0.45}`} fill="none" stroke={shade(color, t > 0.5 ? 0.28 : -0.5)} strokeOpacity=".5" strokeWidth=".9" /></g>)}</g>
}

function Face({ body, hat }: { body: Body; hat: boolean }) {
  const id = useId().replace(/[^a-z0-9]/gi, ''), s = body.skin
  const deep = s === SKINS[3] || s === SKINS[4]
  const sh = shade(s, -0.62), lip = mix(s, deep ? '#7c2430' : '#b8404a', 0.58), brow = mix(body.hairColor, '#2a1a14', 0.45)
  const hair = body.hairColor
  return <>
    <g filter="url(#lit-face)">
      <Both><path d="M41 118C49 113 52 124 49 135C47 145 43 148 40 146Z" fill={shade(s, -0.08)} /></Both>
      <path d={SKIN_PATHS.head} fill={s} />
      <clipPath id={`f${id}`}><path d={SKIN_PATHS.head} /></clipPath>
      <g clipPath={`url(#f${id})`}>
        <g filter="url(#soft)">
          <Both>
            <ellipse cx="20" cy="125" rx="13" ry="7.5" fill={sh} fillOpacity=".2" />
            <path d="M44 132C38 150 28 162 22 168C34 166 42 156 46 144Z" fill={sh} fillOpacity=".26" />
            <ellipse cx="26" cy="146" rx="9" ry="5.5" fill={deep ? '#9a3a30' : '#e0685c'} fillOpacity=".17" />
            <path d="M44 84C40 96 40 108 43 120L50 110Z" fill={sh} fillOpacity=".3" />
            <ellipse cx="25" cy="139" rx="8" ry="3" fill="#fff" fillOpacity={deep ? 0.1 : 0.2} />
          </Both>
          <path d="M6.5 122C5 136 9 144 9.5 152L5 155C5 142 3 134 4.5 122Z" fill={sh} fillOpacity=".3" /><path d="M-7 121C-6 134-8 146-9 152L-6 154C-5 144-4 134-4.5 122Z" fill={sh} fillOpacity=".14" />
          <ellipse cx="0" cy="157" rx="9" ry="2.6" fill={sh} fillOpacity=".36" /><ellipse cx="0" cy="179.5" rx="9" ry="2.6" fill={sh} fillOpacity=".28" />
          <path d="M-1 116L-.5 146" stroke="#fff" strokeOpacity={deep ? 0.2 : 0.36} strokeWidth="3" strokeLinecap="round" /><circle cx="-.5" cy="149" r="3" fill="#fff" fillOpacity={deep ? 0.18 : 0.3} />
          <ellipse cx="-4" cy="94" rx="18" ry="8" fill="#fff" fillOpacity={deep ? 0.07 : 0.14} /><ellipse cx="0" cy="185" rx="7" ry="3" fill="#fff" fillOpacity=".12" />
        </g>
      </g>
    </g>
    <Both>
      <clipPath id={`e${id}`}><path d="M11 129.500C14 124.8 23 123 29 128.200C25 132.6 16 133.2 11 129.500Z" /></clipPath>
      <g clipPath={`url(#e${id})`}><path d="M9 121H31V135H9Z" fill="#efe8e4" /><circle cx="20" cy="128" r="4.3" fill={deep ? '#3a2218' : '#5a3d28'} /><circle cx="20" cy="128.8" r="2.6" fill={deep ? '#553424' : '#7d5a3a'} fillOpacity=".7" /><circle cx="20" cy="128" r="1.9" fill="#0d0808" /><path d="M9 121H31V126.400Q20 123.5 9 128Z" fill="#1c0f0c" fillOpacity=".34" /></g>
      <circle cx="21.4" cy="126.6" r=".95" fill="#fff" />
      <path d="M10.4 129.900C14 124.4 23.5 122.4 30.8 127.400C24 124.8 15.5 126 10.4 129.900Z" fill="#150c0b" /><path d="M28.5 126.400L32.2 125.200L29.6 128.200Z" fill="#150c0b" />
      <path d="M12 123.600C16 120.4 24 119.6 30 122.8" fill="none" stroke={sh} strokeOpacity=".5" strokeWidth=".9" /><path d="M12 131.200Q20 135 28.5 129.6" fill="none" stroke={sh} strokeOpacity=".35" strokeWidth=".8" />
      <path d="M9 116.800C15 112.6 24 111 33 116C25 113.8 16 115.4 9.4 119.400Z" fill={brow} fillOpacity=".78" /><path d="M10 118l2-3M13 116.600l2.2-3M16.5 115.500l2.4-2.800M20 114.700l2.6-2.300M24 114.300l2.7-1.7" stroke={brow} strokeOpacity=".7" strokeWidth=".8" strokeLinecap="round" />
      <path d="M2.8 153.800Q5 151.9 6.8 153.900Q5 155 2.8 153.800Z" fill="#1c0d0a" fillOpacity=".6" /><path d="M8 148.500Q10.2 151.5 7.8 154" fill="none" stroke={sh} strokeOpacity=".4" strokeWidth=".9" />
    </Both>
    <path d="M-13.5 166.200C-8 165-3.5 162.6 0 164.300C3.5 162.6 8 165 13.5 166.200C8 168.8 3 168.4 0 168.800C-3 168.4-8 168.8-13.5 166.200Z" fill={shade2(lip)} />
    <path d="M-13.5 166.200C-8 168.8-3 168.4 0 168.800C3 168.4 8 168.8 13.5 166.200C9 174.6 4 176 0 176C-4 176-9 174.6-13.5 166.200Z" fill={lip} />
    <path d="M-13 167.800C-7 169-3 168.3 0 168.900C3 168.3 7 168.8 13 166.3" fill="none" stroke="#3a1012" strokeOpacity=".6" strokeWidth=".9" /><ellipse cx="-1" cy="172" rx="5" ry="1.3" fill="#fff" fillOpacity=".26" />
    {body.hair === 'curls' ? <Curls list={CURLS_FRONT} color={hair} min={hat ? 92 : -999} />
      : body.hair === 'bun' ? <Hair color={hair} lines={[PULLED]} d={shape([[-45, 126], [-49, 98], [-38, 62], [0, 46], [38, 62], [49, 98], [45, 126]], [[41, 108], [30, 90], [12, 82], [0, 81], [-12, 82], [-30, 90], [-41, 108]])} />
      : body.hair === 'crop' ? <Hair color={hair} lines={SWEPT} d={shape([[-44, 124], [-48, 92], [-37, 58], [-4, 43], [30, 52], [48, 84], [44, 124]], [[41, 104], [35, 90], [12, 82], [-16, 86], [-34, 94], [-41, 108]])} />
      : <Hair color={hair} lines={SWEPT} d={shape([[-50, 168], [-52, 104], [-38, 60], [0, 46], [38, 60], [52, 104], [50, 168]], [[43, 144], [39, 112], [24, 88], [4, 74], [-20, 88], [-38, 112], [-43, 144]])} />}
  </>
}
function HairBack({ body, hat }: { body: Body; hat: boolean }) {
  const c = shade2(body.hairColor)
  if (body.hair === 'bun') return hat ? <Hair color={body.hairColor} lines={[]} d={shape([[-32, 176], [0, 166], [32, 176], [26, 204], [0, 212], [-26, 204], [-32, 176]])} /> : <Hair color={body.hairColor} lines={[COIL]} d={shape([[0, 10], [20, 15], [29, 34], [20, 54], [0, 62], [-20, 54], [-29, 34], [-20, 15], [0, 10]])} />
  if (body.hair === 'long') return <Hair color={c} lines={[FALLING]} d={shape([[-44, 76], [-55, 140], [-63, 220], [-56, 304]], [[-34, 322], [-10, 314], [12, 324], [36, 318], [56, 302]], [[63, 220], [55, 140], [44, 76]])} />
  if (body.hair === 'curls') return <Curls list={CURLS_BACK} color={c} min={hat ? 84 : -999} />
  return null
}
const rgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255] }
const hexOf = (c: number[]) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
const shade2 = (hex: string) => hexOf(rgb(hex).map((v) => v * 0.72))
const mix = (a: string, b: string, t: number) => { const y = rgb(b); return hexOf(rgb(a).map((v, i) => v + (y[i] - v) * t)) }

/**
 * Lighting. The blurred silhouette becomes a height map, noise adds creases,
 * and one light from the upper left shades the result. Shadows keep some warmth.
 */
function Lit({ id, bulk, crease = 0, freq = '0.011 0.005', scale, warm = [0.24, 0.2, 0.26], spec = 0, shadow = 0, seed = 3 }: { id: string; bulk: number; crease?: number; freq?: string; scale: number; warm?: number[]; spec?: number; shadow?: number; seed?: number }) {
  return <filter id={id} x="-12%" y="-8%" width="124%" height="118%" colorInterpolationFilters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation={bulk} result="near" /><feGaussianBlur in="SourceAlpha" stdDeviation={bulk * 2.4} result="far" />
    <feComposite in="near" in2="far" operator="arithmetic" k1="0" k2=".45" k3=".55" k4="0" result="h0" />
    {crease > 0 && <><feTurbulence type="fractalNoise" baseFrequency={freq} numOctaves="3" seed={seed} /><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0" result="n" /></>}
    {crease > 0 && <feComposite in="h0" in2="n" operator="arithmetic" k1={crease} k2={1 - crease * 0.5} k3="0" k4="0" />}{crease > 0 && <feGaussianBlur stdDeviation="2.4" result="h" />}
    <feDiffuseLighting in={crease > 0 ? 'h' : 'h0'} surfaceScale={scale} diffuseConstant="1.2" lightingColor="#fff"><feDistantLight azimuth="222" elevation="56" /></feDiffuseLighting><feGaussianBlur stdDeviation={crease > 0 ? 1.8 : 0.9} />
    <feComponentTransfer result="lum"><feFuncR type="linear" slope={1 - warm[0]} intercept={warm[0]} /><feFuncG type="linear" slope={1 - warm[1]} intercept={warm[1]} /><feFuncB type="linear" slope={1 - warm[2]} intercept={warm[2]} /></feComponentTransfer>
    <feBlend in="SourceGraphic" in2="lum" mode="multiply" /><feComposite in2="SourceAlpha" operator="in" result="lit" />
    {spec > 0 && <><feSpecularLighting in={crease > 0 ? 'h' : 'h0'} surfaceScale={scale} specularConstant={spec} specularExponent="16" lightingColor="#fff"><feDistantLight azimuth="235" elevation="48" /></feSpecularLighting><feGaussianBlur stdDeviation="1.4" /><feComposite in2="SourceAlpha" operator="in" result="sp" /><feBlend in="sp" in2="lit" mode="screen" result="lit" /></>}
    {shadow > 0 && <><feGaussianBlur in="SourceAlpha" stdDeviation="4" /><feOffset dx="2" dy="5" /><feComponentTransfer result="cast"><feFuncA type="linear" slope={shadow} /><feFuncR type="linear" slope="0" /><feFuncG type="linear" slope="0" /><feFuncB type="linear" slope="0" /></feComponentTransfer><feMerge><feMergeNode in="cast" /><feMergeNode in="lit" /></feMerge></>}
  </filter>
}

function Defs() {
  return <defs>
    <Lit id="lit-cloth" bulk={8} crease={0.75} scale={36} shadow={0.2} />
    <Lit id="lit-knit" bulk={10} crease={0.45} scale={32} shadow={0.2} seed={8} />
    <Lit id="lit-leather" bulk={7} crease={1} freq="0.02 0.009" scale={36} spec={0.45} shadow={0.3} seed={5} />
    <Lit id="lit-skin" bulk={6} scale={24} warm={[0.46, 0.26, 0.2]} />
    <Lit id="lit-face" bulk={9} scale={28} warm={[0.46, 0.26, 0.2]} shadow={0.22} />
    <Lit id="lit-hair" bulk={7} scale={16} spec={0.14} />
    <filter id="soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2" /></filter>
    <filter id="blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.6" /></filter>
    <pattern id="weave-denim" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(28) scale(.6)"><path d="M0 0V4" stroke="#fff" strokeOpacity=".2" strokeWidth="1.3" /><path d="M2 0V4" stroke="#0a0d2b" strokeOpacity=".16" strokeWidth="1" /></pattern>
    <pattern id="weave-knit" width="10" height="9" patternUnits="userSpaceOnUse"><path d="M0 0L5 6L10 0M0 9L5 15L10 9" fill="none" stroke="#0a0d2b" strokeOpacity=".22" strokeWidth="1.8" /><path d="M0 2.500L5 8.500L10 2.5" fill="none" stroke="#fff" strokeOpacity=".2" strokeWidth="1.2" /></pattern>
    <pattern id="weave-check" width="34" height="34" patternUnits="userSpaceOnUse"><path d="M0 8H34M8 0V34" stroke="currentColor" strokeOpacity=".7" strokeWidth="7" /><path d="M0 24H34M24 0V34" stroke="currentColor" strokeOpacity=".55" strokeWidth="2" /></pattern>
    <pattern id="weave-stripe" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M5 0V20" stroke="currentColor" strokeOpacity=".85" strokeWidth="8" /></pattern>
    <pattern id="weave-pinstripe" width="13" height="13" patternUnits="userSpaceOnUse"><path d="M5 0V13" stroke="currentColor" strokeOpacity=".85" strokeWidth="1.8" /></pattern>
    <pattern id="weave-dots" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.8" fill="currentColor" /><circle cx="13" cy="13" r="1.8" fill="currentColor" /></pattern>
    <pattern id="weave-floral" width="44" height="44" patternUnits="userSpaceOnUse"><g fill="currentColor"><circle cx="10" cy="8" r="4" /><circle cx="15" cy="13" r="4" /><circle cx="5" cy="13" r="4" /><circle cx="10" cy="17" r="4" /><circle cx="33" cy="31" r="3" /><circle cx="37" cy="35" r="3" /><circle cx="29" cy="35" r="3" /><circle cx="33" cy="38" r="3" /></g><path d="M24 12q6 2 6 8M12 32q-2 6 4 8" stroke="currentColor" fill="none" strokeWidth="1.6" /></pattern>
    <pattern id="weave-pleat" width="15" height="15" patternUnits="userSpaceOnUse"><path d="M3 0V15" stroke="#0a0d2b" strokeOpacity=".18" strokeWidth="3" /><path d="M8 0V15" stroke="#fff" strokeOpacity=".3" strokeWidth="2" /></pattern>
  </defs>
}

const FROM: Record<Slot, [number, number]> = { hat: [0, -160], eyewear: [200, 0], neck: [0, -120], top: [-420, 0], dress: [420, 0], outer: [420, 0], bottom: [420, 0], belt: [-300, 0], shoes: [-420, 0], bag: [420, 0], wrist: [300, 0] }

interface FigureProps { outfit: Outfit; body?: Body; tucked?: boolean; className?: string; still?: boolean; title?: string; figureRef?: Ref<HTMLDivElement> }

/**
 * Each slot is its own SVG stacked in one box. The lighting filters are costly to
 * paint, so a garment is painted once and the browser only moves the finished layer.
 */
export function Figure({ outfit, body: given = defaultBody, tucked, className, still, title = 'Fitting-room figure', figureRef }: FigureProps) {
  const like: Partial<Record<Hair, Hair>> = { wavy: 'long', bob: 'long', ponytail: 'bun', short: 'crop', textured: 'crop' }, body = { ...given, hair: like[given.hair] ?? given.hair }
  const scale = { slim: 0.94, regular: 1, full: 1.1 }[body.build]
  const sheet = (children: ReactNode, defs?: ReactNode) => <svg viewBox="0 0 600 1240" aria-hidden className="absolute inset-0 h-full w-full" style={{ overflow: 'visible' }}>{defs}<g transform={`translate(300 0) scale(${scale} 1)`}>{children}</g></svg>
  const layer = (slot: Slot, node: (w: Worn) => ReactNode) => {
    const w = outfit[slot]
    if (still) return w ? <div key={slot} className="absolute inset-0">{sheet(node(w))}</div> : null
    const [x, y] = FROM[slot]
    return <AnimatePresence key={slot}>
      {w && <motion.div key={w.type + w.color + (w.fabric ?? '')} className="absolute inset-0" style={{ willChange: 'transform' }} initial={{ x, y, opacity: 0 }} animate={{ x: 0, y: 0, opacity: 1 }} exit={{ x: -x, y, opacity: 0, transition: { duration: 0.24 } }} transition={{ type: 'spring', stiffness: 190, damping: 24 }}>{sheet(node(w))}</motion.div>}
    </AnimatePresence>
  }
  const under: Worn = { type: 'tee', color: '#c9cfdf' }
  const top = layer('top', (w) => <Top w={w} />), bottom = layer('bottom', (w) => <Bottom w={w} />), hat = !!outfit.hat
  return (
    <div ref={figureRef} role="img" aria-label={title} className={`relative ${className ?? ''}`} style={{ aspectRatio: '600 / 1240' }}>
      {sheet(<>
        <HairBack body={body} hat={hat} />
        <Skin skin={body.skin} />
        {!outfit.dress && <>
          <Piece d={shape([[-36, 244], [-30, 290], [0, 306], [30, 290], [36, 244]], [[50, 246]], [[62, 300], [78, 330], [70, 390], [63, 452], [75, 520], [80, 548]], [[-80, 548], [-75, 520], [-63, 452], [-70, 390], [-78, 330], [-62, 300]], [[-50, 246]])} w={under} />
          <Piece d={trousers(1.5, 4, 4, 712, 500)} w={under} />
        </>}
      </>, <><Defs /><ellipse cx="300" cy="1186" rx="150" ry="16" fill="#0a0d2b" fillOpacity=".22" filter="url(#blur)" /></>)}
      {layer('shoes', (w) => <Shoes w={w} />)}
      {layer('dress', (w) => <Dress w={w} />)}
      {tucked ? <>{top}{bottom}</> : <>{bottom}{top}</>}
      {layer('belt', (w) => <g><Piece d={shape([[-66, 470], [0, 477], [66, 470]], [[67, 486], [0, 493], [-67, 486]])} w={w} /><rect x="-12" y="470" width="24" height="25" rx="4" fill="none" stroke={w.accent ?? '#d9dbe2'} strokeWidth="4" /></g>)}
      {layer('neck', (w) => <Neck w={w} />)}
      {layer('outer', (w) => <Outer w={w} />)}
      {layer('wrist', (w) => <g transform="translate(-123 594) rotate(8)"><rect x="-13" y="-9" width="26" height="18" rx="4" fill={w.color} /><circle r="12" fill="#fff" stroke={w.accent ?? '#d9a08a'} strokeWidth="3.4" /><path d="M0-6V0L4 3" stroke="#1b1f3d" strokeWidth="1.6" fill="none" /></g>)}
      <div className="absolute inset-0" style={{ willChange: 'transform' }}>{sheet(<Face body={body} hat={hat} />)}</div>
      {layer('eyewear', (w) => <Eyewear w={w} />)}
      {layer('hat', (w) => <Hat w={w} />)}
      {layer('bag', (w) => <Bag w={w} />)}
    </div>
  )
}
