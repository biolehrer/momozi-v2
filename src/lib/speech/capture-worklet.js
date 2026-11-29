// AudioWorklet für den Versuch „Sprechen“: reicht die Mikrofon-Samples in Blöcken an die Seite weiter.
// Läuft im Audio-Thread; als eigene Datei, weil audioWorklet.addModule eine Adresse braucht (Import mit ?url).
class Capture extends AudioWorkletProcessor {
  constructor() {
    super()
    this.buf = new Float32Array(1024)
    this.n = 0
    this.on = true
    this.port.onmessage = (e) => {
      if (e.data === 'stop') {
        this.flush()
        this.on = false
      }
    }
  }

  flush() {
    if (this.n) {
      this.port.postMessage(this.buf.slice(0, this.n))
      this.n = 0
    }
  }

  process(inputs) {
    const ch = inputs[0] && inputs[0][0]
    if (ch && this.on) {
      for (let i = 0; i < ch.length; i++) {
        this.buf[this.n++] = ch[i]
        if (this.n === this.buf.length) this.flush()
      }
    }
    return this.on
  }
}

registerProcessor('m2-capture', Capture)
