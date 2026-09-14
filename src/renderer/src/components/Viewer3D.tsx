import { Suspense, useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, Grid, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'

const QUALITY_COLORS: Record<number, string> = {
  0: '#9d9d9d',
  1: '#ffffff',
  2: '#1eff00',
  3: '#0070dd',
  4: '#a335ee',
  5: '#ff8000',
  6: '#e6cc80',
  7: '#00ccff'
}

interface Props {
  modelId?: number
  quality1?: number
  quality2?: number
  quality3?: number
  height?: number
}

export function Viewer3D({
  modelId,
  quality1 = 1,
  quality2 = 1,
  quality3 = 1,
  height = 400
}: Props): JSX.Element {
  const bodyColor = modelId ? colorFromId(modelId) : '#7a7a7a'
  return (
    <div
      style={{ height }}
      className="relative overflow-hidden rounded-lg border bg-gradient-to-b from-slate-900 to-slate-800"
    >
      <Canvas camera={{ position: [0, 1.6, 3.5], fov: 45 }} shadows>
        <ambientLight intensity={0.55} />
        <directionalLight position={[4, 6, 4]} intensity={1.1} castShadow />
        <directionalLight position={[-4, 3, -2]} intensity={0.45} />
        <Suspense fallback={null}>
          <Humanoid
            bodyColor={bodyColor}
            weaponR={QUALITY_COLORS[quality1] ?? '#ccc'}
            weaponL={QUALITY_COLORS[quality2] ?? '#ccc'}
            weaponRanged={QUALITY_COLORS[quality3] ?? '#ccc'}
            hasR={quality1 > 0}
            hasL={quality2 > 0}
            hasRanged={quality3 > 0}
          />
          <Grid
            args={[20, 20]}
            cellColor="#2a3441"
            sectionColor="#4a5568"
            infiniteGrid
            fadeDistance={15}
            position={[0, 0, 0]}
          />
          <ContactShadows position={[0, 0, 0]} opacity={0.4} scale={10} blur={2} />
        </Suspense>
        <OrbitControls
          enablePan={false}
          minDistance={1.4}
          maxDistance={8}
          minPolarAngle={0.2}
          maxPolarAngle={Math.PI / 2 + 0.2}
          target={[0, 0.95, 0]}
        />
      </Canvas>
    </div>
  )
}

function colorFromId(id: number): string {
  const hue = (id * 137.508) % 360
  return `hsl(${hue.toFixed(0)}, 35%, 58%)`
}

function Humanoid({
  bodyColor,
  weaponR,
  weaponL,
  weaponRanged,
  hasR,
  hasL,
  hasRanged
}: {
  bodyColor: string
  weaponR: string
  weaponL: string
  weaponRanged: string
  hasR: boolean
  hasL: boolean
  hasRanged: boolean
}): JSX.Element {
  const bodyMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.6, metalness: 0.1 }),
    [bodyColor]
  )
  const wMat = (c: string): THREE.MeshStandardMaterial =>
    new THREE.MeshStandardMaterial({
      color: c,
      emissive: c,
      emissiveIntensity: 0.3,
      metalness: 0.65,
      roughness: 0.3
    })

  return (
    <group>
      <mesh position={[0, 1.78, 0]} castShadow material={bodyMat}>
        <sphereGeometry args={[0.18, 24, 24]} />
      </mesh>
      <mesh position={[0, 1.25, 0]} castShadow material={bodyMat}>
        <capsuleGeometry args={[0.22, 0.62, 8, 16]} />
      </mesh>
      <mesh position={[-0.11, 0.55, 0]} castShadow material={bodyMat}>
        <capsuleGeometry args={[0.09, 0.7, 6, 12]} />
      </mesh>
      <mesh position={[0.11, 0.55, 0]} castShadow material={bodyMat}>
        <capsuleGeometry args={[0.09, 0.7, 6, 12]} />
      </mesh>
      <mesh
        position={[-0.35, 1.25, 0]}
        rotation={[0, 0, 0.15]}
        castShadow
        material={bodyMat}
      >
        <capsuleGeometry args={[0.07, 0.55, 6, 12]} />
      </mesh>
      <mesh
        position={[0.35, 1.25, 0]}
        rotation={[0, 0, -0.15]}
        castShadow
        material={bodyMat}
      >
        <capsuleGeometry args={[0.07, 0.55, 6, 12]} />
      </mesh>
      {hasR && (
        <mesh
          position={[-0.5, 1.0, 0.05]}
          rotation={[0.5, 0, -0.25]}
          castShadow
          material={wMat(weaponR)}
        >
          <boxGeometry args={[0.06, 1.0, 0.06]} />
        </mesh>
      )}
      {hasL && (
        <mesh position={[0.52, 1.15, 0.1]} castShadow material={wMat(weaponL)}>
          <boxGeometry args={[0.36, 0.5, 0.06]} />
        </mesh>
      )}
      {hasRanged && (
        <mesh
          position={[0.22, 1.5, -0.22]}
          rotation={[0, 0, 0.6]}
          castShadow
          material={wMat(weaponRanged)}
        >
          <boxGeometry args={[0.05, 0.72, 0.05]} />
        </mesh>
      )}
    </group>
  )
}