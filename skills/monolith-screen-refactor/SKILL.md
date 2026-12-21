---
name: monolith-screen-refactor
description: Systematically decompose 1,000+ line React and React Native monolith screens into focused, cohesive subcomponents without breaking navigation, state resets, or animations, and lock behavior in with React Native Testing Library (RNTL v14) or RTL tests. Use when refactoring oversized screens, splitting multi-tab views, or adding unit/component tests after decomposition. Do not use for greenfield UI design or backend/API refactoring.
license: MIT
compatibility: Designed for React 18/19 and React Native / Expo with TypeScript and Jest.
metadata:
  author: aedriansagap
  version: "1.0.0"
  category: refactoring
---

# Monolith Screen Refactoring Playbook

Break 1,000–4,000 line React / React Native "god screens" into maintainable, testable components in safe, verifiable slices—without regressions or prop-drilling soup.

## Golden Rule: Coordinator vs. View Slices

Keep the original screen file (`DetailsScreen.tsx`, `DashboardScreen.tsx`, etc.) as a thin **Coordinator** (~200–850 lines) that owns:
- Route params and navigation callbacks
- Top-level data fetching (React Query / loader hooks)
- Shared mutation handlers (e.g., list updates, bookmark toggles)
- Sticky header / tab switcher chrome

Move cohesive UI domains into a dedicated sibling directory (`src/components/<screen>/`):
- **Independent stateful cards** (e.g., `MyListCard.tsx`, `FilterSheet.tsx`)
- **Tab panels / sections** (e.g., `OverviewTab.tsx`, `CharactersTab.tsx`, `ReleasesTab.tsx`)

## Step-by-Step Decomposition Process

### 1. Map State Ownership Before Touching Code

Audit every `useState`, `useEffect`, `useMemo`, and `useCallback` in the monolith and classify it into one of two buckets:

| State Category | Where It Lives | Example |
| :--- | :--- | :--- |
| **Cross-tab / server-backed state** | Coordinator screen | Active tab, route entity ID, React Query data, user mutation state |
| **Tab-local UI state** | Extracted child component | Role filter chip, spoiler threshold slider, "Show more" toggle, expanded card IDs |

### 2. Use `key={entityId}` Instead of Fragile Reset `useEffect`s

When a screen can navigate onto itself (e.g., `DetailsScreen` pushing another `DetailsScreen` for a related item), do **not** write cascading `useEffect(() => { setFilter('all'); setExpanded(false); }, [entityId])` hooks inside every tab.

Instead, mount extracted tab components with `key={entityId}`:

```tsx
{activeTab === 'characters' && (
  <CharactersTab
    key={vnId}
    characters={characters}
    onPressCharacter={handleOpenCharacter}
  />
)}
```

React automatically resets all tab-local state in a single render pass with zero stale flash.

### 3. Extract One Slice Type at a Time

1. **Extract pure/card components first** (e.g., `MyListCard`): define an explicit `export interface <Component>Props`, co-locate its `StyleSheet.create(...)`, and remove the dead styles from the parent screen immediately.
2. **Extract tab sections second**: pass clean data + minimal callbacks (prefer domain callbacks like `onSelectTag(tag)` over raw `navigation` objects so subcomponents stay easy to test without navigation providers!).
3. **Verify types after every extraction**: run `npx tsc --noEmit` after moving styles and props—never accumulate 5 broken files before checking types.

Read [references/decomposition-playbook.md](references/decomposition-playbook.md) for prop-design heuristics, style-splitting tips, and memoization boundaries.

### 4. Lock In Behavior with RNTL v14 Component Tests

After decomposing, write focused tests for extracted interactive components (especially forms, score/status controls, conditional badges, and state resets):

- On React 19 + `@testing-library/react-native` v14, **await** every `render`, `fireEvent`, `rerender`, `renderHook`, and `act`.
- Query by accessible role and label (`getByRole('button', { name: ... })`) rather than brittle `testID`s.
- Test boundary states (signed-out vs. signed-in, read-only permissions, min/max button disabling, prop-change state resets).

Read [references/rntl-v14-testing.md](references/rntl-v14-testing.md) for TypeScript 6 `tsconfig.json` setup (`"types": ["jest"]`), `jest.setup.ts` mock hoisting rules, and RNTL v14 patterns.

## Verification Gate

1. `npx tsc --noEmit` exits `0` with zero unused imports or dead styles left in the coordinator.
2. `npm test -- --watchAll=false` passes 100% of unit and component suites.
3. Production bundle export (`npx expo export --platform web` or framework build) succeeds with zero broken imports.
4. Keep the refactor commit separate from unrelated feature changes so reviewers can inspect diffs cleanly.
