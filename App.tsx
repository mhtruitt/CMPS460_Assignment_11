// App.tsx
//
// Root component. Owns the list of journal entries, loads them from
// storage when the app starts (so they persist across restarts), and
// switches between the Home screen and the New Entry screen.

import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { JournalEntry } from './types/JournalEntry';
import { loadEntries, saveEntries } from './utils/entryStorage';
import { deletePhoto } from './utils/photoStorage';
import HomeScreen from './screens/HomeScreen';
import NewEntryScreen from './screens/NewEntryScreen';

type ScreenName = 'home' | 'new';

export default function App() {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [screen, setScreen] = useState<ScreenName>('home');

  // Load saved entries once, when the app first opens.
  useEffect(() => {
    (async () => {
      try {
        const stored = await loadEntries();
        setEntries(stored);
      } catch (error) {
        console.error('Failed to load entries:', error);
        setLoadError("Couldn't load your saved entries. Close and reopen the app to try again.");
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  // Newest entry goes first. Errors are thrown on purpose so the New Entry
  // screen can show a message and keep the user's work.
  const handleSaveEntry = async (entry: JournalEntry) => {
    const updated = [entry, ...entries];
    await saveEntries(updated);
    setEntries(updated);
    setScreen('home');
  };

  // Remove the entry from storage first, then delete its photo file.
  const handleDeleteEntry = async (entry: JournalEntry) => {
    const updated = entries.filter((item) => item.id !== entry.id);
    await saveEntries(updated);
    setEntries(updated);
    deletePhoto(entry.photoFileName);
  };

  return (
    <>
      <StatusBar style="dark" />
      {screen === 'home' ? (
        <HomeScreen
          entries={entries}
          isLoading={isLoading}
          loadError={loadError}
          onNewEntry={() => setScreen('new')}
          onDeleteEntry={handleDeleteEntry}
        />
      ) : (
        <NewEntryScreen onSave={handleSaveEntry} onCancel={() => setScreen('home')} />
      )}
    </>
  );
}
