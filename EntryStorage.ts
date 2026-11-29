// utils/entryStorage.ts
//
// Saves and loads the list of journal entries with AsyncStorage, so the
// entries are still there after the app is closed and reopened.
//
// AsyncStorage only stores strings, so the array is converted to JSON text
// on the way in and parsed back on the way out. Errors are NOT caught
// here; the screens catch them and show a helpful message.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { JournalEntry } from '../types/JournalEntry';

const STORAGE_KEY = '@location_journal_entries';

// Returns the saved entries, or an empty list if nothing was saved yet.
export async function loadEntries(): Promise<JournalEntry[]> {
  const json = await AsyncStorage.getItem(STORAGE_KEY);
  return json ? (JSON.parse(json) as JournalEntry[]) : [];
}

// Overwrites the stored list with the given entries.
export async function saveEntries(entries: JournalEntry[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}
