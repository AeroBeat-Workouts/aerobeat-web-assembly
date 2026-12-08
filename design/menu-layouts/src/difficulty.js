// Difficulty names (Derrick Dec 7 18:46): levels 1-5 read Easy … Expert+, never "Level #".
export const DIFFICULTY_NAMES = Object.freeze(['Easy', 'Medium', 'Hard', 'Expert', 'Expert+']);
/** Name for a level 1-5 (clamped). */
export const difficultyName = (level) => DIFFICULTY_NAMES[Math.max(1, Math.min(5, Math.round(level) || 1)) - 1];
