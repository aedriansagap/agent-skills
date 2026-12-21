# Secure Token Storage & Legacy AsyncStorage Migration

## Key Naming Constraint (`expo-secure-store`)

`expo-secure-store` rejects keys containing `@`, spaces, or slashes on native platforms (`Keys must not be empty and contain only alphanumeric characters, ".", "-", and "_"`).

- **Invalid**: `@my_app_auth_token`
- **Valid**: `my_app_auth_token`

## Reference `src/utils/tokenStorage.ts`

```ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

const SECURE_TOKEN_KEY = 'app_auth_token';
const LEGACY_ASYNC_TOKEN_KEY = '@app_auth_token';

async function canUseSecureStore(): Promise<boolean> {
  try {
    return await SecureStore.isAvailableAsync();
  } catch {
    return false;
  }
}

export async function getStoredAuthToken(): Promise<string | null> {
  const secureAvailable = await canUseSecureStore();

  if (secureAvailable) {
    try {
      const secureToken = await SecureStore.getItemAsync(SECURE_TOKEN_KEY);
      if (secureToken) return secureToken;
    } catch {
      // Fall through to legacy migration check
    }
  }

  // One-time silent migration from legacy AsyncStorage
  try {
    const legacy = await AsyncStorage.getItem(LEGACY_ASYNC_TOKEN_KEY);
    if (!legacy) return null;
    const trimmed = legacy.trim();
    if (!trimmed) return null;

    if (secureAvailable) {
      try {
        await SecureStore.setItemAsync(SECURE_TOKEN_KEY, trimmed);
        await AsyncStorage.removeItem(LEGACY_ASYNC_TOKEN_KEY);
      } catch {
        // Keep legacy token intact if secure write failed
      }
    }
    return trimmed;
  } catch {
    return null;
  }
}

export async function setStoredAuthToken(token: string): Promise<void> {
  const trimmed = token.trim();
  if (!trimmed) {
    await clearStoredAuthToken();
    return;
  }

  if (await canUseSecureStore()) {
    await SecureStore.setItemAsync(SECURE_TOKEN_KEY, trimmed);
    await AsyncStorage.removeItem(LEGACY_ASYNC_TOKEN_KEY).catch(() => {});
  } else {
    await AsyncStorage.setItem(LEGACY_ASYNC_TOKEN_KEY, trimmed);
  }
}

export async function clearStoredAuthToken(): Promise<void> {
  if (await canUseSecureStore()) {
    await SecureStore.deleteItemAsync(SECURE_TOKEN_KEY).catch(() => {});
  }
  await AsyncStorage.removeItem(LEGACY_ASYNC_TOKEN_KEY).catch(() => {});
}
```

## Jest Mock Pattern (`jest.setup.ts`)

```ts
jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    isAvailableAsync: jest.fn(async () => true),
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      store.delete(key);
    }),
    __store: store,
  };
});
```
