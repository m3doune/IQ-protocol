# The Protocol

Synchronous multiplayer IQ game with AI-first extensibility.

## Architecture

```
src/
├── components/
│   └── GameEngine.tsx       # Core engine - loads levels dynamically
├── hooks/
│   └── useMultiplayerGame.ts # Supabase Realtime sync
├── levels/
│   └── RuleShifter.tsx      # Drop new levels here
├── types/
│   ├── LevelInterface.ts    # LevelProps interface (AI contract)
│   └── LevelRegistry.ts     # Level catalog
├── lib/
│   └── supabase.ts          # Supabase client
├── App.tsx
└── main.tsx
```

## Adding a New Level

1. Create component in `src/levels/MyLevel.tsx`:
```typescript
import { LevelProps } from '../types/LevelInterface';

export const MyLevel: React.FC<LevelProps> = ({ difficulty, onSuccess, onFailure }) => {
  // Your puzzle logic
};
```

2. Register in `src/types/LevelRegistry.ts`:
```typescript
import { MyLevel } from '../levels/MyLevel';

LEVEL_REGISTRY['my-level'] = {
  id: 'my-level',
  name: 'My Level',
  component: MyLevel,
  category: 'logic',
};
```

## Setup

```bash
npm install
npm run dev
```

## Environment Variables

```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_anon_key
```

## Deploy

```bash
npm run build
# Deploy dist/ to GitHub Pages
```