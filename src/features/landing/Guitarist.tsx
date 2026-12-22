import { type Point, smooth } from './pencil'

/*
 * Una persona sentada en el suelo toca la guitarra con audífonos y los ojos cerrados. Línea limpia,
 * de un solo grosor, como las manos de la práctica; rojo solo en lo que suena. Es decorativa.
 */

/** Pasa puntos de la guitarra (x hacia el clavijero, 0 = boca) al dibujo. */
const TILT = (-13 * Math.PI) / 180
const HOLE: Point = [350, 562]
const onGuitar = ([x, y]: Point): Point => [
  HOLE[0] + x * Math.cos(TILT) - y * Math.sin(TILT),
  HOLE[1] + x * Math.sin(TILT) + y * Math.cos(TILT),
]
const guitar = (points: Point[]) => points.map(onGuitar)
const straight = (points: Point[]) => `M${points.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}`
const segment = (a: Point, b: Point) => straight(guitar([a, b]))

const HEAD_TILT = (7 * Math.PI) / 180
const HEAD: Point = [436, 178]
const head = (points: Point[]) =>
  points.map(([x, y]): Point => [
    HEAD[0] + x * Math.cos(HEAD_TILT) - y * Math.sin(HEAD_TILT),
    HEAD[1] + x * Math.sin(HEAD_TILT) + y * Math.cos(HEAD_TILT),
  ])

const ellipse = (rx: number, ry: number, cx = 0, cy = 0): Point[] =>
  Array.from({ length: 12 }, (_, i) => [cx + rx * Math.cos((i * Math.PI) / 6), cy + ry * Math.sin((i * Math.PI) / 6)])

/** Figura cerrada: el papel tapa lo que queda detrás. */
function Shape({ d, className = '' }: { d: string; className?: string }) {
  return (
    <g className={className}>
      <path className="pen-paper" d={d} />
      <path className="pen-line" d={d} />
    </g>
  )
}

const torso = smooth([[392, 304], [330, 318], [262, 336], [240, 380], [262, 520], [290, 700], [440, 740], [580, 700], [598, 560], [604, 400], [570, 340], [510, 316], [470, 304]])
const neck = smooth([[398, 240], [398, 240], [400, 290], [388, 312], [430, 334], [474, 314], [464, 290], [466, 240], [466, 240]])
const collar = smooth([[382, 300], [398, 326], [432, 340], [464, 330], [482, 302], [490, 310], [470, 342], [432, 354], [392, 338], [374, 308]])

const hairBack = smooth(head([[-84, -50], [-98, 10], [-104, 70], [-96, 122], [-60, 140], [0, 128], [60, 134], [92, 116], [98, 60], [92, 0], [80, -60], [0, -110]]))
const face = smooth(head([[-78, -30], [-75, 24], [-58, 70], [-26, 100], [10, 112], [42, 98], [66, 66], [76, 22], [78, -30], [50, -90], [-40, -90]]))
const hairFront = smooth(
  head([[-80, 34], [-80, 34], [-96, -20], [-88, -76], [-44, -118], [10, -124], [60, -104], [90, -58], [92, -6], [80, 34], [80, 34], [76, -14], [58, -48], [26, -72], [26, -72], [2, -44], [-34, -26], [-66, -14]]),
)
const band = smooth(head([[-93, 2], [-96, -62], [-60, -116], [2, -138], [62, -118], [96, -62], [92, 2]]), false)
const cups = [smooth(head(ellipse(19, 33, -91, 18))), smooth(head(ellipse(16, 31, 89, 16)))]
const features = [
  [[-42, 4], [-34, 12], [-20, 14], [-8, 8]],
  [[34, 8], [44, 14], [56, 12], [64, 4]],
  [[-46, -18], [-30, -26], [-12, -22]],
  [[36, -22], [50, -26], [66, -18]],
  [[20, 14], [26, 36], [12, 42]],
  [[-10, 66], [12, 76], [38, 64]],
]
  .map((points) => smooth(head(points as Point[]), false))
  .join('')

const HALF: Point[] = [[136, -52], [124, -92], [88, -114], [42, -114], [-4, -102], [-48, -103], [-100, -130], [-164, -150], [-228, -136], [-274, -88], [-292, -28]]
const bodyPoints = guitar([...HALF, ...HALF.map(([x, y]): Point => [x, -y]).reverse()])
const body = smooth(bodyPoints)
const side = smooth(bodyPoints.map(([x, y]): Point => [x + 15, y + 15]))
const hole = smooth(guitar(ellipse(43, 43)))
const rosette = smooth(guitar(ellipse(57, 57)))
const bridge = straight(guitar([[-190, -50], [-168, -50], [-168, 50], [-190, 50]])) + 'Z'
const saddle = segment([-178, -50], [-178, 50])
const NUT = 440
const fingerboard = straight(guitar([[40, -28], [NUT, -24], [NUT, 24], [40, 28]])) + 'Z'
const frets = Array.from({ length: 14 }, (_, i) => NUT - 700 * (1 - 2 ** (-(i + 1) / 12)))
  .map((x) => segment([x, -25], [x, 25]))
  .join('')
const headstock = smooth(
  guitar([[NUT, -24], [NUT, -24], [466, -38], [540, -42], [600, -40], [600, -40], [612, -18], [606, 0], [612, 18], [600, 40], [600, 40], [540, 42], [466, 38], [NUT, 24], [NUT, 24]]),
)
const slots = [-20, 20].map((y) => smooth(guitar([[476, y - 8], [530, y - 9], [582, y - 8], [590, y], [582, y + 8], [530, y + 9], [476, y + 8], [467, y]]))).join('')
const rollers = [492, 528, 564].map((x) => [-20, 20].map((y) => segment([x, y - 8], [x, y + 8])).join('')).join('')
const pegs = [492, 528, 564].flatMap((x) => [-51, 51].map((y) => smooth(guitar(ellipse(8, 8, x, y)))))
const STRINGS = [-20, -12, -4, 4, 12, 20]

const leftSleeve = smooth([[552, 334], [604, 354], [632, 410], [642, 500], [648, 578], [648, 578], [662, 566], [662, 566], [700, 574], [736, 600], [736, 600], [708, 650], [660, 694], [614, 704], [576, 678], [558, 600], [550, 460]])
const leftPalm = smooth(guitar([[300, 40], [306, 20], [390, 16], [404, 34], [398, 62], [378, 90], [362, 124], [334, 132], [310, 110], [304, 72]]))
const finger = (x: number, tip: number, lean = 0) =>
  smooth(guitar([[x - 10, 42], [x - 11 + lean / 2, 14], [x - 9 + lean, tip + 8], [x + lean, tip], [x + 9 + lean, tip + 8], [x + 11 + lean / 2, 14], [x + 11, 42]]))
const leftFingers = [finger(314, 0, -5), finger(337, -8, -2), finger(360, -14, 1), finger(384, -10, 5)]

const rightSleeve = smooth([[262, 334], [212, 358], [146, 426], [86, 486], [80, 522], [112, 546], [210, 546], [304, 536], [304, 536], [300, 490], [300, 490], [232, 484], [196, 472], [196, 472], [246, 436], [288, 398], [306, 356]])
const rightPalm = smooth([[298, 496], [340, 490], [382, 500], [408, 522], [402, 548], [360, 556], [320, 546], [300, 530]])
const plucking = (x: number, y: number) => smooth([[x - 11, y], [x + 9, y - 2], [x + 16, y + 20], [x + 10, y + 42], [x, y + 45], [x - 3, y + 24]])
const rightFingers = [plucking(346, 546), plucking(367, 545), plucking(388, 540)]
const rightThumb = smooth([[376, 502], [404, 506], [432, 522], [440, 536], [430, 542], [404, 536], [382, 526]])

const farLeg = smooth([[340, 716], [220, 706], [128, 724], [84, 772], [92, 832], [160, 868], [300, 874], [460, 872], [650, 876], [650, 876], [656, 820], [656, 820], [520, 780]])
const farShoe = smooth([[640, 822], [676, 818], [716, 838], [772, 848], [792, 866], [784, 882], [720, 886], [640, 884], [630, 850]])
const nearLeg = smooth([[430, 716], [560, 676], [700, 640], [800, 628], [868, 656], [888, 712], [860, 764], [760, 800], [610, 836], [478, 866], [478, 866], [454, 804], [454, 804], [420, 770]])
const nearShoe = smooth([[470, 802], [440, 800], [404, 822], [344, 838], [318, 858], [324, 878], [400, 886], [484, 872], [494, 836]])

/** Pliegues y costuras: pocos, para que el dibujo siga limpio. */
const folds = [
  [[456, 802], [580, 772], [700, 728], [760, 696]],
  [[852, 690], [838, 720], [812, 740]],
  [[112, 778], [136, 806], [176, 822]],
  [[560, 628], [586, 636], [610, 628]],
  [[590, 420], [580, 450], [582, 480]],
  [[122, 500], [150, 512], [184, 508]],
  [[280, 396], [272, 414], [280, 436]],
  [[520, 390], [532, 420], [530, 450]],
]
  .map((points) => smooth(points as Point[], false))
  .join('')
const cuffs = 'M288 491L291 537M655 578C684 580 706 592 725 614M466 801L491 862M644 822L638 875'
const shoeLines = 'M322 868C380 872 440 868 488 856M428 806L440 824M414 814L426 832M640 874C700 878 750 876 790 868M690 826L682 844M706 834L696 850'

export function Guitarist({ className = '', tracking = false }: { className?: string; tracking?: boolean }) {
  return (
    <svg className={`guitarist ${className}`} viewBox="50 20 920 880" aria-hidden="true" focusable="false">
      <path className="pen-line is-fine" d="M56 888H930" />
      <path className="pen-solid player-head" d={hairBack} />
      <Shape d={neck} />
      <Shape d={torso} />
      <Shape d={collar} />
      <g className="player-head">
        <Shape d={face} />
        <path className="pen-line" d={features} />
        <path className="pen-solid" d={hairFront} />
        <path className="pen-band is-edge" d={band} />
        <path className="pen-band" d={band} />
        {cups.map((d) => (
          <Shape key={d} d={d} className="is-red" />
        ))}
      </g>

      <Shape d={farShoe} />
      <Shape d={farLeg} />
      <g className="player-foot">
        <Shape d={nearShoe} />
      </g>
      <Shape d={nearLeg} />

      <Shape d={side} />
      <Shape d={body} />
      <path className="pen-line is-fine" d={rosette} />
      <path className="pen-solid" d={hole} />
      <Shape d={leftPalm} />
      <Shape d={leftSleeve} />
      <Shape d={fingerboard} />
      <path className="pen-line is-fine" d={frets} />
      {pegs.map((d) => (
        <Shape key={d} d={d} />
      ))}
      <Shape d={headstock} />
      <path className="pen-line is-fine" d={slots + rollers} />
      {STRINGS.map((y, i) => (
        <path key={y} className={i === 3 ? 'player-string is-on' : 'player-string'} d={segment([-178, y], [NUT, y * 0.88])} />
      ))}
      <Shape d={bridge} />
      <path className="pen-line is-fine" d={saddle} />
      {leftFingers.map((d, i) => (
        <Shape key={d} d={d} className={i === 3 ? 'is-red' : ''} />
      ))}

      <g className="player-strum">
        {rightFingers.map((d, i) => (
          <Shape key={d} d={d} className={i === 2 ? 'is-red' : ''} />
        ))}
        <Shape d={rightPalm} />
        <Shape d={rightThumb} />
      </g>
      <Shape d={rightSleeve} />
      <path className="pen-line is-fine" d={folds + cuffs + shoeLines} />

      {tracking && (
        <g className="player-track">
          <rect x="640" y="430" width="136" height="150" rx="14" />
          <rect x="290" y="474" width="164" height="132" rx="14" />
        </g>
      )}
    </svg>
  )
}
