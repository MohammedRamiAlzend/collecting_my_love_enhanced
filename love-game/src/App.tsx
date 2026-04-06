import { useState, useEffect, useCallback, useRef } from 'react'
import './App.css'
import { 
  TOTAL_HEARTS_TO_WIN, 
  SPAWN_RATE_MS, 
  SPECIAL_HEART_CHANCE,
  MESSAGES,
  LOVE_NOTES,
  type GameState,
  type Heart,
  type Particle,
  type Star
} from './types'
import { 
  playTwinkle, 
  createStar as createStarEntity, 
  createHeart as createHeartEntity,
  createParticle as createParticleEntity 
} from './hooks/useGame'

// Initialize stars based on screen width
const initStars = (width: number, height: number): Star[] => {
  const count = Math.max(80, Math.floor(width / 8))
  return Array.from({ length: count }, () => createStarEntity(width, height))
}

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animationFrameRef = useRef<number | undefined>(undefined)
  const lastTimeRef = useRef<number>(0)
  const spawnTimerRef = useRef<number>(0)

  const [gameState, setGameState] = useState<GameState>({
    score: 0,
    totalPoints: 0,
    combo: 0,
    maxCombo: 0,
    comboTimer: 0,
    isPlaying: false,
    hearts: [],
    particles: [],
    stars: [],
    showNote: false,
    currentNote: '',
    showEndScreen: false,
    milestoneMessage: '',
    showMilestone: false,
    showCombo: false
  })

  const [canvasSize, setCanvasSize] = useState({ width: window.innerWidth, height: window.innerHeight })

  // Handle resize
  useEffect(() => {
    const handleResize = () => {
      setCanvasSize({ width: window.innerWidth, height: window.innerHeight })
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth
        canvasRef.current.height = window.innerHeight
      }
    }

    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Initialize stars when canvas size changes
  useEffect(() => {
    setGameState(prev => ({
      ...prev,
      stars: initStars(canvasSize.width, canvasSize.height)
    }))
  }, [canvasSize])

  // Update star entity
  const updateStar = useCallback((star: Star): Star => {
    star.alpha += star.blinkSpeed * star.direction
    if (star.alpha >= 1 || star.alpha <= 0.15) {
      star.direction *= -1
    }
    return star
  }, [])

  // Update heart entity
  const updateHeart = useCallback((heart: Heart, isPlaying: boolean): Heart => {
    if (isPlaying) {
      heart.y -= heart.speed
      heart.wobble += heart.wobbleSpeed
      heart.x += Math.sin(heart.wobble) * 1.5
    }
    if (heart.y < -60) {
      ;(heart as any).remove = true
    }
    return heart
  }, [])

  // Update particle entity
  const updateParticle = useCallback((particle: Particle): Particle => {
    particle.x += particle.vx
    particle.y += particle.vy
    particle.life -= 0.03
    return particle
  }, [])

  // Draw functions
  const drawStar = useCallback((ctx: CanvasRenderingContext2D, star: Star) => {
    ctx.fillStyle = `rgba(255,255,255,${star.alpha})`
    ctx.beginPath()
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2)
    ctx.fill()
  }, [])

  const drawHeart = useCallback((ctx: CanvasRenderingContext2D, heart: Heart) => {
    ctx.save()
    ctx.translate(heart.x, heart.y)
    ctx.shadowBlur = 14
    ctx.shadowColor = heart.color
    ctx.fillStyle = heart.color
    ctx.beginPath()
    const s = heart.radius / 20
    ctx.scale(s, s)
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(-10, -10, -20, 5, 0, 25)
    ctx.bezierCurveTo(20, 5, 10, -10, 0, 0)
    ctx.fill()
    ctx.restore()
  }, [])

  const drawParticle = useCallback((ctx: CanvasRenderingContext2D, particle: Particle) => {
    ctx.globalAlpha = particle.life
    ctx.fillStyle = particle.color
    ctx.beginPath()
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
  }, [])

  // Check click/touch on hearts
  const checkClick = useCallback((clientX: number, clientY: number) => {
    if (!canvasRef.current || !gameState.isPlaying) return

    const rect = canvasRef.current.getBoundingClientRect()
    const clickX = clientX - rect.left
    const clickY = clientY - rect.top

    setGameState(prev => {
      for (let i = prev.hearts.length - 1; i >= 0; i--) {
        const heart = prev.hearts[i]
        const dx = clickX - heart.x
        const dy = clickY - heart.y
        
        if (Math.sqrt(dx * dx + dy * dy) < heart.radius + 10) {
          // Collect heart
          const newHearts = [...prev.hearts]
          newHearts.splice(i, 1)
          
          // Update combo
          const newCombo = Math.min(prev.combo + 1, 10)
          const comboMultiplier = 1 + (newCombo - 1) * 0.2
          
          // Create explosion particles
          const newParticles = [
            ...prev.particles,
            ...Array.from({ length: 12 + newCombo * 2 }, () => 
              createParticleEntity(heart.x, heart.y, heart.color, heart.heartType !== 'normal')
            )
          ]
          
          // Play sound with combo info
          playTwinkle(heart.heartType, newCombo)
          
          // Update score with combo multiplier
          const pointsEarned = Math.floor(heart.points * comboMultiplier)
          const newScore = prev.score + 1
          const newTotalPoints = prev.totalPoints + pointsEarned
          
          let newState: GameState = {
            ...prev,
            hearts: newHearts,
            particles: newParticles,
            score: newScore,
            totalPoints: newTotalPoints,
            combo: newCombo,
            comboTimer: Date.now(),
            maxCombo: Math.max(prev.maxCombo, newCombo),
            showCombo: newCombo > 1
          }

          // Check for milestone
          if (MESSAGES[newScore]) {
            newState = { 
              ...newState, 
              milestoneMessage: MESSAGES[newScore],
              showMilestone: true 
            }
            setTimeout(() => {
              setGameState(p => ({ ...p, showMilestone: false }))
            }, 3200)
          }

          // Check for special heart note
          if (heart.heartType === 'special' || heart.heartType === 'golden') {
            const note = LOVE_NOTES[Math.floor(Math.random() * LOVE_NOTES.length)]
            newState = { ...newState, isPlaying: false, showNote: true, currentNote: note }
          }

          // Check win condition
          if (newScore >= TOTAL_HEARTS_TO_WIN) {
            setTimeout(() => {
              setGameState(p => ({ ...p, showEndScreen: true }))
            }, 800)
          }

          return newState
        }
      }
      
      return prev
    })
  }, [gameState.isPlaying])

  // Game loop
  const gameLoop = useCallback((timestamp: number) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    if (!lastTimeRef.current) {
      lastTimeRef.current = timestamp
    }
    
    const delta = timestamp - lastTimeRef.current
    lastTimeRef.current = timestamp

    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // Update and draw stars
    setGameState(prev => {
      const updatedStars = prev.stars.map(updateStar)
      
      updatedStars.forEach(star => drawStar(ctx, star))
      
      return { ...prev, stars: updatedStars }
    })

    // Spawn hearts
    if (gameState.isPlaying) {
      spawnTimerRef.current += delta
      if (spawnTimerRef.current > SPAWN_RATE_MS) {
        setGameState(prev => ({
          ...prev,
          hearts: [...prev.hearts, createHeartEntity(canvas.width, canvas.height, SPECIAL_HEART_CHANCE)]
        }))
        spawnTimerRef.current = 0
      }
    }

    // Update and draw hearts
    setGameState(prev => {
      const updatedHearts = prev.hearts
        .map(heart => updateHeart(heart, prev.isPlaying))
        .filter(heart => !(heart as any).remove)
      
      updatedHearts.forEach(heart => drawHeart(ctx, heart))
      
      return { ...prev, hearts: updatedHearts }
    })

    // Update and draw particles
    setGameState(prev => {
      const updatedParticles = prev.particles
        .map(updateParticle)
        .filter(particle => particle.life > 0)
      
      updatedParticles.forEach(particle => drawParticle(ctx, particle))
      
      return { ...prev, particles: updatedParticles }
    })

    animationFrameRef.current = requestAnimationFrame(gameLoop)
  }, [gameState.isPlaying, updateStar, drawStar, updateHeart, drawHeart, updateParticle, drawParticle])

  // Start game loop
  useEffect(() => {
    animationFrameRef.current = requestAnimationFrame(gameLoop)
    
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [gameLoop])

  // Start game handler
  const startGame = useCallback(() => {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)()
    if (audioCtx.state === 'suspended') {
      audioCtx.resume()
    }

    setGameState({
      score: 0,
      totalPoints: 0,
      combo: 0,
      maxCombo: 0,
      comboTimer: 0,
      isPlaying: true,
      hearts: [],
      particles: [],
      stars: gameState.stars,
      showNote: false,
      currentNote: '',
      showEndScreen: false,
      milestoneMessage: '',
      showMilestone: false,
      showCombo: false
    })
    spawnTimerRef.current = 0
  }, [gameState.stars])

  // Close note handler
  const closeNote = useCallback(() => {
    setGameState(prev => ({ ...prev, showNote: false, isPlaying: true }))
  }, [])

  // Handle canvas click
  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    checkClick(e.clientX, e.clientY)
  }, [checkClick])

  // Handle canvas touch
  const handleCanvasTouch = useCallback((e: React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    if (e.touches.length > 0) {
      checkClick(e.touches[0].clientX, e.touches[0].clientY)
    }
  }, [checkClick])

  const progress = Math.min(100, Math.round((gameState.score / TOTAL_HEARTS_TO_WIN) * 100))

  return (
    <>
      <canvas
        ref={canvasRef}
        width={canvasSize.width}
        height={canvasSize.height}
        onClick={handleCanvasClick}
        onTouchStart={handleCanvasTouch}
      />

      {/* UI Layer */}
      <div id="ui-layer">
        <div id="score-board">
          <svg className="heart-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
            <path d="M12 20s-7-4.35-9.17-6.14C-0.12 10.02 4.2 4.5 9.5 7.03 12 8.4 12 12 12 12s0-3.6 2.5-4.97C19.8 4.5 24.12 10.02 21.17 13.86 19 15.65 12 20 12 20z" fill="url(#g)" opacity="0.95"></path>
            <defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stopColor="#ff6fa3"/><stop offset="1" stopColor="#ffd166"/></linearGradient></defs>
          </svg>
          <div id="score-text">Hearts: <strong id="score-val">{gameState.score}</strong> / <span id="total-val">{TOTAL_HEARTS_TO_WIN}</span></div>
          <div id="progress-bar" aria-hidden><div id="progress-fill" style={{ width: `${progress}%` }}></div></div>
        </div>
        
        {/* Combo Display */}
        {gameState.showCombo && (
          <div 
            id="combo-display"
            style={{
              opacity: gameState.showCombo ? 1 : 0,
              transform: gameState.showCombo ? 'scale(1)' : 'scale(0.8)'
            }}
          >
            <span id="combo-count">{gameState.combo}x</span>
            <span id="combo-label">COMBO!</span>
          </div>
        )}
        
        <div 
          id="milestone-text" 
          aria-live="polite"
          style={{ 
            opacity: gameState.showMilestone ? 1 : 0,
            transform: gameState.showMilestone ? 'translateY(0)' : 'translateY(-6px)'
          }}
        >
          {gameState.milestoneMessage}
        </div>
      </div>

      {/* Start Screen */}
      {!gameState.isPlaying && !gameState.showEndScreen && !gameState.showNote && gameState.score === 0 && (
        <div id="start-screen" className="overlay">
          <div className="card">
            <h1>Begin the Journey</h1>
            <p>Stars whisper secrets each time a heart drifts by. Catch them to gather all the pieces of my affection.</p>
            <p style={{ fontSize: '0.9rem', opacity: 0.85, marginTop: '8px' }}>(Tap or click to interact — sound is generated procedurally)</p>
            <button id="start-btn" onClick={startGame}>Start Journey</button>
          </div>
        </div>
      )}

      {/* Note Modal */}
      {gameState.showNote && (
        <div id="note-modal" className="overlay">
          <div className="card">
            <h1 style={{ color: 'var(--accent-2)' }}>A Little Note</h1>
            <p id="note-text">{gameState.currentNote}</p>
            <button id="close-note-btn" onClick={closeNote}>Close & Continue</button>
          </div>
        </div>
      )}

      {/* End Screen */}
      {gameState.showEndScreen && (
        <div id="end-screen" className="overlay">
          <div className="card">
            <h1>My Heart is Yours</h1>
            <p>You've gathered every glowing fragment. Thank you for walking this little constellation with me.</p>
            <p id="final-message">I will always carry you close.</p>
            <button id="restart-btn" onClick={startGame}>Play Again</button>
          </div>
        </div>
      )}
    </>
  )
}

export default App
