import { LevelDefinition } from './LevelInterface';
import { ParadoxProtocolLevel } from '../levels/ParadoxProtocol';
import { YesNoParadoxLevel } from '../levels/YesNoParadox';
import { RuleShifterLevel } from '../levels/RuleShifter';
import { ReactionProtocolLevel } from '../levels/ReactionProtocol';

export const LEVEL_REGISTRY: Record<string, LevelDefinition> = {
  'paradox-protocol': { id: 'paradox-protocol', name: 'The Paradox Protocol', description: 'A test of critical thinking. Instructions may not be what they seem.', component: ParadoxProtocolLevel, category: 'logic' },
  'yes-no-paradox': { id: 'yes-no-paradox', name: 'The Yes/No Paradox', description: 'Answer logically. Unless logic is the trap.', component: YesNoParadoxLevel, category: 'logic' },
  'rule-shifter': { id: 'rule-shifter', name: 'The Rule Shifter', description: 'Categorize shapes as the sorting rule changes invisibly. Adapt or fail.', component: RuleShifterLevel, category: 'pattern' },
  'reaction-protocol': { id: 'reaction-protocol', name: 'Reaction Protocol', description: 'Test your reflexes. Click when the circle turns green.', component: ReactionProtocolLevel, category: 'speed' },
};

/** Get level by ID */
export const getLevel = (id: string): LevelDefinition | undefined => {
  return LEVEL_REGISTRY[id];
};

/** Get all level IDs */
export const getAllLevelIds = (): string[] => {
  return Object.keys(LEVEL_REGISTRY);
};

/** Get levels by category */
export const getLevelsByCategory = (category: LevelDefinition['category']): LevelDefinition[] => {
  return Object.values(LEVEL_REGISTRY).filter(level => level.category === category);
};