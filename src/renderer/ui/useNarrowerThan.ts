import { useEffect, useRef, useState, type RefObject } from 'react'

/** 요소의 폭이 기준(px)보다 좁은지(크기가 바뀌면 다시 본다). 크기를 알 수 없는 환경(시험 등)에서는 false. */
export function useNarrowerThan(limit: number): [RefObject<HTMLDivElement | null>, boolean] {
  const ref = useRef<HTMLDivElement>(null)
  const [narrow, setNarrow] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width > 0 && entry.contentRect.width < limit))
    observer.observe(el)
    return () => observer.disconnect()
  }, [limit])
  return [ref, narrow]
}
