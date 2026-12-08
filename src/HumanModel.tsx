import { Canvas, useFrame } from '@react-three/fiber'
import { AnatomyViewer } from 'open-anatomy-3d-react'
import 'open-anatomy-3d-react/styles.css'
import { OrbitControls } from '@react-three/drei'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { Maximize2, Minimize2, Move } from 'lucide-react'

type Focus = 'overview' | 'cardiovascular' | 'respiratory'
type Props = { focus: Focus; heartRate: number; respiratoryRate: number; tidalVolume: number; strokeVolume?: number; systolic?: number; diastolic?: number }

function AnimatedOrgans({
  focus,
  heartRate,
  respiratoryRate,
  tidalVolume,
  strokeVolume = 70,
  systolic = 120,
  diastolic = 80
}: Omit<Props, 'focus'> & { focus: Focus }) {
  const heart = useRef<THREE.Group>(null)
  const leftLung = useRef<THREE.Mesh>(null)
  const rightLung = useRef<THREE.Mesh>(null)
  const diaphragm = useRef<THREE.Mesh>(null)
  const arterialGroup = useRef<THREE.Group>(null)
  const venousGroup = useRef<THREE.Group>(null)
  const flowDots = useRef<(THREE.Mesh | null)[]>([])
  const heartPhase = useRef(0)
  const breathPhase = useRef(0)
  const dimHeart = focus === 'respiratory' ? 0.42 : 1
  const dimLungs = focus === 'cardiovascular' ? 0.42 : 1
  const aortaPath = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(0.12, 1.18, .39), new THREE.Vector3(.19, 1.37, .39), new THREE.Vector3(.15, 1.56, .39), new THREE.Vector3(.02, 1.64, .39), new THREE.Vector3(-.12, 1.56, .39)]), [])
  const venaPath = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(-.18, 1.58, .38), new THREE.Vector3(-.2, 1.4, .38), new THREE.Vector3(-.16, 1.2, .38), new THREE.Vector3(-.09, 1.08, .38)]), [])
  const pulmonaryArteryPath = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(.02, 1.15, .4), new THREE.Vector3(.2, 1.28, .4), new THREE.Vector3(.32, 1.42, .4), new THREE.Vector3(.4, 1.5, .4)]), [])
  const pulmonaryVeinPath = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(.4, 1.36, .4), new THREE.Vector3(.28, 1.22, .4), new THREE.Vector3(.13, 1.15, .4), new THREE.Vector3(.08, 1.08, .4)]), [])

  useFrame((_, delta) => {
    heartPhase.current += delta * Math.max(0.5, heartRate / 60) * Math.PI * 2
    breathPhase.current += delta * Math.max(0.25, respiratoryRate / 60) * Math.PI * 2
    const beat = Math.pow(Math.max(0, Math.sin(heartPhase.current)), 5)
    const breath = (Math.sin(breathPhase.current - Math.PI / 2) + 1) / 2
    const volumeFactor = THREE.MathUtils.clamp(strokeVolume / 70, .65, 1.45)
    const pressureFactor = THREE.MathUtils.clamp((systolic - 80) / 100, .15, 1)
    const diastolicFactor = THREE.MathUtils.clamp((diastolic - 45) / 65, .1, 1)
    if (heart.current) {
      const pulse = 1 + beat * (0.08 + volumeFactor * 0.07)
      heart.current.scale.set(dimHeart * pulse, dimHeart * pulse, dimHeart * pulse)
    }
    if (arterialGroup.current) {
      const diameter = 1 + diastolicFactor * .08 + beat * pressureFactor * .12
      arterialGroup.current.scale.set(diameter, 1, diameter)
    }
    if (venousGroup.current) venousGroup.current.scale.set(1 + diastolicFactor * .025, 1, 1 + diastolicFactor * .025)
    flowDots.current.forEach((dot, index) => {
      if (!dot) return
      const phase = (heartPhase.current / (Math.PI * 2) * (.35 + volumeFactor * .45) + index * .24) % 1
      const path = index < 2 ? aortaPath : index < 4 ? venaPath : index < 6 ? pulmonaryArteryPath : pulmonaryVeinPath
      const t = index < 2 || index === 4 || index === 5 ? phase : 1 - phase
      dot.position.copy(path.getPoint(t))
      dot.scale.setScalar(.65 + volumeFactor * .45)
    })
    const volumeScale = THREE.MathUtils.clamp(tidalVolume / 500, 0.55, 1.65)
    const expansion = 0.88 + breath * 0.16 * volumeScale
    if (leftLung.current) leftLung.current.scale.set(0.9 * expansion, 1.08 * expansion, 0.48 * expansion)
    if (rightLung.current) rightLung.current.scale.set(0.9 * expansion, 1.08 * expansion, 0.48 * expansion)
    if (diaphragm.current) diaphragm.current.position.y = 0.48 - breath * 0.13 * volumeScale
  })

  return <group>
    <mesh position={[0, 1.05, 0]} scale={[0.66, 0.91, 0.34]}><sphereGeometry args={[1, 32, 32]}/><meshStandardMaterial color="#7b9caf" transparent opacity={0.12} roughness={0.45} depthWrite={false}/></mesh>
    <mesh ref={leftLung} position={[-0.27, 1.28, 0.16]} scale={[0.9, 1.08, 0.48]}><sphereGeometry args={[0.39, 32, 32]}/><meshStandardMaterial color="#e87991" emissive="#7d263f" emissiveIntensity={0.28} transparent opacity={dimLungs * 0.94} roughness={0.36}/></mesh>
    <mesh ref={rightLung} position={[0.27, 1.28, 0.16]} scale={[0.9, 1.08, 0.48]}><sphereGeometry args={[0.39, 32, 32]}/><meshStandardMaterial color="#e87991" emissive="#7d263f" emissiveIntensity={0.28} transparent opacity={dimLungs * 0.94} roughness={0.36}/></mesh>
    <mesh position={[0, 1.75, 0.2]}><cylinderGeometry args={[0.045, 0.045, 0.36, 12]}/><meshStandardMaterial color="#d7e5e9"/></mesh>
    <mesh position={[-0.12, 1.55, 0.2]} rotation={[0, 0, -0.55]}><cylinderGeometry args={[0.025, 0.025, 0.28, 10]}/><meshStandardMaterial color="#d7e5e9"/></mesh>
    <mesh position={[0.12, 1.55, 0.2]} rotation={[0, 0, 0.55]}><cylinderGeometry args={[0.025, 0.025, 0.28, 10]}/><meshStandardMaterial color="#d7e5e9"/></mesh>
    <mesh ref={diaphragm} position={[0, 0.48, 0.12]} scale={[0.52, 0.075, 0.24]}><sphereGeometry args={[1, 32, 20]}/><meshStandardMaterial color="#e5b86d" emissive="#6c4920" emissiveIntensity={0.2} transparent opacity={focus === 'cardiovascular' ? 0.35 : 0.9}/></mesh>
    {/* Vessel segments: red = systemic/pulmonary veins carrying oxygenated blood in this schematic; blue = vena cava/pulmonary artery. */}
    <group ref={arterialGroup}>
      <mesh><tubeGeometry args={[aortaPath, 32, .045, 10, false]}/><meshStandardMaterial color="#e65b61" emissive="#6e1825" emissiveIntensity={.22}/></mesh>
      <mesh><tubeGeometry args={[pulmonaryVeinPath, 24, .025, 8, false]}/><meshStandardMaterial color="#d95765"/></mesh>
    </group>
    <group ref={venousGroup}>
      <mesh><tubeGeometry args={[venaPath, 28, .04, 10, false]}/><meshStandardMaterial color="#438bd0" emissive="#153d78" emissiveIntensity={.25}/></mesh>
      <mesh><tubeGeometry args={[pulmonaryArteryPath, 24, .03, 8, false]}/><meshStandardMaterial color="#438bd0"/></mesh>
    </group>
    {Array.from({ length: 8 }, (_, i) => <mesh key={i} ref={el => { flowDots.current[i] = el }}><sphereGeometry args={[.018, 10, 10]}/><meshBasicMaterial color={i < 2 || i >= 6 ? '#ffb0a8' : '#9bcaff'}/></mesh>)}
    <group ref={heart} position={[0.015, 1.06, 0.39]} scale={dimHeart}>
      <mesh position={[-0.075, 0.035, 0]} scale={[0.15, 0.17, 0.12]}><sphereGeometry args={[1, 24, 24]}/><meshStandardMaterial color="#ef5367" emissive="#8f1f35" emissiveIntensity={0.48}/></mesh>
      <mesh position={[0.075, 0.035, 0]} scale={[0.15, 0.17, 0.12]}><sphereGeometry args={[1, 24, 24]}/><meshStandardMaterial color="#ef5367" emissive="#8f1f35" emissiveIntensity={0.48}/></mesh>
      <mesh position={[0, -0.105, 0]} rotation={[0, 0, Math.PI]} scale={[0.19, 0.22, 0.13]}><coneGeometry args={[1, 1, 32]}/><meshStandardMaterial color="#d93e58" emissive="#8f1f35" emissiveIntensity={0.42}/></mesh>
    </group>
  </group>
}

export default function HumanModel({ focus, heartRate, respiratoryRate, tidalVolume, strokeVolume = 70, systolic = 120, diastolic = 80 }: Props) {
  const [expanded, setExpanded] = useState(false)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)
  useEffect(() => {
    const move = (event: PointerEvent) => { if (drag.current) setOffset({ x: drag.current.ox + event.clientX - drag.current.x, y: drag.current.oy + event.clientY - drag.current.y }) }
    const up = () => { drag.current = null }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up)
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up) }
  }, [])
  const highlightedKeys = focus === 'cardiovascular' ? ['heart'] : focus === 'respiratory' ? ['lung_l', 'lung_r'] : []
  const pins = focus === 'cardiovascular' ? [{ key: 'heart', title: 'Cardiovascular system', items: ['Heart', 'Cardiac output model'] }] : focus === 'respiratory' ? [{ key: 'lung_l', title: 'Respiratory system', items: ['Left lung', 'Ventilation model'] }, { key: 'lung_r', title: 'Respiratory system', items: ['Right lung', 'Ventilation model'] }] : []
  return <div className="model-canvas anatomy-stage live-anatomy-stage">
    <div className="anatomy-viewer-wrap"><AnatomyViewer defaultSex="male" highlightedKeys={highlightedKeys} pins={pins} hoverColor="#22d3ee" highlightColor="#22d3ee" showSexToggle={false} showLayerToggles={true} showZoomControls={true} showRotateControl={true} hoverHint="Select anatomical structure" className="oa3d-viewer" style={{ width: '100%', height: '100%' }}/></div>
    <div className={`live-organ-inset ${expanded ? 'expanded' : ''}`} style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}>
      <div className="live-organ-inset-toolbar" onPointerDown={e => { if ((e.target as HTMLElement).closest('button')) return; drag.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y }; e.preventDefault() }}>
        <span><Move size={11}/> LIVE ORGAN RESPONSE</span>
        <button type="button" title={expanded ? 'Restore window' : 'Expand window'} onClick={() => setExpanded(v => !v)}>{expanded ? <Minimize2 size={13}/> : <Maximize2 size={13}/>}</button>
      </div>
      <Canvas camera={{ position: [0, 1.1, 3.7], fov: 43 }} dpr={[1, 1.5]}>
        <ambientLight intensity={1.3}/><directionalLight position={[2, 3, 4]} intensity={2}/><pointLight position={[-2, 1, 2]} intensity={1.2} color="#1aa9c3"/>
        <AnimatedOrgans focus={focus} heartRate={heartRate} respiratoryRate={respiratoryRate} tidalVolume={tidalVolume} strokeVolume={strokeVolume} systolic={systolic} diastolic={diastolic}/>
        <OrbitControls enablePan={false} minDistance={2.5} maxDistance={5} target={[0, 1.05, 0]}/>
      </Canvas>
      <div className="live-organ-values"><span>♥ {heartRate} BPM</span><span>SV {strokeVolume} mL</span><span>SYS {systolic}</span><span>DIA {diastolic}</span><span>◉ {respiratoryRate}/min</span></div>
    </div>
    <div className="model-hint">ROTATE THE ANATOMY MODEL · DRAG THE LIVE WINDOW TO MOVE · EXPAND TO ENLARGE</div>
  </div>
}
