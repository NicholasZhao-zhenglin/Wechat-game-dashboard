'use strict'

const { SKINS } = require('./progress')
const TAU = Math.PI * 2
const INK = '#100d43'
const WHITE = '#fff9ec'
const GOLD = '#ffda49'
const MINT = '#67fceb'
const LILAC = '#c6ceff'
const COLORS = {
  peg: '#37e6ec', star: '#ffcf27', bumper: '#ff6077', bomb: '#ff5485',
  charge: '#5ffdb8', gate: '#ab9aff', split: '#ff9e63'
}

class Pen {
  constructor(ctx) { this.c = ctx }
  paint(fill, line, w) {
    const c = this.c
    if (fill) { c.fillStyle = fill; c.fill() }
    if (line) { c.strokeStyle = line; c.lineWidth = w || 1; c.stroke() }
  }
  rect(x, y, w, h, fill) {
    this.c.fillStyle = fill
    this.c.fillRect(x, y, w, h)
  }
  box(x, y, w, h, r, fill, line, sw) {
    r = Math.min(r, h / 2, w / 2)
    const c = this.c
    c.beginPath()
    c.moveTo(x + r, y)
    c.lineTo(x + w - r, y)
    c.arcTo(x + w, y, x + w, y + r, r)
    c.lineTo(x + w, y + h - r)
    c.arcTo(x + w, y + h, x + w - r, y + h, r)
    c.lineTo(x + r, y + h)
    c.arcTo(x, y + h, x, y + h - r, r)
    c.lineTo(x, y + r)
    c.arcTo(x, y, x + r, y, r)
    c.closePath()
    this.paint(fill, line, sw)
  }
  circle(x, y, r, fill, line, sw) {
    this.arc(x, y, r, 0, TAU, fill, line, sw)
  }
  arc(x, y, r, a, b, fill, line, sw) {
    const c = this.c
    c.beginPath()
    c.arc(x, y, Math.max(r, 0.01), a, b)
    this.paint(fill, line, sw)
  }
  oval(x, y, rx, ry, fill, line, sw, rotation) {
    const c = this.c
    c.save()
    c.translate(x, y)
    if (rotation) c.rotate(rotation)
    c.scale(1, ry / rx)
    this.circle(0, 0, rx, fill, line, sw)
    c.restore()
  }
  poly(pts, fill, stroke, w) {
    const c = this.c
    c.beginPath()
    c.moveTo(pts[0], pts[1])
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1])
    if (fill) c.closePath()
    this.paint(fill, stroke, w)
  }
  line(pts, stroke, w) { this.poly(pts, null, stroke, w) }
  gradient(y, h, a, b) {
    const gradient = this.c.createLinearGradient(0, y, 0, y + h)
    gradient.addColorStop(0, a)
    gradient.addColorStop(1, b)
    return gradient
  }
  glow(x, y, r, color) {
    const g = this.c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, 'rgba(0,0,0,0)')
    this.rect(x - r, y - r, r * 2, r * 2, g)
  }
  text(s, x, y, size, fill, bold, align, outline, sw) {
    const c = this.c
    c.font = (bold === false ? '' : 'bold ') + size + 'px sans-serif'
    c.textAlign = align || 'center'
    c.textBaseline = 'middle'
    if (outline) {
      c.strokeStyle = outline
      c.lineWidth = sw || 3
      c.strokeText(String(s), x, y)
    }
    c.fillStyle = fill || WHITE
    c.fillText(String(s), x, y)
  }
  star(x, y, r, fill, stroke, sw, rot) {
    const pts = []
    for (let i = 0; i < 10; ++i) {
      const a = Math.PI * (i / 5 - 0.5) + (rot || 0)
      const d = r * (i % 2 ? 0.55 : 1)
      pts.push(x + d * Math.cos(a), y + d * Math.sin(a))
    }
    this.poly(pts, fill || GOLD, stroke, sw)
  }
  spark(x, y, r, fill) {
    this.poly([x, y-r, x+r*.18, y-r*.2, x+r*.8, y, x+r*.18, y+r*.2,
      x, y+r, x-r*.18, y+r*.2, x-r*.8, y, x-r*.18, y-r*.2], fill || WHITE)
  }
  icon(id, x, y, size, color) {
    const c = this.c
    c.save()
    c.translate(x, y)
    c.scale(size / 24, size / 24)
    const col = color || WHITE
    const l = (pts, w) => this.line(pts, col, w || 2.8)
    switch (id) {
      case 'play': this.poly([-5,-8,8,0,-5,8], col, col, 3); break
      case 'pause':
        for (const v of [-5,5]) this.box(v-2.4,-8,4.8,16,2,col)
        break
      case 'close': l([-6,-6,6,6]); l([6,-6,-6,6]); break
      case 'check': l([-8,0,-2,6,8,-6],3.6); break
      case 'left': l([3,-7,-4,0,3,7],3.6); break
      case 'right': l([-3,-7,4,0,-3,7],3.6); break
      case 'again': this.arc(0,1,8,-2.8,2.7,null,col,2.9);l([-8,-8,-8,-1,-2,-2]);break
      case 'help':
        this.arc(0,-3,5.5,-Math.PI,1.42,null,col,3)
        l([1,2,0,3],3)
        this.circle(0,8,1.8,col);break
      case 'settings':
        for(let i=0;i<8;i++) {c.rotate(TAU/8);this.box(-2,-11,4,6,1,col)}
        this.circle(0,0,6,null,col,4.3);break
      case 'map':
        this.poly([-10,-6,-4,-9,4,-6,10,-9,10,7,4,10,-4,7,-10,10],col,col,1.6)
        this.line([-4,-8,-4,7],INK,1.6);this.line([4,-5,4,9],INK,1.6);break
      case 'daily':
        this.box(-10,-8,20,18,4,col)
        for(const v of [-5,5]) this.box(v-1.4,-11,2.8,6,1.4,col,INK,.8)
        this.star(0,2,6,INK);break
      case 'closet':
        this.poly([-5,-8,-10,-6,-12,0,-7,2,-6,0,-6,10,6,10,6,0,7,2,12,0,10,-6,5,-8,2,-5,-2,-5],col,col,1.5)
        this.star(0,2,4,INK);break
      case 'bolt':
        this.poly([2,-10,-8,1,-1,1,-3,10,8,-2,1,-2],col,col,1.8);break
      case 'lock':
        this.arc(0,-2,5,-Math.PI,0,null,col,2.6)
        this.box(-8,-2,16,12,3,col)
        this.circle(0,3,1.6,INK);this.line([0,3,0,6],INK,1.7);break
      case 'share':
        l([-7,0,6,-7]);l([-7,0,6,7])
        for(const a of [[-7,0],[6,-7],[6,7]])this.circle(a[0],a[1],3.5,col)
        break
      case 'home':
        this.poly([-10,-1,0,-10,10,-1,7,-1,7,8,3,8,3,2,-3,2,-3,8,-7,8,-7,-1],col,col,1.7);break
      case 'cup':
        for(const x of [-7,7])this.circle(x,-3,4,null,col,2.3)
        this.box(-6,-9,12,14,6,col);this.box(-7,-9,14,4,2,col)
        l([0,2,0,8]);l([-5,9,5,9]);break
      case 'sound':
        this.poly([-9,-3,-5,-3,1,-8,1,8,-5,3,-9,3],col,col,1.5)
        for(const r of [5,9]) this.arc(0,0,r,-.82,.82,null,col,2.1)
        break
    }
    c.restore()
  }
  // 头盔和兔耳共用一套绘制参数，飞行、发射座和衣橱使用同一个角色。
  bunny(x, y, r, skin, angle, blink) {
    const c = this.c
    const suit = SKINS[skin] || SKINS[0]
    c.save()
    c.translate(x, y)
    c.rotate(angle || 0)
    c.scale(r / 20, r / 20)
    for (const side of [-1,1]) {
      this.oval(side*8,-19,5.2,13,WHITE,INK,2.2,side*.29)
      this.oval(side*8,-20,2.6,8,'#ff9097',null,0,side*.29)
    }
    this.circle(0,0,20.6,suit[2],INK,2.6)
    this.circle(0,-1,19.6,this.gradient(-19,36,'#94f5ff','#1d61cd'),WHITE,1.6)
    this.oval(0,2,16,13.2,WHITE,INK,1.6)
    for (const side of [-1,1]) {
      this.box(side*19.5-2.8,-5,5.6,11,2.6,suit[1],INK,1.3)
      this.oval(side*10,6,3.2,2,'#ff9c91')
      if (blink) this.line([side*8,1,side*5,1],INK,1.7)
      else {
        this.oval(side*6.5,1,2.2,3.1,INK)
        this.circle(side*6.5-.5,-.1,.75,WHITE)
      }
    }
    this.poly([-2,4,2,4,0,6],'#fc7778')
    this.arc(-1.7,5.4,1.85,.05,Math.PI*.91,null,INK,1.1)
    this.arc(1.7,5.4,1.85,.23,Math.PI-.05,null,INK,1.1)
    this.arc(0,-1,16.7,3.88,4.62,null,'#e7ffff',2.4)
    this.star(12.5,-12,4.7,suit[1],INK,1)
    if (skin === 5) this.poly([-7,-22,-7,-30,-3,-26,0,-33,3,-26,7,-30,7,-22],GOLD,INK,1.4)
    c.restore()
  }
}

function pinArt(p, type) {
  const c = p.c
  c.lineCap = 'round'
  c.lineJoin = 'round'
  if (type === 'peg') {
    p.circle(0,1,11,'#0b316a',INK,1.8)
    p.circle(0,0,9.5,p.gradient(-10,20,'#4dfaff','#009abf'),'#c1ffff',1.1)
    p.arc(0,0,7.4,.2,2.2,null,'#14619c',1.7)
    p.oval(-3,-4,3.7,2.1,'#efffff',null,0,-.65)
    p.circle(-6,0,1,WHITE)
  } else if (type === 'star') {
    p.glow(0,0,30,'rgba(255,169,14,.65)')
    p.circle(0,1,16,'#d34e0e',INK,2)
    p.circle(0,0,14.9,p.gradient(-15,30,'#fff354','#ff860a'),'#fff1a7',1.6)
    p.star(0,1,11.9,'#ffef55','#ef6e08',2.1,-.08)
    p.star(0,0,11.5,'#fff777','#fffedd',1.1,-.08)
    p.arc(0,0,12.9,3.65,4.45,null,WHITE,2.4)
    p.arc(0,0,13,.66,1.36,null,'#ffcd42',1.8)
  } else if (type === 'bumper') {
    p.circle(0,2,20,'#153bac',INK,2.2)
    p.circle(0,0,19,'#11ccd8','#9ffefd',1.7)
    p.circle(0,0,15.5,WHITE,INK,1.3)
    p.circle(0,0,11.5,p.gradient(-10,21,'#ff647a','#e51843'),'#ac1946',1.6)
    for (let i=0;i<3;i++) {
      c.rotate(TAU/3)
      p.circle(0,17,1.6,GOLD,INK,.7)
      p.poly([-3,-4,0,-8,3,-4],WHITE)
    }
    p.circle(0,0,2.2,GOLD)
  } else if (type === 'gate') {
    p.circle(0,0,17,'#1e105c','#d6aaff',1.8)
    for(let i=0;i<3;i++) {
      c.rotate(TAU/3)
      p.arc(0,0,14,.05,1.65,null,'#8752ff',4)
      p.arc(0,0,12,.5,2,null,'#de9bff',2.5)
      p.spark(0,13,3.5,WHITE)
    }
    p.circle(0,0,7,'#130439','#6938d0',2)
  } else {
    const colors = type === 'bomb' ? ['#ff8ca1','#e8185c'] :
      type === 'charge' ? ['#80ffc8','#00a084'] : ['#ffcc76','#f16a35']
    p.circle(0,1,15,colors[1],INK,2.3)
    p.circle(0,0,14,p.gradient(-14,28,colors[0],colors[1]),WHITE,1.4)
    if (type === 'charge') p.icon('bolt',0,0,20,WHITE)
    if (type === 'bomb') {
      p.poly([-10,-1,-5,-3,-6,-9,0,-5,5,-10,5,-4,11,-2,6,2,9,8,2,6,-2,11,-4,5,-10,6,-6,2],WHITE)
      p.circle(0,0,3.9,'#ff435c')
    }
    if (type === 'split') {
      for(const a of [[0,-5],[-5,4],[5,4]]) p.circle(a[0],a[1],4,WHITE,'#e36727',1.1)
    }
    p.arc(0,0,11.4,3.8,4.48,null,'#ffffff',1.6)
  }
}

function sprites(platform) {
  const keys = Object.keys(COLORS)
  const tile = 64
  const px = 3 * tile
  const sheet = platform.surface(px * keys.length, px)
  const pen = new Pen(sheet.getContext('2d'))
  keys.forEach((type, i) => {
    pen.c.save()
    pen.c.translate((i+.5)*px,px/2)
    pen.c.scale(3,3)
    pinArt(pen,type)
    pen.c.restore()
  })
  return (ctx, type, x, y, scale, rotate) => {
    const side = tile * (scale || 1)
    const i = keys.indexOf(type)
    if (rotate) {
      ctx.save()
      ctx.translate(x,y)
      ctx.rotate(rotate)
      ctx.drawImage(sheet,i*px,0,px,px,-side/2,-side/2,side,side)
      ctx.restore()
    } else ctx.drawImage(sheet,i*px,0,px,px,x-side/2,y-side/2,side,side)
  }
}

module.exports = { Pen, sprites, TAU, COLORS, INK, WHITE, GOLD, MINT, LILAC }
