// Zeigt die Bilder des Morphs mit WebGL: Die 8-Bit-Abstandsfelder liegen als eine Textur vor, je Bild wird zwischen zwei
// benachbarten gemischt und die Kante bei 0 mit einem Gerätepixel Weichheit gezogen. So bleibt der Umriss in jeder Größe
// scharf, und während des Morphs wird nichts mehr hochgeladen oder gerechnet.
import type { MorphFrames } from './client'
import { ATLAS_COLS, SDF_STEPS } from './morph'

const VERT = `attribute vec2 pos;
varying vec2 uv;
void main() { uv = vec2(pos.x * 0.5 + 0.5, 0.5 - pos.y * 0.5); gl_Position = vec4(pos, 0.0, 1.0); }`

const FRAG = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D tex;
uniform vec2 at0;
uniform vec2 at1;
uniform vec2 tile;
uniform vec2 edge;
uniform vec2 shift;
uniform float mixT;
uniform float k;
uniform vec4 color;
varying vec2 uv;
void main() {
  vec2 q = clamp(uv + shift, edge, 1.0 - edge) * tile;
  float s = mix(texture2D(tex, at0 + q).r, texture2D(tex, at1 + q).r, mixT);
  float d = (128.0 / 255.0 - s) * (255.0 / ${SDF_STEPS.toFixed(1)});
  gl_FragColor = color * clamp(0.5 - d * k, 0.0, 1.0);
}`

export class MorphPlayer {
  private gl: WebGLRenderingContext
  private loc: Record<string, WebGLUniformLocation | null> = {}
  private readonly f: MorphFrames

  private constructor(gl: WebGLRenderingContext, f: MorphFrames) {
    this.gl = gl
    this.f = f
  }

  /** null, wenn WebGL fehlt oder die Textur zu groß ist */
  static create(canvas: HTMLCanvasElement, f: MorphFrames): MorphPlayer | null {
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false })
    if (!gl) return null
    const max = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number
    if (f.width > max || f.height > max) return null
    const p = new MorphPlayer(gl, f)
    return p.init() ? p : null
  }

  private init(): boolean {
    const gl = this.gl
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null
    }
    const vs = sh(gl.VERTEX_SHADER, VERT)
    const fs = sh(gl.FRAGMENT_SHADER, FRAG)
    if (!vs || !fs) return false
    const prog = gl.createProgram()!
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false
    gl.useProgram(prog)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const pos = gl.getAttribLocation(prog, 'pos')
    gl.enableVertexAttribArray(pos)
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0)
    for (const n of ['tex', 'at0', 'at1', 'tile', 'edge', 'shift', 'mixT', 'k', 'color']) this.loc[n] = gl.getUniformLocation(prog, n)
    const tex = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    const { atlas, width, height, S } = this.f
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, width, height, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, atlas)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.uniform1i(this.loc.tex, 0)
    gl.uniform2f(this.loc.tile, S / width, S / height)
    gl.uniform2f(this.loc.edge, 0.5 / S, 0.5 / S)
    gl.uniform2f(this.loc.shift, 0, 0)
    gl.clearColor(0, 0, 0, 0)
    return gl.getError() === gl.NO_ERROR
  }

  /**
   * Versatz des Bildes (Anteil der Seite): Die Fläche liegt auf ganzen Gerätepixeln (sonst rastet der Browser sie selbst
   * ein und das Bild springt um bis zu einen halben Pixel); der Rest wird hier ausgeglichen
   */
  shift(dx: number, dy: number) {
    this.gl.uniform2f(this.loc.shift, dx, dy)
  }

  /** Bild zur Zeit p (0…1) in der Farbe rgb (0…255) */
  draw(p: number, rgb: readonly [number, number, number]) {
    const gl = this.gl
    const { frames, S, width, height } = this.f
    const x = Math.min(1, Math.max(0, p)) * (frames - 1)
    const j = Math.min(frames - 2, Math.floor(x))
    const at = (n: number): [number, number] => [((n % ATLAS_COLS) * S) / width, (Math.floor(n / ATLAS_COLS) * S) / height]
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
    gl.uniform2f(this.loc.at0, ...at(j))
    gl.uniform2f(this.loc.at1, ...at(j + 1))
    gl.uniform1f(this.loc.mixT, x - j)
    gl.uniform1f(this.loc.k, gl.drawingBufferWidth / S)
    gl.uniform4f(this.loc.color, rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }

  destroy() {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
