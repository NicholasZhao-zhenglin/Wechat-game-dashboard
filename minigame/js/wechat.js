'use strict'

// 仅此处调用微信平台接口。首次 createCanvas 必须用于屏幕画布。
function platform() {
  const canvas = wx.createCanvas()
  const ctx = canvas.getContext('2d')
  const audio = {}
  const last = {}
  let visible = true
  let enabled = false
  let playing = false
  let lastBuzz = -1000

  function image(src, done) {
    const img = wx.createImage()
    img.onload = () => done(img)
    img.onerror = () => done(null)
    img.src = 'assets/' + src + '.jpg'
  }
  function viewport() {
    const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
    const w = info.windowWidth || info.screenWidth
    const h = info.windowHeight || info.screenHeight
    const safe = info.safeArea || {}
    let top = Math.max(0, safe.top || info.statusBarHeight || 0)
    try {
      const rect = wx.getMenuButtonBoundingClientRect()
      if (rect && rect.bottom > 0 && rect.bottom < h * 0.25) top = Math.max(top, rect.bottom + 5)
    } catch (_) { /* 桌面端部分版本没有胶囊按钮 */ }
    const bottom = safe.bottom ? Math.min(48, Math.max(0, h - safe.bottom)) : 0
    const dpr = Math.min(info.pixelRatio || 1, 3, 2000 / Math.max(w, h))
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    const scale = Math.min(w / 390, (h - top - bottom) / 700)
    const height = Math.min(870, (h - top - bottom) / scale)
    return {
      w, h, dpr, height, scale, left: Math.max(0, w - 390 * scale) / 2,
      top: top + Math.max(0, h - top - bottom - height * scale) / 2
    }
  }
  function track(name) {
    if (audio[name]) return audio[name]
    if (!wx.createInnerAudioContext) return null
    const loop = name === 'orbit'
    try {
      const a = wx.createInnerAudioContext({ useWebAudioImplement: !loop })
      a.src = 'assets/' + name + '.mp3'
      a.loop = loop
      a.onError(() => { if (loop) playing = false })
      audio[name] = a
      return a
    } catch (_) { return null }
  }
  function music(on) {
    enabled = on
    if (playing === (on && visible)) return
    const a = track('orbit')
    if (!a) return
    a.volume = 0.31
    try {
      if (on && visible) a.play()
      else a.pause()
      playing = on && visible
    } catch (_) { playing = false }
  }

  function sound(name, volume, rate) {
    const now = Date.now()
    if (!visible || now - (last[name] || 0) < (name === 'plink' ? 60 : 90)) return
    last[name] = now
    const a = track(name)
    if (!a) return
    try {
      a.stop()
      a.volume = volume || 0.8
      a.playbackRate = rate || 1
      a.play()
    } catch (_) { /* 系统音频被占用时继续游戏 */ }
  }
  function buzz() {
    if (wx.vibrateShort && Date.now() - lastBuzz > 140) {
      lastBuzz = Date.now()
      try { wx.vibrateShort({ type: 'light', fail() {} }) } catch (_) {}
    }
  }
  function listen(app) {
    let pointer = null
    function touch(kind, e) {
      const list = e.changedTouches || e.touches || []
      for (let i = 0; i < list.length; ++i) {
        const t = list[i]
        const key = t.identifier === undefined ? 0 : t.identifier
        if (kind === 'down' && pointer === null) pointer = key
        if (pointer !== key) continue
        const x = t.clientX === undefined ? t.pageX : t.clientX
        const y = t.clientY === undefined ? t.pageY : t.clientY
        app.pointer(kind, (x - app.view.left) / app.view.scale, (y - app.view.top) / app.view.scale)
        if (kind === 'up') pointer = null
        break
      }
    }
    wx.onTouchStart(e => touch('down', e))
    wx.onTouchMove(e => touch('move', e))
    wx.onTouchEnd(e => touch('up', e))
    wx.onTouchCancel(() => { pointer = null; app.cancel() })
    if (wx.onWindowResize) wx.onWindowResize(() => { pointer = null; app.resize() })
    wx.onHide(() => {
      pointer = null
      visible = false
      app.hide()
      music(enabled)
      for (const key in audio) if (key !== 'orbit') audio[key].stop()
    })
    wx.onShow(options => {
      visible = true
      app.show(options && options.query)
      music(enabled)
    })
    if (wx.onAudioInterruptionBegin) wx.onAudioInterruptionBegin(() => { playing = false; app.pause() })
    if (wx.onAudioInterruptionEnd) wx.onAudioInterruptionEnd(() => music(enabled))
    if (wx.showShareMenu) wx.showShareMenu({ withShareTicket: false, fail() {} })
    if (wx.onShareAppMessage) wx.onShareAppMessage(() => app.shareCard())
    if (wx.getLaunchOptionsSync) app.invite(wx.getLaunchOptionsSync().query)
    if (wx.setPreferredFramesPerSecond) wx.setPreferredFramesPerSecond(60)
  }
  return {
    canvas, ctx, viewport, image, music, sound, buzz, listen,
    surface: (w, h) => {
      const surface = wx.createCanvas()
      surface.width = w
      surface.height = h
      return surface
    },
    frame: fn => requestAnimationFrame(fn),
    get: key => wx.getStorageSync(key),
    set: (key, data) => wx.setStorageSync(key, data),
    share: info => { if (wx.shareAppMessage) wx.shareAppMessage(info) }
  }
}
module.exports = platform
