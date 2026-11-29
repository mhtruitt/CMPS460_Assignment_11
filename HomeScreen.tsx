// screens/HomeScreen.tsx
// The home screen: the app title, a "New entry" button, and a scrollable
// list of every saved entry. Also handles the confirmation prompt for
// deleting an entry (extra credit).

import React from 'react';
import { View, Text, Pressable, FlatList, ActivityIndicator, Alert, StyleSheet } from 'react-native';
import { JournalEntry } from '../types/JournalEntry';
import Screen from '../components/Screen';
import EntryCard from '../components/EntryCard';
import ErrorMessage from '../components/ErrorMessage';

type HomeScreenProps = {
  entries: JournalEntry[];
  isLoading: boolean;
  loadError: string | null;
  onNewEntry: () => void;
  onDeleteEntry: (entry: JournalEntry) => Promise<void>;
};

export default function HomeScreen({
  entries,
  isLoading,
  loadError,
  onNewEntry,
  onDeleteEntry,
}: HomeScreenProps) {
  // Ask before deleting. The entry and its photo are only removed if the
  // user taps "Delete" in the prompt.
  const confirmDelete = (entry: JournalEntry) => {
    Alert.alert(
      'Delete this entry?',
      'The entry and its photo will be removed from this device. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await onDeleteEntry(entry);
            } catch (error) {
              console.error('Delete failed:', error);
              Alert.alert('Delete failed', "Couldn't delete this entry. Please try again.");
            }
          },
        },
      ]
    );
  };

  // New entries are blocked if loading the saved list failed, so a new
  // entry can't accidentally overwrite entries that are still stored.
  const newEntryDisabled = isLoading || loadError !== null;

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.title}>My Location Journal</Text>
        <Text style={styles.subtitle}>
          {entries.length === 1 ? '1 entry' : `${entries.length} entries`}
        </Text>

        <Pressable
          style={[styles.newButton, newEntryDisabled && styles.newButtonDisabled]}
          onPress={onNewEntry}
          disabled={newEntryDisabled}
        >
          <Text style={styles.newButtonText}>New entry</Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#4A55A2" />
        </View>
      ) : loadError ? (
        <View style={styles.errorWrapper}>
          <ErrorMessage message={loadError} />
        </View>
      ) : (
        <FlatList
          data={entries}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <EntryCard entry={item} onDelete={confirmDelete} />}
          contentContainerStyle={styles.list}
          // Shown when there are no entries yet.
          ListEmptyComponent={
            <View style={styles.centered}>
              <Text style={styles.emptyTitle}>No entries yet</Text>
              <Text style={styles.emptyText}>
                Tap "New entry" to capture a photo, tag it with your location, and add a note.
              </Text>
            </View>
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  title: { fontSize: 28, fontWeight: '800', color: '#1B1F3B' },
  subtitle: { fontSize: 14, color: '#777', marginTop: 2, marginBottom: 14 },
  newButton: {
    backgroundColor: '#4A55A2',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  newButtonDisabled: { opacity: 0.5 },
  newButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  list: { padding: 20, flexGrow: 1 },
  centered: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48, paddingHorizontal: 24 },
  errorWrapper: { paddingHorizontal: 20 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#1B1F3B', marginBottom: 6 },
  emptyText: { fontSize: 14, color: '#777', textAlign: 'center', lineHeight: 20 },
});
