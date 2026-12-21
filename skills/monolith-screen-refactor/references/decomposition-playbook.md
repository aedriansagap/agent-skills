# Screen Decomposition Playbook

## 1. Keep Subcomponents Navigation-Agnostic

**Hard to test** (couples component to React Navigation stack & route types):

```tsx
export const RelatedTab: React.FC<{ navigation: NativeStackNavigationProp<...> }> = ...
```

**Clean & testable** (plain domain callback):

```tsx
export interface RelatedTabProps {
  relations: VNRelation[];
  onPressItem: (id: string, title: string) => void;
}
```

Domain callbacks eliminate the need to mock `NavigationContainer` in unit tests and allow reusing the same component across tabs, modals, or previews.

## 2. Co-Locate Component Styles Immediately

Never leave a shared 900-line `styles` object inside the coordinator screen and pass style props down. Each extracted file should own its own `StyleSheet.create(...)` importing shared tokens from `src/theme/colors.ts`:

- Makes unused styles immediately visible when deleting code from the coordinator.
- Keeps every file self-contained (~150–550 lines).
- Prevents accidental visual coupling between tabs.

## 3. Avoid Over-Fragmentation

Do not explode a 2,000-line screen into 40 tiny 25-line files. Aim for **5–8 cohesive domain modules** (one per logical tab or major interactive card), each roughly 150–550 lines:

```text
src/
├── screens/
│   └── DetailsScreen.tsx          # Coordinator: route, queries, mutations, header, tab bar
└── components/
    └── details/
        ├── MyListCard.tsx         # Self-contained status/score/notes editor
        ├── OverviewTab.tsx        # Synopsis, gallery, metadata, external links
        ├── CharactersTab.tsx      # Cast filter + list
        ├── ReleasesTab.tsx        # Release filter + cards
        ├── TagsTab.tsx            # Category & spoiler filter + tag bars
        ├── StaffTab.tsx           # Grouped credits + voice cast
        └── RelatedTab.tsx         # Related entries list
```

## 4. Lazy Tab Queries Stay in the Coordinator

If heavy tabs (e.g., Cast or Releases) fetch secondary API endpoints on demand, keep `useQuery({ ..., enabled: activeTab === 'cast' })` in the Coordinator (or a custom hook `useVnDetailsQueries`) so switching tabs back and forth preserves cached results cleanly without re-triggering loading spinners.

## 5. Accessibility Hooks Pay Double Dividends

While extracting interactive controls (`TouchableOpacity`, `Pressable`, `ScaleButton`), add `accessibilityRole="button"`, `accessibilityLabel`, and `accessibilityState={{ selected, disabled }}`. This improves screen-reader usability **and** lets component tests target buttons reliably with `screen.getByRole('button', { name: ... })`.
