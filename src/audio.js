// Synthesized mechanical foley. Start only after user input.
let breezeLevel,
  drizzle,
  ctx,
  bus,
  noise,
  enabled = true
export function wake() {
  if (!window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    bus = ctx.createGain()
    bus.connect(ctx.destination)
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    const breeze = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain()
    breeze.buffer = noise
    breeze.loop = true
    filter.frequency.value = 420
    breezeLevel = gain.gain
    gain.gain.value = 0.053
    breeze.connect(filter).connect(gain).connect(bus)
    breeze.start()
    const spray = ctx.createBiquadFilter()
    spray.frequency.value = 3700
    drizzle = ctx.createGain()
    drizzle.gain.value = 0
    breeze.connect(spray).connect(drizzle).connect(bus)
  }
  if (ctx.state === 'suspended') ctx.resume()
}
export function mute(m) {
  if (bus) bus.gain.value = m || !enabled ? 0 : 0.62
}
export function toggle() {
  enabled = !enabled
  return enabled
}
function hit(freq, end, duration, volume, wait = 0, rush = false) {
  const s = rush ? ctx.createBufferSource() : ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime + wait
  if (rush) {
    const f = ctx.createBiquadFilter()
    f.frequency.value = freq
    f.frequency.exponentialRampToValueAtTime(end, t + duration)
    s.buffer = noise
    s.loop = true
    s.connect(f).connect(g)
  } else {
    s.frequency.value = freq
    s.frequency.exponentialRampToValueAtTime(end, t + duration)
    s.connect(g)
  }
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(volume, t + Math.min(0.008 * duration + 0.002, 0.08))
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  g.connect(bus)
  s.start(t)
  s.stop(t + duration)
}
export function rainfall(amount) {
  if (drizzle) drizzle.gain.setTargetAtTime(0.083 * amount, ctx.currentTime, 0.086)
}
export function sound(event, bell = 0) {
  if (!ctx || !enabled) return
  if (event === 'thunder') {
    hit(184, 74, 3.1, 0.71, 0, true)
    hit(119, 42, 2.3, 0.48, 0.56, true)
  }
  if (event === 'knock') {
    hit(392, 177, 0.12, 0.19)
    hit(2241, 540, 0.1, 0.151, 0, true)
  }
  if (event === 'click') {
    hit(510, 304, 0.077, 0.082)
    hit(2410, 410, 0.066, 0.121, 0, true)
  }
  if (event === 'splash') {
    hit(1123, 3140, 0.43, 0.152, 0.023, true)
  }
  if (event === 'chirp') {
    hit(1368, 2640, 0.135, 0.057)
    hit(2670, 1870, 0.163, 0.037, 0.122)
  }
  if (event === 'frost') {
    const pitch = [820, 977, 1143, 1386][bell]
    hit(pitch, pitch * 0.993, 0.86, 0.079)
    hit(pitch * 2.601, pitch * 2.58, 0.39, 0.039)
  }
  if (event === 'skate') hit(1950, 509, 0.56, 0.137, 0, true)
  if (event === 'gust') hit(290, 1670, 1.55, 0.22, 0, true)
  if (event === 'tap') {
    hit(861, 703, 0.24, 0.09)
    hit(2570, 1200, 0.087, 0.062, 0, true)
  }
  if (event === 'shutter') {
    hit(3500, 462, 0.14, 0.54, 0, true)
    hit(210, 73, 0.14, 0.16, 0.074)
  }
  if (event === 'step' || event === 'land') {
    hit(177, event === 'step' ? 97 : 61, 0.105, event === 'step' ? 0.065 : 0.23)
    hit(1700, 380, 0.12, 0.073, 0, true)
  }
  if (event === 'jump' || event === 'boost') hit(165, event === 'jump' ? 440 : 760, 0.24, 0.095)
  if (event === 'wave') {
    hit(640, 860, 0.13, 0.038)
    hit(880, 1040, 0.12, 0.042, 0.11)
  }
  if (event === 'open') for (let j = 0; j < 11; j++) hit(150 + j * 14, 95, 0.09, 0.09, j * 0.049)
  if (event === 'ring') for (let f of [545, 1111, 1457, 2388]) hit(f, f * 0.999, 3.6, 96 / f)
  if (event === 'whistle') {
    for (const f of [396, 524]) hit(f, f * 0.956, 2.65, 0.061)
    hit(1750, 540, 2.76, 0.13, 0, true)
  }
  if (event === 'brake') hit(3300, 410, 1.52, 0.23, 0, true)
  if (event === 'rail') {
    hit(350, 210, 0.52, 0.23, 0, true)
    hit(115, 61, 0.27, 0.165)
    hit(95, 46, 0.21, 0.13, 0.12)
  }
}

export function wind(amount) {
  if (breezeLevel) breezeLevel.setTargetAtTime(0.053 + 0.14 * amount, ctx.currentTime, 0.18)
}
