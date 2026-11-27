import confetti from 'canvas-confetti'

export function fireConfetti(big = false) {
  const colors = ['#8FA98A', '#B4A3D6', '#E8B4B8', '#F2D27C', '#A9CBE0']
  confetti({ particleCount: big ? 160 : 80, spread: big ? 100 : 70, origin: { y: 0.6 }, colors, scalar: 1.1, disableForReducedMotion: true })
  if (big) setTimeout(() => confetti({ particleCount: 80, spread: 120, origin: { y: 0.4 }, colors, shapes: ['circle'], disableForReducedMotion: true }), 300)
}
