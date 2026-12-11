import { type RefObject, useEffect, useState } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

/** true si la persona pidió reducir el movimiento en su sistema. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && window.matchMedia(QUERY).matches)
  useEffect(() => {
    const media = window.matchMedia(QUERY)
    const update = () => setReduced(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return reduced
}

/** Avanza un índice en bucle mientras el elemento está en pantalla y se permite el movimiento. */
export function useCycle(length: number, ms: number, target: RefObject<Element | null>): number {
  const reduced = useReducedMotion()
  const [index, setIndex] = useState(0)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const element = target.current
    if (!element) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.2 })
    observer.observe(element)
    return () => observer.disconnect()
  }, [target])

  useEffect(() => {
    if (reduced || !visible) return
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % length), ms)
    return () => window.clearInterval(timer)
  }, [length, ms, reduced, visible])

  return index
}

/** Muestra con una entrada suave los elementos marcados con data-reveal al entrar en pantalla. */
export function useReveal(root: RefObject<HTMLElement | null>) {
  const reduced = useReducedMotion()
  useEffect(() => {
    const container = root.current
    if (!container || reduced) return
    const items = Array.from(container.querySelectorAll<HTMLElement>('[data-reveal]'))
    container.classList.add('can-reveal')
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.classList.add('is-revealed')
          observer.unobserve(entry.target)
        }
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.12 },
    )
    items.forEach((item) => observer.observe(item))
    return () => {
      observer.disconnect()
      container.classList.remove('can-reveal')
    }
  }, [reduced, root])
}
