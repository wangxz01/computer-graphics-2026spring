import { ref, shallowRef } from 'vue'
import * as THREE from 'three'

const COLORS = {
  R: 0xb71234,
  L: 0xff5800,
  U: 0xffffff,
  D: 0xffd500,
  F: 0x009b48,
  B: 0x0046ad,
  I: 0x0a0a0a,
}

export function useRubiksCube() {
  const scene = shallowRef(null)
  const camera = shallowRef(null)
  const renderer = shallowRef(null)
  const moveCount = ref(0)
  const isAnimating = ref(false)

  let cubies = []
  let pivot = null
  let cubeOffset = new THREE.Vector3(0, 0, 0)

  // Camera orbit state
  let camTheta = Math.PI * 0.25
  let camPhi = Math.PI * 0.35
  let camDist = 10
  let orbiting = false
  let panning = false
  let prevMX = 0
  let prevMY = 0

  // Face drag state
  let dragging = false
  let hitCubie = null
  let hitNormal = null
  let hitPoint = null
  let dragPlane = null
  let dragDecided = false

  function init(container) {
    const w = container.clientWidth
    const h = container.clientHeight

    scene.value = new THREE.Scene()

    camera.value = new THREE.PerspectiveCamera(40, w / h, 0.1, 100)
    updateCamera()

    renderer.value = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.value.setSize(w, h)
    renderer.value.setPixelRatio(window.devicePixelRatio)
    renderer.value.setClearColor(0x000000, 0)
    container.appendChild(renderer.value.domElement)

    // Lights
    scene.value.add(new THREE.AmbientLight(0xffffff, 0.65))
    const d1 = new THREE.DirectionalLight(0xffffff, 0.75)
    d1.position.set(5, 10, 7)
    scene.value.add(d1)
    const d2 = new THREE.DirectionalLight(0xffffff, 0.3)
    d2.position.set(-5, -3, -5)
    scene.value.add(d2)

    buildCube()
    bindEvents(container)
    renderLoop()
  }

  function dispose(container) {
    unbindEvents(container)
    if (renderer.value) {
      renderer.value.dispose()
      if (renderer.value.domElement.parentNode) {
        renderer.value.domElement.parentNode.removeChild(renderer.value.domElement)
      }
    }
  }

  /* ========== Cube data ========== */

  function buildCube() {
    for (let x = -1; x <= 1; x++)
      for (let y = -1; y <= 1; y++)
        for (let z = -1; z <= 1; z++) {
          const c = makeCubie(x, y, z)
          cubies.push(c)
          scene.value.add(c)
        }
  }

  function makeCubie(x, y, z) {
    const bodySize = 0.92
    const geo = new THREE.BoxGeometry(bodySize, bodySize, bodySize)
    const bottomMat = (y === -1 && x === 0 && z === 0) ? makeTextMat() : makeMat(y === -1 ? COLORS.D : COLORS.I)
    const mats = [
      makeMat(x === 1 ? COLORS.R : COLORS.I),
      makeMat(x === -1 ? COLORS.L : COLORS.I),
      makeMat(y === 1 ? COLORS.U : COLORS.I),
      bottomMat,
      makeMat(z === 1 ? COLORS.F : COLORS.I),
      makeMat(z === -1 ? COLORS.B : COLORS.I),
    ]
    const mesh = new THREE.Mesh(geo, mats)
    mesh.position.set(x, y, z)
    return mesh
  }

  function makeMat(color) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness: color === COLORS.I ? 0.9 : 0.25,
      metalness: color === COLORS.I ? 0.0 : 0.05,
    })
  }

  function makeTextMat() {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 256
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#ffd500'
    ctx.fillRect(0, 0, 256, 256)

    ctx.fillStyle = '#222'
    ctx.font = 'bold 36px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('测试123456', 128, 128)

    const texture = new THREE.CanvasTexture(canvas)
    return new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.25,
      metalness: 0.05,
    })
  }

  /* ========== Camera ========== */

  function updateCamera() {
    if (!camera.value) return
    camera.value.position.set(
      camDist * Math.sin(camPhi) * Math.sin(camTheta),
      camDist * Math.cos(camPhi),
      camDist * Math.sin(camPhi) * Math.cos(camTheta),
    )
    camera.value.lookAt(0, 0, 0)
  }

  /* ========== Events ========== */

  let boundContainer = null
  let _onDown, _onMove, _onUp, _onWheel, _onResize, _onKey

  function bindEvents(container) {
    boundContainer = container
    const cvs = renderer.value.domElement

    _onDown = (e) => onPointerDown(e)
    _onMove = (e) => onPointerMove(e)
    _onUp = () => onPointerUp()
    _onWheel = (e) => onWheel(e)
    _onResize = () => onResize()
    _onKey = (e) => onKeyDown(e)

    cvs.addEventListener('pointerdown', _onDown)
    cvs.addEventListener('pointermove', _onMove)
    cvs.addEventListener('pointerup', _onUp)
    cvs.addEventListener('pointerleave', _onUp)
    cvs.addEventListener('wheel', _onWheel, { passive: false })
    window.addEventListener('resize', _onResize)
    window.addEventListener('keydown', _onKey)
  }

  function unbindEvents(container) {
    if (!renderer.value) return
    const cvs = renderer.value.domElement
    cvs.removeEventListener('pointerdown', _onDown)
    cvs.removeEventListener('pointermove', _onMove)
    cvs.removeEventListener('pointerup', _onUp)
    cvs.removeEventListener('pointerleave', _onUp)
    cvs.removeEventListener('wheel', _onWheel)
    window.removeEventListener('resize', _onResize)
    window.removeEventListener('keydown', _onKey)
  }

  function toNDC(e) {
    return new THREE.Vector2(
      (e.clientX / window.innerWidth) * 2 - 1,
      -(e.clientY / window.innerHeight) * 2 + 1,
    )
  }

  function onPointerDown(e) {
    if (isAnimating.value) return
    prevMX = e.clientX
    prevMY = e.clientY

    const rc = new THREE.Raycaster()
    rc.setFromCamera(toNDC(e), camera.value)
    const hits = rc.intersectObjects(cubies)

    if (hits.length > 0) {
      dragging = true
      hitCubie = hits[0].object
      const n = hits[0].face.normal.clone().transformDirection(hitCubie.matrixWorld)
      hitNormal = snapAxis(n)
      dragPlane = new THREE.Plane().setFromNormalAndCoplanarPoint(hitNormal, hits[0].point)
      hitPoint = hits[0].point.clone()
      dragDecided = false
    } else if (e.shiftKey) {
      panning = true
    } else {
      orbiting = true
    }
  }

  function onPointerMove(e) {
    if (isAnimating.value) return
    const dx = e.clientX - prevMX
    const dy = e.clientY - prevMY

    if (orbiting) {
      camTheta -= dx * 0.01
      camPhi = clamp(camPhi - dy * 0.01, 0.15, Math.PI - 0.15)
      updateCamera()
      prevMX = e.clientX
      prevMY = e.clientY
    }

    if (panning) {
      const panSpeed = 0.01
      cubeOffset.x += dx * panSpeed
      cubeOffset.y -= dy * panSpeed
      cubies.forEach((c) => {
        c.position.x += dx * panSpeed
        c.position.y -= dy * panSpeed
      })
      prevMX = e.clientX
      prevMY = e.clientY
    }

    if (dragging && !dragDecided) {
      const rc = new THREE.Raycaster()
      rc.setFromCamera(toNDC(e), camera.value)
      const pt = new THREE.Vector3()
      if (rc.ray.intersectPlane(dragPlane, pt)) {
        const dir = pt.clone().sub(hitPoint)
        if (dir.length() > 0.3) {
          dir.normalize()
          const axis = snapAxis(new THREE.Vector3().crossVectors(hitNormal, dir))
          const pos = new THREE.Vector3()
          hitCubie.getWorldPosition(pos)

          let layer, axName
          if (Math.abs(axis.x) > 0.5) { layer = Math.round(pos.x - cubeOffset.x); axName = 'x' }
          else if (Math.abs(axis.y) > 0.5) { layer = Math.round(pos.y - cubeOffset.y); axName = 'y' }
          else { layer = Math.round(pos.z - cubeOffset.z); axName = 'z' }

          const d = (axis.x + axis.y + axis.z) > 0 ? 1 : -1
          dragDecided = true
          dragging = false
          doRotation(axName, layer, d)
        }
      }
    }
  }

  function onPointerUp() {
    orbiting = false
    panning = false
    dragging = false
  }

  function onWheel(e) {
    e.preventDefault()
    camDist = clamp(camDist + e.deltaY * 0.01, 4, 15)
    updateCamera()
  }

  function onResize() {
    if (!camera.value || !renderer.value) return
    camera.value.aspect = window.innerWidth / window.innerHeight
    camera.value.updateProjectionMatrix()
    renderer.value.setSize(window.innerWidth, window.innerHeight)
  }

  function onKeyDown(e) {
    if (isAnimating.value) return
    const s = e.shiftKey ? -1 : 1
    switch (e.key.toLowerCase()) {
      // Q W E — 横向（Y 轴）：上层、中层、下层
      case 'q': doRotation('y', 1, s); break
      case 'w': doRotation('y', 0, s); break
      case 'e': doRotation('y', -1, s); break
      // A S D — 纵向（X 轴）：右层、中层、左层
      case 'a': doRotation('x', 1, -s); break
      case 's': doRotation('x', 0, -s); break
      case 'd': doRotation('x', -1, -s); break
      // R — 整体绕 Y 轴旋转，F — 整体绕 X 轴旋转
      case 'r': rotateWhole('y', s); break
      case 'f': rotateWhole('x', -s); break
    }
  }

  function rotateWhole(axName, dir) {
    if (isAnimating.value) return
    isAnimating.value = true

    const wholePivot = new THREE.Object3D()
    wholePivot.position.copy(cubeOffset)
    scene.value.add(wholePivot)
    cubies.forEach((c) => wholePivot.attach(c))

    const target = dir * (Math.PI / 2)
    const dur = 300
    const t0 = performance.now()

    function step() {
      const t = clamp((performance.now() - t0) / dur, 0, 1)
      const ease = 1 - Math.pow(1 - t, 3)
      wholePivot.rotation.set(0, 0, 0)
      if (axName === 'x') wholePivot.rotation.x = target * ease
      else if (axName === 'y') wholePivot.rotation.y = target * ease
      else wholePivot.rotation.z = target * ease

      if (t < 1) {
        requestAnimationFrame(step)
      } else {
        wholePivot.rotation.set(0, 0, 0)
        if (axName === 'x') wholePivot.rotation.x = target
        else if (axName === 'y') wholePivot.rotation.y = target
        else wholePivot.rotation.z = target
        wholePivot.updateMatrixWorld()

        cubies.forEach((c) => {
          scene.value.attach(c)
          c.position.x = Math.round(c.position.x - cubeOffset.x) + cubeOffset.x
          c.position.y = Math.round(c.position.y - cubeOffset.y) + cubeOffset.y
          c.position.z = Math.round(c.position.z - cubeOffset.z) + cubeOffset.z
        })
        scene.value.remove(wholePivot)
        isAnimating.value = false
      }
    }

    requestAnimationFrame(step)
  }

  /* ========== Core rotation ========== */

  function doRotation(axName, layer, dir, fast = false) {
    if (isAnimating.value) return
    isAnimating.value = true

    const layerCubies = cubies.filter((c) => {
      const p = new THREE.Vector3()
      c.getWorldPosition(p)
      const v = axName === 'x' ? p.x : axName === 'y' ? p.y : p.z
      const offset = axName === 'x' ? cubeOffset.x : axName === 'y' ? cubeOffset.y : cubeOffset.z
      return Math.round(v - offset) === layer
    })

    pivot = new THREE.Object3D()
    pivot.position.copy(cubeOffset)
    scene.value.add(pivot)
    layerCubies.forEach((c) => pivot.attach(c))

    const target = dir * (Math.PI / 2)
    const dur = fast ? 80 : 220
    const t0 = performance.now()

    function step() {
      const t = clamp((performance.now() - t0) / dur, 0, 1)
      const ease = 1 - Math.pow(1 - t, 3)
      setPivotRotation(axName, target * ease)

      if (t < 1) {
        requestAnimationFrame(step)
      } else {
        setPivotRotation(axName, target)
        pivot.updateMatrixWorld()

        layerCubies.forEach((c) => {
          scene.value.attach(c)
          c.position.x = Math.round(c.position.x - cubeOffset.x) + cubeOffset.x
          c.position.y = Math.round(c.position.y - cubeOffset.y) + cubeOffset.y
          c.position.z = Math.round(c.position.z - cubeOffset.z) + cubeOffset.z
        })
        scene.value.remove(pivot)
        pivot = null
        isAnimating.value = false

        if (!fast) {
          moveCount.value++
        }
      }
    }

    requestAnimationFrame(step)
  }

  function setPivotRotation(ax, a) {
    pivot.rotation.set(0, 0, 0)
    if (ax === 'x') pivot.rotation.x = a
    else if (ax === 'y') pivot.rotation.y = a
    else pivot.rotation.z = a
  }

  /* ========== Scramble & Reset ========== */

  function scramble() {
    if (isAnimating.value) return
    const axes = ['x', 'y', 'z']
    const layers = [-1, 0, 1]
    const dirs = [-1, 1]
    const moves = Array.from({ length: 25 }, () => ({
      ax: axes[(Math.random() * 3) | 0],
      ly: layers[(Math.random() * 3) | 0],
      dr: dirs[(Math.random() * 2) | 0],
    }))
    moveCount.value = 0
    let i = 0
    function next() {
      if (i >= moves.length) return
      const m = moves[i++]
      doRotation(m.ax, m.ly, m.dr, true)
      const id = setInterval(() => {
        if (!isAnimating.value) {
          clearInterval(id)
          next()
        }
      }, 20)
    }
    next()
  }

  function resetCube() {
    if (isAnimating.value) return
    cubies.forEach((c) => scene.value.remove(c))
    cubies.length = 0
    cubeOffset.set(0, 0, 0)
    buildCube()
    moveCount.value = 0
  }

  /* ========== Helpers ========== */

  function snapAxis(v) {
    const ax = Math.abs(v.x), ay = Math.abs(v.y), az = Math.abs(v.z)
    if (ax >= ay && ax >= az) return new THREE.Vector3(Math.sign(v.x), 0, 0)
    if (ay >= ax && ay >= az) return new THREE.Vector3(0, Math.sign(v.y), 0)
    return new THREE.Vector3(0, 0, Math.sign(v.z))
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v))
  }

  /* ========== Render loop ========== */

  function renderLoop() {
    requestAnimationFrame(renderLoop)
    if (renderer.value && scene.value && camera.value) {
      renderer.value.render(scene.value, camera.value)
    }
  }

  return {
    moveCount,
    isAnimating,
    init,
    dispose,
    scramble,
    resetCube,
  }
}
