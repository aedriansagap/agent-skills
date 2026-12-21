# RNTL v14, Expo Jest & TypeScript 6 Testing Guide

## 1. RNTL v14 Async API (React 19+)

`@testing-library/react-native` v14 migrated rendering and events to async APIs for React 19 compatibility. Always `await` these calls:

```tsx
import { fireEvent, render, screen } from '@testing-library/react-native';

it('updates state and resets on prop change', async () => {
  await render(<MyCard initialScore={85} onAdjust={onAdjust} />);

  expect(screen.getByText('8.5 / 10')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Increase score by 0.1' }));
  expect(onAdjust).toHaveBeenCalledWith(1);

  await screen.rerender(<MyCard initialScore={100} onAdjust={onAdjust} />);
  expect(screen.getByRole('button', { name: 'Increase score by 0.1' })).toBeDisabled();
});
```

For hooks and contexts:

```tsx
const { result } = await renderHook(() => useBookmarks(), { wrapper });
await act(async () => {
  result.current.toggleBookmark(sampleItem);
});
```

## 2. TypeScript 6 Explicit `@types/jest` Resolution

TypeScript 6.0 defaults `compilerOptions.types` to `[]` (automatic global `@types/*` loading is disabled). If `tsc --noEmit` reports `Cannot find name 'describe' / 'it' / 'expect'` even though `@types/jest` is installed, add `"types": ["jest"]` to `tsconfig.json`:

```json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "strict": true,
    "types": ["jest"]
  }
}
```

## 3. Avoid `babel-plugin-jest-hoist` Out-of-Scope `React` Errors

`jest.mock()` factories are hoisted above `import` statements. Referencing a top-level `import React from 'react'` inside a mock factory throws:
`The module factory of jest.mock() is not allowed to reference any out-of-scope variables. Invalid variable access: React`.

Require React inside the factory with a `mock`-prefixed local variable instead:

```ts
// jest.setup.ts
import type { ReactNode } from 'react';

jest.mock('expo-linear-gradient', () => {
  const mockReact = require('react');
  const { View } = require('react-native');
  return {
    LinearGradient: ({
      children,
      ...rest
    }: {
      children?: ReactNode;
      [key: string]: unknown;
    }) => mockReact.createElement(View, rest, children),
  };
});
```

## 4. Expo `package.json` Jest Config Essentials

Exclude generated native folders (`/android/`, `/ios/`) and include ESM icon libraries (`lucide-react-native`) in `transformIgnorePatterns`:

```json
"jest": {
  "preset": "jest-expo",
  "setupFilesAfterEnv": ["<rootDir>/jest.setup.ts"],
  "testPathIgnorePatterns": ["/node_modules/", "/android/", "/ios/"],
  "transformIgnorePatterns": [
    "node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|react-native-svg|lucide-react-native)"
  ]
}
```
