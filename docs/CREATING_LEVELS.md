# Creating New Levels for The Protocol

## Overview

The Protocol uses a **plug-and-play architecture** that allows AI agents and developers to create new cognitive test levels by implementing a single TypeScript interface. Each level is a self-contained React component that plugs into the game engine.

## Quick Start

To create a new level:

1. Create a new file in `/src/levels/YourLevelName.tsx`
2. Implement the `LevelProps` interface
3. Register it in `/src/types/LevelRegistry.ts`
4. Test with different difficulty values (1-10)

## The LevelProps Interface

Every level must implement this interface:

```typescript
interface LevelProps {
  /** Difficulty scale 1-10 */
  difficulty: number;
  
  /** Called when player successfully completes the level */
  onSuccess: (performanceData: LevelPerformanceData) => void;
  
  /** Called when player fails/time runs out */
  onFailure: (performanceData?: LevelPerformanceData) => void;
  
  /** Whether this is a multiplayer session */
  isMultiplayer: boolean;
  
  /** Opponent state for visualization (blinded data) */
  opponentState?: OpponentState | null;
}

interface LevelPerformanceData {
  time: number;        // Time taken in milliseconds
  moves: number;       // Number of moves/actions taken
  metadata?: Record<string, number>; // Level-specific metrics
}
```

## The Creativity Framework

### Core Design Principles

A great Protocol level tests **cognitive adaptability** - the player's ability to:

1. **Recognize Hidden Patterns**: Rules that aren't explicitly stated
2. **Adapt to Change**: Mechanics that shift based on player behavior or time
3. **Manage Cognitive Load**: Multiple variables that require attention
4. **Think Under Pressure**: Time constraints that force quick decisions

### Creativity Requirements

When designing a level, focus on these cognitive domains:

#### 1. **Pattern Recognition** (Category: `pattern`)
- Hidden sorting rules that change
- Visual sequences that evolve
- Symbolic relationships that must be decoded
- **Example**: The Rule Shifter - categorize shapes as rules change

#### 2. **Reflex & Timing** (Category: `speed`)
- Reaction time tests with deception
- Rhythm-based challenges
- Precision timing with distractions
- **Example**: Reaction Protocol - click when circle turns green

#### 3. **Working Memory** (Category: `memory`)
- Remembering sequences under pressure
- Matching with increasing complexity
- Memorization with interference
- **Example Idea**: Memorize a sequence while solving math problems

#### 4. **Spatial Reasoning** (Category: `spatial`)
- Mental rotation challenges
- Pathfinding with obstacles
- 3D visualization
- **Example Idea**: Rotate pieces to match a target configuration

#### 5. **Logic & Deduction** (Category: `logic`)
- Constraint satisfaction
- Logical deduction puzzles
- Cause-and-effect chains
- **Example Idea**: Deduce the hidden equation from limited attempts

### The "Protocol" Aesthetic

Every level should feel like a **clinical cognitive test**:

- **Visual Style**: Clean, minimal, dark mode with clinical grays
- **Language**: Use terms like "Subject", "Protocol", "Baseline", "Metrics"
- **Feedback**: Clinical, detached observations about performance
- **Urgency**: Subtle pressure without being overwhelming

## Difficulty Scaling (1-10)

The difficulty prop is a number from 1 to 10. Use it to scale:

### 1-3: Beginner (Accessibility)
- **Time Pressure**: Generous limits (2-3x expected completion time)
- **Complexity**: 2-3 variables max
- **Feedback**: Clear hints about what's happening
- **Win Condition**: 50-60% success rate expected

```typescript
// Example: Simple reaction test
const targetTime = 500 - difficulty * 20; // 480-440ms
const totalRounds = 3 + difficulty; // 4-6 rounds
```

### 4-6: Intermediate (Challenge)
- **Time Pressure**: Moderate limits (1.5x expected time)
- **Complexity**: 3-5 variables
- **Feedback**: Subtle hints, requires pattern recognition
- **Win Condition**: 30-40% success rate

```typescript
// Example: Pattern matching with distractions
const items = 5 + difficulty; // 9-11 items
const ruleChangeInterval = 15000 - difficulty * 1000; // 11-9 seconds
const distractions = difficulty > 5; // Add visual noise
```

### 7-10: Expert (Mastery)
- **Time Pressure**: Tight limits (1-1.2x expected time)
- **Complexity**: 5+ variables, compound rules
- **Feedback**: Minimal hints, pure deduction required
- **Win Condition**: 10-20% success rate

```typescript
// Example: Multi-layered logic puzzle
const ruleComplexity = difficulty - 4; // 3-6 simultaneous rules
const timeLimit = 30000 - difficulty * 2000; // 16-10 seconds
const memoryRequirement = difficulty > 7; // Must remember previous states
```

### Difficulty Formula Template

```typescript
const config = {
  // Time decreases as difficulty increases
  timeLimit: 60000 - difficulty * 4000, // 56-20 seconds
  
  // Target performance metric gets stricter
  targetScore: 100 - difficulty * 5, // 95-50 points
  
  // Number of items/complexity increases
  itemCount: 3 + Math.floor(difficulty / 2), // 3-8 items
  
  // Distractions/noise increase
  noiseLevel: difficulty > 5 ? (difficulty - 5) * 0.2 : 0, // 0-100% noise
  
  // Hidden mechanics become more complex
  hiddenVariables: Math.ceil(difficulty / 3), // 1-4 hidden mechanics
};
```

## Step-by-Step Creation Guide

### Step 1: Define the Core Mechanic

Ask: "What cognitive skill am I testing?"

Examples:
- **Selective Attention**: Find the target among distractors
- **Task Switching**: Alternate between two different rule sets
- **Inhibitory Control**: Resist automatic responses
- **Cognitive Flexibility**: Adapt when rules change

### Step 2: Design the Difficulty Curve

Map your mechanic to the 1-10 scale:

```typescript
// Template for difficulty-based configuration
const getConfig = (difficulty: number) => ({
  // Lower difficulty = more forgiving
  tolerance: 1.5 - (difficulty * 0.05), // 1.45-1.0
  
  // Higher difficulty = more elements
  elements: 3 + Math.floor(difficulty / 2),
  
  // Higher difficulty = faster/more pressure
  speed: 1000 - (difficulty * 80), // 920-200ms
  
  // Higher difficulty = more complex
  complexity: Math.ceil(difficulty / 2),
});
```

### Step 3: Implement State Management

```typescript
interface YourLevelState {
  phase: 'intro' | 'playing' | 'feedback';
  score: number;
  startTime: number;
  // ... level-specific state
}

const [state, setState] = useState<YourLevelState>({
  phase: 'intro',
  score: 0,
  startTime: Date.now(),
});
```

### Step 4: Handle Success/Failure

Always report performance data, even on failure:

```typescript
// On success
onSuccess({
  time: Date.now() - startTime,
  moves: totalMoves,
  metadata: {
    accuracy: (correctMoves / totalMoves) * 100,
    avgResponseTime: totalTime / totalMoves,
    // ... any relevant metrics
  },
});

// On failure
onFailure({
  time: Date.now() - startTime,
  moves: totalMoves,
  metadata: {
    accuracy: (correctMoves / totalMoves) * 100,
    progress: (currentStep / totalSteps) * 100,
    // ... partial metrics
  },
});
```

### Step 5: Add Multiplayer Support (Optional)

If implementing multiplayer:

```typescript
// Report progress to opponent
useEffect(() => {
  if (isMultiplayer && opponentState) {
    // Broadcast your progress (0-100)
    // Don't reveal specific game state, just progress
  }
}, [state.score, isMultiplayer]);

// Show opponent progress
{isMultiplayer && opponentState && (
  <div className="opponent-progress">
    Opponent: {opponentState.progress.toFixed(0)}%
  </div>
)}
```

## Example: Minimal Level Template

```typescript
import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { LevelProps } from '../types/LevelInterface';

export const MinimalLevel: React.FC<LevelProps> = ({
  difficulty,
  onSuccess,
  onFailure,
  isMultiplayer,
  opponentState,
}) => {
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const startTime = useRef(Date.now());
  const [moves, setMoves] = useState(0);

  // Difficulty-based config
  const targetScore = 10 + difficulty;
  const gameTime = 60 - difficulty * 3;

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          // Time's up - report failure with partial data
          onFailure({
            time: (gameTime - prev) * 1000,
            moves,
            metadata: {
              finalScore: score,
              targetScore,
              completionRate: (score / targetScore) * 100,
            },
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [score, moves, targetScore, gameTime, onFailure]);

  const handleAction = useCallback(() => {
    setMoves(prev => prev + 1);
    setScore(prev => {
      const newScore = prev + 1;
      if (newScore >= targetScore) {
        // Success!
        onSuccess({
          time: Date.now() - startTime.current,
          moves: moves + 1,
          metadata: {
            efficiency: newScore / (moves + 1),
            timeBonus: timeLeft * 10,
          },
        });
      }
      return newScore;
    });
  }, [moves, targetScore, timeLeft, onSuccess]);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center">
      <h2 className="text-2xl mb-4">Score: {score}/{targetScore}</h2>
      <div className="text-xl mb-8">Time: {timeLeft}s</div>
      
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={handleAction}
        className="px-8 py-4 bg-clinical-100 text-clinical-950 rounded-lg"
      >
        CLICK ME
      </motion.button>
      
      {isMultiplayer && opponentState && (
        <div className="mt-8">
          Opponent Progress: {opponentState.progress}%
        </div>
      )}
    </div>
  );
};
```

## Best Practices for AI Agents

### DO:
- ✅ Scale difficulty smoothly from 1-10
- ✅ Always report performance metrics on failure
- ✅ Test at difficulty 1, 5, and 10
- ✅ Use the clinical visual theme
- ✅ Keep UI clean and minimal
- ✅ Make failure educational (show how close player was)
- ✅ Add subtle animations with Framer Motion

### DON'T:
- ❌ Create levels that are impossible at difficulty 10
- ❌ Use bright colors or playful themes
- ❌ Make mechanics too complex to understand in 5 seconds
- ❌ Forget to handle the multiplayer case
- ❌ Hardcode values that should scale with difficulty
- ❌ Use external dependencies without checking package.json

## Testing Checklist

Before submitting a new level:

- [ ] Works at difficulty 1 (easy enough for beginners)
- [ ] Works at difficulty 5 (moderate challenge)
- [ ] Works at difficulty 10 (extremely challenging but possible)
- [ ] Reports metrics on both success and failure
- [ ] Shows "Protocol Complete" or "Protocol Failed" appropriately
- [ ] Multiplayer mode doesn't crash (opponentState optional)
- [ ] Follows the clinical visual style
- [ ] No console errors
- [ ] Build passes (`npm run build`)

## Categories Reference

| Category | Description | Examples |
|----------|-------------|----------|
| `pattern` | Recognizing and adapting to changing rules | Rule Shifter |
| `speed` | Reflexes and timing under pressure | Reaction Protocol |
| `memory` | Working memory and recall | [Your level here] |
| `spatial` | Mental rotation and visualization | [Your level here] |
| `logic` | Deduction and problem solving | [Your level here] |

## Registering Your Level

Add to `/src/types/LevelRegistry.ts`:

```typescript
import { YourLevelComponent } from '../levels/YourLevel';

LEVEL_REGISTRY['your-level-id'] = {
  id: 'your-level-id',
  name: 'Your Level Name',
  description: 'Brief description of the cognitive test.',
  component: YourLevelComponent,
  category: 'pattern', // or 'speed', 'memory', 'spatial', 'logic'
};
```

## Need Inspiration?

Study these cognitive psychology concepts:
- **Stroop Effect** (interference)
- **N-back** (working memory)
- **Wisconsin Card Sorting Test** (cognitive flexibility)
- **Tower of Hanoi** (planning)
- **Simon Says** (working memory + inhibition)
- **Go/No-Go** (inhibitory control)

---

**Remember**: The goal is not just to make a hard game, but to create a **measurable cognitive assessment** that provides insight into the player's adaptability and pattern recognition skills.

Happy level creation!
