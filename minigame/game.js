'use strict'

const platform = require('./js/wechat')
const Game = require('./js/game')

const game = new Game(platform())
game.start()
