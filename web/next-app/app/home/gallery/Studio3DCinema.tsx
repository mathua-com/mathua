'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { useTheme } from '../../../hooks/useTheme'
import { domainColor } from '../../../lib/graphDomains'
import { conceptCount, connectionCount, domainCount } from '../data'
import { CropFrame } from './CropFrame'

type StudioChapter = 'manifold' | 'graph3d' | 'surface' | 'fsrs'

interface ChapterSpec {
  id: StudioChapter
  label: string
  caption: string
  readout: string
  paramA: { flag: string; min: number; max: number; step: number; defaultValue: number }
  paramB: { flag: string; min: number; max: number; step: number; defaultValue: number }
}

const CHAPTERS: readonly ChapterSpec[] = [
  {
    id: 'manifold',
    label: 'Manifold',
    caption: 'Physically lit parametric trefoil knot with studio softbox reflections and live glaze controls.',
    readout: 'CAM 50mm f/1.8 · PMREM CLEARCOAT · 60 FPS',
    paramA: { flag: 'glaze', min: 0.04, max: 0.8, step: 0.02, defaultValue: 0.16 },
    paramB: { flag: 'scale', min: 0.65, max: 1.45, step: 0.05, defaultValue: 1.0 },
  },
  {
    id: 'graph3d',
    label: `${conceptCount.toLocaleString()} Graph`,
    caption: `All ${conceptCount.toLocaleString()} Mathua concepts and prerequisite filaments rotating in real-time 3D space.`,
    readout: `${conceptCount.toLocaleString()} NODES · ${connectionCount.toLocaleString()} EDGES · ${domainCount} DOMAINS`,
    paramA: { flag: 'filaments', min: 0.04, max: 0.45, step: 0.02, defaultValue: 0.18 },
    paramB: { flag: 'spread', min: 0.7, max: 1.5, step: 0.05, defaultValue: 1.05 },
  },
  {
    id: 'surface',
    label: 'Wave Surface',
    caption: 'Live harmonic eigenfunction mesh z = sin(kx)cos(ky) with contour wireframe.',
    readout: 'LAPLACIAN EIGENMODE · REAL-TIME MESH',
    paramA: { flag: 'glaze', min: 0.04, max: 0.8, step: 0.02, defaultValue: 0.18 },
    paramB: { flag: 'harmonic', min: 0.6, max: 1.8, step: 0.05, defaultValue: 1.1 },
  },
  {
    id: 'fsrs',
    label: 'FSRS-6 Orbit',
    caption: 'Memory-stability trajectory ribbon accelerating as recall speed and accuracy lock in.',
    readout: 'STABILITY ×2.8 · TARGET RECALL 90%',
    paramA: { flag: 'glaze', min: 0.04, max: 0.8, step: 0.02, defaultValue: 0.14 },
    paramB: { flag: 'tempo', min: 0.4, max: 2.0, step: 0.05, defaultValue: 1.0 },
  },
]

function buildStudioEnvMap(renderer: THREE.WebGLRenderer, dark: boolean): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envScene = new THREE.Scene()
  envScene.background = new THREE.Color(dark ? 0x070a10 : 0xe9eef5)

  const panels: { pos: [number, number, number]; scale: [number, number, number]; color: number; intensity: number }[] = [
    // Overhead cool key softbox
    { pos: [0, 7, 2], scale: [10, 0.2, 5], color: 0x9ed8ff, intensity: dark ? 3.2 : 2.6 },
    // Left rim strip
    { pos: [-8, 2, 3], scale: [0.2, 6, 8], color: 0x49a6eb, intensity: dark ? 2.8 : 2.2 },
    // Right warm accent bounce
    { pos: [8, -1, -2], scale: [0.2, 5, 7], color: 0xf4cf8b, intensity: dark ? 2.2 : 1.9 },
    // Crisp rear horizon strip for clearcoat edge catchlights
    { pos: [0, 1.5, -8], scale: [12, 1.4, 0.2], color: 0xffffff, intensity: dark ? 2.0 : 2.2 },
  ]

  const boxGeo = new THREE.BoxGeometry(1, 1, 1)
  for (const panel of panels) {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(panel.color).multiplyScalar(panel.intensity),
    })
    const mesh = new THREE.Mesh(boxGeo, mat)
    mesh.position.set(...panel.pos)
    mesh.scale.set(...panel.scale)
    envScene.add(mesh)
  }

  const rt = pmrem.fromScene(envScene, 0.04)
  boxGeo.dispose()
  pmrem.dispose()
  return rt.texture
}

function buildCircularStarTexture(): THREE.CanvasTexture {
  const size = 64
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d')
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2)
    g.addColorStop(0, 'rgba(255, 255, 255, 1)')
    g.addColorStop(0.32, 'rgba(255, 255, 255, 0.92)')
    g.addColorStop(0.68, 'rgba(255, 255, 255, 0.22)')
    g.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.needsUpdate = true
  return tex
}

export default function Studio3DCinema({ compactTop = false }: { compactTop?: boolean }) {
  const { theme } = useTheme()
  const dark = theme !== 'light'
  const mountRef = useRef<HTMLDivElement | null>(null)
  const timecodeRef = useRef<HTMLSpanElement | null>(null)
  const [chapter, setChapter] = useState<StudioChapter>('manifold')
  const [dragging, setDragging] = useState(false)

  const active = CHAPTERS.find((c) => c.id === chapter) ?? CHAPTERS[0]
  const [paramA, setParamA] = useState(active.paramA.defaultValue)
  const [paramB, setParamB] = useState(active.paramB.defaultValue)

  const selectChapter = (nextId: StudioChapter) => {
    setChapter(nextId)
    const spec = CHAPTERS.find((c) => c.id === nextId) ?? CHAPTERS[0]
    setParamA(spec.paramA.defaultValue)
    setParamB(spec.paramB.defaultValue)
  }

  const paramsRef = useRef({
    paramA: active.paramA.defaultValue,
    paramB: active.paramB.defaultValue,
    pointerX: 0,
    pointerY: 0,
    orbitYaw: 0,
    orbitPitch: 0,
    velYaw: 0,
    velPitch: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
  })
  paramsRef.current.paramA = paramA
  paramsRef.current.paramB = paramB

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    } catch {
      return
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const width = Math.max(320, container.clientWidth)
    const height = Math.max(320, container.clientHeight)
    renderer.setPixelRatio(dpr)
    renderer.setSize(width, height)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = dark ? 1.2 : 1.04
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(dark ? 0x0c0d0f : 0xf6f7f9)
    scene.fog = new THREE.FogExp2(dark ? 0x0c0d0f : 0xf6f7f9, chapter === 'graph3d' ? 0.022 : 0.042)

    const envMap = buildStudioEnvMap(renderer, dark)
    scene.environment = envMap

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 150)
    camera.position.set(0, 0.6, 6.4)

    // Three-point cinema lighting (key cyan, rim warm gold, soft zenith fill)
    const ambient = new THREE.AmbientLight(dark ? 0x1e2c42 : 0xffffff, dark ? 0.65 : 0.95)
    scene.add(ambient)

    const keyLight = new THREE.DirectionalLight(0x74ceff, dark ? 3.0 : 2.5)
    keyLight.position.set(-4, 5.5, 6)
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(0xf3cd82, dark ? 2.4 : 1.8)
    rimLight.position.set(5.5, -1.8, -4.5)
    scene.add(rimLight)

    const fillLight = new THREE.PointLight(0x3b82f6, 2.0, 22)
    fillLight.position.set(2.4, 2.2, 3.8)
    scene.add(fillLight)

    const grid = new THREE.PolarGridHelper(
      8.2,
      12,
      6,
      64,
      dark ? 0x1d283a : 0xd0d7e2,
      dark ? 0x131924 : 0xe4e8ef,
    )
    grid.position.y = -2.25
    scene.add(grid)

    const root = new THREE.Group()
    scene.add(root)

    let manifoldMat: THREE.MeshPhysicalMaterial | null = null
    let filamentMat: THREE.LineBasicMaterial | null = null
    let surfaceGeo: THREE.PlaneGeometry | null = null
    let surfaceWireGeo: THREE.PlaneGeometry | null = null
    let baseSurfacePos: Float32Array | null = null
    let starTex: THREE.CanvasTexture | null = null
    let disposed = false

    if (chapter === 'manifold') {
      const knotGeo = new THREE.TorusKnotGeometry(1.38, 0.42, 240, 44, 2, 3)
      manifoldMat = new THREE.MeshPhysicalMaterial({
        color: dark ? 0x15314f : 0x1c4a86,
        roughness: paramsRef.current.paramA,
        metalness: 0.42,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        reflectivity: 1.0,
        envMapIntensity: dark ? 1.35 : 1.05,
        sheen: 0.65,
        sheenColor: new THREE.Color(0x6cd0ff),
      })
      root.add(new THREE.Mesh(knotGeo, manifoldMat))

      const cageGeo = new THREE.IcosahedronGeometry(2.55, 1)
      const cageEdges = new THREE.EdgesGeometry(cageGeo)
      const cage = new THREE.LineSegments(
        cageEdges,
        new THREE.LineBasicMaterial({
          color: dark ? 0x49a6eb : 0x2563eb,
          transparent: true,
          opacity: 0.22,
        }),
      )
      root.add(cage)
    } else if (chapter === 'graph3d') {
      camera.position.set(0, 1.2, 16.0)
      starTex = buildCircularStarTexture()
      void Promise.all([
        fetch('/data/concepts.graph.json').then((r) => r.json()),
        fetch('/data/concepts.positions.json').then((r) => r.json()),
      ]).then(
        ([graph, positions]: [
          { nodes: [string, string, string, number][]; edges: [number, number][] },
          Record<string, [number, number, number]>,
        ]) => {
          if (disposed) return
          const n = graph.nodes.length
          const posArr = new Float32Array(n * 3)
          const colArr = new Float32Array(n * 3)
          const tmpColor = new THREE.Color()

          for (let i = 0; i < n; i++) {
            const [id, , domain] = graph.nodes[i]
            const p = positions[id] ?? [0, 0, 0]
            posArr[i * 3] = p[0] * 0.48
            posArr[i * 3 + 1] = p[1] * 0.48
            posArr[i * 3 + 2] = p[2] * 0.48
            tmpColor.set(domainColor(domain, dark ? 'dark' : 'light'))
            colArr[i * 3] = tmpColor.r
            colArr[i * 3 + 1] = tmpColor.g
            colArr[i * 3 + 2] = tmpColor.b
          }

          const ptGeo = new THREE.BufferGeometry()
          ptGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3))
          ptGeo.setAttribute('color', new THREE.BufferAttribute(colArr, 3))
          const ptMat = new THREE.PointsMaterial({
            size: dark ? 0.24 : 0.28,
            map: starTex,
            alphaTest: 0.05,
            vertexColors: true,
            transparent: true,
            opacity: 0.95,
            depthWrite: false,
          })
          root.add(new THREE.Points(ptGeo, ptMat))

          const sampled = graph.edges.filter((_, idx) => idx % 3 === 0)
          const edgePos = new Float32Array(sampled.length * 6)
          for (let i = 0; i < sampled.length; i++) {
            const [a, b] = sampled[i]
            edgePos[i * 6] = posArr[a * 3]
            edgePos[i * 6 + 1] = posArr[a * 3 + 1]
            edgePos[i * 6 + 2] = posArr[a * 3 + 2]
            edgePos[i * 6 + 3] = posArr[b * 3]
            edgePos[i * 6 + 4] = posArr[b * 3 + 1]
            edgePos[i * 6 + 5] = posArr[b * 3 + 2]
          }
          const lineGeo = new THREE.BufferGeometry()
          lineGeo.setAttribute('position', new THREE.BufferAttribute(edgePos, 3))
          filamentMat = new THREE.LineBasicMaterial({
            color: dark ? 0x49a6eb : 0x2563eb,
            transparent: true,
            opacity: paramsRef.current.paramA,
          })
          root.add(new THREE.LineSegments(lineGeo, filamentMat))
        },
      )
    } else if (chapter === 'surface') {
      camera.position.set(0, 3.2, 6.2)
      surfaceGeo = new THREE.PlaneGeometry(5.6, 5.6, 72, 72)
      surfaceGeo.rotateX(-Math.PI / 2)
      baseSurfacePos = new Float32Array(surfaceGeo.attributes.position.array as Float32Array)

      manifoldMat = new THREE.MeshPhysicalMaterial({
        color: dark ? 0x122842 : 0x1f4980,
        roughness: paramsRef.current.paramA,
        metalness: 0.45,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        envMapIntensity: dark ? 1.3 : 1.0,
        side: THREE.DoubleSide,
      })
      root.add(new THREE.Mesh(surfaceGeo, manifoldMat))

      surfaceWireGeo = surfaceGeo.clone()
      const wire = new THREE.Mesh(
        surfaceWireGeo,
        new THREE.MeshBasicMaterial({
          color: dark ? 0x5cc4ff : 0x1d4ed8,
          wireframe: true,
          transparent: true,
          opacity: 0.24,
        }),
      )
      wire.position.y = 0.015
      root.add(wire)
    } else {
      camera.position.set(0, 1.4, 7.2)
      const pts: THREE.Vector3[] = []
      for (let i = 0; i <= 140; i++) {
        const u = i / 140
        const angle = u * Math.PI * 3.5
        const radius = 0.9 + u * 2.1
        const decaySaw = 1.0 - ((u * 4) % 1) * 0.45
        pts.push(new THREE.Vector3(Math.cos(angle) * radius, (decaySaw - 0.5) * 2.0, Math.sin(angle) * radius))
      }
      const curve = new THREE.CatmullRomCurve3(pts)
      const tubeGeo = new THREE.TubeGeometry(curve, 180, 0.068, 18, false)
      manifoldMat = new THREE.MeshPhysicalMaterial({
        color: 0x49a6eb,
        roughness: paramsRef.current.paramA,
        metalness: 0.35,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        envMapIntensity: 1.35,
        emissive: new THREE.Color(0x164e7a),
        emissiveIntensity: 0.72,
      })
      root.add(new THREE.Mesh(tubeGeo, manifoldMat))

      const nodeGeo = new THREE.SphereGeometry(0.16, 28, 28)
      const nodeMat = new THREE.MeshPhysicalMaterial({
        color: 0xe8c98a,
        roughness: 0.14,
        metalness: 0.75,
        clearcoat: 1.0,
        envMapIntensity: 1.4,
      })
      for (const u of [0.02, 0.25, 0.5, 0.75, 0.98]) {
        const m = new THREE.Mesh(nodeGeo, nodeMat)
        m.position.copy(curve.getPoint(u))
        root.add(m)
      }
    }

    const onResize = () => {
      if (!container) return
      const nw = Math.max(320, container.clientWidth)
      const nh = Math.max(240, container.clientHeight)
      camera.aspect = nw / nh
      camera.updateProjectionMatrix()
      renderer.setSize(nw, nh)
      renderer.render(scene, camera)
    }
    window.addEventListener('resize', onResize)
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null
    ro?.observe(container)

    let visible = true
    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              visible = entries.some((e) => e.isIntersecting)
            },
            { rootMargin: '120px 0px' },
          )
        : null
    io?.observe(container)

    camera.lookAt(0, 0, 0)
    renderer.render(scene, camera)

    let raf = 0
    const start = performance.now()
    let lastTime = start
    let simPhase = 0
    let lastTc = 0

    const animate = (now: number) => {
      raf = requestAnimationFrame(animate)
      if (!visible) {
        lastTime = now
        return
      }

      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now
      const t = (now - start) / 1000
      const p = paramsRef.current

      // Apply smooth rotational inertia from click-and-drag orbiting
      if (!p.dragging) {
        p.orbitYaw += p.velYaw
        p.orbitPitch = Math.max(-0.9, Math.min(0.9, p.orbitPitch + p.velPitch))
        p.velYaw *= 0.92
        p.velPitch *= 0.92
      }

      if (manifoldMat) {
        manifoldMat.roughness = p.paramA
      }
      if (filamentMat) {
        filamentMat.opacity = p.paramA
      }

      if (chapter === 'surface' && surfaceGeo && surfaceWireGeo && baseSurfacePos) {
        const pos = surfaceGeo.attributes.position
        const wpos = surfaceWireGeo.attributes.position
        const freq = 1.4 * p.paramB
        for (let i = 0; i < pos.count; i++) {
          const x = baseSurfacePos[i * 3]
          const z = baseSurfacePos[i * 3 + 2]
          const r = Math.hypot(x, z)
          const y = Math.sin(x * freq + t * 1.3) * Math.cos(z * freq - t * 0.9) * Math.exp(-r * 0.18) * 1.15
          pos.setY(i, y)
          wpos.setY(i, y)
        }
        pos.needsUpdate = true
        wpos.needsUpdate = true
        surfaceGeo.computeVertexNormals()
      }

      const autoSpeed = chapter === 'graph3d' ? 0.12 : chapter === 'fsrs' ? 0.28 * p.paramB : 0.26
      simPhase += dt * autoSpeed

      root.rotation.y = simPhase + p.orbitYaw + p.pointerX * 0.28
      root.rotation.x = Math.sin(t * 0.4) * 0.08 + p.orbitPitch + p.pointerY * 0.18

      if (chapter === 'manifold') {
        root.scale.setScalar(p.paramB)
      } else if (chapter === 'graph3d') {
        root.scale.setScalar(p.paramB)
      } else if (chapter === 'fsrs') {
        const s = 0.88 + (p.paramB - 1.0) * 0.18
        root.scale.set(s, 1, s)
      } else {
        root.scale.setScalar(1)
      }

      camera.lookAt(0, 0, 0)
      renderer.render(scene, camera)

      if (now - lastTc > 100 && timecodeRef.current) {
        lastTc = now
        const secs = Math.floor(t) % 60
        const mins = Math.floor(t / 60) % 60
        const frames = Math.floor((t % 1) * 60)
        timecodeRef.current.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`
      }
    }

    raf = requestAnimationFrame(animate)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      ro?.disconnect()
      io?.disconnect()
      window.removeEventListener('resize', onResize)
      envMap.dispose()
      starTex?.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [chapter, dark])

  return (
    <section className={`mx-auto max-w-[1360px] px-4 sm:px-8 ${compactTop ? 'py-12 sm:py-16' : 'py-14 sm:py-20'}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2" role="tablist" aria-label="3D Studio chapter">
          {CHAPTERS.map((item) => {
            const selected = chapter === item.id
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => selectChapter(item.id)}
                className={`cursor-pointer border-b-2 pb-1 font-serif text-lg tracking-tight transition-colors sm:text-2xl ${
                  selected
                    ? 'border-mathua-blue text-mathua-primary'
                    : 'border-transparent text-mathua-muted hover:text-mathua-primary'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-mathua-muted">
          {active.readout}
        </span>
      </div>

      <CropFrame className="mt-5">
        <div
          className={`relative aspect-[16/9] max-h-[620px] w-full select-none overflow-hidden ${
            dragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            paramsRef.current.dragging = true
            paramsRef.current.lastX = e.clientX
            paramsRef.current.lastY = e.clientY
            setDragging(true)
          }}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect()
            paramsRef.current.pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2
            paramsRef.current.pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2
            if (paramsRef.current.dragging) {
              const dx = e.clientX - paramsRef.current.lastX
              const dy = e.clientY - paramsRef.current.lastY
              paramsRef.current.lastX = e.clientX
              paramsRef.current.lastY = e.clientY
              paramsRef.current.orbitYaw += dx * 0.008
              paramsRef.current.orbitPitch = Math.max(-0.9, Math.min(0.9, paramsRef.current.orbitPitch + dy * 0.006))
              paramsRef.current.velYaw = dx * 0.0035
              paramsRef.current.velPitch = dy * 0.0025
            }
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId)
            }
            paramsRef.current.dragging = false
            setDragging(false)
          }}
          onPointerLeave={() => {
            if (!paramsRef.current.dragging) {
              paramsRef.current.pointerX = 0
              paramsRef.current.pointerY = 0
            }
          }}
        >
          <div ref={mountRef} className="h-full w-full" />

          {/* Cinema HUD overlay */}
          <div className="pointer-events-none absolute inset-x-5 top-4 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-mathua-muted">
            <span className="flex items-center gap-2">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-mathua-blue" />
              <span>MATHUA 3D LOOKDEV</span>
            </span>
            <span ref={timecodeRef} className="tabular-nums">
              00:00:00
            </span>
          </div>

          <div className="pointer-events-none absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-3">
            <p className="max-w-[52ch] font-mono text-xs text-mathua-secondary">{active.caption}</p>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-mathua-muted">
              drag to orbit · 360°
            </span>
          </div>
        </div>
      </CropFrame>

      {/* Chapter-aware live --set parameter bar */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 font-mono text-xs text-mathua-muted">
        <div className="flex flex-wrap items-center gap-6">
          <label className="flex items-center gap-3">
            <span className="tabular-nums">
              --set {active.paramA.flag}={paramA.toFixed(2)}
            </span>
            <input
              type="range"
              min={active.paramA.min}
              max={active.paramA.max}
              step={active.paramA.step}
              value={paramA}
              onChange={(e) => setParamA(Number(e.target.value))}
              className="mathua-range w-28"
            />
          </label>
          <label className="flex items-center gap-3">
            <span className="tabular-nums">
              --set {active.paramB.flag}={paramB.toFixed(2)}
            </span>
            <input
              type="range"
              min={active.paramB.min}
              max={active.paramB.max}
              step={active.paramB.step}
              value={paramB}
              onChange={(e) => setParamB(Number(e.target.value))}
              className="mathua-range w-28"
            />
          </label>
        </div>

        <Link href="/learn" className="text-mathua-blue hover:underline">
          Enter Mathua →
        </Link>
      </div>
    </section>
  )
}
