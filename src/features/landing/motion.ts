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
export function useCycle(length: number, ms: number, target: RefObject<Element | null>, enabled = true): number {
  const reduced = useReducedMotion()
  const [index, setIndex] = useState(0)
  const visible = useVisible(target, 0.2)

  useEffect(() => {
    if (reduced || !visible || !enabled) return
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % length), ms)
    return () => window.clearInterval(timer)
  }, [enabled, length, ms, reduced, visible])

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

/** true mientras el elemento está en pantalla. */
export function useVisible(target: RefObject<Element | null>, threshold = 0.2): boolean {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const element = target.current
    if (!element) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold })
    observer.observe(element)
    return () => observer.disconnect()
  }, [target, threshold])
  return visible
}

/** true desde la primera vez que el elemento entra en pantalla. */
export function useInView(target: RefObject<Element | null>, threshold = 0.2): boolean {
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const element = target.current
    if (!element) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setSeen(true)
        observer.disconnect()
      },
      { threshold },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [target, threshold])
  return seen
}

/** Marca en el contenedor qué sección se ve, para que el fondo cambie de color con el scroll. */
export function useSectionTone(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const container = root.current
    if (!container) return
    const sections = Array.from(container.querySelectorAll<HTMLElement>('[data-tone]'))
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) container.dataset.activeTone = (entry.target as HTMLElement).dataset.tone
        }
      },
      { rootMargin: '-50% 0px -50% 0px' },
    )
    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [root])
}
