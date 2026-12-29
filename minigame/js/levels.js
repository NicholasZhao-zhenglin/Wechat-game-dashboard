'use strict'

const WORLDS = [
  { name: '月芽湾', color: '#51e7f4', shade: '#2674e0', tint: '#0c60ac', motto: '瞄准金星，撞出第一串连击' },
  { name: '蜜桃星云', color: '#ff9cba', shade: '#e44e84', tint: '#a71f64', motto: '引爆樱桃弹，点亮附近的金星' },
  { name: '薄荷星环', color: '#69ffbf', shade: '#079d9b', tint: '#007975', motto: '穿过成对的星门，绕开障碍' },
  { name: '极光之巅', color: '#c6a1ff', shade: '#9454eb', tint: '#7037bb', motto: '撞碎棱镜，让三颗弹珠同时出发' }
]

// 每行居中。短行可以把圆钉排在上一排的空隙间。
// o 普通钉，* 金星，B 弹簧，X 爆破，+ 补充冲刺，@ 星门，T 分裂。
const MAPS = [
  ['初次起飞', 5, [
    'o   o   o', 'o * * o', 'o o o o', 'o * o', 'o o o o', 'o * * o', 'o o o', 'o   o'
  ]],
  ['月牙微笑', 5, [
    '*   *', 'o o o o', 'o     o', '*   o   *', 'o  * *  o', ' o o o o ', ' o * o ', 'ooo', 'o'
  ]],
  ['跳跳鼓', 5, [
    'o o*o o', 'o     o', '* B B *', 'o  o  o', 'o * * o', 'o  B  o', '*   *', 'o o o o', 'o   o'
  ]],
  ['纸飞机', 5, [
    'o', 'o*o', 'o  o', 'o * * o', '* o B o *', 'oo o o oo', 'o  o  o', '*   *', 'o o'
  ]],
  ['银河快线', 5, [
    'o o  * *o', ' * B   o ', 'o   o * o', ' o *   o ', 'o B o B o', ' o   * o ', 'o * o   o', ' o   B * ', 'o* *  o o'
  ]],
  ['兔耳天线', 4, [
    'o*   *o', 'o o o o', 'o * * o', 'o o o o', 'oo  *  oo', '*  B B  *', 'o o o o', 'o * * o', 'ooooo'
  ]],
  ['樱桃汽水', 5, [
    'o o o o', '* X *', 'o  o  o', 'o * o * o', 'o B B o', 'o * * o', 'o  X  o', 'o * * o', 'ooo'
  ]],
  ['星火接力', 5, [
    'o o o o', 'o * o * o', '* X o X *', 'o  B  o', 'o * o * o', 'o     o', 'B * X * B', 'o o o', '*     *'
  ]],
  ['双层蛋糕', 4, [
    '* o *', 'o  X  o', 'o o o o o', '* B * B *', 'oo  o  oo', 'o  * *  o', 'o X o X o', '*  o  *', 'o o o o'
  ]],
  ['再来一闪', 5, [
    'o * + * o', 'o o o o', '* B   B *', 'o  *  o', 'o o o o o', 'o * + * o', '*  B  *', ' o o o o ', 'o * o'
  ]],
  ['心动引力', 5, [
    'o*o o*o', 'o   +   o', '* o o o *', 'o B   B o', 'o * X * o', 'o o o o', '*   *', 'o + o', '*'
  ]],
  ['烟花派对', 4, [
    '* o + o *', 'o B B o', 'o * X * o', '*  o o  *', 'o B * B o', 'o o o o', 'o *   * o', '* X + X *', 'o o o'
  ]],
  ['折叠空间', 5, [
    'o * o * o', 'o  @  o', '* B B *', 'o  *  o', 'o o o o o', 'o +   o', 'o *   @ o', '*   *   *', 'ooooo'
  ]],
  ['环形车站', 5, [
    'o + o', 'o *   * o', '*  o  *', 'o B X B o', '@ o * o @', 'o B   B o', '*  o  *', 'o *   * o', 'o * o'
  ]],
  ['波浪隧道', 5, [
    '*  o o  *', 'o @   B o', 'o * o * o', 'o  +  o', 'B * X * B', 'o  o  o', 'o * o * o', 'o B   @ o', '*  o o  *'
  ]],
  ['彗星来信', 4, [
    '* o * o *', 'o  B  o', 'B o o o B', 'o * @ * o', '*  +  *', 'o B B o', 'o *   * o', '@ o X o o', 'o * * o'
  ]],
  ['冰晶回廊', 5, [
    'o * @ * o', '* o o *', 'o B o B o', 'o * + * o', '*  B  *', 'o * o * o', 'o B + B o', '* o @ o *', 'o o o o'
  ]],
  ['双星巡航', 5, [
    '* o X o *', 'o * B * o', 'o o o o', '* @ + @ *', 'o B * B o', 'o * o * o', 'B   X   B', '* o o o *', 'o * * o'
  ]],
  ['三重奏', 5, [
    'o * T * o', 'o o o o', '* o   o *', 'o B * B o', 'o * + * o', 'o o o o', '*  T  *', 'o o B o o', '*   *   *'
  ]],
  ['极光瀑布', 4, [
    'o * + * o', '* B T B *', 'o o o o', 'o *   * o', 'B X o X B', 'o * o * o', '* o B o *', 'o  +  o', '*   *   *'
  ]],
  ['碎星万花筒', 4, [
    '* o T o *', 'o B * B o', 'o * o * o', '@ o + o @', '* B X B *', 'o * o * o', '*  T  *', 'o * B * o', 'o o o o'
  ]],
  ['失重舞步', 5, [
    'o *   * o', '* B o B *', 'o * + * o', 'B  * *  B', 'o @ B @ o', '* o T o *', 'o B * B o', '* o + o *', 'o * o * o'
  ]],
  ['兔子座', 4, [
    'o*   *o', '* B B *', 'o * T * o', '* o o *', 'o @ * @ o', '* B + B *', 'o * o * o', 'o X B X o', '* *   * *'
  ]],
  ['星海大满贯', 4, [
    '* T o o *', 'o * + * o', '* B o B *', 'o * o * o', '@ o B o @', '* B * B *', 'o * o * o', '* o B X *', 'o * + * o'
  ]]
]

const TYPES = { o: 'peg', '*': 'star', B: 'bumper', '+': 'charge', X: 'bomb', '@': 'gate', T: 'split' }
const RADII = { peg: 10, star: 15, bumper: 19, charge: 14, bomb: 14, gate: 17, split: 14 }
const WIDTH = 390
const HEIGHT = 538

// 同列保持等距，按关卡将横排弯成弧线、波浪或斜坡。
function bend(index, x) {
  const u = (x - 195) / 156
  if ([1, 3, 10, 13, 22].includes(index)) return (index === 3 ? -1 : 1) * (14 - 30 * u * u)
  if ([4, 7, 14, 19].includes(index)) return Math.sin(u * Math.PI * 1.3) * 15
  if ([6, 8, 15, 21].includes(index)) return u * (index % 2 ? -17 : 17)
  if ([11, 16, 18, 20].includes(index)) return 13 * Math.cos(2 * u * Math.PI)
  return 0
}

function dateKey(date) {
  const d = date || new Date()
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()
}
function randomFor(seed) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0
    return s / 4294967296
  }
}

function createLevel(id, day) {
  const daily = !!day
  const random = randomFor(daily ? Math.imul(day, 2654435761) : id + 17)
  const index = daily ? 7 + Math.floor(random() * (MAPS.length - 7)) : id
  const [name, balls, rows] = MAPS[index]
  const pins = []
  const mirror = daily && random() < 0.5
  const flip = daily && random() < 0.5
  for (let j = 0; j < rows.length; ++j) {
    const row = rows[j]
    const y = 106 + (flip ? rows.length - 1 - j : j) * 346 / (rows.length - 1)
    for (let i = 0; i < row.length; ++i) {
      const type = TYPES[row[i]]
      if (!type) continue
      const x = WIDTH / 2 + (i - (row.length - 1) * 0.5) * 39 * (mirror ? -1 : 1)
      pins.push({ type, x, y: y + bend(index, x), r: RADII[type], id: pins.length, alive: true })
    }
  }
  if (daily) {
    const pool = pins.filter(p => p.type === 'peg' || p.type === 'star')
    for (let i = pool.length - 1; i > 0; --i) {
      const j = Math.floor(random() * (i + 1))
      const temp = pool[i].type
      pool[i].type = pool[j].type
      pool[j].type = temp
    }
    const extra = pool.filter(p => p.type === 'peg')
    for (const type of ['split', 'charge', 'bomb']) {
      extra.splice(Math.floor(random() * extra.length), 1)[0].type = type
    }
    pins.forEach(p => { p.r = RADII[p.type] })
  }
  const targets = pins.filter(p => p.type === 'star').length
  const world = Math.floor(index / 6)
  return { id: daily ? -1 : id, day: day || 0, name: daily ? '每日挑战' : name, world, pins, targets, balls: daily ? 5 : balls }
}

module.exports = { WIDTH, HEIGHT, WORLDS, MAPS, createLevel, randomFor, dateKey }
