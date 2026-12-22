import { writeFileSync } from 'node:fs'
let seed = 42
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
let art =
  '<svg viewBox="0 0 1260 270" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#d9ebe7"/><stop offset=".68" stop-color="#fff1d1"/><stop offset="1" stop-color="#9bc9bf"/></linearGradient><linearGradient id="fade"><stop stop-color="#e6f1eb"/><stop offset=".26" stop-color="#e6f1eb" stop-opacity=".97"/><stop offset=".60" stop-color="#e6f1eb" stop-opacity="0"/></linearGradient><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".66" numOctaves="3" stitchTiles="stitch"/></filter></defs><rect width="1260" height="270" fill="url(#sky)"/><circle cx="908" cy="93" r="46" fill="#f6af64"/>'
for (let i = 0; i < 27; i++) {
  const x = 430 + rnd() * 900,
    y = 20 + rnd() * 120
  art +=
    '<ellipse opacity=".34" cx="' +
    ~~x +
    '" cy="' +
    ~~y +
    '" rx="' +
    ~~(20 + rnd() * 150) +
    '" ry="' +
    (1 + rnd() * 3).toFixed(1) +
    '" fill="#fff9e7"/>'
}
function hill(points, fill, bottom, rough, trees = 0) {
  let d = '',
    forest = '',
    off = 0
  for (let x = 0; x <= 1260; x += 2) {
    const i = Math.max(
        1,
        points.findIndex((p) => p[0] >= x),
      ),
      [a, b] = points[i - 1],
      [c, e] = points[i]
    off = off * 0.84 + (rnd() - 0.5) * rough
    const y = Math.min(bottom, Math.round(b + ((e - b) * (x - a)) / (c - a) + off))
    d += (x ? 'L' : 'M') + x + ' ' + y
    if (trees && x > 500 && y < bottom - 3 && rnd() > 0.48) {
      const h = ~~((bottom - y) * trees * (0.09 + rnd() * 0.35)) + 3,
        w = h * 0.11
      forest += 'M' + x + ' ' + (y + 4)
      for (let j = 0; j < 7; j++) {
        let v = j / 7
        forest +=
          'L' +
          ~~(x - w * (1 - v) * (1 + rnd())) +
          ' ' +
          ~~(y - h * v) +
          'l' +
          ~~(w * (1 - v) * 0.63) +
          ' -1'
      }
      forest += 'L' + x + ' ' + (y - h)
      for (let j = 6; j >= 0; j--) {
        let v = j / 7
        forest +=
          'L' +
          ~~(x + w * (1 - v) * (1 + rnd())) +
          ' ' +
          ~~(y - h * v) +
          'l-' +
          ~~(w * (1 - v) * 0.63) +
          ' -1'
      }
      forest += 'L' + x + ' ' + (y + 5) + 'Z'
    }
  }
  art += '<path fill="' + fill + '" d="' + d + 'L1260 ' + bottom + 'H0Z' + forest + '"/>'
}
hill(
  [
    [0, 164],
    [490, 130],
    [585, 155],
    [713, 85],
    [747, 97],
    [799, 64],
    [908, 132],
    [970, 102],
    [1030, 124],
    [1160, 63],
    [1260, 77],
  ],
  '#bcd4c8',
  193,
  4,
)
hill(
  [
    [0, 160],
    [478, 137],
    [550, 141],
    [667, 106],
    [704, 124],
    [733, 120],
    [827, 153],
    [935, 139],
    [1021, 91],
    [1070, 109],
    [1150, 86],
    [1260, 105],
  ],
  '#91bdb2',
  193,
  3,
)
hill(
  [
    [0, 140],
    [586, 123],
    [693, 143],
    [790, 164],
    [900, 169],
    [1010, 137],
    [1080, 126],
    [1200, 69],
    [1260, 48],
  ],
  '#609e97',
  196,
  2,
  0.35,
)
hill(
  [
    [0, 120],
    [500, 105],
    [679, 148],
    [740, 172],
    [859, 186],
    [900, 191],
    [1003, 172],
    [1125, 149],
    [1260, 81],
  ],
  '#3f817c',
  195,
  1,
  0.55,
)
art += '<path fill="#acd4c9" d="M0 193H1260V270H0Z"/>'
for (let i = 0; i < 270; i++) {
  let x = 500 + rnd() * 770,
    y = rnd() * 80,
    w = 4 + rnd() * 84
  art +=
    '<path d="M' +
    ~~x +
    ' ' +
    ~~(193 + y) +
    'h' +
    ~~w +
    '" stroke="' +
    (Math.abs(x + w / 2 - 908) < 72 ? '#fff0bb' : rnd() > 0.4 ? '#e6f3dc' : '#56948f') +
    '" opacity="' +
    (rnd() * 0.65).toFixed(1) +
    '"/>'
}
hill(
  [
    [0, 130],
    [490, 140],
    [643, 180],
    [707, 204],
    [812, 222],
    [930, 233],
    [1020, 213],
    [1180, 178],
    [1260, 127],
  ],
  '#24645f',
  217,
  0.9,
  1,
)
hill(
  [
    [0, 156],
    [500, 177],
    [624, 217],
    [788, 270],
    [942, 278],
    [1080, 245],
    [1160, 209],
    [1260, 165],
  ],
  '#154c49',
  276,
  1.4,
  1.5,
)
art +=
  '<path d="M958 218h40l-8 5h-26z" fill="#184e49"/><path d="M977 214v-38l-17 38zM980 187v27h13z" fill="#fff9db"/><path d="M979 174v44" stroke="#315c52"/>'
for (const [x, y, s] of [
  [824, 40, 1],
  [862, 63, 0.65],
  [787, 58, 0.55],
  [1030, 53, 0.8],
  [1054, 40, 0.5],
])
  art +=
    '<path d="M-12 -4Q-4 -4 0 2Q4 -5 12 -6" transform="translate(' +
    x +
    ' ' +
    y +
    ') scale(' +
    s +
    ')" fill="none" stroke="#355e54" stroke-width="2.3" stroke-linecap="round"/>'
art +=
  '<rect width="1260" height="270" fill="url(#fade)"/><rect width="1260" height="270" filter="url(#grain)" opacity=".13" style="mix-blend-mode:multiply"/></svg>'
writeFileSync('public/lake.svg', art)
