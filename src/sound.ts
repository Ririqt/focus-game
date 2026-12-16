const LOOP_SECONDS = 10
const FADE_SECONDS = 1
const CHIME_HZ = [523.25, 783.99, 1046.5]
const CHIME_GAP_S = 0.12
const CHIME_DECAY_S = 2.5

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
  let noise: AudioBufferSourceNode | undefined
  let wanted = false
  let muted = false

  function play() {
    if (!context || !wanted || noise) return
    if (!buffer) {
      const rate = context.sampleRate
      buffer = context.createBuffer(1, LOOP_SECONDS * rate, rate)
      buffer.getChannelData(0).set(brownNoise(buffer.length, FADE_SECONDS * rate))
    }
    noise = context.createBufferSource()
    noise.buffer = buffer
    noise.loop = true
    noise.connect(master)
    noise.start()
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
      noise?.stop()
      noise = undefined
    },
    setMuted(value: boolean) {
      muted = value
      if (context) master.gain.value = value ? 0 : 1
    },
    chime() {
      // A suspended context would hold the notes and play them at some later press.
      if (context?.state !== 'running') return
      for (const [index, hz] of CHIME_HZ.entries()) {
        const start = context.currentTime + index * CHIME_GAP_S
        const tone = context.createOscillator()
        const level = context.createGain()
        tone.frequency.value = hz
        level.gain.setValueAtTime(0.2, start)
        // An exponential ramp cannot reach zero.
        level.gain.exponentialRampToValueAtTime(0.001, start + CHIME_DECAY_S)
        tone.connect(level)
        level.connect(master)
        tone.start(start)
        tone.stop(start + CHIME_DECAY_S)
      }
    },
  }
}
