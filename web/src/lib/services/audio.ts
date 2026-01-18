// Audio playback service using Web Audio API

type AudioState = {
  audioElement: HTMLAudioElement | null
  isPlaying: boolean
  isLoading: boolean
  error: string | null
}

let state: AudioState = {
  audioElement: null,
  isPlaying: false,
  isLoading: false,
  error: null,
}

// Event callbacks
type AudioEventCallback = () => void
type AudioErrorCallback = (error: string) => void

let onPlayCallback: AudioEventCallback | null = null
let onPauseCallback: AudioEventCallback | null = null
let onEndCallback: AudioEventCallback | null = null
let onErrorCallback: AudioErrorCallback | null = null
let onLoadingCallback: ((loading: boolean) => void) | null = null

/**
 * Play audio from a URL (supports both blob URLs and remote URLs)
 * @param url - The URL of the audio file to play
 * @returns Promise that resolves when playback starts, rejects on error
 */
export async function playAudio(url: string): Promise<void> {
  // Stop any currently playing audio first
  stopAudio()

  state.isLoading = true
  state.error = null
  onLoadingCallback?.(true)

  try {
    const audio = new Audio()
    state.audioElement = audio

    // Set up event listeners
    audio.addEventListener('play', () => {
      state.isPlaying = true
      onPlayCallback?.()
    })

    audio.addEventListener('pause', () => {
      state.isPlaying = false
      onPauseCallback?.()
    })

    audio.addEventListener('ended', () => {
      state.isPlaying = false
      onEndCallback?.()
    })

    audio.addEventListener('error', () => {
      const errorMessage = getAudioErrorMessage(audio.error)
      state.error = errorMessage
      state.isLoading = false
      state.isPlaying = false
      onLoadingCallback?.(false)
      onErrorCallback?.(errorMessage)
    })

    // Wait for audio to be loaded enough to play
    await new Promise<void>((resolve, reject) => {
      const handleCanPlay = () => {
        audio.removeEventListener('canplay', handleCanPlay)
        audio.removeEventListener('error', handleError)
        state.isLoading = false
        onLoadingCallback?.(false)
        resolve()
      }

      const handleError = () => {
        audio.removeEventListener('canplay', handleCanPlay)
        audio.removeEventListener('error', handleError)
        const errorMessage = getAudioErrorMessage(audio.error)
        reject(new Error(errorMessage))
      }

      audio.addEventListener('canplay', handleCanPlay)
      audio.addEventListener('error', handleError)

      // Set the source and start loading
      audio.src = url
      audio.load()
    })

    // Start playback
    await audio.play()
  } catch (error) {
    state.isLoading = false
    state.isPlaying = false
    onLoadingCallback?.(false)

    const errorMessage = error instanceof Error ? error.message : 'Failed to play audio'
    state.error = errorMessage
    onErrorCallback?.(errorMessage)
    throw error
  }
}

/**
 * Stop currently playing audio
 */
export function stopAudio(): void {
  if (state.audioElement) {
    state.audioElement.pause()
    state.audioElement.currentTime = 0
    state.audioElement.src = ''
    state.audioElement = null
  }
  state.isPlaying = false
  state.isLoading = false
}

/**
 * Pause currently playing audio
 */
export function pauseAudio(): void {
  if (state.audioElement && state.isPlaying) {
    state.audioElement.pause()
  }
}

/**
 * Resume paused audio
 */
export async function resumeAudio(): Promise<void> {
  if (state.audioElement && !state.isPlaying) {
    await state.audioElement.play()
  }
}

/**
 * Get current playback state
 */
export function getAudioState(): Readonly<AudioState> {
  return { ...state }
}

/**
 * Check if audio is currently playing
 */
export function isPlaying(): boolean {
  return state.isPlaying
}

/**
 * Check if audio is currently loading
 */
export function isLoading(): boolean {
  return state.isLoading
}

/**
 * Get current playback position in seconds
 */
export function getCurrentTime(): number {
  return state.audioElement?.currentTime ?? 0
}

/**
 * Get total duration in seconds
 */
export function getDuration(): number {
  return state.audioElement?.duration ?? 0
}

/**
 * Seek to a specific position in seconds
 */
export function seekTo(time: number): void {
  if (state.audioElement) {
    state.audioElement.currentTime = Math.max(0, Math.min(time, getDuration()))
  }
}

/**
 * Set playback volume (0-1)
 */
export function setVolume(volume: number): void {
  if (state.audioElement) {
    state.audioElement.volume = Math.max(0, Math.min(1, volume))
  }
}

/**
 * Set event callbacks for audio state changes
 */
export function setAudioCallbacks(callbacks: {
  onPlay?: AudioEventCallback
  onPause?: AudioEventCallback
  onEnd?: AudioEventCallback
  onError?: AudioErrorCallback
  onLoading?: (loading: boolean) => void
}): void {
  onPlayCallback = callbacks.onPlay ?? null
  onPauseCallback = callbacks.onPause ?? null
  onEndCallback = callbacks.onEnd ?? null
  onErrorCallback = callbacks.onError ?? null
  onLoadingCallback = callbacks.onLoading ?? null
}

/**
 * Clear all event callbacks
 */
export function clearAudioCallbacks(): void {
  onPlayCallback = null
  onPauseCallback = null
  onEndCallback = null
  onErrorCallback = null
  onLoadingCallback = null
}

/**
 * Get human-readable error message from MediaError
 */
function getAudioErrorMessage(error: MediaError | null): string {
  if (!error) {
    return 'Unknown audio error'
  }

  switch (error.code) {
    case MediaError.MEDIA_ERR_ABORTED:
      return 'Audio playback was aborted'
    case MediaError.MEDIA_ERR_NETWORK:
      return 'Network error while loading audio'
    case MediaError.MEDIA_ERR_DECODE:
      return 'Audio file could not be decoded'
    case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
      return 'Audio format not supported'
    default:
      return 'Unknown audio error'
  }
}
