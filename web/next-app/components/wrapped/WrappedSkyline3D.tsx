'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import type { WrappedDailyPoint } from '../../lib/wrappedApi'
import { buildYearCalendarGrid } from './ConsistencyCalendar'

interface WrappedSkyline3DProps {
  year: number
  heatmap: WrappedDailyPoint[]
  theme: 'dark' | 'light'
  longestStreakStart?: string
  longestStreakEnd?: string
}

// Interactive Three.js 3D Learning Skyline (inspired by GitHub Skyline).
// Falls back cleanly to a 2D isometric message/placeholder if WebGL is unavailable.
export default function WrappedSkyline3D({
  year,
  heatmap,
  theme,
  longestStreakStart,
  longestStreakEnd,
}: WrappedSkyline3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [webglReady, setWebglReady] = useState(true)
  const grid = useMemo(
    () => buildYearCalendarGrid(year, heatmap, longestStreakStart, longestStreakEnd),
    [year, heatmap, longestStreakStart, longestStreakEnd],
  )

  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof window === 'undefined') return

    let renderer: THREE.WebGLRenderer | null = null
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
    } catch {
      setWebglReady(false)
      return
    }
    if (!renderer || !renderer.domElement) {
      setWebglReady(false)
      return
    }
    setWebglReady(true)

    const width = Math.max(320, el.clientWidth || 720)
    const height = 270
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height)
    el.innerHTML = ''
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const isLight = theme === 'light'

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 200)
    camera.position.set(22, 17, 24)
    camera.lookAt(0, 1.2, 0)

    const ambient = new THREE.AmbientLight(isLight ? 0xffffff : 0x8fb4d9, isLight ? 1.15 : 0.9)
    scene.add(ambient)
    const keyLight = new THREE.DirectionalLight(isLight ? 0xffffff : 0x7dd3fc, isLight ? 1.3 : 1.7)
    keyLight.position.set(18, 28, 16)
    scene.add(keyLight)
    const rimLight = new THREE.DirectionalLight(isLight ? 0x2d7be5 : 0x38bdf8, isLight ? 0.6 : 1.0)
    rimLight.position.set(-20, 12, -14)
    scene.add(rimLight)

    const root = new THREE.Group()
    scene.add(root)

    const numWeeks = grid.weeks.length
    const cellSpacing = 0.56
    const boardW = numWeeks * cellSpacing + 1.4
    const boardD = 7 * cellSpacing + 1.4

    // Architectural plinth base.
    const baseGeo = new THREE.BoxGeometry(boardW, 0.45, boardD)
    const baseMat = new THREE.MeshStandardMaterial({
      color: isLight ? 0xe4e8f0 : 0x1b1f29,
      roughness: 0.72,
      metalness: 0.2,
    })
    const baseMesh = new THREE.Mesh(baseGeo, baseMat)
    baseMesh.position.y = -0.25
    root.add(baseMesh)

    // Subtle glowing edge frame around plinth.
    const edges = new THREE.EdgesGeometry(baseGeo)
    const edgeMat = new THREE.LineBasicMaterial({
      color: isLight ? 0x2d7be5 : 0x49a6eb,
      transparent: true,
      opacity: isLight ? 0.35 : 0.45,
    })
    const edgeLines = new THREE.LineSegments(edges, edgeMat)
    edgeLines.position.copy(baseMesh.position)
    root.add(edgeLines)

    // Build extruded 3D contribution towers per active day.
    const boxGeo = new THREE.BoxGeometry(0.42, 1, 0.42)
    const paletteDark = [0x222733, 0x1d4e89, 0x2d7be5, 0x38bdf8, 0x67e8f9]
    const paletteLight = [0xdbe2ec, 0x93c5fd, 0x3b82f6, 0x1d4ed8, 0x0f766e]
    const colors = isLight ? paletteLight : paletteDark
    const streakColor = isLight ? 0xd98a2b : 0xf5b84c

    const matCache = new Map<number, THREE.MeshStandardMaterial>()
    const getMat = (hex: number, emissiveHex = 0x000000, emissiveIntensity = 0) => {
      const key = hex * 10 + Math.round(emissiveIntensity * 10)
      const existing = matCache.get(key)
      if (existing) return existing
      const m = new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.35,
        metalness: 0.18,
        emissive: emissiveHex,
        emissiveIntensity,
      })
      matCache.set(key, m)
      return m
    }

    const maxAtt = Math.max(1, grid.maxAttempts)
    const offsetX = ((numWeeks - 1) * cellSpacing) / 2
    const offsetZ = (6 * cellSpacing) / 2

    grid.weeks.forEach((week, wIdx) => {
      week.forEach((cell, dIdx) => {
        if (!cell.inYear) return
        const h = cell.attempts > 0 ? 0.35 + Math.pow(cell.attempts / maxAtt, 0.72) * 5.2 : 0.08
        const hex = cell.inLongestStreak ? streakColor : colors[cell.level]
        const emissive = cell.inLongestStreak ? streakColor : cell.level >= 3 ? colors[cell.level] : 0x000000
        const emissiveInt = cell.inLongestStreak ? 0.35 : cell.level >= 3 ? 0.22 : 0
        const mesh = new THREE.Mesh(boxGeo, getMat(hex, emissive, emissiveInt))
        mesh.scale.y = h
        mesh.position.set(wIdx * cellSpacing - offsetX, h / 2, dIdx * cellSpacing - offsetZ)
        root.add(mesh)
      })
    })

    // Pointer drag-to-orbit controls.
    let dragging = false
    let prevX = 0
    let prevY = 0
    let targetRotY = -0.35
    let targetRotX = 0.08
    root.rotation.y = targetRotY
    root.rotation.x = targetRotX

    const onDown = (e: PointerEvent) => {
      dragging = true
      prevX = e.clientX
      prevY = e.clientY
    }
    const onMove = (e: PointerEvent) => {
      if (!dragging) return
      const dx = e.clientX - prevX
      const dy = e.clientY - prevY
      prevX = e.clientX
      prevY = e.clientY
      targetRotY += dx * 0.008
      targetRotX = Math.max(-0.45, Math.min(0.55, targetRotX + dy * 0.005))
    }
    const onUp = () => {
      dragging = false
    }

    const dom = renderer.domElement
    dom.style.cursor = 'grab'
    dom.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    let raf = 0
    const renderFrame = () => {
      if (!dragging && !reducedMotion) {
        targetRotY += 0.0022
      }
      root.rotation.y += (targetRotY - root.rotation.y) * 0.12
      root.rotation.x += (targetRotX - root.rotation.x) * 0.12
      renderer?.render(scene, camera)
      raf = window.requestAnimationFrame(renderFrame)
    }
    renderFrame()

    const onResize = () => {
      if (!el || !renderer) return
      const nextW = Math.max(320, el.clientWidth || 720)
      camera.aspect = nextW / height
      camera.updateProjectionMatrix()
      renderer.setSize(nextW, height)
    }
    window.addEventListener('resize', onResize)

    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      dom.removeEventListener('pointerdown', onDown)
      baseGeo.dispose()
      baseMat.dispose()
      edges.dispose()
      edgeMat.dispose()
      boxGeo.dispose()
      matCache.forEach((m) => m.dispose())
      renderer?.dispose()
    }
  }, [grid, theme])

  return (
    <div className="border border-mathua-border bg-mathua-bg p-4 space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-blue">
          {year} 3D Learning Skyline · Interactive Sculpture
        </p>
        <p className="font-mono text-[10px] text-mathua-muted">
          {webglReady ? 'Drag to orbit · Tower height scales with daily verified attempts' : '3D WebGL preview unavailable on this device'}
        </p>
      </div>
      {webglReady ? (
        <div
          ref={containerRef}
          className="w-full h-[270px] overflow-hidden border border-mathua-border bg-mathua-surface"
          aria-label={`Interactive 3D learning skyline for ${year}`}
        />
      ) : (
        <div className="flex h-[120px] items-center justify-center border border-mathua-border bg-mathua-surface font-mono text-xs text-mathua-muted">
          Export the PNG share card below for the deterministic 3D isometric skyline render.
        </div>
      )}
    </div>
  )
}
