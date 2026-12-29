'use strict'

const { MAPS, dateKey } = require('./levels')
const { Round } = require('./physics')

const SKINS = [
  ['胡萝卜号', 0, '#ff8b38', '#ff482b', '#ffca56'],
  ['苏打泡泡', 5, '#38effa', '#2570e9', '#82ffff'],
  ['草莓奶糖', 12, '#ff9fb9', '#e9226e', '#ffcbe1'],
  ['抹茶糯米', 23, '#92ff99', '#15977c', '#9fffcf'],
  ['紫罗兰', 36, '#d198ff', '#7845e9', '#d8beff'],
  ['日耀骑士', 52, '#ffe950', '#f09219', '#ffdd40']
]

const KEY = 'lunar-bounce.v1'
const uint = (n, max) => Number.isInteger(n) && n >= 0 && n <= max ? n : 0
const record = a => ({
  score: uint(a && a.score, 999999),
  medals: uint(a && a.medals, 3),
  combo: uint(a && a.combo, 100)
})

function fresh() {
  return {
    version: 1, music: true, effects: true, haptic: true, motion: true, tutorial: true,
    skin: 0, levels: MAPS.map(() => record()), daily: {}, runs: {}, current: 0
  }
}
function stars(save) { return save.levels.reduce((v, r) => v + r.medals, 0) }
function unlocked(save) {
  const i = save.levels.findIndex(r => !r.medals)
  return i < 0 ? MAPS.length - 1 : i
}

function read(platform) {
  const saved = fresh()
  try {
    const data = platform.get(KEY)
    if (!data || data.version !== 1 || !Array.isArray(data.levels)) return saved
    for (const k of ['music','effects','haptic','motion','tutorial']) {
      if (typeof data[k] === 'boolean') saved[k] = data[k]
    }
    saved.levels = saved.levels.map((_, i) => record(data.levels[i]))
    saved.current = uint(data.current, unlocked(saved))
    saved.skin = uint(data.skin, SKINS.length - 1)
    if (stars(saved) < SKINS[saved.skin][1]) saved.skin = 0
    const today = dateKey()
    if (data.daily && data.daily.day === today) saved.daily = Object.assign({ day: today }, record(data.daily))
    if (data.runs && typeof data.runs === 'object') {
      for (let i = -1; i <= unlocked(saved); i++) {
        const snapshot = data.runs[i]
        if (snapshot && snapshot.id === i && snapshot.day === (i === -1 ? today : 0) && Round.restore(snapshot)) {
          saved.runs[i] = snapshot
        }
      }
    }
  } catch (_) { return saved }
  return saved
}

function saveRecord(data, round) {
  const l = round.level
  const before = stars(data)
  const daily = !!l.day
  const old = daily ? (data.daily.day === l.day ? data.daily : record()) : data.levels[l.id]
  const next = {
    score: Math.max(old.score, round.score),
    medals: Math.max(old.medals, round.medals),
    combo: Math.max(old.combo, round.bestCombo)
  }
  if (daily) data.daily = Object.assign({ day: l.day }, next)
  else {
    data.levels[l.id] = next
    data.current = Math.min(l.id + 1, unlocked(data))
  }
  delete data.runs[l.id]
  const after = stars(data)
  return { high: round.score > old.score, skin: SKINS.findIndex(s => s[1] > before && s[1] <= after) }
}

module.exports = { SKINS, KEY, fresh, read, stars, unlocked, saveRecord }
