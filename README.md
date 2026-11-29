# My Location Journal

A React Native / Expo app for photo-based journal entries. Each entry saves a photo, the GPS coordinates where it was taken, a note, and a timestamp. Everything is stored on the device and is still there after the app is closed and reopened.

## Features

| # | Requirement | Where |
|---|---|---|
| 1 | Home screen titled "My Location Journal" | `screens/HomeScreen.tsx` |
| 2 | Open the camera and capture a photo | `screens/NewEntryScreen.tsx` (`expo-camera`) |
| 3 | Camera and foreground-location permissions, asked when needed | `openCamera()` and `fetchLocation()` in `NewEntryScreen.tsx` |
| 4 | Show current latitude and longitude | `NewEntryScreen.tsx` (`expo-location`) |
| 5 | Text field for a note | `NewEntryScreen.tsx` |
| 6 | Save photo, coordinates, note, and timestamp | `handleSave()` in `NewEntryScreen.tsx`, `App.tsx` |
| 7 | Scrollable list of entries | `HomeScreen.tsx` (`FlatList`), `components/EntryCard.tsx` |
| 8 | Persist entries and photos | `utils/entryStorage.ts` (AsyncStorage), `utils/photoStorage.ts` (document directory) |
| 9 | Helpful error messages | `components/ErrorMessage.tsx` and the error handling in each screen |
| Extra | Delete an entry and its photo after a confirmation prompt | `confirmDelete()` in `HomeScreen.tsx` |

## Requirements

- Node.js (LTS) and npm
- The **Expo Go** app on a phone, or an Android emulator
- Expo SDK **54 or newer**. The photo storage code uses the object-based `expo-file-system` API (`File`, `Directory`, `Paths`) that became the main API in SDK 54. Creating the project with `create-expo-app@latest` gives you a new enough SDK.

## Setup

### Option A: Run this repository

```bash
git clone <your-repository-url>
cd LocationJournal
npm install
npx expo start
```

### Option B: Create the project from scratch

```bash
npx create-expo-app@latest LocationJournal --template blank-typescript
cd LocationJournal
npx expo install expo-camera expo-location expo-file-system @react-native-async-storage/async-storage
```

Then copy `App.tsx` and the `components/`, `screens/`, `types/`, and `utils/` folders into the project (replace the generated `App.tsx`), and add the permission messages below to `app.json`.

### Permission messages (`app.json`)

Add these plugins inside the `"expo"` object. They set the text the operating system shows in its permission prompts in development and production builds (Expo Go uses its own text).

```json
"plugins": [
  [
    "expo-camera",
    { "cameraPermission": "Allow My Location Journal to use the camera to take journal photos." }
  ],
  [
    "expo-location",
    { "locationWhenInUsePermission": "Allow My Location Journal to use your location to tag journal entries." }
  ]
]
```

## Run

```bash
npx expo start
```

Scan the QR code with Expo Go (Android) or the Camera app (iOS) on a phone on the same Wi-Fi network. The iOS Simulator has no camera, so use a physical iPhone for iOS, or an Android emulator with its virtual camera.

## How the permission flow works

| Permission | When it is requested | Why | If denied |
|---|---|---|---|
| Camera | When the user taps **Take photo** for the first time | A photo is needed to start an entry | A red message explains what is missing, with an **Open Settings** button |
| Location (while in use) | Right after the first photo is taken | Coordinates are saved with the entry | The same kind of message; the entry cannot be saved until a location is available, and **Get location** lets the user retry |

The app never asks for permissions at launch and never uses background location.

## Test steps

| Test | Steps | Expected result |
|---|---|---|
| Save an entry | Home > **New entry** > **Take photo**, allow permissions, wait for the coordinates, type a note, **Save entry** | Returns to Home with the new entry at the top (photo, note, timestamp, coordinates) |
| Persistence | Fully close the app (swipe it away), reopen it | The entry and its photo are still listed |
| Camera denied | Deny the camera prompt | Error message with **Open Settings**; no crash |
| Location denied | Deny the location prompt after taking a photo | Error message with **Open Settings**; Save stays disabled |
| Location services off | Turn off location in the phone settings, then take a photo | "Location services are turned off" message |
| Empty note | Leave the note blank and tap **Save entry** | "Please write a short note" message |
| Retake | Tap **Retake photo** | Camera opens again; the old photo and coordinates are discarded |
| Delete | Tap **Delete** on an entry, then **Cancel** | Entry stays |
| Delete | Tap **Delete**, then **Delete** in the prompt | Entry disappears, and stays gone after reopening |
| Empty list | Delete every entry | "No entries yet" message |

## Privacy

- **Everything stays on the device.** There is no server, no analytics, and no network requests. Entries are stored in AsyncStorage and photos in the app's private document directory.
- **Location is read once per entry**, only while the app is open, and only after the user takes a photo. Nothing is tracked in the background.
- **Permissions are explained and asked for in context**, and the app works normally if the user declines (the entry just can't be saved without them).
- **Deleting an entry also deletes its photo file.**
- **No personal data is in this repository.** Entries live on the device, not in the project folder.
- **Safe demos and screenshots:** use an Android emulator with a mock location (Extended controls > Location) or a well-known public landmark, and photograph something that isn't private. Avoid showing your home, workplace, or real coordinates in screenshots or videos.

## Project structure

```
LocationJournal/
├── App.tsx                      # Loads entries, switches screens, saves/deletes
├── screens/
│   ├── HomeScreen.tsx           # Title, New entry button, entry list, delete prompt
│   └── NewEntryScreen.tsx       # Camera, location, note, save
├── components/
│   ├── EntryCard.tsx            # One entry in the list
│   ├── ErrorMessage.tsx         # Error box with optional Open Settings button
│   └── Screen.tsx               # Safe-area wrapper
├── types/JournalEntry.ts        # Entry interface
└── utils/
    ├── entryStorage.ts          # AsyncStorage load/save
    ├── photoStorage.ts          # Copy/read/delete photo files
    └── format.ts                # Coordinate and timestamp formatting
```

## Design decisions

- **Photos are copied out of the cache.** The camera saves to a temporary folder the OS may clear, so each photo is copied to the document directory.
- **Only the file name is stored.** The app's folder path can change between updates on iOS, so the full path is rebuilt from the file name each time.
- **Entry timestamp = time of capture**, not the time the Save button was pressed.
- **Saving is all-or-nothing.** If saving the entry list fails after the photo was copied, the copied photo is deleted again.
- **New entries are blocked if the saved list failed to load**, so a new entry can't overwrite entries that are still in storage.
- **Simple screen switching with `useState`** instead of a navigation library, since the app has only two screens.

## Troubleshooting

- **"File is not exported" / `Directory` is undefined:** your Expo SDK is older than 54. Update the SDK or create a new project with `create-expo-app@latest`.
- **Camera shows a black screen on a simulator:** simulators often have no camera; use a physical device or an Android emulator with a virtual camera.
- **Permission prompt never appears again:** the system won't re-prompt after a permanent denial. Use the **Open Settings** button, or reinstall Expo Go.
