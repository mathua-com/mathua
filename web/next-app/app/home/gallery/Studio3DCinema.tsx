'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { useTheme } from '../../../hooks/useTheme'
import { domainColor } from '../../../lib/graphDomains'
import { conceptCount, connectionCount, domainCount } from '../data'
import { CropFrame } from './CropFrame'

type StudioChapter = 'manifold' | 'graph3d' | 'surface' | 'fsrs'

const CHAPTERS: readonly { id: StudioChapter; label: string; caption: string; readout: string }[] = [
  {
    id: 'manifold',
    label: 'Manifold',
    caption: 'Physically lit parametric trefoil knot with live studio glaze and twist controls.',
    readout: 'CAM 50mm f/1.8 · PBR CLEARCOAT · 60 FPS',
  },
  {
    id: 'graph3d',
    label: `${conceptCount.toLocaleString()} Graph`,
    caption: `All ${conceptCount.toLocaleString()} Mathua concepts and prerequisite filaments rotating in real-time 3D space.`,
    readout: `${conceptCount.toLocaleString()} NODES · ${connectionCount.toLocaleString()} EDGES · ${domainCount} DOMAINS`,
  },
  {
    id: 'surface',
    label: 'Wave Surface',
    caption: 'Live harmonic eigenfunction mesh z = sin(kx)cos(ky) with contour wireframe.',
    readout: 'LAPLACIAN EIGENMODE · REAL-TIME MESH',
  },
  {
    id: 'fsrs',
    label: 'FSRS-6 Orbit',
    caption: 'Memory-stability trajectory ribbon accelerating as recall speed and accuracy lock in.',
    readout: 'STABILITY ×2.8 · TARGET RECALL 90%',
  },
]

export default function Studio3DCinema({ compactTop = false }: { compactTop?: boolean }) {
  const { theme } = useTheme()
  const dark = theme !== 'light'
  const mountRef = useRef<HTMLDivElement | null>(null)
  const [chapter, setChapter] = useState<StudioChapter>('manifold')
  const [glaze, setGlaze] = useState(0.22)
  const [morph, setMorph] = useState(1.0)
  const [timecode, setTimecode] = useState('00:00:00')

  const paramsRef = useRef({ glaze: 0.22, morph: 1.0, pointerX: 0, pointerY: 0 })
  paramsRef.current.glaze = glaze
  paramsRef.current.morph = morph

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
    renderer.toneMappingExposure = dark ? 1.25 : 1.05
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(dark ? 0x0c0d0f : 0xf6f7f9)
    scene.fog = new THREE.FogExp2(dark ? 0x0c0d0f : 0xf6f7f9, 0.045)

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 150)
    camera.position.set(0, 0.6, 6.4)

    // Three-point cinema lighting (key cyan, rim warm gold, soft zenith fill)
    const ambient = new THREE.AmbientLight(dark ? 0x1d2b40 : 0xffffff, dark ? 0.85 : 1.1)
    scene.add(ambient)

    const keyLight = new THREE.DirectionalLight(0x64c8ff, 3.2)
    keyLight.position.set(-4, 5, 6)
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(0xf0c97e, 2.4)
    rimLight.position.set(5, -2, -4)
    scene.add(rimLight)

    const fillLight = new THREE.PointLight(0x3b82f6, 2.2, 20)
    fillLight.position.set(2.5, 2.2, 3.5)
    scene.add(fillLight)

    // Subtle studio floor polar grid
    const grid = new THREE.PolarGridHelper(8, 12, 6, 64, dark ? 0x1d283a : 0xd2d8e2, dark ? 0x121822 : 0xe4e8ef)
    grid.position.y = -2.2
    scene.add(grid)

    const root = new THREE.Group()
    scene.add(root)

    let manifoldMat: THREE.MeshPhysicalMaterial | null = null
    let surfaceGeo: THREE.PlaneGeometry | null = null
    let surfaceWireGeo: THREE.PlaneGeometry | null = null
    let baseSurfacePos: Float32Array | null = null
    let disposed = false

    if (chapter === 'manifold') {
      const knotGeo = new THREE.TorusKnotGeometry(1.38, 0.42, 220, 40, 2, 3)
      manifoldMat = new THREE.MeshPhysicalMaterial({
        color: dark ? 0x183452 : 0x1e4c8a,
        roughness: paramsRef.current.glaze,
        metalness: 0.35,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        reflectivity: 0.95,
        sheen: 0.6,
        sheenColor: new THREE.Color(0x66ccff),
      })
      const knot = new THREE.Mesh(knotGeo, manifoldMat)
      root.add(knot)

      // Precision wireframe geodesic halo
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
      camera.position.set(0, 1.2, 16.5)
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
            size: 0.14,
            vertexColors: true,
            transparent: true,
            opacity: 0.92,
          })
          root.add(new THREE.Points(ptGeo, ptMat))

          // Sampled glowing prerequisite edges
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
          root.add(
            new THREE.LineSegments(
              lineGeo,
              new THREE.LineBasicMaterial({
                color: dark ? 0x49a6eb : 0x2563eb,
                transparent: true,
                opacity: 0.14,
              }),
            ),
          )
        },
      )
    } else if (chapter === 'surface') {
      camera.position.set(0, 3.2, 6.2)
      surfaceGeo = new THREE.PlaneGeometry(5.6, 5.6, 64, 64)
      surfaceGeo.rotateX(-Math.PI / 2)
      baseSurfacePos = new Float32Array(surfaceGeo.attributes.position.array as Float32Array)

      manifoldMat = new THREE.MeshPhysicalMaterial({
        color: dark ? 0x12263f : 0x234c82,
        roughness: paramsRef.current.glaze,
        metalness: 0.45,
        clearcoat: 0.9,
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
          opacity: 0.25,
        }),
      )
      wire.position.y = 0.015
      root.add(wire)
    } else {
      // Chapter 4: Sculpted 3D FSRS-6 orbital mastery ribbon + review milestone spheres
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
      const tubeGeo = new THREE.TubeGeometry(curve, 180, 0.065, 16, false)
      manifoldMat = new THREE.MeshPhysicalMaterial({
        color: 0x49a6eb,
        roughness: paramsRef.current.glaze,
        metalness: 0.25,
        clearcoat: 1.0,
        emissive: new THREE.Color(0x164e7a),
        emissiveIntensity: 0.8,
      })
      root.add(new THREE.Mesh(tubeGeo, manifoldMat))

      // Gold review milestone nodes along the orbit
      const nodeGeo = new THREE.SphereGeometry(0.16, 24, 24)
      const nodeMat = new THREE.MeshPhysicalMaterial({
        color: 0xe6c78c,
        roughness: 0.18,
        metalness: 0.65,
        clearcoat: 1.0,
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

    // Render initial frame immediately so theme switches never show a blank canvas
    camera.lookAt(0, 0, 0)
    renderer.render(scene, camera)

    let raf = 0
    const start = performance.now()
    let lastTc = 0

    const animate = (now: number) => {
      raf = requestAnimationFrame(animate)
      if (!visible) return

      const t = (now - start) / 1000
      const p = paramsRef.current

      if (manifoldMat) {
        manifoldMat.roughness = p.glaze
      }

      if (chapter === 'surface' && surfaceGeo && surfaceWireGeo && baseSurfacePos) {
        const pos = surfaceGeo.attributes.position
        const wpos = surfaceWireGeo.attributes.position
        const freq = 1.4 * p.morph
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

      root.rotation.y = t * (chapter === 'graph3d' ? 0.12 : 0.28) + p.pointerX * 0.45
      root.rotation.x = Math.sin(t * 0.4) * 0.1 + p.pointerY * 0.28
      if (chapter === 'manifold') {
        const s = 0.85 + p.morph * 0.22
        root.scale.set(s, s, s)
      }

      camera.lookAt(0, 0, 0)
      renderer.render(scene, camera)

      if (now - lastTc > 100) {
        lastTc = now
        const secs = Math.floor(t) % 60
        const mins = Math.floor(t / 60) % 60
        const frames = Math.floor((t % 1) * 60)
        setTimecode(
          `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`,
        )
      }
    }

    raf = requestAnimationFrame(animate)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      ro?.disconnect()
      io?.disconnect()
      window.removeEventListener('resize', onResize)
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [chapter, dark])

  const active = CHAPTERS.find((c) => c.id === chapter) ?? CHAPTERS[0]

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
                onClick={() => setChapter(item.id)}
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
          className="relative aspect-[16/9] max-h-[620px] w-full overflow-hidden"
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect()
            paramsRef.current.pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2
            paramsRef.current.pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2
          }}
          onPointerLeave={() => {
            paramsRef.current.pointerX = 0
            paramsRef.current.pointerY = 0
          }}
        >
          <div ref={mountRef} className="h-full w-full" />

          {/* Cinema HUD overlay */}
          <div className="pointer-events-none absolute inset-x-5 top-4 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-mathua-muted">
            <span className="flex items-center gap-2">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-mathua-blue" />
              <span>MATHUA 3D LOOKDEV</span>
            </span>
            <span className="tabular-nums">{timecode}</span>
          </div>

          <div className="pointer-events-none absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-3">
            <p className="max-w-[52ch] font-mono text-xs text-mathua-secondary">{active.caption}</p>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-mathua-muted">
              move cursor to orbit
            </span>
          </div>
        </div>
      </CropFrame>

      {/* Bloodshot-inspired live --set parameter bar */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 font-mono text-xs text-mathua-muted">
        <div className="flex flex-wrap items-center gap-6">
          <label className="flex items-center gap-3">
            <span>--set glaze={glaze.toFixed(2)}</span>
            <input
              type="range"
              min={0.04}
              max={0.85}
              step={0.02}
              value={glaze}
              onChange={(e) => setGlaze(Number(e.target.value))}
              className="w-28 accent-mathua-blue"
            />
          </label>
          <label className="flex items-center gap-3">
            <span>--set harmonic={morph.toFixed(2)}</span>
            <input
              type="range"
              min={0.5}
              max={1.8}
              step={0.05}
              value={morph}
              onChange={(e) => setMorph(Number(e.target.value))}
              className="w-28 accent-mathua-blue"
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
