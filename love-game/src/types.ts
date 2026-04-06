// Game Configuration
export const TOTAL_HEARTS_TO_WIN = 30;
export const SPAWN_RATE_MS = 820;
export const SPECIAL_HEART_CHANCE = 0.15;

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

// Heart entity interface
export interface Heart {
    id: number;
    x: number;
    y: number;
    radius: number;
    speed: number;
    wobble: number;
    wobbleSpeed: number;
    isSpecial: boolean;
    color: string;
    opacity: number;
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
    isPlaying: boolean;
    hearts: Heart[];
    particles: Particle[];
    stars: Star[];
    showNote: boolean;
    currentNote: string;
    showEndScreen: boolean;
    milestoneMessage: string;
    showMilestone: boolean;
}
