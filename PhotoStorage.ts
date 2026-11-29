// utils/photoStorage.ts
//
// Photos taken with the camera first land in a temporary cache folder that
// the operating system can clear at any time. To make photos survive
// closing the app, we copy each one into the app's permanent document
// directory and remember just its file name.
//
// Uses the object-based expo-file-system API (File, Directory, Paths),
// which is the main API in Expo SDK 54 and newer.

import { Directory, File, Paths } from 'expo-file-system';

const PHOTO_FOLDER_NAME = 'journal-photos';

// Returns the photo folder, creating it the first time it is needed.
function getPhotoDirectory(): Directory {
  const directory = new Directory(Paths.document, PHOTO_FOLDER_NAME);
  if (!directory.exists) {
    directory.create();
  }
  return directory;
}

// Copies a temporary photo into permanent storage and returns the new
// file name (this is what gets saved in the journal entry).
export function savePhoto(temporaryUri: string): string {
  const fileName = `photo-${Date.now()}.jpg`;
  const source = new File(temporaryUri);
  const destination = new File(getPhotoDirectory(), fileName);
  source.copy(destination);
  return fileName;
}

// Rebuilds the full URI for a saved photo from its file name.
export function getPhotoUri(fileName: string): string {
  return new File(getPhotoDirectory(), fileName).uri;
}

// Deletes a saved photo. A failure here is logged but not thrown, because
// a leftover file is less harmful than blocking the user's action.
export function deletePhoto(fileName: string): void {
  try {
    const file = new File(getPhotoDirectory(), fileName);
    if (file.exists) {
      file.delete();
    }
  } catch (error) {
    console.warn('Could not delete photo file:', error);
  }
}
