'use client'

import { useEffect, useRef } from 'react'

export type AssistantTracePhase = 'thinking' | 'streaming' | 'done' | 'stopped' | 'error'

interface SlopeFieldTraceProps {
	phase: AssistantTracePhase
	/** Fires once after the first-token alignment wave settles so the host can collapse into the 1px hairline */
	onLockComplete?: () => void
	accentToken?: string
	mutedToken?: string
	className?: string
}

const COLS = 12
const ROWS = 3
const WIDTH = 108
const HEIGHT = 28
const NEEDLE_LEN = 6.5
const PAD_X = 7
const PAD_Y = 5

/** Shortest angular delta for a 180-degree symmetric hairline needle (mod pi). */
function shortestHalfTurnDelta(current: number, target: number): number {
	let diff = (target - current) % Math.PI
	if (diff > Math.PI / 2) diff -= Math.PI
	if (diff < -Math.PI / 2) diff += Math.PI
	return diff
}

function clamp(v: number, min: number, max: number): number {
	return Math.max(min, Math.min(max, v))
}

function readTokenColor(token: string, fallback: string): string {
	if (typeof window === 'undefined') return fallback
	const val = getComputedStyle(document.documentElement).getPropertyValue(token).trim()
	return val || fallback
}

export function SlopeFieldTrace({
	phase,
	onLockComplete,
	accentToken = '--accent-blue',
	mutedToken = '--border',
	className = '',
}: SlopeFieldTraceProps) {
	const canvasRef = useRef<HTMLCanvasElement | null>(null)
	const anglesRef = useRef<Float32Array>(new Float32Array(COLS * ROWS))
	const phaseRef = useRef<AssistantTracePhase>(phase)
	const lockStartRef = useRef<number | null>(null)
	const lockFiredRef = useRef(false)
	const onLockCompleteRef = useRef(onLockComplete)

	useEffect(() => {
		onLockCompleteRef.current = onLockComplete
	}, [onLockComplete])

	useEffect(() => {
		const prev = phaseRef.current
		phaseRef.current = phase
		if (prev === 'thinking' && phase === 'streaming') {
			lockStartRef.current = performance.now()
			lockFiredRef.current = false
		} else if (phase === 'thinking') {
			lockStartRef.current = null
			lockFiredRef.current = false
		}
	}, [phase])

	useEffect(() => {
		const canvas = canvasRef.current
		if (!canvas) return
		const ctx = canvas.getContext('2d')
		if (!ctx) return

		const dpr = Math.min(window.devicePixelRatio || 1, 3)
		canvas.width = Math.round(WIDTH * dpr)
		canvas.height = Math.round(HEIGHT * dpr)

		const reducedMotionQuery =
			typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null
		let reducedMotion = reducedMotionQuery?.matches ?? false

		let accentColor = readTokenColor(accentToken, '#2d7be5')
		let mutedColor = readTokenColor(mutedToken, '#d0d4dc')

		const syncTheme = () => {
			accentColor = readTokenColor(accentToken, '#2d7be5')
			mutedColor = readTokenColor(mutedToken, '#d0d4dc')
		}

		const themeObserver =
			typeof MutationObserver !== 'undefined' ? new MutationObserver(syncTheme) : null
		themeObserver?.observe(document.documentElement, {
			attributes: true,
			attributeFilter: ['class', 'data-theme', 'style'],
		})

		const stepX = (WIDTH - PAD_X * 2) / (COLS - 1)
		const stepY = (HEIGHT - PAD_Y * 2) / (ROWS - 1)
		const angles = anglesRef.current
		const sigmaSq = 2 * 26 * 26

		let rafId = 0
		let lastTime = performance.now()

		const fireLockOnce = () => {
			if (!lockFiredRef.current) {
				lockFiredRef.current = true
				onLockCompleteRef.current?.()
			}
		}

		const drawFrame = (now: number, staticSnapshot = false) => {
			const currentPhase = phaseRef.current
			const dt = Math.min((now - lastTime) / 1000, 0.05)
			lastTime = now

			ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
			ctx.clearRect(0, 0, WIDTH, HEIGHT)
			ctx.lineCap = 'square'

			if (currentPhase === 'error') return

			const t = staticSnapshot ? 1.15 : now * 0.001

			const ax = WIDTH * (0.5 + 0.38 * Math.sin(t * 0.85))
			const ay = HEIGHT * (0.5 + 0.34 * Math.sin(t * 1.7))
			const vax = WIDTH * 0.38 * 0.85 * Math.cos(t * 0.85)
			const vay = HEIGHT * 0.34 * 1.7 * Math.cos(t * 1.7)

			const isLocking = currentPhase === 'streaming' && lockStartRef.current !== null
			const lockElapsed = isLocking ? (now - (lockStartRef.current ?? now)) / 1000 : 0

			let maxResidualAngle = 0

			for (let row = 0; row < ROWS; row++) {
				const ny = PAD_Y + row * stepY
				for (let col = 0; col < COLS; col++) {
					const nx = PAD_X + col * stepX
					const idx = row * COLS + col
					let intensity = 0

					if (currentPhase === 'thinking') {
						const dx = ax - nx
						const dy = ay - ny
						const distSq = dx * dx + dy * dy
						const influence = Math.exp(-distSq / sigmaSq)

						const vx = (dx - dy * 0.4 + vax * 0.35) * influence + 18 * (1 - influence)
						const vy =
							(dy + dx * 0.4 + vay * 0.35) * influence + Math.sin(nx * 0.07 + t * 1.1) * 7 * (1 - influence)

						const targetAngle = Math.atan2(vy, vx)
						if (staticSnapshot) {
							angles[idx] = targetAngle
						} else {
							const delta = shortestHalfTurnDelta(angles[idx], targetAngle)
							angles[idx] += delta * (1 - Math.exp(-10 * dt))
						}
						intensity = clamp(influence * 1.15, 0, 1)
					} else if (currentPhase === 'streaming') {
						if (staticSnapshot || !isLocking) {
							angles[idx] = 0
							intensity = 0.25
						} else {
							const colDelay = col * 0.022
							const wave = clamp((lockElapsed - colDelay) / 0.2, 0, 1)
							if (wave > 0) {
								const delta = shortestHalfTurnDelta(angles[idx], 0)
								angles[idx] += delta * (1 - Math.exp(-18 * dt))
							}
							maxResidualAngle = Math.max(maxResidualAngle, Math.abs(shortestHalfTurnDelta(angles[idx], 0)))
							intensity = Math.sin(wave * Math.PI) * 0.95
						}
					} else if (currentPhase === 'stopped') {
						intensity = 0
					} else {
						angles[idx] = 0
						intensity = 0
					}

					const angle = angles[idx]
					const half = NEEDLE_LEN * 0.5
					const cos = Math.cos(angle) * half
					const sin = Math.sin(angle) * half

					ctx.globalAlpha = currentPhase === 'stopped' ? 0.35 : 0.55
					ctx.strokeStyle = mutedColor
					ctx.lineWidth = 1
					ctx.beginPath()
					ctx.moveTo(nx - cos, ny - sin)
					ctx.lineTo(nx + cos, ny + sin)
					ctx.stroke()

					if (intensity > 0.02) {
						ctx.globalAlpha = intensity
						ctx.strokeStyle = accentColor
						ctx.lineWidth = 1 + intensity * 0.45
						ctx.beginPath()
						ctx.moveTo(nx - cos, ny - sin)
						ctx.lineTo(nx + cos, ny + sin)
						ctx.stroke()
					}
				}
			}

			ctx.globalAlpha = 1

			if (staticSnapshot) {
				if (currentPhase === 'streaming') fireLockOnce()
				return
			}

			const stillLocking = isLocking && (lockElapsed < 0.48 || maxResidualAngle > 0.015)

			if (currentPhase === 'thinking' || stillLocking) {
				rafId = requestAnimationFrame(next => drawFrame(next, false))
			} else if (isLocking) {
				fireLockOnce()
			}
		}

		const start = () => {
			cancelAnimationFrame(rafId)
			lastTime = performance.now()
			if (reducedMotion || phase === 'stopped' || phase === 'done' || phase === 'error') {
				drawFrame(lastTime, true)
			} else {
				rafId = requestAnimationFrame(now => drawFrame(now, false))
			}
		}

		const handleMotionChange = (e: MediaQueryListEvent) => {
			reducedMotion = e.matches
			start()
		}

		if (typeof reducedMotionQuery?.addEventListener === 'function') {
			reducedMotionQuery.addEventListener('change', handleMotionChange)
		}
		start()

		return () => {
			cancelAnimationFrame(rafId)
			themeObserver?.disconnect()
			if (typeof reducedMotionQuery?.removeEventListener === 'function') {
				reducedMotionQuery.removeEventListener('change', handleMotionChange)
			}
		}
	}, [phase, accentToken, mutedToken])

	return (
		<canvas
			ref={canvasRef}
			aria-hidden="true"
			data-testid="slope-field-trace"
			data-phase={phase}
			style={{ width: WIDTH, height: HEIGHT }}
			className={`block shrink-0 ${className}`}
		/>
	)
}
