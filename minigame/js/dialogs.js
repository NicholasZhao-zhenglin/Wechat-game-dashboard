'use strict'

const { GOLD, LILAC, INK, MINT, WHITE, COLORS } = require('./art')
const { MAPS, WORLDS } = require('./levels')
const { SKINS } = require('./progress')

function panel(ui, title, height, close, tint) {
  const {p,h}=ui
  const top=(h-height)/2
  const color=tint||'#8bb5ff'
  p.box(22,top+7,346,height,31,INK,INK,5)
  p.box(22,top,346,height,31,p.gradient(top,height,'#31318b','#191456'),color,2.5)
  p.box(28,top+6,334,height-12,26,null,'rgba(255,255,255,.16)',1.3)
  p.text(title,195,top+45,25,WHITE,true,'center',INK,3.4)
  const dx=title.length*12.5+19
  p.spark(195-dx,top+45,6,GOLD)
  p.spark(195+dx,top+45,6,GOLD)
  if (close) ui.round(close,339,top+28,'close',30)
  return top
}

function result(ui) {
  const {p,g,t}=ui
  const r=g.round
  const daily=!!r.level.day
  const won=r.state==='won'
  const finale=won && r.level.id===MAPS.length-1
  const info=g.newRecord
  const top=panel(ui,won?(finale?'星海全通':'金星全亮'):'再试一次',514,'',won?GOLD:'#aa96ff')
  if (won) {
    const u=g.profile.motion?Math.min(1,g.screenTime*3):1
    ui.rating(195,top+105,r.medals,26*(.8+.2*u),57)
    for(let i=0;i<6;i++) p.spark(74+i*48,top+85+Math.sin(t*4+i*36)*19,3.7,GOLD)
  } else {
    p.bunny(195,top+103,20,g.profile.skin,-.23,t%3>2.8)
    p.text('还差 '+r.left+' 颗金星',195,top+143,15,GOLD)
  }
  const content=won?top:top+11
  p.text(daily?'每日挑战':('第 '+ui.label(r.level.id+1)+' 关  ·  '+r.level.name),195,content+166,14,LILAC)
  p.text(r.score,195,content+207,40,WHITE,true,'center',INK,4.5)
  if (info && info.high) {
    p.box(265,content+192,62,22,11,'#ee4161')
    p.text('新纪录',296,content+203,12,WHITE)
  }
  if (won) {
    const goals=[
      ['金星全亮',true],
      [r.bestCombo+' / '+r.comboGoal+' 连击',r.bestCombo>=r.comboGoal],
      ['余球 '+r.remaining+' / '+r.reserveGoal,r.remaining>=r.reserveGoal]
    ]
    for(let i=0;i<goals.length;i++) {
      const x=94+101*i
      const met=goals[i][1]
      p.circle(x,top+259,10,met?'#30d6ac':'#494988')
      if(met)p.icon('check',x,top+259,14,INK)
      else p.line([x-4,top+259,x+4,top+259],LILAC,1.8)
      p.text(goals[i][0],x,top+285,13,met?WHITE:LILAC)
    }
    const unlock=info && info.skin>=0
    const text=unlock?'新装扮解锁  ·  '+SKINS[info.skin][0]:finale?'四大星区已点亮  ·  收集更多奖星吧':daily?'今日最高  '+g.dailyBest+' 分':'余球奖励  +'+r.remaining*300+' 分'
    p.text(text,195,top+322,15,unlock?GOLD:MINT)
  } else {
    p.text('最高连击  '+r.bestCombo+'      接球  '+r.catches+' 次',195,top+266,15,WHITE)
    p.text(r.dashes===0?'飞行时按住屏幕，松手冲刺穿透金星':'瞄准下方接球盘，接住月兔就能再来一发',195,top+314,13,MINT)
  }
  const main=daily||!won?'retry':finale?'map':'next'
  ui.button(main, daily||!won?'再来一局':finale?'返回星图':'下一关',195,top+380,250,52,'gold',main==='retry'?'again':main==='map'?'map':'play',21)
  const links=[['home','home','首页'],won&&!daily?['retry','again','重玩']:['map','map','星图'],['share','share','分享']]
  for (let i=0;i<links.length;i++) {
    const [id,icon,label]=links[i]
    const x=99+i*96
    ui.round(id,x,top+445,icon,34)
    p.text(label,x,top+478,13,LILAC)
    g.button(id,x,top+457,84,67)
  }
}

function pause(ui) {
  const {p,g}=ui
  const r=g.round
  const y=panel(ui,'已暂停',441,'resume')
  p.text(r.level.day?'每日挑战':('第 '+ui.label(r.level.id+1)+' 关  ·  '+r.level.name),195,y+89,18,GOLD)
  p.text('三星目标',195,y+133,14,LILAC)
  p.text('点亮金星  ·  '+r.comboGoal+' 连击  ·  剩余 '+r.reserveGoal+' 球',195,y+161,16,WHITE)
  ui.button('resume','继续游戏',195,y+222,258,51,'gold','play',20)
  ui.button('retry','重新开始',195,y+290,258,46,'blue','again',17)
  const opts=[['home','home','首页'],['map','map','星图'],['help','help','玩法'],['settings','settings','设置']]
  for(let i=0;i<opts.length;i++){
    const [id,icon,name]=opts[i]
    const x=82+i*75
    ui.round(id,x,y+364,icon,36)
    p.text(name,x,y+399,13,LILAC)
    g.button(id,x,y+377,62,62)
  }
}

function settings(ui) {
  const {p,g}=ui
  const y=panel(ui,'游戏设置',393,'close')
  const items=[['music','背景音乐'],['effects','弹射音效'],['haptic','触感反馈'],['motion','动态特效']]
  items.forEach(([id,label],i)=>{
    const cy=y+110+59*i
    const on=g.profile[id]
    p.text(label,66,cy,17,WHITE,true,'left')
    p.text(on?'开':'关',242,cy,14,on?MINT:LILAC)
    p.box(262,cy-15,62,30,15,on?'#20cfa4':'#444583',INK,1.6)
    p.circle(on?309:277,cy,11,WHITE)
    g.button(id,195,cy,287,53)
  })
  p.text('进度保存在当前微信设备上',195,y+352,13,LILAC,false)
}

function help(ui) {
  const {p,t}=ui
  const y=panel(ui,'弹射手册',619,'close')
  p.text('拖动瞄准，松手发射。点亮所有金星即可过关。',195,y+88,13,WHITE)
  p.box(44,y+112,302,78,16,'#14164f','#5164b6',1.5)
  p.icon('bolt',71,y+140,23,MINT)
  p.text('飞行中按住减速，松手冲刺',91,y+139,16,MINT,true,'left')
  p.text('每球一次。冲刺时可穿透多颗圆钉和金星。',195,y+170,13,WHITE,false)
  const tips=[
    ['star','金星','每颗 500 分，一发连中多颗有加分'],
    ['peg','蓝钉','碰撞后消失，借反弹改变方向'],
    ['bumper','弹簧','持续反弹，冲刺也无法穿过'],
    ['bomb','爆破','点亮周围一圈，能连锁引爆'],
    ['charge','闪电','恢复一次冲刺，最多保留一次'],
    ['gate','星门','从另一扇门沿原方向飞出'],
    ['split','棱镜','多放出两颗小球，帮你收集金星']
  ]
  tips.forEach(([type,name,tip],i)=>{
    const cy=y+222+42*i
    ui.pin(type,64,cy,.85,type==='gate'?t:0)
    p.text(name,89,cy,14,COLORS[type],true,'left')
    p.text(tip,135,cy,12,WHITE,false,'left')
  })
  p.text('接球盘接住月兔，可拿回一颗弹珠。',195,y+518,14,GOLD)
  ui.button('close','知道了',195,y+566,222,45,'gold',null,17)
}

function daily(ui) {
  const {p,g,h}=ui
  const d=String(g.today)
  const y=panel(ui,'每日挑战',418,'close',GOLD)
  p.text(d.slice(4,6)+' 月 '+d.slice(6)+' 日   ·   今日星图',195,y+90,16,LILAC)
  p.bunny(195,y+161,30,g.profile.skin,.11)
  p.text('今日最高  '+g.dailyBest+' 分',195,y+225,21,GOLD)
  p.text(g.invited?'好友成绩  '+g.invited+' 分':'每天一张星图，所有人布局相同',195,y+263,15,WHITE)
  p.text('可以反复挑战，取当天最高分',195,y+290,13,LILAC,false)
  const dsave=g.profile.runs[-1]
  ui.button('playDaily',dsave&&dsave.day===g.today?'继续挑战':'开始挑战',195,y+352,251,51,'gold','play',20)
}

function intro(ui) {
  const {g,p,t}=ui
  const [type,name,line1,line2]=g.constructor.INTRO[g.round.level.id]
  const y=panel(ui,'新机关',361,'',COLORS[type])
  p.glow(195,y+119,71,COLORS[type])
  ui.pin(type,195,y+119,2.1,type==='gate'?t:0)
  p.text(name,195,y+182,21,COLORS[type])
  p.text(line1,195,y+220,15,WHITE)
  p.text(line2,195,y+245,15,LILAC,false)
  ui.button('resume','出发',195,y+300,208,46,'gold','play',19)
}

const dialogs={ result, pause, settings, help, daily, intro }
module.exports=ui=>dialogs[ui.g.modal](ui)
