import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LevelProps } from '../types/LevelInterface';

type Shape = 'circle' | 'square' | 'triangle' | 'diamond';
type Color = 'red' | 'blue' | 'green' | 'yellow';
type Size = 'small' | 'medium' | 'large';

interface Item {
  id: string;
  shape: Shape;
  color: Color;
  size: Size;
}

type Rule = 
  | { type: 'shape'; value: Shape }
  | { type: 'color'; value: Color }
  | { type: 'size'; value: Size };

interface RuleShifterState {
  rule: Rule;
  items: Item[];
  score: number;
  phase: 'observing' | 'sorting';
  timeInPhase: number;
  adaptabilityScore: number;
  ruleChangesDetected: number;
}

const SHAPES: Shape[] = ['circle', 'square', 'triangle', 'diamond'];
const COLORS: Color[] = ['red', 'blue', 'green', 'yellow'];
const SIZES: Size[] = ['small', 'medium', 'large'];

const COLOR_CLASSES: Record<Color, string> = {
  red: 'bg-red-500',
  blue: 'bg-blue-500',
  green: 'bg-green-500',
  yellow: 'bg-yellow-500',
};

const SIZE_CLASSES: Record<Size, string> = {
  small: 'w-8 h-8',
  medium: 'w-12 h-12',
  large: 'w-16 h-16',
};

const generateItem = (): Item => ({
  id: Math.random().toString(36).substr(2, 9),
  shape: SHAPES[Math.floor(Math.random() * SHAPES.length)],
  color: COLORS[Math.floor(Math.random() * COLORS.length)],
  size: SIZES[Math.floor(Math.random() * SIZES.length)],
});

const generateRule = (): Rule => {
  const types: Rule['type'][] = ['shape', 'color', 'size'];
  const type = types[Math.floor(Math.random() * types.length)];
  
  switch (type) {
    case 'shape':
      return { type, value: SHAPES[Math.floor(Math.random() * SHAPES.length)] };
    case 'color':
      return { type, value: COLORS[Math.floor(Math.random() * COLORS.length)] };
    case 'size':
      return { type, value: SIZES[Math.floor(Math.random() * SIZES.length)] };
  }
};

const matchesRule = (item: Item, rule: Rule): boolean => {
  switch (rule.type) {
    case 'shape':
      return item.shape === rule.value;
    case 'color':
      return item.color === rule.value;
    case 'size':
      return item.size === rule.value;
  }
};

export const RuleShifterLevel: React.FC<LevelProps> = ({
  difficulty,
  onSuccess,
  onFailure,
  isMultiplayer,
  opponentState,
}) => {
  const [state, setState] = useState<RuleShifterState>({
    rule: generateRule(),
    items: Array.from({ length: 8 }, generateItem),
    score: 0,
    phase: 'sorting',
    timeInPhase: 0,
    adaptabilityScore: 0,
    ruleChangesDetected: 0,
  });

  const [gameTime, setGameTime] = useState(0);
  const [moves, setMoves] = useState(0);
  const [ruleRevealed, setRuleRevealed] = useState(false);
  const [adaptationHistory, setAdaptationHistory] = useState<number[]>([]);
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  
  const startTimeRef = useRef(Date.now());
  const lastMouseMoveRef = useRef({ x: 0, y: 0, time: Date.now() });
  const clickTimesRef = useRef<number[]>([]);
  const lastRuleChangeRef = useRef(Date.now());
  const mouseVelocityRef = useRef(0);
  
  const gameDuration = 60000; // 60 seconds
  const winScore = 15 + difficulty * 2;
  const ruleChangeInterval = Math.max(5000, 15000 - difficulty * 800);

  // Track mouse velocity
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const now = Date.now();
      const dt = now - lastMouseMoveRef.current.time;
      if (dt > 0) {
        const dx = e.clientX - lastMouseMoveRef.current.x;
        const dy = e.clientY - lastMouseMoveRef.current.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        mouseVelocityRef.current = distance / dt;
      }
      lastMouseMoveRef.current = { x: e.clientX, y: e.clientY, time: now };
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Game timer
  useEffect(() => {
    const timer = setInterval(() => {
      setGameTime(Date.now() - startTimeRef.current);
    }, 100);

    return () => clearInterval(timer);
  }, []);

  // Check win/lose conditions
  useEffect(() => {
    if (state.score >= winScore) {
      const avgAdaptation = adaptationHistory.length > 0 
        ? adaptationHistory.reduce((a, b) => a + b, 0) / adaptationHistory.length 
        : 0;
      
      onSuccess({
        time: gameTime,
        moves,
        metadata: {
          adaptabilityScore: state.adaptabilityScore,
          ruleChangesDetected: state.ruleChangesDetected,
          avgAdaptationTime: avgAdaptation,
          finalScore: state.score,
          targetScore: winScore,
        },
      });
    } else if (gameTime >= gameDuration) {
      const avgAdaptation = adaptationHistory.length > 0 
        ? adaptationHistory.reduce((a, b) => a + b, 0) / adaptationHistory.length 
        : 0;
      
      onFailure({
        time: gameTime,
        moves,
        metadata: {
          adaptabilityScore: state.adaptabilityScore,
          ruleChangesDetected: state.ruleChangesDetected,
          avgAdaptationTime: avgAdaptation,
          finalScore: state.score,
          targetScore: winScore,
        },
      });
    }
  }, [state.score, gameTime, moves, adaptationHistory, winScore, onSuccess, onFailure]);

  // Hidden rule change based on input patterns
  useEffect(() => {
    const checkRuleChange = () => {
      const now = Date.now();
      const timeSinceLastChange = now - lastRuleChangeRef.current;
      
      if (timeSinceLastChange < ruleChangeInterval) return;

      // Trigger rule change based on mouse velocity OR click rhythm
      const shouldChange = 
        mouseVelocityRef.current > 2.5 || // Fast mouse movement
        (clickTimesRef.current.length >= 3 && 
         clickTimesRef.current[clickTimesRef.current.length - 1] - 
         clickTimesRef.current[clickTimesRef.current.length - 3] < 600); // Rapid clicking

      if (shouldChange) {
        setState(prev => {
          const newRule = generateRule();
          return {
            ...prev,
            rule: newRule,
            timeInPhase: 0,
            items: Array.from({ length: 8 }, generateItem),
          };
        });
        
        lastRuleChangeRef.current = now;
        mouseVelocityRef.current = 0;
        clickTimesRef.current = [];
        
        // Briefly reveal the rule changed
        setRuleRevealed(true);
        setTimeout(() => setRuleRevealed(false), 300);
      }
    };

    const interval = setInterval(checkRuleChange, 100);
    return () => clearInterval(interval);
  }, [ruleChangeInterval]);

  const handleItemClick = useCallback((item: Item) => {
    const now = Date.now();
    clickTimesRef.current.push(now);
    if (clickTimesRef.current.length > 5) {
      clickTimesRef.current.shift();
    }
    setSelectedItem(item);
  }, []);

  const handleZoneClick = useCallback((zone: 'match' | 'noMatch') => {
    if (!selectedItem) return;
    
    setMoves(prev => prev + 1);

    const isCorrect = 
      (zone === 'match' && matchesRule(selectedItem, state.rule)) ||
      (zone === 'noMatch' && !matchesRule(selectedItem, state.rule));

    if (isCorrect) {
      setState(prev => {
        const adaptationTime = Date.now() - lastRuleChangeRef.current;
        const newAdaptationHistory = [...adaptationHistory, adaptationTime];
        setAdaptationHistory(newAdaptationHistory);

        return {
          ...prev,
          score: prev.score + 1,
          adaptabilityScore: prev.adaptabilityScore + Math.max(0, 1000 - adaptationTime) / 100,
          items: prev.items.filter(i => i.id !== selectedItem.id).concat(generateItem()),
        };
      });
    }
    
    setSelectedItem(null);
  }, [selectedItem, state.rule, adaptationHistory]);

  const progress = Math.min(100, (state.score / winScore) * 100);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-8">
      {/* Header */}
      <div className="w-full max-w-4xl flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-light tracking-wider mb-1">THE RULE SHIFTER</h2>
          <p className="clinical-text text-sm font-mono">PROTOCOL 01 // ADAPTABILITY TEST</p>
        </div>
        <div className="text-right">
          <div className="text-3xl font-mono">{state.score}/{winScore}</div>
          <div className="text-xs clinical-text">
            {Math.max(0, Math.ceil((gameDuration - gameTime) / 1000))}s
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full max-w-4xl h-1 bg-clinical-800 rounded-full mb-8 overflow-hidden">
        <motion.div
          className="h-full bg-clinical-100"
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      {/* Rule Indicator (Subtle) */}
      <AnimatePresence>
        {ruleRevealed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.3 }}
            exit={{ opacity: 0 }}
            className="text-xs clinical-text mb-4 font-mono"
          >
            RULE SHIFT DETECTED
          </motion.div>
        )}
      </AnimatePresence>

      {/* Items */}
      <div className="flex gap-8 mb-12">
        {state.items.map((item, index) => (
          <motion.button
            key={item.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: selectedItem?.id === item.id ? 1.2 : 1,
              boxShadow: selectedItem?.id === item.id 
                ? '0 0 20px rgba(255, 255, 255, 0.5)' 
                : undefined
            }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ delay: index * 0.05 }}
            onClick={() => handleItemClick(item)}
            className={`${SIZE_CLASSES[item.size]} ${COLOR_CLASSES[item.color]} rounded-lg 
              shadow-lg hover:shadow-xl hover:scale-110 transition-all cursor-pointer
              ${item.shape === 'circle' ? 'rounded-full' : ''}
              ${item.shape === 'triangle' ? 'clip-triangle' : ''}
              ${item.shape === 'diamond' ? 'rotate-45' : ''}
            `}
            style={{
              clipPath: item.shape === 'triangle' 
                ? 'polygon(50% 0%, 0% 100%, 100% 100%)' 
                : undefined
            }}
          />
        ))}
      </div>

      {/* Sorting Zones */}
      <div className="flex gap-8 w-full max-w-4xl">
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => handleZoneClick('match')}
          disabled={!selectedItem}
          className="flex-1 clinical-panel h-32 flex items-center justify-center border-dashed border-2 
            hover:border-clinical-500 transition-colors group disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <span className="clinical-text group-hover:text-clinical-100 transition-colors">
            {selectedItem ? 'MATCHES RULE' : 'SELECT AN ITEM'}
          </span>
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => handleZoneClick('noMatch')}
          disabled={!selectedItem}
          className="flex-1 clinical-panel h-32 flex items-center justify-center border-dashed border-2 
            hover:border-clinical-500 transition-colors group disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <span className="clinical-text group-hover:text-clinical-100 transition-colors">
            {selectedItem ? 'DOES NOT MATCH' : 'SELECT AN ITEM'}
          </span>
        </motion.button>
      </div>

      {/* Instructions */}
      <div className="mt-8 text-center">
        <p className="clinical-text text-sm max-w-lg">
          Categorize shapes based on hidden rules. Rules shift based on your behavior. 
          Adapt quickly to maximize your score.
        </p>
      </div>

      {/* Adaptability Score */}
      <div className="absolute bottom-8 right-8 clinical-panel px-4 py-2">
        <span className="text-xs clinical-text font-mono">
          ADAPTABILITY: {state.adaptabilityScore.toFixed(1)}
        </span>
      </div>

      {/* Opponent Indicator */}
      {isMultiplayer && opponentState && (
        <div className="absolute bottom-8 left-8 clinical-panel px-4 py-2">
          <span className="text-xs clinical-text font-mono">
            OPPONENT: {opponentState.progress.toFixed(0)}%
          </span>
        </div>
      )}
    </div>
  );
};