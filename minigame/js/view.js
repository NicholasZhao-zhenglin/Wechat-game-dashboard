'use strict'

const { Pen, sprites, TAU, INK, WHITE, GOLD, MINT, LILAC } = require('./art')
const { MAPS, WORLDS, randomFor } = require('./levels')
const { SKINS } = require('./progress')
const board = require('./board')
const dialogs = require('./dialogs')

const pad = n => n < 10 ? '0' + n : String(n)
const COLORS = {
  gold: ['#fff395', '#ffbd25', '#f17114', '#fffad5', '#55202c'],
  aqua: ['#8dfff1', '#32d8e9', '#087fc7', '#dfffff', '#123764'],
  blue: ['#4954b2', '#302c80', '#19185b', '#8389ef', WHITE],
  dark: ['#262963', '#1e1c54', '#0f0e3d', '#525cb2', '#c8d3ff']
}

class View {
  constructor(game) {
    this.g = game
    this.p = new Pen(game.platform.ctx)
    this.c = this.p.c
    this.sprite = sprites(game.platform)
    this.reset()
    const rand = randomFor(92)
    this.stars = Array.from({ length: 56 }, () => ({ x: rand()*390, y: rand(), phase: rand()*TAU, size: rand()*2.4+.65 }))
  }
  reset() { this.previewKey = ''; this.path = [] }
  get h() { return this.g.view.height }
  get t() { return this.g.profile.motion ? this.g.t : 0 }
  get w() { return WORLDS[this.g.round ? this.g.round.level.world : this.g.world] }
  pressed(id) { return this.g.touch && this.g.touch.id === id }
  label(n) { return pad(n) }
  pin(type, x, y, scale, angle) { this.sprite(this.c, type, x, y, scale, angle) }

  draw() {
    const { c, g, p, h } = this
    const v = g.view
    const scale = v.scale * v.dpr
    c.save()
    c.scale(scale, scale)
    c.translate(v.left / v.scale, v.top / v.scale)
    c.lineCap = 'round'
    c.lineJoin = 'round'
    const ox = -v.left/v.scale
    const oy = -v.top/v.scale
    const w = v.w/v.scale
    const height = v.h/v.scale
    p.rect(ox-1,oy-1,w+2,height+2,'#0d074a')
    g.buttons = []
    if (!g.ready) {
      p.bunny(195,h*.5-18,27,0,0,false)
      p.text('月兔正在出发',195,h*.5+43,16,LILAC)
    } else {
      this.sky(ox,oy,w,height)
      if (g.screen === 'home') this.home()
      if (g.screen === 'map') this.map()
      if (g.screen === 'closet') this.closet()
      if (g.screen === 'game') board(this)
      if (g.modal) {
        g.buttons = []
        p.rect(ox-1,oy-1,w+2,height+2,'rgba(5,4,36,.77)')
        dialogs(this)
      }
      if (g.messageTime > 0) {
        const y = h - 61
        const width = Math.min(372, 44+g.toast.length*14)
        p.box(195-width/2,y-21,width,42,20,'#12113f','#798bfc',1.5)
        p.text(g.toast,195,y,14,WHITE)
      }
    }
    c.restore()
  }

  sky(x, y, width, height) {
    const { p,c,g,h } = this
    const t = this.t
    if (g.screen !== 'home' && g.assets.sky) {
      const bw = Math.min(width, Math.max(390,height*.72))
      c.drawImage(g.assets.sky,195-bw*.5,y,bw,height)
      if (width > bw) {
        for (const s of [-1,1]) {
          const k = 195+s*bw/2
          const grad = c.createLinearGradient(k,0,k-s*65,0)
          grad.addColorStop(0,'#0d074a')
          grad.addColorStop(1,'rgba(13,7,74,0)')
          p.rect(k - (s===1 ? 65:0),y,65,height,grad)
        }
      }
      if (g.screen !== 'closet') {
        c.globalAlpha = .26
        p.glow(330,185,380,this.w.tint)
        p.glow(85,h*.85,370,this.w.tint)
        c.globalAlpha = 1
      }
    }
    if (g.screen === 'home') {
      p.rect(x,y,width,height,'#100557')
      const ry = (h-700)*.64-27
      if (g.assets.cover) {
        c.drawImage(g.assets.cover,0,ry,390,693)
        p.rect(0,ry,390,47,p.gradient(ry,47,'#100557','rgba(16,5,87,0)'))
        p.rect(0,ry+533,390,161,p.gradient(ry+533,161,'rgba(16,5,87,0)','#100557'))
      } else {
        p.bunny(195,h*.43,85,g.profile.skin,.08)
        p.text('月兔弹珠社',195,146,51,GOLD,true,'center',INK,6)
      }
    }
    for (let i=0; i<this.stars.length; ++i) {
      const a=this.stars[i]
      if (g.screen==='home' && a.y<.68 && i%6) continue
      c.globalAlpha = .34+.31*Math.sin(t*1.45+a.phase)
      p.spark(a.x,a.y*h,a.size,i%4===1 ? GOLD : WHITE)
    }
    c.globalAlpha = 1
    if (g.profile.motion) {
      const streak = (g.t*.51)%3.8
      if (streak<1) {
        c.globalAlpha = Math.sin(streak*Math.PI)*.62
        const sx = 388-streak*276
        const sy = 15+streak*149
        p.line([sx,sy,sx+31,sy-17],'#a0e5ff',1.15)
        p.spark(sx,sy,3,WHITE)
        c.globalAlpha=1
      }
    }
  }

  round(id, x, y, icon, size, shade) {
    const p = this.p
    const r = (size||39)/2
    const dy = this.pressed(id) ? 2 : 0
    this.g.button(id,x,y,Math.max(44,2*r),Math.max(44,2*r))
    p.circle(x,y+2,r+1,INK)
    p.circle(x,y+dy,r,p.gradient(y-r,2*r,'#4744aa','#252272'),shade || '#8f92f0',1.7)
    p.arc(x,y+dy,r-3,3.93,5.09,null,'#7776d2',1.4)
    p.icon(icon,x,y+dy,r*1.15,WHITE)
  }

  button(id, label, x, y, w, h, palette, icon, font) {
    const p = this.p
    const down = this.pressed(id)
    const hi = h > 50 ? 6 : 4
    this.g.button(id,x,y,w,Math.max(h+hi,43))
    const colors = COLORS[palette||'blue']
    const r = h/2
    const x0 = x-w/2
    const y0 = y-r
    const offset = down ? hi-1 : 0
    const yt = y0+offset
    p.box(x0-2,y0+2,w+4,h+hi+2,r+2,'#090931',INK,2)
    p.box(x0,y0+hi,w,h,r,colors[2],INK,2)
    p.box(x0,yt,w,h,r,p.gradient(yt,h,colors[0],colors[1]),colors[3],2.1)
    p.line([x0+r,yt+4,x0+w-r,yt+4],'rgba(255,255,255,.29)',2)
    p.arc(x0+r,yt+r,r-4,3.62,4.38,null,'rgba(255,255,255,.6)',2.6)
    const fs = font || (h>50?22:16)
    const iconSize = fs*1.1
    const dx = icon ? (iconSize+7)/2 : 0
    if (icon) p.icon(icon,x-label.length*fs*.5-4,y+offset,iconSize,colors[4])
    p.text(label,x+dx,y+offset+.6,fs,colors[4])
  }

  rating(x, y, count, r, gap) {
    for (let i=0;i<3;++i) {
      const a = i-1
      const sx=x+a*gap
      const sy=y+(a!==0? r*.2:0)
      const earned=i<count
      pStar(this.p, sx,sy,r,earned,a*.13)
    }
  }

  header(title) {
    const {p,g}=this
    this.round('home',33,32,'left')
    p.text(title,195,33,25,WHITE,true,'center',INK,4)
    p.box(297,17,80,31,16,'#1c175d','#666cd2',1.5)
    p.star(314,32,10,GOLD,'#ff9931',1.4)
    p.text(g.total+'/72',346,33,14,WHITE)
  }

  home() {
    const {p,g,h,t}=this
    const id = g.profile.current
    const continued=!!g.profile.runs[id]
    const y = h-155
    this.round('settings',33,25,'settings',35)
    this.round('help',357,25,'help',35)
    const lift=Math.sin(t*2.4)*1.8
    const show = h>724
    if (show) {
      const text = '第 '+pad(id+1)+' 关  ·  '+ MAPS[id][0]
      p.text(text,195,y-59,14,'#fff3dc',true,'center','#150948',3)
      p.spark(107,y-59,4,GOLD); p.spark(283,y-59,4,GOLD)
    }
    this.button('start',continued?'继续挑战':(id>0?'继续闯关':'开始游戏'),195,y+lift,256,59,'gold','play',25)
    p.spark(78,y-20+lift,9,WHITE)
    p.spark(310,y+23+lift,7,WHITE)
    const links=[['map','星图','map', '#78efff'],['daily','每日挑战','daily',GOLD],['closet','装扮','closet','#ffa8de']]
    for(let i=0;i<3;i++){
      const [id,label,icon,col]=links[i]
      const x=195+(i-1)*108
      const y=h-63+(this.pressed(id)?3:0)
      g.button(id,x,y,96,79)
      p.circle(x,y-9,24,'#24206d','#6767bf',1.5)
      p.circle(x,y-11,22,p.gradient(y-33,43,'#5147be','#2e278b'),'#8986fb',1)
      p.icon(icon,x,y-10,24,col)
      p.text(label,x,y+28,14,WHITE)
      if(i===1 && g.profile.daily.day!==g.today) p.circle(x+18,y-26,5,'#ff5158','#fff4db',1.5)
    }
  }

  map() {
    const {p,g,h,w,t}=this
    this.header('冒险星图')
    if (g.world>0) this.round('backward',55,105,'left',32)
    if (g.world<3) this.round('forward',335,105,'right',32)
    p.text('0'+(g.world+1)+'   '+w.name,195,99,22,w.color)
    p.text(w.motto,195,132,13,LILAC,false)
    const xs = [104,260,128,276,145,253]
    const ys = xs.map((_,i) => 194 + i*(h-300)/5)
    const coords=[]
    for (let i=0;i<6;i++) coords.push(xs[i],ys[i])
    p.line(coords,'#151849',11)
    p.line(coords,'#43459a',6)
    for(let i=1;i<6;i++){
      for(let j=1;j<=8;j++){
        const u=j/9
        const x=xs[i-1]*(1-u)+xs[i]*u
        const y=ys[i-1]*(1-u)+ys[i]*u
        p.circle(x,y,2.2,g.world*6+i<=g.maxLevel?w.color:'#7a7bc6')
      }
    }
    for (let i=0;i<6;++i) {
      const id = g.world*6+i
      const locked = id>g.maxLevel
      const rec=g.profile.levels[id]
      const cur = id===g.profile.current
      const x=xs[i], y=ys[i]+(this.pressed('stage'+id)?2:0)
      if (cur) {
        p.glow(x,y,66,w.shade)
        p.circle(x,y,35+2*Math.sin(t*3),null,w.color,1.8)
      }
      p.circle(x,y+3,30,INK,INK,3)
      p.circle(x,y+2,29,locked?'#242659':w.shade)
      p.circle(x,y-1,28,p.gradient(y-29,55,locked?'#494979':w.color,locked?'#2a2b62':w.shade),locked?'#686da8':WHITE,2)
      if (locked) p.icon('lock',x,y-1,22,'#b1b8db')
      else p.text(pad(id+1),x,y-1,23,WHITE,true,'center','#161843',3)
      if (!locked) this.rating(x,y+25,rec.medals,8,17)
      const right=i%2===0
      const align=right?'left':'right'
      const tx=x+(right?48:-48)
      p.text(MAPS[id][0],tx,y-8,16,locked?'#acafd2':WHITE,true,align,INK,3)
      const subtitle = locked ? ('第 '+pad(id+1)+' 关') : g.profile.runs[id]?'继续挑战': rec.score ? (rec.score+' 分') : '待点亮'
      p.text(subtitle,tx,y+14,12,cur?w.color:LILAC,false,align,INK,3)
      g.button('stage'+id,x+(right?54:-54),y,177,75)
    }
    for (let i=0;i<4;i++) p.box(156+22*i,h-29,i===g.world?17:8,7,4,i===g.world?w.color:'#535a9f')
  }

  closet() {
    const {p,g,h,t}=this
    this.header('月兔衣橱')
    const skin=g.profile.skin
    const sy=104+(h-700)*.22
    p.glow(195,sy+35,112,SKINS[skin][2])
    p.oval(195,sy+87,68,10,'rgba(18,11,74,.62)',SKINS[skin][1],2)
    p.bunny(195,sy+32+Math.sin(t*2.7)*3,41,skin,.08*Math.sin(t*1.45),t%3.6>3.47)
    p.text(SKINS[skin][0],195,sy+120,19,SKINS[skin][3])
    const cy=sy+154
    const rh=(h-cy-60)/3
    for(let i=0;i<6;i++) {
      const [name,need,col]=SKINS[i]
      const locked=g.total<need
      const eq=skin===i
      const x=i%2?280:110, y=cy+rh*(Math.floor(i/2)+.5)+(this.pressed('skin'+i)?2:0)
      p.box(x-76,y-rh/2+6,152,rh-12,20,eq?'#32347e':'#1d1e60',eq?col:'#4e539e',eq?2.7:1.5)
      this.c.globalAlpha=locked?.62:1
      p.bunny(x,y-13,23,i,-.13)
      this.c.globalAlpha=1
      p.text(name,x,y+24,15,eq?col:WHITE)
      if (locked) {
        p.icon('lock',x+55,y-rh/2+28,17,LILAC)
        p.text(need+' 枚奖星解锁',x,y+44,12,LILAC,false)
      } else p.text(eq?'穿戴中':'点击穿戴',x,y+44,12,eq?MINT:LILAC)
      if (eq) p.icon('check',x+55,y-rh/2+29,17,MINT)
      g.button('skin'+i,x,y,152,rh-12)
    }
    const complete=g.total===MAPS.length*3
    p.text(complete?'全星达成  ·  月兔弹珠大师':'闯关收集奖星，解锁新的头盔与尾焰',195,h-28,13,complete?GOLD:LILAC,false)
  }
}

function pStar(p,x,y,r,earned,angle) {
  p.star(x,y+1,r,earned?'#ff9926':'#252259',INK,2,angle)
  p.star(x,y,r,earned?GOLD:'#484582',earned?'#fff4ad':'#8c87c2',1.1,angle)
}

module.exports = View
