import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { translations } from '../i18n/translations'
import type { Language } from '../types'

interface DocumentPictureInPictureApi {
  requestWindow(options?: { width?: number; height?: number }): Promise<Window>
}

interface FloatingTimerProps {
  lang?: Language
  time: string
  activeTask: string
  isActive: boolean
  disabled?: boolean
  onToggle: () => void
}

function copyDocumentStyles(targetDocument: Document) {
  const styleNodes = document.querySelectorAll<HTMLStyleElement | HTMLLinkElement>(
    'style, link[rel="stylesheet"]'
  )

  styleNodes.forEach((node) => {
    targetDocument.head.appendChild(node.cloneNode(true))
  })
}

function fitCanvasText(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (context.measureText(text).width <= maxWidth) return text

  let fitted = text
  while (fitted.length > 0 && context.measureText(`${fitted}…`).width > maxWidth) {
    fitted = fitted.slice(0, -1)
  }
  return `${fitted}…`
}

function getCanvasTaskLines(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let currentLine = ''

  words.forEach((word) => {
    const candidate = currentLine ? `${currentLine} ${word}` : word
    if (currentLine && context.measureText(candidate).width > maxWidth) {
      lines.push(currentLine)
      currentLine = word
    } else {
      currentLine = candidate
    }
  })

  if (currentLine) lines.push(currentLine)
  if (lines.length === 0) return ['']

  const visibleLines = lines.slice(0, 2).map((line) => fitCanvasText(context, line, maxWidth))
  if (lines.length > 2) {
    visibleLines[1] = fitCanvasText(context, `${visibleLines[1]}…`, maxWidth)
  }
  return visibleLines
}

export function FloatingTimer({
  lang = 'ka',
  time,
  activeTask,
  isActive,
  disabled = false,
  onToggle,
}: FloatingTimerProps) {
  const t = translations[lang]?.timer || translations.ka.timer
  const [pipWindow, setPipWindow] = useState<Window | null>(null)
  const [videoPipActive, setVideoPipActive] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pipWindowRef = useRef<Window | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const videoPipActiveRef = useRef(false)
  const isFloating = Boolean(pipWindow) || videoPipActive
  const taskText = activeTask || t.noActiveTask

  const stopVideoStream = useCallback(() => {
    videoPipActiveRef.current = false
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
  }, [])

  const drawVideoFrame = useCallback(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    const gradient = context.createLinearGradient(0, 0, canvas.width, canvas.height)
    gradient.addColorStop(0, '#111a31')
    gradient.addColorStop(1, '#1e293b')
    context.fillStyle = gradient
    context.fillRect(0, 0, canvas.width, canvas.height)

    context.textAlign = 'center'
    context.fillStyle = '#a5b4fc'
    context.font = '600 23px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    context.fillText(`⏱ NeuroFlow · ${t.title}`, canvas.width / 2, 44)

    context.fillStyle = '#f8fafc'
    context.font = '800 94px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
    context.fillText(time, canvas.width / 2, 153)

    context.fillStyle = '#cbd5e1'
    context.font = '400 25px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    const taskLines = getCanvasTaskLines(context, taskText, 550)
    taskLines.forEach((line, index) => {
      context.fillText(line, canvas.width / 2, 199 + index * 31)
    })

    const buttonX = 155
    const buttonY = 263
    const buttonWidth = 330
    const buttonHeight = 60
    context.beginPath()
    context.roundRect(buttonX, buttonY, buttonWidth, buttonHeight, 15)
    context.fillStyle = disabled ? '#475569' : isActive ? '#eab308' : '#6366f1'
    context.fill()

    context.fillStyle = isActive && !disabled ? '#1e1e1e' : '#ffffff'
    context.font = '600 27px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    const buttonText = `${isActive ? '⏸' : '▶'} ${isActive ? t.pause : t.start}`
    context.fillText(buttonText, canvas.width / 2, buttonY + 40)
  }, [disabled, isActive, t, taskText, time])

  useEffect(() => {
    if (videoPipActive) drawVideoFrame()
  }, [drawVideoFrame, videoPipActive])

  useEffect(() => {
    if (!pipWindow) return

    const handlePageHide = () => {
      pipWindowRef.current = null
      setPipWindow(null)
    }

    pipWindow.addEventListener('pagehide', handlePageHide)
    return () => pipWindow.removeEventListener('pagehide', handlePageHide)
  }, [pipWindow])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const handleLeavePictureInPicture = () => {
      setVideoPipActive(false)
      stopVideoStream()
    }

    video.addEventListener('leavepictureinpicture', handleLeavePictureInPicture)
    return () => {
      video.removeEventListener('leavepictureinpicture', handleLeavePictureInPicture)
    }
  }, [stopVideoStream])

  useEffect(() => {
    return () => {
      pipWindowRef.current?.close()
      if (document.pictureInPictureElement) {
        void document.exitPictureInPicture()
      }
      stopVideoStream()
    }
  }, [stopVideoStream])

  const closeFloatingTimer = useCallback(async () => {
    const currentPipWindow = pipWindowRef.current
    pipWindowRef.current = null
    videoPipActiveRef.current = false
    setPipWindow(null)
    setVideoPipActive(false)

    if (currentPipWindow && !currentPipWindow.closed) {
      currentPipWindow.close()
    }

    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture()
      }
    } catch (pipError) {
      console.warn('Unable to exit video Picture-in-Picture cleanly:', pipError)
    } finally {
      stopVideoStream()
    }
  }, [stopVideoStream])

  const openVideoPictureInPicture = async () => {
    const canvas = canvasRef.current
    const video = videoRef.current

    if (
      !canvas ||
      !video ||
      !document.pictureInPictureEnabled ||
      typeof video.requestPictureInPicture !== 'function' ||
      typeof canvas.captureStream !== 'function'
    ) {
      setError(t.floatUnsupported)
      return
    }

    try {
      drawVideoFrame()
      const stream = canvas.captureStream(30)
      streamRef.current = stream
      video.srcObject = stream
      await video.play()
      await video.requestPictureInPicture()
      videoPipActiveRef.current = true
      setVideoPipActive(true)
    } catch (pipError) {
      console.warn('Unable to open video Picture-in-Picture timer:', pipError)
      stopVideoStream()
      setError(t.floatError)
    }
  }

  const openFloatingTimer = async () => {
    setError(null)
    const documentPictureInPicture = (
      window as Window & { documentPictureInPicture?: DocumentPictureInPictureApi }
    ).documentPictureInPicture

    if (documentPictureInPicture) {
      try {
        const nextPipWindow = await documentPictureInPicture.requestWindow({
          width: 380,
          height: 310,
        })
        copyDocumentStyles(nextPipWindow.document)
        nextPipWindow.document.title = `NeuroFlow · ${t.title}`
        nextPipWindow.document.body.className = 'floating-timer-document'
        pipWindowRef.current = nextPipWindow
        setPipWindow(nextPipWindow)
        return
      } catch (pipError) {
        console.warn('Document Picture-in-Picture unavailable, trying video fallback:', pipError)
      }
    }

    await openVideoPictureInPicture()
  }

  const handleFloatingButtonClick = () => {
    if (isFloating) {
      void closeFloatingTimer()
    } else {
      void openFloatingTimer()
    }
  }

  const handleVideoPlay = () => {
    if (videoPipActiveRef.current && !isActive && !disabled) onToggle()
  }

  const handleVideoPause = () => {
    if (videoPipActiveRef.current && isActive) onToggle()
  }

  return (
    <>
      <button
        type="button"
        className={`floating-launch-btn ${isFloating ? 'active' : ''}`}
        onClick={handleFloatingButtonClick}
        aria-pressed={isFloating}
      >
        🪟 {isFloating ? t.floatClose : t.float}
      </button>
      {error && <p className="floating-timer-error" role="alert">{error}</p>}

      <canvas
        ref={canvasRef}
        className="pip-media-source"
        width={640}
        height={360}
        aria-hidden="true"
      />
      <video
        ref={videoRef}
        className="pip-media-source"
        muted
        playsInline
        controls
        aria-hidden="true"
        onPlay={handleVideoPlay}
        onPause={handleVideoPause}
      />

      {pipWindow && createPortal(
        <main className={`floating-timer ${isActive ? 'is-running' : ''}`}>
          <div className="floating-timer-brand">⏱ NeuroFlow</div>
          <div className="floating-timer-time" aria-live="off">{time}</div>
          <p className="floating-timer-task" title={taskText}>{taskText}</p>
          <button
            type="button"
            className={`floating-timer-toggle ${isActive ? 'pause' : 'play'}`}
            onClick={onToggle}
            disabled={disabled}
          >
            {isActive ? `⏸ ${t.pause}` : `▶ ${t.start}`}
          </button>
        </main>,
        pipWindow.document.body
      )}
    </>
  )
}
