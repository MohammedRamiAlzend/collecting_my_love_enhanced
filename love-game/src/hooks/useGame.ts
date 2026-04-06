import { useCallback, useEffect, useRef } from 'react';
import { HEART_TYPES, type HeartType } from './useGame.types';

// Procedural audio setup
const createAudioContext = (): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    return new (window.AudioContext || (window as any).webkitAudioContext)();
};

let audioCtx: AudioContext | null = null;

export const getAudioContext = (): AudioContext | null => {
    if (!audioCtx) {
        audioCtx = createAudioContext();
    }
    return audioCtx;
};

export const playTwinkle = (heartType: HeartType = 'normal', combo: number = 1): void => {
    const ctx = getAudioContext();
    if (!ctx) return;
    
    if (ctx.state === 'suspended') {
        ctx.resume();
    }
    
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    // Different sounds for different heart types
    const baseFreq = {
        normal: 760,
        special: 880,
        golden: 1046,
        swift: 988,
        pulsing: 698
    }[heartType] || 760;
    
    // Higher combo = higher pitch variation
    const freqVariation = Math.random() * 100 * Math.min(combo, 5);
    const freq = baseFreq + freqVariation;
    
    oscillator.type = heartType === 'golden' ? 'square' : heartType === 'special' ? 'triangle' : 'sine';
    
    oscillator.frequency.setValueAtTime(freq, ctx.currentTime);
    gainNode.gain.setValueAtTime(0.01, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.28 * (1 + Math.min(combo, 5) * 0.1), ctx.currentTime + 0.04);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.75);
    
    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.75);
};

// Entity creation functions
export const createStar = (width: number, height: number) => ({
    id: Math.random(),
    x: Math.random() * width,
    y: Math.random() * height,
    size: Math.random() * 2,
    blinkSpeed: 0.01 + Math.random() * 0.04,
    alpha: Math.random(),
    direction: Math.random() > 0.5 ? 1 : -1
});

export const createHeart = (width: number, height: number, specialChance: number) => {
    const rand = Math.random();
    let heartType: HeartType = 'normal';
    
    // Determine heart type based on probabilities
    if (rand < specialChance * 0.3) {
        heartType = 'golden';
    } else if (rand < specialChance * 0.6) {
        heartType = 'swift';
    } else if (rand < specialChance * 0.9) {
        heartType = 'pulsing';
    } else if (rand < specialChance) {
        heartType = 'special';
    }
    
    const config = HEART_TYPES[heartType];
    const baseRadius = 12 + Math.random() * 18;
    
    return {
        id: Math.random(),
        x: Math.random() * (width - baseRadius * 2) + baseRadius,
        y: height + baseRadius,
        radius: baseRadius * config.radius,
        speed: (0.8 + Math.random() * 2) * config.speed,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: (0.03 + Math.random() * 0.05) * config.wobbleSpeed,
        heartType,
        color: config.color,
        opacity: 1,
        points: config.points,
        glowIntensity: config.glowIntensity,
        pulsePhase: Math.random() * Math.PI * 2
    };
};

export const createParticle = (x: number, y: number, color: string, isSpecial: boolean = false) => ({
    id: Math.random(),
    x,
    y,
    vx: (Math.random() - 0.5) * (isSpecial ? 10 : 6),
    vy: (Math.random() - 0.5) * (isSpecial ? 10 : 6),
    life: 1,
    color,
    size: Math.random() * (isSpecial ? 5 : 3) + (isSpecial ? 2 : 1)
});

// Hook for managing the game canvas
export const useGameCanvas = (
    gameState: any,
    setGameState: React.Dispatch<any>,
    canvasRef: React.RefObject<HTMLCanvasElement>,
    onWin: () => void,
    onMilestone: (msg: string) => void,
    onShowNote: (note: string) => void
) => {
    const animationFrameRef = useRef<number | undefined>(undefined);
    const lastTimeRef = useRef<number>(0);
    const spawnTimerRef = useRef<number>(0);

    const updateStar = useCallback((star: any) => {
        star.alpha += star.blinkSpeed * star.direction;
        if (star.alpha >= 1 || star.alpha <= 0.15) {
            star.direction *= -1;
        }
        return star;
    }, []);

    const updateHeart = useCallback((heart: any, isPlaying: boolean) => {
        if (isPlaying) {
            heart.y -= heart.speed;
            heart.wobble += heart.wobbleSpeed;
            heart.x += Math.sin(heart.wobble) * 1.5;
            heart.pulsePhase += 0.1;
        }
        if (heart.y < -60) {
            heart.remove = true;
        }
        return heart;
    }, []);

    const updateParticle = useCallback((particle: any) => {
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.life -= 0.03;
        particle.vy += 0.15; // gravity
        return particle;
    }, []);

    const drawStar = useCallback((ctx: CanvasRenderingContext2D, star: any) => {
        ctx.fillStyle = `rgba(255,255,255,${star.alpha})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
    }, []);

    const drawHeart = useCallback((ctx: CanvasRenderingContext2D, heart: any) => {
        ctx.save();
        ctx.translate(heart.x, heart.y);
        
        // Pulsing effect for certain heart types
        const pulseScale = heart.heartType === 'pulsing' 
            ? 1 + Math.sin(heart.pulsePhase) * 0.15 
            : 1 + Math.sin(heart.pulsePhase) * 0.05;
        ctx.scale(pulseScale, pulseScale);
        
        ctx.shadowBlur = heart.glowIntensity;
        ctx.shadowColor = heart.color;
        ctx.fillStyle = heart.color;
        ctx.beginPath();
        const s = heart.radius / 20;
        ctx.scale(s, s);
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-10, -10, -20, 5, 0, 25);
        ctx.bezierCurveTo(20, 5, 10, -10, 0, 0);
        ctx.fill();
        ctx.restore();
    }, []);

    const drawParticle = useCallback((ctx: CanvasRenderingContext2D, particle: any) => {
        ctx.globalAlpha = particle.life;
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }, []);

    const checkClick = useCallback((clientX: number, clientY: number, rect: DOMRect) => {
        setGameState((prev: any) => {
            if (!prev.isPlaying) return prev;

            const clickX = clientX - rect.left;
            const clickY = clientY - rect.top;

            for (let i = prev.hearts.length - 1; i >= 0; i--) {
                const heart = prev.hearts[i];
                const dx = clickX - heart.x;
                const dy = clickY - heart.y;
                
                if (Math.sqrt(dx * dx + dy * dy) < heart.radius + 10) {
                    // Collect heart
                    const newHearts = [...prev.hearts];
                    newHearts.splice(i, 1);
                    
                    // Update combo
                    const newCombo = Math.min(prev.combo + 1, 10);
                    const comboMultiplier = 1 + (newCombo - 1) * 0.2;
                    
                    // Create explosion particles
                    const newParticles = [
                        ...prev.particles,
                        ...Array.from({ length: 12 + newCombo * 2 }, () => 
                            createParticle(heart.x, heart.y, heart.color, heart.heartType !== 'normal')
                        )
                    ];
                    
                    // Play sound with combo info
                    playTwinkle(heart.heartType, newCombo);
                    
                    // Update score with combo multiplier
                    const pointsEarned = Math.floor(heart.points * comboMultiplier);
                    const newScore = prev.score + 1;
                    const newTotalPoints = prev.totalPoints + pointsEarned;
                    
                    let newState = {
                        ...prev,
                        hearts: newHearts,
                        particles: newParticles,
                        score: newScore,
                        totalPoints: newTotalPoints,
                        combo: newCombo,
                        comboTimer: Date.now(),
                        maxCombo: Math.max(prev.maxCombo, newCombo),
                        showCombo: newCombo > 1
                    };

                    // Check for milestone
                    if ((window as any).MESSAGES?.[newScore]) {
                        onMilestone((window as any).MESSAGES[newScore]);
                    }

                    // Check for special heart note
                    if (heart.heartType === 'special' || heart.heartType === 'golden') {
                        const note = (window as any).LOVE_NOTES[Math.floor(Math.random() * (window as any).LOVE_NOTES.length)];
                        newState = { ...newState, isPlaying: false, showNote: true, currentNote: note };
                        onShowNote(note);
                    }

                    // Check win condition
                    if (newScore >= (window as any).TOTAL_HEARTS_TO_WIN) {
                        setTimeout(onWin, 800);
                    }

                    return newState;
                }
            }
            
            // Reset combo if clicking and missing
            return { ...prev, combo: 0, showCombo: false };
        });
    }, [setGameState, onMilestone, onShowNote, onWin]);

    const gameLoop = useCallback((timestamp: number) => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        if (!lastTimeRef.current) {
            lastTimeRef.current = timestamp;
        }
        
        const delta = timestamp - lastTimeRef.current;
        lastTimeRef.current = timestamp;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Update and draw stars
        setGameState((prev: any) => {
            const updatedStars = prev.stars.map((star: any) => updateStar(star));
            return { ...prev, stars: updatedStars };
        });

        setGameState((prev: any) => {
            prev.stars.forEach((star: any) => drawStar(ctx, star));
            return prev;
        });

        // Spawn hearts
        if (gameState.isPlaying) {
            spawnTimerRef.current += delta;
            if (spawnTimerRef.current > (window as any).SPAWN_RATE_MS) {
                setGameState((prev: any) => ({
                    ...prev,
                    hearts: [...prev.hearts, createHeart(canvas.width, canvas.height, (window as any).SPECIAL_HEART_CHANCE)]
                }));
                spawnTimerRef.current = 0;
            }
            
            // Decay combo timer
            if (gameState.combo > 0 && Date.now() - gameState.comboTimer > (window as any).COMBO_DECAY_MS) {
                setGameState((prev: any) => ({ ...prev, combo: 0, showCombo: false }));
            }
        }

        // Update and draw hearts
        setGameState((prev: any) => {
            const updatedHearts = prev.hearts
                .map((heart: any) => updateHeart(heart, prev.isPlaying))
                .filter((heart: any) => !heart.remove);
            
            return { ...prev, hearts: updatedHearts };
        });

        setGameState((prev: any) => {
            prev.hearts.forEach((heart: any) => drawHeart(ctx, heart));
            return prev;
        });

        // Update and draw particles
        setGameState((prev: any) => {
            const updatedParticles = prev.particles
                .map((particle: any) => updateParticle(particle))
                .filter((particle: any) => particle.life > 0);
            
            return { ...prev, particles: updatedParticles };
        });

        setGameState((prev: any) => {
            prev.particles.forEach((particle: any) => drawParticle(ctx, particle));
            return prev;
        });

        animationFrameRef.current = requestAnimationFrame(gameLoop);
    }, [canvasRef, gameState.isPlaying, gameState.combo, gameState.comboTimer, setGameState, updateStar, drawStar, updateHeart, drawHeart, updateParticle, drawParticle]);

    useEffect(() => {
        animationFrameRef.current = requestAnimationFrame(gameLoop);
        
        return () => {
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
            }
        };
    }, [gameLoop]);

    return { checkClick };
};
