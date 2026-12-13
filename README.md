# LibreRead

An Android ebook reader for public-domain books. It pulls the catalogue from
[Project Gutenberg](https://www.gutenberg.org) (through the Gutendex API), lets you
download books and read them offline, keeps your library and reading progress in sync
across devices, and has a small community feed for sharing quotes from what you're reading.

**[Download the APK](https://github.com/Judemoses123/libreread/releases/latest)** (Android, 64-bit ARM).

| Home | Book | Explore | Reader | Community |
|---|---|---|---|---|
| ![Home](docs/screenshots/home.jpg) | ![Book](docs/screenshots/book.jpg) | ![Explore](docs/screenshots/explore.jpg) | ![Reader](docs/screenshots/reader.jpg) | ![Community](docs/screenshots/community.jpg) |

```
mobile/   React Native app (Expo, expo-router)
server/   Node.js + Express API on MongoDB
```

## Features

- **Browse and search** the Gutenberg catalogue, filter by genre, and a daily "discover"
  shelf that rotates through themed categories.
- **Offline reading.** Downloaded books, their metadata and your reading position are
  stored on the device in SQLite. The app loads from local data first and syncs with the
  server when it's online. If a downloaded file goes missing, the book is marked as not
  downloaded instead of crashing the reader.
- **Library.** Save books to your library. Reading progress and the last
  chapter sync to the server for books in your library, so they follow you to another device.
- **Accounts.** Email and password, or Google sign-in. The API issues its own JWT either way.
- **Community feed.** Post a thought with a highlighted passage from a book, like and
  comment. The feed is ranked by engagement with a time decay
  (`(likes + 2 × comments + 1) / (hours since posted + 2)^1.8`), so new posts get a
  chance before older popular ones push them down.
- Help centre and an in-app bug report form.

## Stack

| | |
|---|---|
| App | React Native 0.81, Expo 54, expo-router, Redux Toolkit, expo-sqlite, react-native-webview |
| API | Node.js, Express 5, Mongoose, JWT, bcrypt, google-auth-library |
| Data | MongoDB, Gutendex for the book catalogue |

## Running the API

```
cd server
cp .env.example .env      # fill in MONGO_URI, JWT_SECRET, GOOGLE_WEB_CLIENT_ID
npm install
npm run dev
```

Or with Docker, which also starts MongoDB: `cd server && docker compose up -d` (it reads
the same `.env`).

### Endpoints

| | |
|---|---|
| `POST /auth/signup`, `/auth/login`, `/auth/google` | returns `{ accessToken, user }`; rate limited |
| `GET /auth/me` | current user |
| `GET /books`, `POST /books`, `PATCH /books/:gutenId`, `DELETE /books/:gutenId` | saved books |
| `PATCH /books/:gutenId/progress`, `GET /books/stats`, `GET /books/check/:gutenId` | progress and stats |
| `GET /posts`, `POST /posts`, `GET /posts/:id`, `DELETE /posts/:id` | community feed |
| `POST /posts/:id/like`, `GET /posts/:id/comments`, `POST /posts/:id/comments` | likes and comments |
| `GET /discovery/today` | today's themed shelf |
| `POST /support/report-bug` | bug reports from the app |

Everything except auth, discovery and bug reports needs `Authorization: Bearer <token>`.

## Running the app

The app uses native modules, so it runs as a development build, not in Expo Go.

```
cd mobile
cp .env.example .env      # EXPO_PUBLIC_API_URL, 10.0.2.2 is your PC from the Android emulator
npm install
npm run android
```

Two files are not in the repo:

- `google-services.json` from your Firebase project, only needed if you regenerate the
  `android/` folder with `expo prebuild`.
- The voice model for read-aloud, in `assets/models/tts/` (`model.onnx` and `tokens.txt`,
  a Piper VITS voice from sherpa-onnx's
  [tts-models release](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models)).
  The reader imports it, so the bundle won't build without it.
