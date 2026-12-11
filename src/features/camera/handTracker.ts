import type { HandLandmarker } from '@mediapipe/tasks-vision'

const WASM_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm'
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'

/** Índice de la yema en los 21 puntos de MediaPipe → dedo de la mano que pisa. */
export const FINGERTIPS = [
  [8, 1],
  [12, 2],
  [16, 3],
  [20, 4],
] as const

let loading: Promise<HandLandmarker> | null = null

/** Carga el detector de manos una sola vez. Corre en el navegador: la imagen no sale del dispositivo. */
export function loadHandLandmarker(): Promise<HandLandmarker> {
  loading ??= (async () => {
    const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision')
    const files = await FilesetResolver.forVisionTasks(WASM_BASE)
    const create = (delegate: 'GPU' | 'CPU') =>
      HandLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: MODEL_URL, delegate },
        runningMode: 'VIDEO',
        numHands: 2,
      })
    try {
      return await create('GPU')
    } catch {
      return await create('CPU')
    }
  })().catch((error: unknown) => {
    loading = null
    throw error
  })
  return loading
}
