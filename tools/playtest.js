'use strict'

// 只调用正式游戏的发射、冲刺和物理步进。没有修改球数或圆钉状态的捷径。
const { Round } = require('../minigame/js/physics')
const { MAPS, randomFor } = require('../minigame/js/levels')

function play(id, seed, day) {
  const rng = randomFor(seed)
  const round = new Round(id, day)
  let triggerAt = 0
  let firstHit = false
  function target(ball) {
    const pins = round.level.pins.filter(p => p.alive && ['star','bomb','split'].includes(p.type))
    if (ball) {
      const distance = p => Math.hypot(p.x-ball.x,p.y-ball.y)
      pins.sort((a,b)=>distance(a)-distance(b))
    }
    const p = pins[Math.floor(rng() * pins.length * (ball ? .4 : 1))]
    return [p.x+rng()*10-5, p.y+rng()*10-5]
  }
  for (let tick=0;tick<36000;tick++) {
    if (round.state === 'aim') {
      const delay = Math.floor(150*rng())
      for (let j=0;j<delay;++j) round.step()
      round.shoot(...target())
      triggerAt = .32
      firstHit = false
    }
    if (round.canDash && (round.combo || round.main.y>300) && round.elapsed>triggerAt) {
      if (!firstHit) {
        firstHit = true
        triggerAt = round.elapsed + .08 + rng()*.48
      } else {
        round.dash(...target(round.main))
        triggerAt = round.elapsed + .23 + rng()*.39
      }
    }
    round.step()
    if (round.state==='won'||round.state==='lost') return round
  }
  throw Error('关卡未能在限定物理步内结束，关卡号 '+(id+1))
}

function simulate(count) {
  const rows=MAPS.map(([name],i)=>{
    let wins=0, perfect=0, shots=0
    for (let k=0;k<count;k++) {
      const result=play(i,(i+1)*100003+k*7919)
      wins+=Number(result.state==='won')
      perfect+=Number(result.medals===3)
      shots+=result.shots
    }
    return { level:i+1, name, rounds:count, wins, perfect, meanShots: +(shots/count).toFixed(2) }
  })
  console.table(rows)
  console.log('总局数',count*MAPS.length,'通关',rows.reduce((n,r)=>n+r.wins,0),'三星',rows.reduce((n,r)=>n+r.perfect,0))
  if(rows.some(r=>!r.wins))process.exitCode=1
}
if (require.main===module) {
  const n=Number(process.argv[2]||100)
  if (!Number.isInteger(n)||n<1||n>10000) throw Error('每关局数需在 1 至 10000 之间')
  simulate(n)
}
module.exports={play}
