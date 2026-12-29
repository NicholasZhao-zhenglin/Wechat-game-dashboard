'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { fresh, unlocked, stars, read, KEY, saveRecord } = require('../minigame/js/progress')
const { dateKey } = require('../minigame/js/levels')
const { play } = require('../tools/playtest')
const Game = require('../minigame/js/game')
const platform = require('../minigame/js/wechat')
const root = path.resolve(__dirname,'../minigame')

function fakeWeChat(storage, bounds) {
  const hooks={}, screens=[], sounds=[], frames=[], images=[], shares=[]
  const nop=()=>{}
  const gradient=()=>({ addColorStop:nop })
  const context = () => {
    const methods={createLinearGradient:gradient,createRadialGradient:gradient}
    for(const name of ['arc','arcTo','beginPath','clip','closePath','drawImage','fill','fillRect','fillText','lineTo','moveTo',
      'rect','restore','rotate','save','scale','stroke','strokeText','translate']) {
      methods[name]=(...args)=>assert.ok(!args.some(v=>typeof v==='number'&&!Number.isFinite(v)),name)
    }
    return methods
  }
  let time=0
  const options=bounds||{ windowWidth:390, windowHeight:844, pixelRatio:3, safeArea:{top:47,bottom:810} }
  global.wx={
    createCanvas() {
      const ctx=context()
      const canvas={getContext:type=>{assert.equal(type,'2d');return ctx}}
      screens.push(canvas)
      return canvas
    },
    createImage() {
      return { set src(name) {images.push(name);assert.ok(fs.existsSync(path.join(root,name)));this.onload()} }
    },
    createInnerAudioContext() {
      const sound={play(){this.playing=true},stop(){this.playing=false},pause(){this.playing=false},onError:nop}
      sounds.push(sound)
      return sound
    },
    getWindowInfo:()=>options,
    getMenuButtonBoundingClientRect:()=>({bottom:options.safeArea ? 82:35}),
    getStorageSync:k=>storage[k],
    setStorageSync:(k,v)=>{storage[k]=JSON.parse(JSON.stringify(v))},
    setPreferredFramesPerSecond:fps=>assert.equal(fps,60),
    showShareMenu:nop,
    shareAppMessage:args=>shares.push(args),
    getLaunchOptionsSync:()=>({query:{}}),
    vibrateShort:nop
  }
  for(const name of ['TouchStart','TouchMove','TouchEnd','TouchCancel','WindowResize','Hide','Show','ShareAppMessage',
    'AudioInterruptionBegin','AudioInterruptionEnd']) {
    wx['on'+name]=fn=>{hooks[name]=fn}
  }
  global.requestAnimationFrame=fn=>frames.push(fn)
  function step(n=1){
    while (n-->0) {
      assert.equal(frames.length,1)
      frames.shift()(time)
      time+=1000/60
    }
  }
  function input(kind,x,y,id=1){
    hooks['Touch'+kind]({changedTouches:[{identifier:id,clientX:x,clientY:y}]})
  }
  function tap(x,y){input('Start',x,y);input('End',x,y);step()}
  return { hooks, images, shares, sounds, screens, step, input, tap }
}

function boot(storage={},bounds){
  const api=fakeWeChat(storage,bounds)
  const game=new Game(platform())
  game.start()
  api.step()
  function press(id) {
    const a=game.buttons.find(a=>a.id===id)
    assert.ok(a,id)
    const v=game.view
    api.tap(a.x*v.scale+v.left,a.y*v.scale+v.top)
  }
  return {...api,game,press}
}

test('原生 game.js 能在仅提供微信接口的环境下启动', () => {
  const api=fakeWeChat({})
  require('../minigame/game')
  api.step(3)
  assert.equal(api.screens.length,2)
  assert.deepEqual(api.images,['assets/cover.jpg','assets/sky.jpg'])
  assert.equal(api.sounds.length,0)
  const f=JSON.parse(fs.readFileSync(path.join(root,'project.config.json')))
  assert.equal(f.compileType,'game')
  const config=JSON.parse(fs.readFileSync(path.join(root,'game.json')))
  assert.equal(config.deviceOrientation,'portrait')
})

test('安全区和触摸坐标覆盖小屏、长屏、平板和桌面窗口', () => {
  for(const [width,height] of [[320,568],[393,852],[430,932],[768,1024],[1300,768]]){
    const a=boot({},{windowWidth:width,windowHeight:height,pixelRatio:2})
    const view=a.game.view
    assert.ok(view.top>=40 && view.left>=-.01)
    assert.ok(view.top+view.scale*view.height<=height+.01)
    a.press('start')
    assert.equal(a.game.round.state,'aim')
    a.tap(view.left+156*view.scale,view.top+(a.game.boardY+155)*view.scale)
    assert.equal(a.game.round.state,'fly')
    a.step(15)
    assert.equal(a.game.round.stars,1)
    a.hooks.WindowResize()
    a.step()
    a.press('pause')
    assert.equal(a.game.modal,'pause')
  }
})

test('取消触摸和多指操作不会多发射，按住减速瞄准后冲刺', () => {
  const a=boot()
  a.press('start')
  const {game:g}=a
  const y=g.view.top+g.boardY
  a.input('Start',134,y+151)
  a.hooks.TouchCancel()
  a.input('End',134,y+151)
  assert.equal(g.round.shots,0)
  a.input('Start',130,y+201)
  a.input('Start',88,y+310,2)
  a.input('End',88,y+310,2)
  assert.equal(g.round.shots,0)
  a.input('Move',156,y+155)
  a.input('End',156,y+155)
  a.step(17)
  assert.equal(g.round.stars,1)
  const elapsed=g.round.elapsed
  a.input('Start',234,y+155)
  a.step(30)
  assert.ok(g.round.elapsed-elapsed<.06)
  a.input('End',234,y+155)
  assert.equal(g.round.dashes,1)
  assert.equal(g.round.charge,0)
  assert.equal(g.profile.tutorial,false)
})

test('微信切后台暂停音乐、保存飞行状态，重启后可从原位继续', () => {
  const storage={}
  const a=boot(storage)
  a.press('start')
  a.tap(156,a.game.view.top+a.game.boardY+155)
  a.step(20)
  const snapshot=a.game.round.snapshot()
  const music=a.sounds.find(sound=>sound.loop)
  assert.equal(music.playing,true)
  a.hooks.Hide()
  a.step(20)
  assert.equal(music.playing,false)
  a.hooks.Show({})
  a.step(10)
  assert.equal(a.game.modal,'pause')
  assert.deepEqual(a.game.round.snapshot(),snapshot)
  const b=boot(storage)
  b.press('start')
  assert.equal(b.game.modal,'pause')
  assert.deepEqual(b.game.round.snapshot(),snapshot)
  b.press('resume')
  b.step(8)
  assert.ok(b.game.round.time>snapshot.state.time)
  b.press('pause')
  b.press('retry')
  assert.equal(b.game.round.shots,0)
  assert.equal(storage[KEY].runs[0],undefined)
  for(const sound of a.sounds) assert.ok(fs.existsSync(path.join(root,sound.src)))
})

test('星图锁定、衣橱门槛、设置和每日邀请互不覆盖', () => {
  const storage={}
  const a=boot(storage)
  a.press('map')
  a.press('forward')
  a.press('stage6')
  assert.equal(a.game.screen,'map')
  a.press('home')
  a.press('closet')
  a.press('skin5')
  assert.equal(a.game.profile.skin,0)
  a.press('home')
  a.press('settings')
  for (const id of ['effects','haptic','motion','music'])a.press(id)
  assert.equal(storage[KEY].music,false)
  a.press('close')
  a.hooks.Show({query:{mode:'daily',date:String(dateKey()),score:'9800'}})
  a.step()
  assert.equal(a.game.invited,9800)
  a.press('playDaily')
  assert.equal(a.game.round.level.id,-1)
  const card=a.hooks.ShareAppMessage()
  assert.equal(a.shares.length,0)
  assert.ok(fs.existsSync(path.join(root,card.imageUrl)))
  assert.ok(card.query.includes(String(dateKey())))
  a.game.action('share')
  assert.deepEqual(a.shares,[card])
  assert.equal(boot(storage).game.profile.motion,false)
})

test('关卡记录、奖星和解锁上限单调累积，过期挑战和异常存档自动清理', () => {
  const saved=fresh()
  for (let i=0;i<24;i++){
    let r
    for(let k=0;k<100;k++){
      r=play(i,(i+1)*100003+k*7919)
      if(r.medals===3)break
    }
    saveRecord(saved,r)
    const previous=saved.levels[i].score
    saveRecord(saved,play(i,i+2))
    assert.equal(stars(saved),(i+1)*3)
    assert.ok(saved.levels[i].score>=previous)
    assert.equal(unlocked(saved),Math.min(i+1,23))
  }
  const daily=play(-1,80,20210101)
  saveRecord(saved,daily)
  const profile=read({get:()=>saved})
  assert.equal(stars(profile),72)
  assert.equal(profile.daily.day,undefined)
  assert.equal(read({get:()=>{throw Error('storage')}}).skin,0)
  assert.deepEqual(read({get:()=>({version:1,skin:99,levels:[]})}),fresh())
})
