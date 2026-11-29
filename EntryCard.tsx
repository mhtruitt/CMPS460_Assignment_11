// components/EntryCard.tsx
// One saved journal entry in the list: photo, note, coordinates,
// timestamp, and a Delete button.

import React, { useMemo, useState } from 'react';
import { View, Text, Image, Pressable, StyleSheet } from 'react-native';
import { JournalEntry } from '../types/JournalEntry';
import { getPhotoUri } from '../utils/photoStorage';
import { formatCoordinate, formatTimestamp } from '../utils/format';

type EntryCardProps = {
  entry: JournalEntry;
  onDelete: (entry: JournalEntry) => void;
};

export default function EntryCard({ entry, onDelete }: EntryCardProps) {
  // If the photo file can't be loaded, show a placeholder instead of a
  // blank space.
  const [photoFailed, setPhotoFailed] = useState(false);

  // Build the photo's full URI from its saved file name (once per entry).
  const photoUri = useMemo(() => getPhotoUri(entry.photoFileName), [entry.photoFileName]);

  return (
    <View style={styles.card}>
      {photoFailed ? (
        <View style={[styles.photo, styles.photoMissing]}>
          <Text style={styles.photoMissingText}>Photo unavailable</Text>
        </View>
      ) : (
        <Image
          source={{ uri: photoUri }}
          style={styles.photo}
          onError={() => setPhotoFailed(true)}
        />
      )}

      <View style={styles.body}>
        <Text style={styles.note}>{entry.note}</Text>
        <Text style={styles.meta}>{formatTimestamp(entry.createdAt)}</Text>
        <Text style={styles.meta}>
          Lat {formatCoordinate(entry.latitude)}, Lon {formatCoordinate(entry.longitude)}
        </Text>

        <Pressable style={styles.deleteButton} onPress={() => onDelete(entry)}>
          <Text style={styles.deleteButtonText}>Delete</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  photo: { width: '100%', height: 200, backgroundColor: '#E6E8F0' },
  photoMissing: { alignItems: 'center', justifyContent: 'center' },
  photoMissingText: { color: '#888', fontSize: 13 },
  body: { padding: 14 },
  note: { fontSize: 16, color: '#1B1F3B', fontWeight: '600', marginBottom: 8 },
  meta: { fontSize: 12, color: '#777', marginBottom: 2 },
  deleteButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#FBEAEA',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginTop: 10,
  },
  deleteButtonText: { color: '#C0392B', fontWeight: '600', fontSize: 13 },
});
