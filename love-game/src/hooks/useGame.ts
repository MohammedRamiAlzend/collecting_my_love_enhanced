import { useCallback, useEffect, useRef } from 'react';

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

export const playTwinkle = (isSpecial: boolean = false): void => {
    const ctx = getAudioContext();
    if (!ctx) return;
    
    if (ctx.state === 'suspended') {
        ctx.resume();
    }
    
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    oscillator.type = isSpecial ? 'triangle' : 'sine';
    const freq = isSpecial ? 360 + Math.random() * 260 : 760 + Math.random() * 540;
    
    oscillator.frequency.setValueAtTime(freq, ctx.currentTime);
    gainNode.gain.setValueAtTime(0.01, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.28, ctx.currentTime + 0.04);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (isSpecial ? 1.5 : 0.75));
    
    oscillator.start();
    oscillator.stop(ctx.currentTime + (isSpecial ? 1.5 : 0.75));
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
    const radius = 12 + Math.random() * 18;
    const isSpecial = Math.random() < specialChance;
    
    return {
        id: Math.random(),
        x: Math.random() * (width - radius * 2) + radius,
        y: height + radius,
        radius,
        speed: 0.8 + Math.random() * 2,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.03 + Math.random() * 0.05,
        isSpecial,
        color: isSpecial ? '#ffd166' : '#ff6fa3',
        opacity: 1
    };
};

export const createParticle = (x: number, y: number, color: string) => ({
    id: Math.random(),
    x,
    y,
    vx: (Math.random() - 0.5) * 6,
    vy: (Math.random() - 0.5) * 6,
    life: 1,
    color,
    size: Math.random() * 3 + 1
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
        ctx.shadowBlur = 14;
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
                    
                    // Create explosion particles
                    const newParticles = [
                        ...prev.particles,
                        ...Array.from({ length: 12 }, () => 
                            createParticle(heart.x, heart.y, heart.color)
                        )
                    ];
                    
                    // Play sound
                    playTwinkle(heart.isSpecial);
                    
                    // Update score
                    const newScore = prev.score + 1;
                    
                    let newState = {
                        ...prev,
                        hearts: newHearts,
                        particles: newParticles,
                        score: newScore
                    };

                    // Check for milestone
                    if ((window as any).MESSAGES?.[newScore]) {
                        onMilestone((window as any).MESSAGES[newScore]);
                    }

                    // Check for special heart note
                    if (heart.isSpecial) {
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
            
            return prev;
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
    }, [canvasRef, gameState.isPlaying, setGameState, updateStar, drawStar, updateHeart, drawHeart, updateParticle, drawParticle]);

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
