# ReadIt

ReadIt is a React Native (Expo + TypeScript) Hacker News reader with a mocked auth flow, offline-aware feed behavior, and persistent bookmarks.

This project was built with a practical mobile architecture in mind: thin screens, state in Zustand stores, and side effects handled in hooks/services.

## What is implemented

- Email/password login with a mock token lifecycle
- Session bootstrap on app launch and automatic logout on token expiry
- Top stories feed with pull-to-refresh and pagination (20 per page)
- Offline indicator and cache-first behavior when network is unavailable
- Saved articles that persist locally and remain available offline
- Article detail screen using WebView for external links
- Reanimated feed row entrance animation with reduced-motion support
- Global UI error boundary fallback

## Demo credentials

- Email: `user@readit.dev`
- Password: `password123`

## Tech stack

- Expo SDK 52
- React Native 0.76
- TypeScript
- Zustand
- React Navigation (Native Stack)
- Axios
- AsyncStorage
- Expo Secure Store
- NetInfo
- Reanimated
- React Native WebView

## Project structure

```text
src/
  api/          Hacker News API client
  components/   reusable UI (rows, offline banner, error boundary)
  hooks/        view-facing orchestration hooks
  navigation/   typed route definitions
  screens/      Login, Feed, Saved, Detail
  services/     auth, network, and storage services
  store/        Zustand stores (auth + feed)
  theme/        colors, spacing, typography
  types/        shared API/domain types
  utils/        helpers (time formatting, etc.)
```

## How auth works (mocked)

- Credentials are validated against fixed values in `auth.service.ts`
- A simple structured token is created and stored
- On native: token is stored in Secure Store
- On web: token falls back to `localStorage`
- Token is validated during bootstrap and removed if expired
- App-level timer logs out the user when the session expiry time is reached

## Feed and offline behavior

- Feed uses HN top story IDs first, then fetches story details in parallel
- Initial online fetch runs after app hydration
- Pull-to-refresh reloads from API when online, or from cache when offline
- Pagination fetches the next 20 stories online; offline mode advances through cached IDs/items
- Feed cache and bookmarks are persisted via a storage service abstraction

## Run locally

### Requirements

- Node.js 20 LTS recommended
- npm

### Install

```bash
npm install
```

### Start

```bash
npm run start
```

Then run on:

- Expo Go
- Android emulator
- iOS simulator
- Web (`w` from Expo CLI)

## Useful scripts

- `npm run start` - start Expo dev server
- `npm run android` - open Android target
- `npm run ios` - open iOS target
- `npm run typecheck` - run TypeScript checks

## Notes and trade-offs

- Token format is intentionally simple and not cryptographically signed (assignment scope)
- AsyncStorage is wrapped behind a storage service to keep future storage swaps simple
- Feed state is normalized for predictable updates and smoother list rendering
