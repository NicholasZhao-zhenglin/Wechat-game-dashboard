'use strict'

const { Round, STEP, START, HEIGHT, clamp } = require('./physics')
const { MAPS, dateKey } = require('./levels')
const { read, stars, unlocked, saveRecord, KEY, SKINS } = require('./progress')
const { COLORS, GOLD, MINT, WHITE } = require('./art')
const View = require('./view')

const INTRO = {
  2: ['bumper', '跳跳鼓', '红色弹簧会一直留在场上', '借它的弹力，冲向更远的金星'],
  6: ['bomb', '樱桃爆破', '粉色爆破弹能点亮周围一圈金星', '两颗相邻的爆破弹还能连锁引爆'],
  9: ['charge', '闪电充能', '击中绿闪电，补满一次冲刺', '先用掉冲刺，再去碰闪电更划算'],
  12: ['gate', '双生星门', '从一扇紫色星门飞入', '就会沿原方向从另一扇飞出'],
  18: ['split', '分裂棱镜', '橙色棱镜会额外放出两颗小球', '只有月兔能冲刺和回到接球盘']
}

class Game {
  constructor(platform) {
    this.platform = platform
    this.profile = read(platform)
    this.assets = {}
    this.screen = 'home'
    this.modal = ''
    this.ready = false
    this.visible = true
    this.playAudio = false
    this.round = null
    this.world = Math.floor(this.profile.current / 6)
    this.buttons = []
    this.t = 0
    this.screenTime = 0
    this.stamp = null
    this.lag = 0
    this.touch = null
    this.toast = ''
    this.messageTime = 0
    this.newRecord = null
    this.resultTime = 0
    this.invited = 0
    this.fx = []
    this.blinks = {}
    this.trails = new Map()
    this.kick = 0
    this.comboPulse = 0
    this.coach = 0
    this.taught = false
    this.onEvent = this.event.bind(this)
    this.resize()
    this.ui = new View(this)
  }

  start() {
    this.platform.listen(this)
    let loaded = 0
    for (const name of ['cover', 'sky']) {
      this.platform.image(name, image => {
        this.assets[name] = image
        if (++loaded === 2) this.ready = true
      })
    }
    const frame = stamp => {
      if (this.visible) {
        const now = Number.isFinite(stamp) ? stamp : Date.now()
        const dt = this.stamp === null ? 0 : clamp((now - this.stamp) / 1000, 0, .067)
        this.stamp = now
        this.tick(dt)
        this.ui.draw()
      }
      this.platform.frame(frame)
    }
    this.platform.frame(frame)
  }

  resize() {
    this.cancel()
    this.view = this.platform.viewport()
    this.boardY = Math.round((this.view.height - HEIGHT) * .49)
    this.buttons = []
  }
  cancel() { this.touch = null }
  get total() { return stars(this.profile) }
  get maxLevel() { return unlocked(this.profile) }
  get today() { return dateKey() }
  get dailyBest() {
    return this.profile.daily.day === this.today ? this.profile.daily.score : 0
  }
  get live() { return this.screen === 'game' && this.round && !this.modal && !this.resultTime }
  get gesture() { return this.touch && this.touch.kind }

  persist() {
    try { this.platform.set(KEY, this.profile) }
    catch (_) { this.message('存储空间不足，本次进度仅保留在内存') }
  }
  checkpoint() {
    const r = this.round
    if (r && r.shots && (r.state === 'aim' || r.state === 'fly')) {
      this.profile.runs[r.level.id] = r.snapshot()
      this.persist()
    }
  }
  pause() {
    this.cancel()
    if (this.live) {
      this.modal = 'pause'
      this.checkpoint()
    }
  }
  hide() {
    this.visible = false
    this.stamp = null
    this.pause()
    this.checkpoint()
  }
  show(query) {
    this.visible = true
    this.stamp = null
    this.invite(query)
  }
  invite(q) {
    if (!q || q.mode !== 'daily' || this.screen !== 'home') return
    const score = Number(q.score)
    this.invited = Number(q.date) === this.today && Number.isInteger(score) && score > 0 && score < 1000000 ? score : 0
    this.modal = 'daily'
  }
  shareCard() {
    const r = this.round
    const day = r && r.level.day
    if (day || this.modal === 'daily') {
      const score = day ? r.score : this.dailyBest
      return {
        title: score ? '我在月兔弹珠社拿到 ' + score + ' 分，来挑战同一张星图！' : '今天的星图，几发能点亮？',
        imageUrl: 'assets/share.jpg',
        query: 'mode=daily&date=' + (day || this.today) + '&score=' + score
      }
    }
    return {
      title: r && r.state === 'won' ? '月兔弹珠社 · 单发 ' + r.bestCombo + ' 连击，你能超过我吗？' : '月兔弹珠社 · 一发能点亮几颗星？',
      imageUrl: 'assets/share.jpg'
    }
  }

  button(id, x, y, w, h) { this.buttons.push({ id, x, y, w, h }) }
  find(x, y) {
    for (let j = this.buttons.length - 1; j >= 0; j--) {
      const a = this.buttons[j]
      if (Math.abs(x - a.x) <= a.w / 2 && Math.abs(y - a.y) <= a.h / 2) return a.id
    }
    return ''
  }
  pointer(kind, x, y) {
    if (!this.ready || !this.visible || !Number.isFinite(x + y)) return
    const by = y - this.boardY
    if (kind === 'down') {
      this.playAudio = true
      this.platform.music(this.profile.music)
      const id = this.find(x, y)
      if (id) this.touch = { id, x, y }
      else if (this.live && x >= 0 && x <= 390 && by >= 0 && by < HEIGHT + 12) {
        if (this.round.state === 'aim') this.touch = { kind: 'shoot', x, y: by }
        else if (this.round.canDash) this.touch = { kind: 'dash', x, y: by }
      } else if (!this.modal && this.screen === 'map') this.touch = { start: x }
      return
    }
    const touch = this.touch
    if (!touch) return
    if (touch.kind) { touch.x = clamp(x, 10, 380); touch.y = clamp(by, 0, HEIGHT) }
    if (kind !== 'up') return
    this.touch = null
    if (touch.id) {
      if (this.find(x, y) === touch.id) this.action(touch.id)
    } else if (touch.start !== undefined && Math.abs(x - touch.start) > 50) {
      this.action(x < touch.start ? 'forward' : 'backward')
    } else if (this.live && touch.kind && by >= -8 && by <= HEIGHT + 22) {
      const r = this.round
      if (touch.kind === 'shoot') {
        if (r.shoot(touch.x, touch.y)) this.checkpoint()
      } else if (r.dash(touch.x, touch.y)) {
        this.profile.tutorial = false
        this.coach = 0
        this.checkpoint()
      }
    }
  }

  sound(name, vol, rate) { if (this.profile.effects) this.platform.sound(name, vol, rate) }
  buzz() { if (this.profile.haptic) this.platform.buzz() }
  message(s) { this.toast = s; this.messageTime = 1.8 }
  go(screen) {
    this.checkpoint()
    this.cancel()
    this.screen = screen
    this.screenTime = 0
    this.modal = ''
    this.buttons = []
    this.messageTime = 0
    this.resultTime = 0
    if (screen !== 'game') this.round = null
    this.fx = []
    this.blinks = {}
    this.trails.clear()
    this.kick = this.comboPulse = this.coach = this.lag = 0
    this.taught = false
    this.newRecord = null
    if (this.ui) this.ui.reset()
  }
  begin(id, retry) {
    if (id < -1 || id > this.maxLevel || !Number.isInteger(id)) return
    this.go('game')
    const day = id === -1 ? this.today : 0
    const data = this.profile.runs[id]
    const saved = !retry && data && data.day === day && Round.restore(data, this.onEvent)
    this.round = saved || new Round(id, day, this.onEvent)
    if (id >= 0) {
      this.world = Math.floor(id/6)
      this.profile.current = id
    }
    if (!saved) delete this.profile.runs[id]
    if (saved) this.modal = 'pause'
    else if (!retry && INTRO[id] && !this.profile.levels[id].medals) this.modal = 'intro'
    this.persist()
  }
  action(id) {
    const r = this.round
    const p = this.profile
    this.buttons = []
    if (id !== 'effects') this.sound('pop', .45)
    if (id.startsWith('stage')) {
      const n = Number(id.slice(5))
      if (n <= this.maxLevel) this.begin(n)
      else this.message('通过第 ' + (this.maxLevel + 1) + ' 关后继续解锁')
      return
    }
    if (id.startsWith('skin')) {
      const n = Number(id.slice(4))
      if (this.total < SKINS[n][1]) this.message('再收集 ' + (SKINS[n][1] - this.total) + ' 枚奖星即可解锁')
      else {
        p.skin = n
        this.sound('clear', .6)
        this.persist()
      }
      return
    }
    switch (id) {
      case 'start': this.begin(p.current); break
      case 'home': this.go('home'); break
      case 'map':
        if (r && r.level.id >= 0) this.world = Math.floor(r.level.id / 6)
        else this.world = Math.floor(p.current / 6)
        this.go('map')
        break
      case 'closet': this.go('closet'); break
      case 'daily': this.invited = 0; this.modal = 'daily'; break
      case 'playDaily': this.begin(-1); break
      case 'forward': case 'backward':
        this.world = clamp(this.world + (id === 'forward' ? 1 : -1), 0, 3)
        this.screenTime = 0
        break
      case 'help': case 'settings': this.modal = id; break
      case 'close': this.modal = r ? 'pause' : ''; break
      case 'resume': this.modal = ''; break
      case 'pause': this.pause(); break
      case 'retry': this.begin(r.level.id, true); break
      case 'next': this.begin(r.level.id + 1); break
      case 'share': this.platform.share(this.shareCard()); break
      case 'music': case 'effects': case 'motion': case 'haptic':
        p[id] = !p[id]
        if (id === 'music') this.platform.music(p.music)
        if (id === 'effects') this.sound('plink')
        if (id === 'haptic') this.buzz()
        this.persist()
        break
    }
  }

  burst(pos, color, count, force) {
    if (!this.profile.motion) return
    for (let i = 0; i < count; ++i) {
      const a = Math.random() * 6.283
      const speed = (force || 135) * (.32 + Math.random())
      const duration = .28 + Math.random() * .31
      this.fx.push({ x: pos.x, y: pos.y, color, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 42,
        life: duration, duration, size: 1.5 + Math.random() * 3.2, kind: i % 2 ? 'dot' : 'star' })
    }
  }
  label(pos, text, color) {
    this.fx.push({ x: clamp(pos.x, 48, 342), y: pos.y - 14, text, color, vx: 0, vy: -53, life: .68, duration: .68, kind: 'text' })
  }
  ring(pos, color, size) {
    this.fx.push({ x: pos.x, y: pos.y, color, size: size || 32, life: .36, duration: .36, kind: 'ring', vx: 0, vy: 0 })
  }

  event(kind, a, b, ball) {
    const r = this.round
    switch (kind) {
      case 'hit': {
        const type = a.type
        const color = COLORS[type]
        this.comboPulse = .32
        this.burst(a, color, type === 'peg' ? 5 : 11)
        if (type === 'peg') this.sound('plink', .82, .94 + (r.combo % 7) * .1)
        else {
          this.ring(a, color, type === 'bomb' ? 92 : 34)
          if (type === 'star') {
            this.label(a, '+' + b, GOLD)
            this.sound('pop', .66, 1.07 + (r.combo % 5) * .11)
            this.buzz()
          } else if (type === 'charge') {
            this.sound('launch', .6, 1.6)
            this.label(a, r.main ? '冲刺就绪' : '+' + b, MINT)
          } else if (type === 'bomb') {
            this.sound('burst')
            this.kick = .17
          } else if (type === 'split') {
            this.label(a, '三重弹射', GOLD)
            this.sound('launch', .7, 1.35)
          }
        }
        if (this.profile.tutorial && !this.taught && r.canDash) {
          this.taught = true
          this.coach = 2.6
        }
        break
      }
      case 'shoot':
        this.sound('launch', .66)
        this.ring(a, WHITE); break
      case 'dash':
        this.sound('launch', .68, 1.5)
        this.buzz()
        this.ring(a, MINT, 45)
        this.burst(a, MINT, 9)
        this.trails.clear()
        break
      case 'spring':
        this.sound('spring', .64)
        this.blinks[a.id] = .2
        this.ring(a, COLORS.bumper); break
      case 'warp':
        this.sound('miss', .65, 1.7)
        this.ring(a, COLORS.gate, 39)
        this.ring(b, COLORS.gate, 45)
        this.trails.delete(ball); break
      case 'wall': this.sound('plink', .24, .82); break
      case 'catch':
        this.label({ x: a.x, y: a.y-16 }, '弹珠 +1', MINT)
        this.burst(a, MINT, 14)
        this.sound('clear', .65, 1.45)
        this.buzz()
        break
      case 'ready':
        this.cancel()
        this.coach = 0
        this.checkpoint()
        break
      case 'won': case 'lost':
        this.cancel()
        this.coach = 0
        if (kind === 'won') {
          this.resultTime = 1.05
          this.sound('clear', .9)
          this.buzz()
          for (const pos of r.balls) this.burst(pos, GOLD, 30, 220)
          this.newRecord = saveRecord(this.profile, r)
        } else {
          this.resultTime = .58
          this.sound('miss', .85)
          delete this.profile.runs[r.level.id]
          if (r.level.day) this.newRecord = saveRecord(this.profile, r)
        }
        this.persist()
        break
    }
    if (this.fx.length > 180) this.fx.splice(0, this.fx.length - 180)
  }

  tick(dt) {
    this.t += dt
    this.screenTime += dt
    this.messageTime = Math.max(0, this.messageTime - dt)
    if (this.screen !== 'game' || this.modal) return
    const r = this.round
    this.comboPulse = Math.max(0, this.comboPulse - dt)
    this.kick = Math.max(0, this.kick - dt)
    this.coach = r.canDash ? Math.max(0, this.coach - dt) : 0
    if (this.resultTime) {
      this.resultTime = Math.max(0, this.resultTime - dt)
      if (this.resultTime === 0) {
        this.modal = 'result'
        this.screenTime = 0
      }
    } else {
      // 触摸冲刺期间进入慢动作，仍保持固定物理步长。
      const speed = this.gesture === 'dash' ? .09 : this.coach > 0 ? .19 : 1
      this.lag += dt * speed
      while (this.lag >= STEP && !this.resultTime) {
        this.lag -= STEP
        r.step()
        for (const ball of r.balls) {
          let trail = this.trails.get(ball)
          if (!trail) { trail = []; this.trails.set(ball, trail) }
          trail.push({ x: ball.x, y: ball.y })
          if (trail.length > 15) trail.shift()
        }
        for (const key of this.trails.keys()) if (!r.balls.includes(key)) this.trails.delete(key)
      }
      if (this.gesture === 'dash' && !r.canDash) this.cancel()
    }
    for (let i = this.fx.length - 1; i >= 0; --i) {
      const f = this.fx[i]
      f.life -= dt
      if (f.life <= 0) { this.fx.splice(i, 1); continue }
      f.x += f.vx * dt
      f.y += f.vy * dt
      if (f.kind === 'dot' || f.kind === 'star') f.vy += 280 * dt
    }
    for (const key in this.blinks) {
      this.blinks[key] -= dt
      if (this.blinks[key] <= 0) delete this.blinks[key]
    }
  }
}

Game.INTRO = INTRO
module.exports = Game
