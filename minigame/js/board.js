'use strict'

const { HEIGHT, WIDTH, START, FLOOR } = require('./physics')
const { GOLD, INK, WHITE, MINT, LILAC } = require('./art')
const { SKINS } = require('./progress')

function hud(ui, r) {
  const {p,g,h,w}=ui
  const top = g.boardY/2
  const ly = g.boardY+HEIGHT
  const bottom = h-ly
  ui.round('pause',32,top,'pause',40)
  p.text(r.level.day?'每日挑战':'第 '+ui.label(r.level.id+1)+' 关',72,top-11,17,WHITE,true,'left',INK,3)
  p.text(r.level.day?w.name:r.level.name,72,top+13,13,w.color,true,'left',INK,3)
  p.text('得分',211,top-13,12,LILAC)
  p.text(r.score,211,top+11,23,WHITE,true,'center',INK,3)
  p.box(278,top-21,99,42,20,'#211d60','#605bc0',1.6)
  ui.pin('star',301,top,.83)
  p.text(r.stars+' / '+r.level.targets,341,top+.8,17,GOLD)
  const by=ly+bottom*.34
  p.bunny(35,by,13,g.profile.skin,-.13)
  p.text('× '+r.remaining,57,by,19,WHITE,true,'left',INK,3)
  const active=r.canDash || r.state==='aim'
  const col=active?MINT:'#979ec5'
  p.box(117,by-16,129,32,16,active?'#103f59':'#252951',active?'#47b9c6':'#525677',1.4)
  p.icon('bolt',138,by,18,col)
  p.text(active?'冲刺就绪':'冲刺已用',193,by+.4,14,col)
  p.icon('cup',281,by,18,GOLD)
  p.text('最高 '+r.bestCombo,300,by+.5,14,WHITE,true,'left',INK,2)
  let hint
  if (r.state==='won') hint='金星全亮！'
  else if (r.state==='lost') hint='还差 '+r.left+' 颗金星'
  else if (g.gesture==='dash') hint='松手向目标冲刺，短暂穿透圆钉'
  else if (g.gesture==='shoot') hint=g.touch.y>START.y+8?'松手发射  ·  滑回顶部取消':'松手取消'
  else if (r.state==='aim') hint=r.shots===0?'拖动瞄准 · 松手发射，点亮所有金星':'还差 '+r.left+' 颗金星  ·  拖动瞄准，松手发射'
  else if (r.canDash) hint=g.coach>0?'现在点一颗金星，冲刺穿过去！':'长按减速瞄准  ·  松手冲刺'
  else hint=r.main?'接球盘接住月兔，返还 1 颗弹珠':'小弹珠也能点亮金星'
  p.text(hint,195,ly+bottom*.78,14,g.coach>0?GOLD:WHITE,true,'center',INK,3)
}

function rails(ui, r) {
  const { p,c,w,t }=ui
  const h=HEIGHT
  p.box(5,0,380,h,26,'rgba(13,12,65,.62)','#0b0838',5)
  p.box(8,2,374,h-5,23,p.gradient(0,h,'rgba(49,52,136,.37)','rgba(14,12,70,.48)'),w.shade,3)
  p.box(11,5,368,h-11,21,null,'rgba(163,188,255,.27)',1.4)
  c.save()
  c.globalAlpha=.2
  p.glow(195,100,210,w.shade)
  for (const size of [168,132,97]) p.circle(195,266,size,null,'#666bb5',.75)
  p.oval(195,266,169,63,null,'#7d89c8',1.5,-.52)
  p.circle(195,266,38,null,w.color,1)
  p.star(195,266,24,w.shade)
  c.restore()
  for (const side of [0,1]) {
    c.save()
    if (side) { c.translate(WIDTH,0); c.scale(-1,1) }
    for(const y of [70,202,337,461]) {
      p.box(3,y-18,8,36,4,'#383991',INK,1)
      p.box(5,y-13,4,23,2,w.color)
      p.circle(7,y+14,1,WHITE)
    }
    p.arc(31,25,22,3.25,4.6,null,w.color,3)
    p.line([42,4,138,4],w.color,2.2)
    p.line([36,14,84,14],w.shade,2.3)
    for(let i=0;i<3;i++)p.line([94+i*8,11,90+i*8,17],w.shade,2)
    for (let i=0;i<4;i++) p.line([17+i*10,520,22+i*10,526],w.shade,3)
    c.restore()
  }
  if (r.state==='aim') {
    p.oval(195,33,36,19,'#121448',w.shade,3)
    p.oval(195,30,29,17,'#1c286c',w.color,1.5)
    const target = ui.g.gesture==='shoot' ? ui.g.touch : {x:195,y:310}
    const a = Math.max(-1.17,Math.min(1.17,Math.atan2(target.x-195,target.y-38)))
    c.save()
    c.translate(195,34)
    c.rotate(-a)
    p.box(-16,1,32,23,7,w.shade,INK,2)
    p.box(-19,15,38,10,5,w.color,INK,2)
    p.line([-12,18,10,18],WHITE,1.5)
    c.restore()
    p.bunny(195,32+Math.sin(t*2)*1.3,18,ui.g.profile.skin,-a*.47,t%4>3.89)
  } else {
    if (r.combo>=2) {
      const y=31
      const s=1+(ui.g.profile.motion?.12:0)*Math.sin(ui.g.comboPulse/.32*Math.PI)
      c.save()
      c.translate(195,y)
      c.scale(s,s)
      p.box(-65,-18,130,36,18,'#241656','#9457ad',1.4)
      p.text(r.combo,-17,0,25,GOLD)
      p.text('连击',22,1,15,WHITE)
      p.spark(-47,0,6,GOLD)
      p.spark(49,-2,5,MINT)
      c.restore()
    } else p.spark(195,31,8,w.color)
  }
}

function basket(ui, r) {
  const {p,c,t}=ui
  const x=r.basket, y=FLOOR, half=r.basketWidth/2
  p.line([80,y+13,310,y+13],'#29256f',2.6)
  for (let j=0;j<19;j++) p.circle(87+j*12,y+13,1.3,'#6667bd')
  c.save()
  c.translate(x,y)
  p.oval(0,5,half+2,9,'#102659',INK,3)
  p.box(-half,0,half*2,14,7,p.gradient(0,14,'#33beca','#106391'),'#71f6fb',1.5)
  p.oval(0,0,half,6,'#122660',MINT,2)
  p.oval(0,-1,half-6,3,'#4bfff0')
  for (const v of [-1,1]) {
    p.circle(v*(half-3),0,6.5,'#ff9624',INK,1.5)
    p.circle(v*(half-3),-1.6,4.6,GOLD,WHITE,1.2)
    p.circle(v*20,10,2,WHITE)
    p.spark(v*26,-9-Math.sin(t*4)*4,3.6,MINT)
  }
  p.text('+1',0,10,11,WHITE,true,'center','#23417b',2)
  c.restore()
}

function guide(ui, r) {
  const {p,c,g,t}=ui
  const shooting = r.state==='aim'
  const assist = (shooting && !g.gesture && !r.shots && !r.level.id && g.profile.tutorial) ||
    (r.canDash && g.coach>0 && !g.gesture)
  if (!shooting && g.gesture!=='dash' && !assist) return
  const pin = r.level.pins.find(q=>q.type==='star' && q.alive)
  if (!pin) return
  const target = g.gesture ? g.touch : pin
  const x=target.x, y=target.y
  if (shooting && y<=START.y+8) return
  if (shooting || g.gesture==='dash') {
    const b = r.main
    const key = [r.revision,x,y,b?b.x:0,b?b.y:0].join(',')
    if (key!==ui.previewKey) {
      ui.path = r.preview(x,y)
      ui.previewKey = key
    }
    let opacity = 1
    c.save()
    for (const dot of ui.path) {
      c.globalAlpha=opacity
      if (dot.hit) {
        p.circle(dot.x,dot.y,8,null,WHITE,1.5)
        opacity*=.6
      } else {
        const size=2.35+.58*Math.sin(dot.step*.25-t*9)
        p.circle(dot.x,dot.y,size,dot.through?MINT:WHITE,INK,.9)
      }
    }
    c.restore()
  }
  if (g.gesture || assist) {
    const color = shooting ? GOLD : MINT
    const radius=20+2*Math.sin(t*4)
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+t*.7
      p.arc(x,y,radius,a,a+1,null,color,2.5)
    }
    if (assist) {
      // 指引固定在发射座两侧，避开场上相邻的金星和机关。
      const cx=x<195 ? 78 : 312
      const width=shooting?86:96
      p.box(cx-width/2,38,width,29,14,INK,color,1.5)
      p.text(shooting?'瞄准金星':'点击金星冲刺',cx,53,13,color)
      p.poly([x-5,y-33,x+5,y-33,x,y-26],color,INK,1)
    }
  }
}

function flight(ui,r) {
  const {c,p,g,t}=ui
  const skin=g.profile.skin
  for(const b of r.balls) {
    const trail = g.trails.get(b)
    const col = b.through>0 ? MINT : b.main?SKINS[skin][3]:'#ff9e43'
    if(trail && g.profile.motion){
      c.save()
      for (let k=0;k<trail.length;k++) {
        const d=trail[k],u=(k+1)/trail.length
        c.globalAlpha=u*.69
        p.circle(d.x,d.y,(b.through>0?10:7)*u,col)
      }
      c.restore()
    }
    if (r.canDash && b.main) p.circle(b.x,b.y,17+Math.sin(t*7),null,MINT,1.4)
    if (b.main) p.bunny(b.x,b.y,10.5,skin,-b.vx*.00097)
    else {p.circle(b.x,b.y,10,WHITE,'#f89634',2);p.star(b.x,b.y,8,GOLD)}
  }
  for (const f of g.fx) {
    const a=f.life/f.duration
    c.globalAlpha=Math.min(1,a*1.65)
    if(f.kind==='ring') p.circle(f.x,f.y,6+(1-a)*f.size,null,f.color,2*a+.3)
    if(f.kind==='text') p.text(f.text,f.x,f.y,16,f.color,true,'center',INK,3)
    if(f.kind==='dot') p.circle(f.x,f.y,f.size*a,f.color)
    if(f.kind==='star') p.spark(f.x,f.y,f.size*a*1.4,f.color)
  }
  c.globalAlpha=1
}

module.exports = function board(ui) {
  const {p,c,g,t}=ui
  const r=g.round
  hud(ui,r)
  c.save()
  c.translate(0,g.boardY)
  if (g.kick && g.profile.motion) c.translate(Math.sin(t*136)*g.kick*14,Math.cos(t*152)*g.kick*12)
  rails(ui,r)
  c.save()
  c.beginPath()
  c.rect(10,7,370,HEIGHT-14)
  c.clip()
  for (const q of r.level.pins) {
    if (!q.alive) continue
    const scale = g.blinks[q.id] ? 1+g.blinks[q.id] : 1
    ui.pin(q.type,q.x,q.y,scale,q.type==='gate'?t*1.9:0)
    if (q.type==='star') {
      const a = Math.sin(t*3.3+q.id*4.2)
      if(a>.64) p.spark(q.x+9,q.y-10,(a-.64)*17,WHITE)
      if (r.left<=2) p.circle(q.x,q.y,19+1.6*a,null,'#ffe18a',1.3)
    }
  }
  guide(ui,r)
  basket(ui,r)
  flight(ui,r)
  c.restore()
  c.restore()
}
