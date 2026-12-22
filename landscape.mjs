import { writeFileSync } from 'node:fs'
let seed = 42
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
// Only the forested ridges are static. Lake.tsx draws the sky, water and wildlife.
let art =
  '<svg viewBox="505 0 730 193" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">'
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
writeFileSync('public/lake.svg', art + '</svg>')
