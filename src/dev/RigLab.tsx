import { useEffect, useRef } from 'react'
import { createCatRig, type Pose } from '../cat/rig'
import { CAT_BY_ID } from '../data/cats'

const POSES: (Pose | 'walk' | 'run')[] = ['stand', 'walk', 'run', 'sit', 'loaf', 'sleep', 'stretch', 'groom', 'eat', 'scratch', 'crouch', 'headrub', 'rear', 'meow']

/** Banc d'essai des poses du chat articulé : ouvrir /?rig=kumo */
export default function RigLab() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const id = new URLSearchParams(location.search).get('rig') || 'kumo'
    const cat = CAT_BY_ID[id]
    const host = ref.current!
    const rigs = POSES.map((p) => {
      const cell = document.createElement('div')
      cell.style.cssText = 'width:220px;height:170px;display:inline-block;position:relative;border:1px solid #ccc'
      const label = document.createElement('span')
      label.textContent = p
      label.style.cssText = 'position:absolute;left:4px;top:2px;font:12px sans-serif'
      const rig = createCatRig(cat.look, cat.id)
      rig.svg.style.cssText = 'width:220px;height:160px;position:absolute;bottom:0'
      cell.append(rig.svg, label)
      host.append(cell)
      return { p, rig }
    })
    let last = performance.now()
    let raf = 0
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      for (const { p, rig } of rigs) {
        const speed = p === 'walk' ? 45 : p === 'run' ? 170 : 0
        rig.update({ pose: p === 'walk' || p === 'run' ? 'stand' : p, speed, z: 0, roll: 0, facing: 1, purr: false }, dt)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      host.innerHTML = ''
    }
  }, [])
  return <div ref={ref} style={{ background: '#e9dcc6', height: '100%', overflow: 'auto' }} />
}
