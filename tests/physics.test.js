'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const { Round, STEP, HEIGHT, FLOOR, R } = require('../minigame/js/physics')
const { MAPS, createLevel, dateKey } = require('../minigame/js/levels')
const { play } = require('../tools/playtest')

function checkLayout(level) {
  assert.ok(level.targets > 0)
  assert.ok([0,2].includes(level.pins.filter(p=>p.type==='gate').length))
  for (const p of level.pins) {
    assert.ok(p.r>0 && p.x-p.r>=10 && p.x+p.r<=380 && p.y-p.r>=65 && p.y+p.r<HEIGHT-45)
    for (const q of level.pins.slice(p.id+1)) {
      assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>=p.r+q.r, JSON.stringify([p,q]))
    }
  }
}

test('24 关和一年内的每日挑战都有合法边界、独立圆钉和配对星门', () => {
  assert.equal(MAPS.length,24)
  MAPS.forEach((_,i)=>checkLayout(createLevel(i)))
  for(let i=1;i<=366;i++) {
    const day=dateKey(new Date(2028,0,i))
    checkLayout(createLevel(-1,day))
    assert.deepEqual(createLevel(-1,day),createLevel(-1,day))
  }
  assert.notDeepEqual(createLevel(-1,20280101).pins,createLevel(-1,20280102).pins)
})

test('首关按提示瞄准，第一次碰撞即点亮金星', () => {
  const r=new Round(0)
  const star=r.level.pins.find(p=>p.type==='star')
  assert.equal(r.shoot(30,20),false)
  r.shoot(star.x,star.y)
  assert.equal(r.shoot(172,300),false)
  for(let i=0;i<100&&!r.combo;i++)r.step()
  assert.equal(star.alive,false)
  assert.equal(r.score,500)
  assert.equal(r.remaining,4)
})

test('预测虚线与真实轨迹逐点吻合，预测不消耗弹珠和冲刺', () => {
  for (let level=0;level<24;level++) {
    const r=new Round(level)
    function check(x,y,dash){
      const before=JSON.stringify(r.snapshot())
      const path=r.preview(x,y)
      assert.equal(JSON.stringify(r.snapshot()),before)
      assert.ok(path.length>0)
      if(dash)r.dash(x,y)
      else r.shoot(x,y)
      const b=r.main
      let tick=0
      for(const target of path){
        while(tick<target.step){r.step();tick++}
        assert.equal(b.x,target.x)
        assert.equal(b.y,target.y)
      }
    }
    check(69+level*9,271,false)
    if(r.canDash) check(323,320,true)
  }
})

test('冲刺只能使用一次，击中闪电后恢复，爆破连锁不会重复计分', () => {
  const r=new Round(11)
  r.shoot(100,200)
  assert.ok(r.dash(125,300))
  assert.ok(!r.dash(300,300))
  const charge=r.level.pins.find(p=>p.type==='charge')
  r.hit(charge,r.main)
  assert.ok(r.dash(270,350))
  const bomb=r.level.pins.find(p=>p.type==='bomb')
  r.hit(bomb,r.main)
  const score=r.score
  assert.ok(r.combo>3)
  r.hit(bomb,r.main)
  assert.equal(r.score,score)
})

test('星门传送后有冷却，弹簧持续存在，分裂球不可代替月兔冲刺', () => {
  const r=new Round(20)
  r.shoot(256,231)
  const pins=r.level.pins
  const [a,b]=pins.filter(p=>p.type==='gate')
  Object.assign(r.main,{x:a.x,y:a.y,vx:150,vy:130})
  r.step()
  assert.equal(r.main.x,b.x)
  assert.equal(r.main.y,b.y)
  r.step()
  assert.ok(r.main.x>b.x && r.main.portal>0)
  const bumper=pins.find(p=>p.type==='bumper')
  Object.assign(r.main,{x:bumper.x,y:bumper.y-29,vx:0,vy:400})
  r.step()
  assert.ok(r.main.vy<0 && bumper.alive)
  r.hit(pins.find(p=>p.type==='split'),r.main)
  assert.equal(r.balls.length,3)
  r.balls.shift()
  assert.equal(r.canDash,false)
})

test('底盘返球、耗尽判负和清场优先级', () => {
  const r=new Round(0)
  r.shoot(100,200)
  Object.assign(r.main,{ x:r.basket,y:FLOOR-R-1,vx:0,vy:500 })
  r.step()
  assert.equal(r.catches,1)
  assert.equal(r.remaining,5)
  for (let i=0;i<5;i++){
    r.shoot(86,400)
    Object.assign(r.main,{x:30,y:HEIGHT+R+1,vx:0,vy:300})
    r.step()
  }
  assert.equal(r.state,'lost')
  assert.equal(r.medals,0)
  assert.equal(r.shoot(220,222),false)
  const won=new Round(1)
  won.remaining=1
  won.shoot(100,250)
  for (const pin of won.level.pins.filter(p=>p.type==='star'))won.hit(pin,won.main)
  won.main.y=HEIGHT+R+1
  won.step()
  const score=won.score
  for(let i=0;i<120;i++)won.step()
  assert.equal(won.state,'won')
  assert.equal(won.score,score)
})

test('存档可重放飞行状态，坏档和已结束的关卡会被忽略', () => {
  const r=new Round(18)
  r.shoot(195,260)
  for(let i=0;i<37;i++)r.step()
  const snap=r.snapshot()
  const copy=Round.restore(JSON.parse(JSON.stringify(snap)))
  const baseline=JSON.stringify(snap)
  assert.ok(copy)
  for(let j=0;j<Math.ceil(14/STEP);j++){r.step();copy.step()}
  assert.deepEqual(copy.snapshot(),r.snapshot())
  assert.equal(JSON.stringify(snap),baseline)
  snap.state.balls[0].x=NaN
  assert.equal(Round.restore(snap),null)
  assert.equal(Round.restore({}),null)
  assert.equal(Round.restore(play(0,3).snapshot()),null)
})

test('全部关卡仅通过正常发射与冲刺都能获得三星', () => {
  for(let i=0;i<MAPS.length;i++){
    let best=0
    for(let k=0;k<100 && best<3;k++){
      const r=play(i,(i+1)*100003+k*7919)
      best=Math.max(best,r.medals)
      assert.ok(r.score>=0 && Number.isFinite(r.score))
      assert.ok(r.shots<=r.level.balls+r.catches)
    }
    assert.equal(best,3,MAPS[i][0])
  }
})
