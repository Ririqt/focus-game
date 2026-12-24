const CHIME_HZ = [523.25, 783.99, 1046.5]
// Small speakers play the hiss in the noise better than its depth, and then it sounds like static.
const NOISE_CUTOFF_HZ = 400
const NOISE_LEVEL = 0.5

// A level that jumps is heard as a pop, so it slides.
function fade(context: AudioContext, { gain }: GainNode, to: number, seconds: number) {
  const now = context.currentTime
  const from = gain.value
  gain.cancelScheduledValues(now)
  gain.setValueAtTime(from, now)
  gain.linearRampToValueAtTime(to, now + seconds)
}

// Brown noise with `fade` extra samples folded back into its head, so the loop has no seam.
export function brownNoise(length: number, fade: number, random = Math.random) {
  let last = 0
  const raw = Float32Array.from({ length: length + fade }, () => {
    last = (last + 0.02 * (random() * 2 - 1)) / 1.02
    return last * 3.5
  })
  const loop = raw.slice(0, length)
  for (let i = 0; i < fade; i++) {
    // Equal power, because the two stretches of noise are unrelated.
    const t = i / fade
    loop[i] = raw[i] * Math.sqrt(t) + raw[length + i] * Math.sqrt(1 - t)
  }
  return loop
}

// Silent until unlock() is called from a click or key press. If audio is missing or
// refused, every call does nothing: sound never stops the drill.
export function createSound() {
  let context: AudioContext | undefined
  let master: GainNode
  let buffer: AudioBuffer | undefined
  let noise: { source: AudioBufferSourceNode; level: GainNode } | undefined
  let wanted = false
  let muted = false

  function play() {
    if (!context || !wanted || noise) return
    if (!buffer) {
      const rate = context.sampleRate
      buffer = context.createBuffer(1, 10 * rate, rate) // a 10 s loop
      buffer.getChannelData(0).set(brownNoise(buffer.length, rate)) // 1 s crossfade
    }
    const source = context.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const soften = context.createBiquadFilter()
    soften.type = 'lowpass'
    soften.frequency.value = NOISE_CUTOFF_HZ
    const level = context.createGain()
    level.gain.value = 0
    source.connect(soften)
    soften.connect(level)
    level.connect(master)
    source.start()
    fade(context, level, NOISE_LEVEL, 2)
    noise = { source, level }
  }

  return {
    unlock() {
      try {
        if (!context) {
          context = new AudioContext()
          master = context.createGain()
          master.gain.value = muted ? 0 : 1
          master.connect(context.destination)
        }
        if (context.state === 'suspended') void context.resume()
        play()
      } catch {
        // No audio here: the drill runs silently.
      }
    },
    setNoise(on: boolean) {
      wanted = on
      if (on) return play()
      if (!context || !noise) return
      fade(context, noise.level, 0, 0.3)
      noise.source.stop(context.currentTime + 0.3)
      noise = undefined
    },
    setMuted(value: boolean) {
      muted = value
      if (context) fade(context, master, value ? 0 : 1, 0.05)
    },
    chime() {
      // A suspended context would hold the notes and play them at some later press.
      if (context?.state !== 'running') return
      for (const [index, hz] of CHIME_HZ.entries()) {
        const start = context.currentTime + index * 0.12
        const tone = context.createOscillator()
        const level = context.createGain()
        tone.frequency.value = hz
        level.gain.setValueAtTime(0.2, start)
        // An exponential ramp cannot reach zero.
        level.gain.exponentialRampToValueAtTime(0.001, start + 2.5)
        tone.connect(level)
        level.connect(master)
        tone.start(start)
        tone.stop(start + 2.5)
      }
    },
  }
}
