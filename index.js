const Log = require('bare-logger')
const SystemLog = require('bare-system-logger')
const hrtime = require('bare-hrtime')
const formatTable = require('./lib/table')

module.exports = exports = class Console {
  constructor(log = defaultLog()) {
    const timers = new Map()
    const counters = new Map()

    let indent = ''

    function print(level, data) {
      if (indent === '') log[level](...data)
      else log[level](indent + log.format(...data).replaceAll('\n', '\n' + indent))
    }

    // https://console.spec.whatwg.org/#debug
    this.debug = function debug(...data) {
      print('debug', data)
    }

    // https://console.spec.whatwg.org/#info
    this.info = function info(...data) {
      print('info', data)
    }

    // https://console.spec.whatwg.org/#warn
    this.warn = function warn(...data) {
      print('warn', data)
    }

    // https://console.spec.whatwg.org/#error
    this.error = function error(...data) {
      print('error', data)
    }

    // https://console.spec.whatwg.org/#log
    this.log = this.info

    // https://console.spec.whatwg.org/#clear
    this.clear = function clear() {
      log.clear()
    }

    // https://console.spec.whatwg.org/#time
    this.time = function time(label = 'default') {
      if (timers.has(label)) {
        this.warn(`Warning: Label '${label}' already exists for console.time()`)
        return
      }

      timers.set(label, hrtime())
    }

    // https://console.spec.whatwg.org/#timelog
    this.timeLog = function timeLog(label = 'default', ...data) {
      const started = timers.get(label)

      if (started === undefined) {
        this.warn(`Warning: No such label '${label}' for console.timeEnd()`)
        return
      }

      const elapsed = hrtime(started)
      const ms = elapsed[0] * 1e3 + elapsed[1] / 1e6

      if (ms > 1000) this.log(`${label}: ${(ms / 1000).toFixed(3)}s`, ...data)
      else this.log(`${label}: ${ms.toFixed(3)}ms`, ...data)
    }

    // https://console.spec.whatwg.org/#timeend
    this.timeEnd = function timeEnd(label = 'default') {
      this.timeLog(label)

      timers.delete(label)
    }

    // https://console.spec.whatwg.org/#count
    this.count = function count(label = 'default') {
      const count = counters.get(label) || 1

      this.log(`${label}: ${count}`)

      counters.set(label, count + 1)
    }

    // https://console.spec.whatwg.org/#countreset
    this.countReset = function countReset(label = 'default') {
      counters.delete(label)
    }

    // https://console.spec.whatwg.org/#trace
    this.trace = function trace(...data) {
      const err = {
        name: 'Trace',
        message: log.format(...data),
        stack: null
      }

      if (Error.captureStackTrace) {
        Error.captureStackTrace(err, this.trace)
      }

      this.error(err.stack)
    }

    // https://console.spec.whatwg.org/#assert
    this.assert = function assert(condition, ...data) {
      if (condition) return

      if (data.length === 0) data.push('Assertion failed')
      else if (typeof data[0] !== 'string') data.unshift('Assertion failed')
      else data[0] = `Assertion failed: ${data[0]}`

      this.error(...data)
    }

    // https://console.spec.whatwg.org/#group
    this.group = function group(...data) {
      if (data.length > 0) this.log(...data)

      indent += '  '
    }

    // https://console.spec.whatwg.org/#groupcollapsed
    this.groupCollapsed = this.group

    // https://console.spec.whatwg.org/#groupend
    this.groupEnd = function groupEnd() {
      indent = indent.slice(2)
    }

    // https://console.spec.whatwg.org/#dir
    this.dir = function dir(item) {
      this.log(log.format('%o', item))
    }

    // https://console.spec.whatwg.org/#dirxml
    this.dirxml = this.log

    // https://console.spec.whatwg.org/#table
    this.table = function table(tabularData, properties) {
      const formatted = formatTable(tabularData, properties, (value) => log.format('%o', value))

      this.log(formatted !== null ? formatted : tabularData)
    }
  }

  // For Node.js compatibility
  get Console() {
    return Console
  }
}

exports.Console = exports // For Node.js compatibility

function defaultLog() {
  return Bare.platform === 'android' ? new SystemLog() : new Log()
}
