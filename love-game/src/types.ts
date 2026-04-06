// Game Configuration
export const TOTAL_HEARTS_TO_WIN = 30;
export const SPAWN_RATE_MS = 820;
export const SPECIAL_HEART_CHANCE = 0.15;
export const COMBO_DECAY_MS = 2000; // Time before combo resets
export const MAX_COMBO = 10; // Maximum combo multiplier

// Milestone messages
export const MESSAGES: Record<number, string> = {
    1: "A gentle beginning...",
    3: "You're already noticed...",
    5: "Your light lingers in my mind...",
    8: "A warm flutter...",
    12: "You make my heart hum...",
    16: "Echoes of us...",
    20: "Love grows brighter...",
    24: "So close, dear heart...",
    29: "One more to make it whole..."
};

// Love notes for special hearts
export const LOVE_NOTES: string[] = [
    "Your smile is my favorite sunlight.",
    "Every moment with you feels like a secret melody.",
    "You turn ordinary days into memories.",
    "I carry your laugh like a warm lantern.",
    "In a sky of choices, you're my brightest star.",
    "You are the softest part of my day.",
    "With you, even silence feels like home.",
    "My smallest joys wear your name."
];

// Heart types with different properties
export type HeartType = 'normal' | 'special' | 'golden' | 'swift' | 'pulsing';

export interface HeartConfig {
    type: HeartType;
    color: string;
    speed: number;
    radius: number;
    points: number;
    wobbleSpeed: number;
    glowIntensity: number;
}

export const HEART_TYPES: Record<HeartType, HeartConfig> = {
    normal: { type: 'normal', color: '#ff6fa3', speed: 1, radius: 1, points: 1, wobbleSpeed: 1, glowIntensity: 14 },
    special: { type: 'special', color: '#ffd166', speed: 1.2, radius: 1.2, points: 2, wobbleSpeed: 1.5, glowIntensity: 20 },
    golden: { type: 'golden', color: '#ffb700', speed: 0.8, radius: 1.4, points: 3, wobbleSpeed: 0.8, glowIntensity: 25 },
    swift: { type: 'swift', color: '#00d4ff', speed: 2.2, radius: 0.9, points: 2, wobbleSpeed: 2, glowIntensity: 18 },
    pulsing: { type: 'pulsing', color: '#ff006e', speed: 1.5, radius: 1.3, points: 2, wobbleSpeed: 3, glowIntensity: 22 }
};

// Heart entity interface
export interface Heart {
    id: number;
    x: number;
    y: number;
    radius: number;
    speed: number;
    wobble: number;
    wobbleSpeed: number;
    heartType: HeartType;
    color: string;
    opacity: number;
    points: number;
    glowIntensity: number;
    pulsePhase: number;
}

// Particle entity interface
export interface Particle {
    id: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    color: string;
    size: number;
}

// Star entity interface
export interface Star {
    id: number;
    x: number;
    y: number;
    size: number;
    blinkSpeed: number;
    alpha: number;
    direction: number;
}

// Game state interface
export interface GameState {
    score: number;
    totalPoints: number;
    combo: number;
    maxCombo: number;
    comboTimer: number;
    isPlaying: boolean;
    hearts: Heart[];
    particles: Particle[];
    stars: Star[];
    showNote: boolean;
    currentNote: string;
    showEndScreen: boolean;
    milestoneMessage: string;
    showMilestone: boolean;
    showCombo: boolean;
}
