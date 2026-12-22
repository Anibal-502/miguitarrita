import { useId } from 'react'
import { type PluckFinger, type Plucks, suggestPlucks } from '../../core/pluck'
import type { Finger, NoteEvent, StringNumber } from '../../core/types'

/*
 * Las dos manos, trazadas a vector sobre las ilustraciones que aportó el autor del proyecto
 * (con permiso de uso, según indicó), sin textos, flechas ni guitarra. En rojo: el dedo que pisa
 * (izquierda), el que pulsa (derecha) y la cuerda que suena. Son apoyo visual: NowPanel
 * da nota, cuerda, traste y dedos en texto para lectores de pantalla.
 */

interface FingerArt {
  /** Superficie del dedo: tapa lo que hay detrás y es lo que se pinta de rojo. */
  area: string
  ink: string
  fine?: string
  nail: string
  label: [x: number, y: number]
  /** Solo si el dedo nace de la mano: tramo en el que el rojo aparece poco a poco. */
  fade?: [x1: number, y1: number, x2: number, y2: number]
}

/** Trazo de tinta: dos pasadas apenas corridas dan el grosor irregular de la plumilla. */
function Ink({ d }: { d: string }) {
  return (
    <>
      <path className="hand-line" d={d} />
      <path className="hand-line" d={d} transform="translate(4 3)" />
    </>
  )
}

function FingerShape({ art, active, text }: { art: FingerArt; active: boolean; text: string }) {
  const id = useId()
  return (
    <g className={active ? 'hand-finger is-active' : 'hand-finger'}>
      <path className="hand-skin" d={art.area} />
      {active && art.fade && (
        <>
          <linearGradient id={`${id}g`} gradientUnits="userSpaceOnUse" x1={art.fade[0]} y1={art.fade[1]} x2={art.fade[2]} y2={art.fade[3]}>
            <stop offset="0" stopColor="#000" />
            <stop offset="1" stopColor="#fff" />
          </linearGradient>
          <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="1700" height="1800">
            <rect width="1700" height="1800" fill={`url(#${id}g)`} />
          </mask>
        </>
      )}
      {active && <path className="hand-red" d={art.area} mask={art.fade && `url(#${id})`} />}
      {art.fine && <path className="hand-crease" d={art.fine} />}
      <Ink d={art.ink} />
      <path className="hand-nail" d={art.nail} />
      <circle className="hand-tag" cx={art.label[0]} cy={art.label[1]} r="44" />
      <text className="hand-tag-text" x={art.label[0]} y={art.label[1] + 21}>
        {text}
      </text>
    </g>
  )
}

/* ───────── Izquierda: mástil de canto, dedos arqueados sobre las cuerdas y pulgar recto detrás ───────── */

const LEFT: Record<Exclude<Finger, 0>, FingerArt & { up: number; down: number }> = {
  1: {
    area: 'M150 155C180 158 212 144 242 149C285 190 316 225 322 262C330 316 338 362 346 405C330 440 305 480 294 520C298 540 284 600 246 642C206 668 120 672 82 640C46 600 48 500 56 420C60 370 50 330 54 290C64 240 96 180 150 155Z',
    ink: 'M290 268C304 330 292 400 292 470C298 540 284 600 246 642C206 668 120 672 82 640C46 600 48 500 56 420C60 370 50 330 54 290C64 240 96 180 150 155C180 158 212 144 242 149C285 190 316 225 322 262C332 330 346 410 360 485',
    nail: 'M92 486C120 468 150 464 176 465C206 468 228 482 236 508C248 535 246 572 230 594C210 615 180 622 150 624C122 626 98 618 84 602C72 575 72 520 92 486Z',
    label: [172, 325],
    up: -34,
    down: 0,
  },
  2: {
    area: 'M450 96C470 84 505 88 535 72C560 68 585 70 600 88C636 125 640 170 655 220C680 270 678 340 684 400C690 440 706 480 708 530C706 585 690 630 648 646C610 660 560 656 528 630C486 585 470 510 464 450C462 400 462 360 452 330C444 305 430 285 424 262L388 262C384 215 396 165 425 112Z',
    ink: 'M390 330C384 290 384 215 398 168C408 140 416 124 428 110C446 96 470 90 495 87C515 84 522 72 545 71C566 70 586 74 600 88C636 125 640 170 655 220C680 270 678 340 684 400C690 440 706 480 708 530C706 585 690 630 648 646C610 660 560 656 528 630C486 585 470 510 464 450C462 400 462 360 452 330C444 305 430 285 424 262',
    fine: 'M516 236C526 224 540 218 556 220L576 222M530 230L546 238',
    nail: 'M540 406C560 394 612 392 634 406C660 430 676 480 682 520C684 552 678 572 660 584C630 600 590 604 560 604C530 602 514 590 510 562C506 520 508 440 540 406Z',
    label: [560, 320],
    up: 0,
    down: 88,
  },
  3: {
    area: 'M816 430C826 480 850 520 844 560C832 620 838 690 872 750C900 790 990 800 1024 756C1058 710 1060 620 1052 540C1046 460 1044 390 1024 330C1006 285 966 262 916 262C866 276 836 320 816 350L770 420Z',
    ink: 'M816 430C826 480 850 520 844 560C832 620 838 690 872 750C900 790 990 800 1024 756C1058 710 1060 620 1052 540C1046 460 1044 390 1024 330C1006 285 966 262 916 262C866 276 836 320 816 350C790 385 762 430 748 460',
    fine: 'M940 402L964 412',
    nail: 'M910 590C930 562 962 558 988 566C1010 580 1018 610 1022 645C1028 680 1032 715 1020 738C995 748 960 750 935 746C908 740 890 725 888 700C888 660 896 620 910 590Z',
    label: [938, 482],
    up: 0,
    down: 44,
  },
  4: {
    area: 'M1062 612C1095 588 1140 574 1180 572C1215 580 1230 592 1242 600C1290 625 1340 680 1352 740C1360 800 1320 850 1270 858C1215 855 1180 800 1168 772L1120 742C1105 700 1080 650 1062 612Z',
    ink: 'M1062 612C1095 588 1140 574 1180 572C1215 580 1230 592 1242 600C1290 625 1340 680 1352 740C1360 800 1320 850 1270 858C1215 855 1180 800 1168 740C1162 705 1166 680 1178 654',
    fine: 'M1106 694C1112 722 1130 752 1166 772',
    nail: 'M1240 690C1262 680 1290 678 1314 680C1328 700 1340 722 1350 746C1330 736 1310 724 1290 720C1270 720 1254 728 1240 726C1236 714 1236 702 1240 690Z',
    label: [1262, 786],
    up: 0,
    down: 46,
  },
}

function LeftHand({ fingers, sounding }: { fingers: Finger[]; sounding: boolean }) {
  return (
    <svg viewBox="0 30 1400 1750" className="hand-svg" focusable="false">
      {/* Pulgar, palma y muñeca, por debajo del mástil */}
      <Ink d="M112 1005C70 1015 62 1070 78 1120C95 1165 130 1195 165 1210C200 1222 235 1230 242 1245C240 1265 215 1262 180 1248M155 1205C180 1260 190 1330 215 1385C235 1430 262 1450 285 1468C305 1530 305 1580 325 1630C345 1690 360 1735 376 1768" />
      <Ink d="M385 1080C410 1130 412 1230 392 1310M402 1230C388 1265 370 1285 348 1305M1085 1290C1070 1340 1085 1400 1072 1450C1055 1510 1010 1540 1003 1590C1000 1620 998 1640 1000 1660" />
      <path className="hand-crease" d="M94 1012C96 1080 116 1140 158 1186M280 1430L288 1470M412 1135L438 1165M690 1238L706 1246M770 1200V1256M732 1480C715 1540 690 1570 655 1592M640 1620C680 1575 730 1590 835 1590" />
      <path
        className="hand-crease is-strong"
        d="M693 1200C712 1260 725 1310 725 1375M725 1415C718 1480 680 1560 632 1590C605 1605 580 1612 555 1612M762 1412C775 1480 800 1515 838 1545M845 1560C880 1585 920 1582 962 1574M333 1560C360 1620 430 1640 510 1625M500 1655C640 1670 780 1650 895 1600M560 1698C640 1712 740 1700 818 1662"
      />
      {/* Unión de los dedos, por encima del mástil */}
      <Ink d="M326 505L408 514M398 500C404 440 398 380 390 330M748 460C740 480 732 496 722 508L704 500M1180 800C1160 820 1132 830 1122 850C1112 872 1112 900 1112 935" />
      <path className="hand-crease is-strong" d="M438 650L476 686M765 580C775 610 795 632 830 634M1045 815C1058 838 1074 848 1092 856" />
      {/* Mástil y cuerdas */}
      <Ink d="M-10 632L270 700L660 808L1030 912L1410 1020M-10 728C160 760 320 815 480 855L1410 1106M-10 962C40 985 80 992 130 1002L400 1085L760 1190L1090 1282L1410 1370" />
      {[
        [280, 700],
        [658, 808],
        [1026, 914],
        [1372, 1010],
      ].map(([x, y]) => (
        <path key={x} className="hand-fret" d={`M${x - 16} ${y}L${x} ${y - 24}L${x + 16} ${y}L${x} ${y + 24}Z`} />
      ))}
      <path className="hand-crease" d="M290 692L1410 974" />
      <path className={`hand-string${fingers.length > 0 ? ' is-on' : ''}${sounding ? ' is-sounding' : ''}`} d="M-10 602L270 664L1410 950" />
      {([4, 3, 2, 1] as const).map((n) => {
        const pressing = fingers.includes(n)
        return (
          <g key={n} className="hand-press" style={{ transform: `translateY(${pressing ? LEFT[n].down : LEFT[n].up}px)` }}>
            <FingerShape art={LEFT[n]} active={pressing} text={String(n)} />
          </g>
        )
      })}
    </svg>
  )
}

/* ───────── Derecha: muñeca arqueada, con los dedos sobre las seis cuerdas ───────── */

const RIGHT: Record<PluckFinger, FingerArt> = {
  p: {
    area: 'M700 411C780 438 830 458 865 475C920 510 960 540 1020 560C1070 590 1120 600 1170 602C1195 602 1220 602 1234 611C1250 625 1245 655 1225 672C1205 700 1185 735 1150 738C1090 742 1030 738 1000 722C950 705 900 685 850 672C800 655 760 650 725 652C690 620 660 560 665 512Z',
    ink: 'M630 402C700 410 780 438 865 475C920 510 960 540 1020 560C1070 590 1120 600 1170 602C1195 602 1220 602 1234 611C1250 625 1245 655 1225 672C1205 700 1185 735 1150 738C1090 742 1030 738 1000 722C950 705 900 685 850 672C800 655 760 650 725 652',
    fine: 'M948 590L972 556M966 598L992 560M988 594L1006 566M1008 580L1022 566M668 512C644 540 660 580 680 612C694 640 704 656 722 668C760 684 810 680 850 674M728 612C745 608 756 614 768 622',
    nail: 'M1234 611C1195 602 1160 602 1145 612C1122 630 1115 650 1130 668C1165 678 1200 676 1225 672C1245 655 1250 625 1234 611Z',
    label: [866, 584],
    fade: [680, 500, 840, 560],
  },
  i: {
    area: 'M660 712C700 740 750 755 790 785C830 815 860 850 890 865C920 872 945 872 966 872C985 840 1020 820 1050 820C1080 815 1100 825 1096 860C1090 890 1070 915 1046 942C1040 985 1010 1000 970 1012C920 1025 860 1022 805 1030C740 1000 690 985 640 955L545 935Z',
    ink: 'M660 712C700 740 750 755 790 785C830 815 860 850 890 865C920 872 950 872 976 876M966 870C985 840 1020 820 1050 820C1080 815 1100 825 1096 860C1090 890 1070 915 1046 942C1040 985 1010 1000 970 1012C920 1025 860 1022 805 1030C740 1000 690 985 640 955L605 936L545 935',
    fine: 'M702 680V706C720 730 748 738 765 765C770 730 820 712 850 682',
    nail: 'M1062 824C1032 868 1032 908 1046 940C1072 915 1094 884 1096 852C1096 826 1080 820 1062 824Z',
    label: [858, 940],
    fade: [620, 840, 790, 900],
  },
  m: {
    area: 'M640 955C690 985 740 1000 805 1030C825 1045 830 1060 840 1070C890 1070 960 1085 1022 1096C1060 1075 1110 1068 1160 1068C1200 1082 1198 1112 1188 1136C1170 1156 1140 1174 1110 1186C1080 1206 1050 1220 1030 1225C980 1236 930 1240 890 1252C840 1254 780 1252 742 1244C730 1230 726 1222 716 1214C670 1190 620 1165 590 1146L480 1105Z',
    ink: 'M805 1030C825 1045 830 1060 840 1070C890 1070 960 1085 1022 1096C1060 1075 1110 1068 1160 1068C1200 1082 1198 1112 1188 1136C1170 1156 1140 1174 1110 1186C1080 1206 1050 1220 1030 1225C980 1236 930 1240 890 1252C840 1254 780 1252 742 1244C730 1230 726 1222 716 1214C670 1190 620 1165 590 1146C560 1130 540 1118 520 1110L480 1105M812 1080L842 1070',
    fine: 'M772 1240L800 1192M786 1246L814 1192M802 1248L826 1200M776 1216L826 1232',
    nail: 'M1106 1132C1120 1106 1144 1088 1168 1080C1194 1092 1194 1114 1186 1136C1168 1152 1150 1164 1132 1170C1112 1160 1104 1148 1106 1132Z',
    label: [898, 1161],
    fade: [560, 1050, 750, 1120],
  },
  a: {
    area: 'M480 1105L590 1146C620 1165 670 1190 716 1214L742 1244C780 1252 840 1254 890 1252C930 1240 980 1236 1030 1225C1050 1220 1080 1206 1110 1186C1140 1200 1166 1206 1170 1230C1168 1254 1150 1268 1134 1276C1110 1300 1090 1310 1070 1316C1040 1326 1020 1332 1000 1336C960 1346 930 1352 900 1352H690L664 1326C600 1290 500 1200 420 1146Z',
    ink: 'M1140 1184C1132 1198 1150 1206 1164 1212C1174 1234 1160 1258 1134 1276C1110 1300 1090 1310 1070 1316C1040 1326 1020 1332 1000 1336C960 1346 930 1352 900 1352H690',
    fine: 'M976 1334L1012 1290M990 1334L1024 1316M666 1326L706 1338L742 1318L722 1346',
    nail: 'M1060 1256C1066 1242 1076 1236 1090 1232C1116 1226 1140 1220 1164 1216C1174 1236 1164 1256 1148 1270C1120 1276 1096 1280 1072 1278C1062 1274 1058 1266 1060 1256Z',
    label: [880, 1302],
    fade: [560, 1200, 740, 1290],
  },
}

/** Inclinación de las cuerdas en la ilustración: cuánto avanzan en x por cada unidad que suben. */
const SLANT = 0.49
/** Dónde corta cada cuerda la altura y = 1000. */
const stringX = (string: StringNumber) => 1040 + (6 - string) * 42
const stringLine = (string: StringNumber) => `M${stringX(string) - 520 * SLANT} 1520L${stringX(string) + 1040 * SLANT} -40`
/** Punto de la yema que toca la cuerda: la mano se desplaza hasta que queda justo encima. */
const CONTACT: Record<PluckFinger, [x: number, y: number]> = { p: [1196, 655], i: [1066, 890], m: [1150, 1122], a: [1128, 1250] }
/** El índice, recogido en la ilustración, se estira al pulsar para que la mano no tenga que correrse tanto. */
const REACH: Record<PluckFinger, number> = { p: 0, i: 85, m: 0, a: 0 }
const handShift = (pluck: PluckFinger, string: StringNumber) => {
  const [x, y] = CONTACT[pluck]
  return Math.round(stringX(string) - (x + REACH[pluck] + (y - 1000) * SLANT))
}

/** `plucks` dice qué dedo toca cada cuerda; la mano se coloca según la nota principal. */
function RightHand({ pluck, string, plucks, pulseKey }: { pluck: PluckFinger; string: StringNumber; plucks: Plucks; pulseKey: number }) {
  const active = Object.values(plucks)
  return (
    <svg viewBox="0 0 1600 1480" className="hand-svg" focusable="false">
      {([6, 5, 4, 3, 2, 1] as const).map((n) => (
        <path
          key={plucks[n] ? `on-${n}-${pulseKey}` : n}
          className={`hand-string${plucks[n] ? ' is-on' : ''}${plucks[n] && pulseKey >= 0 ? ' is-sounding' : ''}`}
          d={stringLine(n)}
          style={{ strokeWidth: plucks[n] ? 18 : 4 + n * 1.2 }}
        />
      ))}
      <g className="hand-move" style={{ transform: `translateX(${handShift(pluck, string)}px)` }}>
        {/* Manga y muñeca */}
        <Ink d="M75 38V190C50 225 45 280 52 340C62 420 80 490 110 550C130 590 155 615 182 630M82 188C110 165 135 140 165 118M562 42C600 60 622 75 632 100C645 160 655 230 668 300C672 340 680 370 678 400" />
        <path
          className="hand-nut"
          d="M180 600C178 500 230 420 290 385C350 350 430 338 490 338C560 342 600 370 634 404C560 410 490 397 430 387C360 380 310 402 262 467C230 500 205 545 192 600Z"
        />
        {/* Meñique, detrás */}
        <path className="hand-skin" d="M664 1326L690 1352H960L1052 1344L1046 1380C1000 1390 960 1394 945 1392C900 1402 750 1386 690 1380Z" />
        {(['a', 'm', 'i', 'p'] as const).map((n) => (
          <g key={n} className="hand-press" style={{ transform: `translateX(${n === pluck ? REACH[n] : 0}px)` }}>
            <FingerShape art={RIGHT[n]} active={active.includes(n)} text={n} />
          </g>
        ))}
        {/* Canto y dorso de la mano */}
        <Ink d="M186 590C182 640 195 690 215 735C240 800 250 860 262 920C280 980 298 1040 300 1090C305 1130 345 1150 380 1180C440 1230 500 1280 560 1315C610 1350 650 1372 690 1380C750 1385 830 1398 880 1400C910 1400 930 1398 948 1392L952 1356M960 1358L1052 1345C1058 1362 1052 1376 1040 1382L960 1392" />
        <Ink d="M348 1095C360 1118 370 1132 384 1140C430 1150 470 1180 520 1220C570 1255 620 1300 666 1326" />
        <path className="hand-crease" d="M562 598C590 605 610 625 625 640M605 585C645 610 660 650 652 704M622 672C634 686 632 696 634 706M302 1032C316 1080 350 1100 392 1120M440 1020L472 1048M452 1044L474 1048M386 1036L408 1054" />
        <path
          className="hand-crease is-dashed"
          d="M258 495L276 600M268 560L264 650M283 650L289 705M425 575C400 640 375 690 370 745M332 700C340 770 355 820 372 865M298 785C325 850 335 900 340 950C350 1000 400 1030 435 1070M405 775C410 820 425 850 435 878"
        />
      </g>
    </svg>
  )
}

interface HandsProps {
  /** Lo que se toca; en un silencio, las manos quedan en reposo. */
  event: Pick<NoteEvent, 'string' | 'finger' | 'chord' | 'rest'> & { index: number }
  /** Cambia con cada nota para repetir la vibración; -1 si todavía no suena nada. */
  pulseKey: number
}

export function Hands({ event, pulseKey }: HandsProps) {
  const plucks = suggestPlucks(event)
  const fingers = event.rest ? [] : [event, ...(event.chord ?? [])].map((note) => note.finger).filter((finger) => finger !== 0)
  return (
    <div className="hands" aria-hidden="true">
      <div>
        <LeftHand fingers={fingers} sounding={fingers.length > 0 && pulseKey >= 0} />
      </div>
      <div>
        <RightHand pluck={plucks[event.string] ?? 'p'} string={event.string} plucks={plucks} pulseKey={pulseKey} />
      </div>
    </div>
  )
}
