import { useCallback, useEffect, useRef, useState } from 'react'

const PIN_THRESHOLD_PX = 48

export function useSmartAutoScroll<T extends HTMLElement>(dependencyKey: string | number, isStreaming: boolean) {
	const containerRef = useRef<T | null>(null)
	const isPinnedRef = useRef(true)
	const [isDetached, setIsDetached] = useState(false)

	const handleScroll = useCallback(() => {
		const el = containerRef.current
		if (!el) return
		const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
		const pinned = distanceFromBottom <= PIN_THRESHOLD_PX
		isPinnedRef.current = pinned
		setIsDetached(!pinned)
	}, [])

	const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
		const el = containerRef.current
		if (!el) return
		isPinnedRef.current = true
		setIsDetached(false)
		if (typeof el.scrollTo === 'function') {
			el.scrollTo({ top: el.scrollHeight, behavior })
		} else {
			el.scrollTop = el.scrollHeight
		}
	}, [])

	useEffect(() => {
		if (!isPinnedRef.current) return
		const el = containerRef.current
		if (!el) return
		el.scrollTop = el.scrollHeight
	}, [dependencyKey, isStreaming])

	return { containerRef, isDetached, handleScroll, scrollToBottom }
}
