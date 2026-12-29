'use strict'

const { WIDTH, HEIGHT, createLevel } = require('./levels')
const STEP = 1 / 120
const G = 550
const SPEED = 570
const DASH = 710
const R = 10
const START = { x: WIDTH / 2, y: 38 }
const FLOOR = HEIGHT - 24
const LEFT = 10 + R
const RIGHT = WIDTH - LEFT
const clamp = (v, min, max) => Math.max(min, Math.min(max, v))
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2
const permanent = p => p.type === 'bumper' || p.type === 'gate'

function newBall(x, y, vx, vy, main) {
  return { x, y, vx, vy, main, through: 0, portal: 0, age: 0, bounces: 0, spent: false }
}

// 解匀加速抛射方程的短飞行时间根，瞄准线经过手指所在的位置。
function aim(origin, x, y, dashing) {
  const speed = dashing ? DASH : SPEED
  const dx = x - origin.x
  const dy = y - origin.y
  const d2 = dx * dx + dy * dy
  if (d2 < 4) return { vx: 0, vy: dashing ? -speed : speed }
  const k = speed * speed + G * dy
  const disc = Math.max(0, k * k - G * G * d2)
  const t2 = 2 * d2 / Math.max(1, k + Math.sqrt(disc))
  let angle = Math.atan2(dx, dy - G * t2 * 0.5)
  if (!dashing) angle = clamp(angle, -1.26, 1.26)
  return { vx: Math.sin(angle) * speed, vy: Math.cos(angle) * speed }
}

class Round {
  constructor(id, day, notify) {
    this.level = createLevel(id, day)
    this.notify = notify || function () {}
    this.time = 0
    this.remaining = this.level.balls
    this.stars = 0
    this.score = 0
    this.combo = 0
    this.bestCombo = 0
    this.shots = 0
    this.catches = 0
    this.dashes = 0
    this.charge = 0
    this.balls = []
    this.state = 'aim'
    this.elapsed = 0
    this.spawned = 0
    this.revision = 0
    this.scoreBeforeBonus = 0
  }

  get main() { return this.balls.find(b => b.main) }
  get canDash() { return this.state === 'fly' && this.charge > 0 && !!this.main }
  get basket() { return 195 + 134 * Math.sin(this.time * (1.6 + this.level.world * 0.12)) }
  get basketWidth() { return 88 - 6 * this.level.world }
  get left() { return this.level.targets - this.stars }
  get comboGoal() { return [7, 11, 12, 16][this.level.world] }
  get reserveGoal() { return this.level.balls >= 5 ? 2 : 1 }
  get medals() {
    if (this.state !== 'won') return 0
    return 1 + Number(this.bestCombo >= this.comboGoal) + Number(this.remaining >= this.reserveGoal)
  }

  shoot(x, y) {
    if (this.state !== 'aim' || this.remaining <= 0 || y < START.y + 8) return false
    const v = aim(START, x, y, false)
    this.balls = [newBall(START.x, START.y, v.vx, v.vy, true)]
    this.state = 'fly'
    this.elapsed = 0
    this.combo = 0
    this.spawned = 1
    this.charge = 1
    this.remaining--
    this.shots++
    this.notify('shoot', START)
    return true
  }

  dash(x, y) {
    if (!this.canDash) return false
    const b = this.main
    if (dist2(b, { x, y }) < 9 ** 2) return false
    const v = aim(b, x, y, true)
    b.vx = v.vx
    b.vy = v.vy
    b.through = 0.215
    this.charge = 0
    this.dashes++
    this.notify('dash', b)
    return true
  }

  hit(p, b) {
    if (!p.alive || permanent(p)) return
    p.alive = false
    this.revision++
    this.combo++
    this.bestCombo = Math.max(this.bestCombo, this.combo)
    const pts = (p.type === 'star' ? 500 : p.type === 'peg' ? 100 : 200) + Math.min(250, 25 * (this.combo - 1))
    this.score += pts
    if (p.type === 'star') this.stars++
    if (p.type === 'charge' && this.main) this.charge = 1
    this.notify('hit', p, pts)
    if (p.type === 'bomb') {
      for (const other of this.level.pins) {
        if (other.alive && !permanent(other) && dist2(other, p) <= 92 * 92) this.hit(other, b)
      }
    }
    if (p.type === 'split' && this.spawned <= 5) {
      for (const side of [-1, 1]) {
        const twin = newBall(p.x, p.y, 385 * side, b.vy > 0 ? 210 : -250, false)
        this.balls.push(twin)
        this.spawned++
      }
    }
  }

  stepBall(b) {
    b.age += STEP
    b.portal -= STEP
    b.through -= STEP
    b.vy += G * STEP
    b.x += b.vx * STEP
    b.y += b.vy * STEP
    if (b.x < LEFT || b.x > RIGHT) {
      b.x = clamp(b.x, LEFT, RIGHT)
      b.vx *= -0.94
      b.bounces++
      this.notify('wall', b)
    }
    if (b.y < LEFT) {
      b.y = LEFT
      b.vy = Math.abs(b.vy) * 0.84
      b.bounces++
      this.notify('wall', b)
    }

    for (const p of this.level.pins) {
      if (!p.alive) continue
      const radius = R + p.r
      const dx = b.x - p.x
      const dy = b.y - p.y
      if (Math.abs(dx) >= radius || Math.abs(dy) >= radius) continue
      const d2 = dx * dx + dy * dy
      if (d2 > radius * radius) continue
      if (p.type === 'gate') {
        if (b.portal > 0 || d2 > (p.r + 3) ** 2) continue
        const other = this.level.pins.find(q => q.type === 'gate' && q !== p)
        b.x = other.x
        b.y = other.y
        b.portal = 0.28
        this.notify('warp', p, other, b)
        break
      }
      const spring = p.type === 'bumper'
      if (!spring) this.hit(p, b)
      if (b.through > 0 && !spring) continue
      const d = Math.sqrt(d2) || 1
      const nx = dx / d
      const ny = dy / d
      const vn = b.vx * nx + b.vy * ny
      if (vn >= 0) continue
      b.x = p.x + nx * (radius + 0.05)
      b.y = p.y + ny * (radius + 0.05)
      b.vx -= 2 * vn * nx
      b.vy -= 2 * vn * ny
      const speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1
      const k = (spring ? 650 : clamp(speed * 0.86, 255, 610)) / speed
      b.vx *= k
      b.vy *= k
      if (Math.abs(b.vx) < 8) b.vx += p.id % 2 === 0 ? 29 : -29
      b.bounces++
      if (spring) this.notify('spring', p)
      break
    }

    if (b.y >= FLOOR - R && b.y - b.vy * STEP < FLOOR - R && b.vy > 0 &&
        Math.abs(b.x - this.basket) <= this.basketWidth / 2 && b.main) {
      this.remaining++
      this.catches++
      this.notify('catch', b)
      b.spent = true
    }
    if (b.y > HEIGHT + R || b.age > 11 || this.elapsed > 14) b.spent = true
  }

  step() {
    if (this.state === 'won' || this.state === 'lost') return
    this.time += STEP
    if (this.state !== 'fly') return
    this.elapsed += STEP
    // 分裂出的子弹珠从下一步开始运动，避免同一物理步重复结算。
    const n = this.balls.length
    for (let i = 0; i < n; ++i) this.stepBall(this.balls[i])
    for (let i = this.balls.length - 1; i >= 0; --i) {
      if (this.balls[i].spent) this.balls.splice(i, 1)
    }
    if (!this.left) {
      this.state = 'won'
      this.scoreBeforeBonus = this.score
      this.score += this.remaining * 300
      this.notify('won')
    } else if (!this.balls.length) {
      this.state = this.remaining > 0 ? 'aim' : 'lost'
      this.charge = 0
      this.notify(this.state === 'lost' ? 'lost' : 'ready')
    }
  }

  // 使用独立副本跑同一套物理逻辑。预测不会改变分数、剩余弹珠或音效。
  preview(x, y) {
    const round = Object.assign(Object.create(Round.prototype), this)
    round.level = Object.assign({}, this.level, { pins: this.level.pins.map(p => Object.assign({}, p)) })
    round.balls = this.balls.map(b => Object.assign({}, b))
    round.notify = function () {}
    const dash = this.state !== 'aim'
    if (!(dash ? round.dash(x, y) : round.shoot(x, y))) return []
    const b = round.main
    const base = b.bounces
    const path = []
    let prev = b.bounces
    for (let i = 1; i <= (dash ? 48 : 102); i++) {
      round.step()
      if (i % 3 === 0 || b.bounces !== prev) {
        path.push({ x: b.x, y: b.y, hit: prev !== b.bounces, step: i, through: b.through > 0 })
        prev = b.bounces
      }
      if (b.spent || b.bounces > base + 1 || round.state !== 'fly') break
    }
    return path
  }

  snapshot() {
    const { level, notify, ...state } = this
    state.balls = this.balls.map(b => Object.assign({}, b))
    return { version: 1, id: level.id, day: level.day, removed: level.pins.filter(p => !p.alive).map(p => p.id), state }
  }

  static restore(data, notify) {
    if (!data || data.version !== 1 || !data.state || !Array.isArray(data.removed)) return null
    try {
      const round = new Round(data.id, data.day, notify)
      const s = data.state
      if (!['aim', 'fly'].includes(s.state) || !Array.isArray(s.balls) || s.balls.length > 7 ||
          (s.state === 'fly') !== (s.balls.length > 0) || !Number.isInteger(s.remaining) ||
          s.remaining < 0 || s.remaining > round.level.balls || (s.state === 'aim' && !s.remaining)) return null
      for (const key of Object.keys(round)) {
        if (typeof round[key] === 'number' && !Number.isFinite(s[key])) return null
      }
      for (const b of s.balls) {
        if (!b || !['x','y','vx','vy','age','through','portal','bounces'].every(k => Number.isFinite(b[k]))) return null
      }
      for (const p of round.level.pins) p.alive = permanent(p) || !data.removed.includes(p.id)
      if (round.level.pins.filter(p => p.type === 'star' && !p.alive).length !== s.stars) return null
      for (const key of Object.keys(round)) {
        if (key !== 'level' && key !== 'notify') round[key] = s[key]
      }
      round.balls = s.balls.map(b => Object.assign({}, b))
      return round
    } catch (_) { return null }
  }
}

module.exports = { Round, STEP, R, START, FLOOR, WIDTH, HEIGHT, clamp, aim }
