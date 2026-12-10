export function removeFromArray<T>(array: T[], index: number): T[] {
  if (!Number.isInteger(index) || index < 0 || index >= array.length) {
    return [...array];
  }
  return [...array.slice(0, index), ...array.slice(index + 1)];
}

export function random(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function randomFloat(min: number, max: number, places: number = 2): number {
  const factor = 10 ** places;
  const value = Math.random() * (max - min) + min;
  return Math.round(value * factor) / factor;
}

let confettiContainer: Awaited<ReturnType<typeof confetti>>
let lastScrollX = window.scrollX
let lastScrollY = window.scrollY

window.addEventListener('scroll', () => {
  const dx = window.scrollX - lastScrollX
  const dy = window.scrollY - lastScrollY
  lastScrollX = window.scrollX
  lastScrollY = window.scrollY

  const container = confettiContainer
  if (!container || container.destroyed) return

  // particle positions use canvas pixels, so scale by the pixel ratio
  const ratio = container.retina.pixelRatio
  for (const p of container.particles.filter(() => true)) {
    p.position.x -= dx * ratio
    p.position.y -= dy * ratio
  }
}, { passive: true })

export function setConfettiContainer(container: any) {
  confettiContainer = container
}

export function scrollTo(name: string) {
  document.getElementById(name)?.scrollIntoView({
    behavior: 'smooth',
    block: 'center',
    inline: 'center',
  })
}