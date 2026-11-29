// screens/NewEntryScreen.tsx
// The capture workflow:
//   1. "Take photo"  -> asks for CAMERA permission (only now, when needed)
//   2. photo taken   -> asks for foreground LOCATION permission and gets
//                       the current latitude/longitude
//   3. user writes a note and taps "Save entry"
//
// Permissions are requested at the moment each feature is first used, not
// when the app starts, so the user can see why each one is needed.

import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Image,
  Pressable,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import { JournalEntry } from '../types/JournalEntry';
import { savePhoto, deletePhoto } from '../utils/photoStorage';
import { formatCoordinate, formatTimestamp } from '../utils/format';
import Screen from '../components/Screen';
import ErrorMessage from '../components/ErrorMessage';

type NewEntryScreenProps = {
  onSave: (entry: JournalEntry) => Promise<void>;
  onCancel: () => void;
};

type Coordinates = { latitude: number; longitude: number };

export default function NewEntryScreen({ onSave, onCancel }: NewEntryScreenProps) {
  // Camera permission status and a function to request it.
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const [showCamera, setShowCamera] = useState(false);
  const [isTakingPicture, setIsTakingPicture] = useState(false);

  // Data for the entry being created.
  const [photoUri, setPhotoUri] = useState<string | null>(null); // temporary photo location
  const [capturedAt, setCapturedAt] = useState<string | null>(null); // ISO timestamp
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [note, setNote] = useState('');

  const [isLocating, setIsLocating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Error message to display, and whether it should offer "Open Settings".
  const [error, setError] = useState<string | null>(null);
  const [errorNeedsSettings, setErrorNeedsSettings] = useState(false);

  const showError = (message: string, needsSettings = false) => {
    setError(message);
    setErrorNeedsSettings(needsSettings);
  };

  const clearError = () => {
    setError(null);
    setErrorNeedsSettings(false);
  };

  // --- Step 1: open the camera (asking for permission if needed) ---
  const openCamera = async () => {
    clearError();

    let granted = cameraPermission?.granted ?? false;
    if (!granted) {
      const result = await requestCameraPermission();
      granted = result.granted;
    }

    if (!granted) {
      showError(
        'Camera access is needed to take a photo. You can turn it on for this app in your phone\'s Settings.',
        true
      );
      return;
    }

    setShowCamera(true);
  };

  // --- Step 2a: take the picture ---
  const takePicture = async () => {
    if (!cameraRef.current || isTakingPicture) {
      return;
    }

    setIsTakingPicture(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.7 });
      setPhotoUri(photo.uri);
      setCapturedAt(new Date().toISOString());
      setCoordinates(null);
      setShowCamera(false);
    } catch (e) {
      console.error('Take picture failed:', e);
      setShowCamera(false);
      showError("Couldn't take the photo. Please try again.");
      setIsTakingPicture(false);
      return;
    }
    setIsTakingPicture(false);

    // Now that there is a photo, get the location to go with it.
    await fetchLocation();
  };

  // --- Step 2b: get the current location (asking for permission if needed) ---
  const fetchLocation = async () => {
    clearError();
    setIsLocating(true);

    try {
      let permission = await Location.getForegroundPermissionsAsync();
      if (!permission.granted) {
        permission = await Location.requestForegroundPermissionsAsync();
      }

      if (!permission.granted) {
        showError(
          'Location access is needed to tag your entry with coordinates. You can turn it on for this app in your phone\'s Settings.',
          true
        );
        return;
      }

      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        showError('Location services are turned off. Turn them on in your phone\'s settings, then try again.', true);
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setCoordinates({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
    } catch (e) {
      console.error('Get location failed:', e);
      showError("Couldn't get your location. Check that location services are on, then try again.");
    } finally {
      setIsLocating(false);
    }
  };

  // Throw away the current photo and start over with the camera.
  const retakePhoto = () => {
    setPhotoUri(null);
    setCapturedAt(null);
    setCoordinates(null);
    openCamera();
  };

  // --- Step 3: save the entry ---
  const handleSave = async () => {
    if (!photoUri || !coordinates || !capturedAt) {
      return;
    }
    if (note.trim().length === 0) {
      showError('Please write a short note for this entry before saving.');
      return;
    }

    clearError();
    setIsSaving(true);

    let savedFileName: string | null = null;
    try {
      // Copy the photo from temporary storage into permanent storage.
      savedFileName = savePhoto(photoUri);

      const entry: JournalEntry = {
        id: `${Date.now()}`,
        photoFileName: savedFileName,
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
        note: note.trim(),
        createdAt: capturedAt,
      };

      // The parent saves the entry list and returns to the home screen.
      await onSave(entry);
    } catch (e) {
      console.error('Save failed:', e);
      // Don't leave an orphaned photo behind if saving the entry failed.
      if (savedFileName) {
        deletePhoto(savedFileName);
      }
      showError("Couldn't save your entry. Please try again.");
      setIsSaving(false);
    }
  };

  const canSave = photoUri !== null && coordinates !== null && !isSaving && !isLocating;

  // ----- Camera view (full screen) -----
  if (showCamera) {
    return (
      <View style={styles.cameraContainer}>
        <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" />

        <Pressable style={styles.cameraCancel} onPress={() => setShowCamera(false)}>
          <Text style={styles.cameraCancelText}>Cancel</Text>
        </Pressable>

        <View style={styles.shutterRow}>
          <Pressable
            style={[styles.shutterOuter, isTakingPicture && styles.shutterBusy]}
            onPress={takePicture}
            disabled={isTakingPicture}
            accessibilityLabel="Take photo"
          >
            <View style={styles.shutterInner} />
          </Pressable>
        </View>
      </View>
    );
  }

  // ----- Entry form -----
  return (
    <Screen>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.topRow}>
            <Text style={styles.heading}>New entry</Text>
            <Pressable onPress={onCancel} disabled={isSaving}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>

          {/* Photo */}
          {photoUri ? (
            <View>
              <Image source={{ uri: photoUri }} style={styles.preview} />
              <Pressable style={styles.secondaryButton} onPress={retakePhoto} disabled={isSaving}>
                <Text style={styles.secondaryButtonText}>Retake photo</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.photoPlaceholder}>
              <Text style={styles.placeholderText}>
                Take a photo to start your entry. You'll be asked for camera access the first time.
              </Text>
              <Pressable style={styles.primaryButton} onPress={openCamera}>
                <Text style={styles.primaryButtonText}>Take photo</Text>
              </Pressable>
            </View>
          )}

          {/* Location and timestamp (shown once there is a photo) */}
          {photoUri && (
            <View style={styles.infoBox}>
              <Text style={styles.infoLabel}>Location</Text>
              {isLocating ? (
                <View style={styles.row}>
                  <ActivityIndicator size="small" color="#4A55A2" />
                  <Text style={styles.infoText}>  Getting your location…</Text>
                </View>
              ) : coordinates ? (
                <>
                  <Text style={styles.infoText}>Latitude: {formatCoordinate(coordinates.latitude)}</Text>
                  <Text style={styles.infoText}>Longitude: {formatCoordinate(coordinates.longitude)}</Text>
                </>
              ) : (
                <Pressable style={styles.secondaryButton} onPress={fetchLocation}>
                  <Text style={styles.secondaryButtonText}>Get location</Text>
                </Pressable>
              )}

              {capturedAt && (
                <>
                  <Text style={[styles.infoLabel, styles.infoLabelSpaced]}>Taken</Text>
                  <Text style={styles.infoText}>{formatTimestamp(capturedAt)}</Text>
                </>
              )}
            </View>
          )}

          {/* Note */}
          <Text style={styles.fieldLabel}>Journal note</Text>
          <TextInput
            style={styles.noteInput}
            placeholder="What's happening here?"
            value={note}
            onChangeText={setNote}
            multiline
            editable={!isSaving}
          />

          {error && <ErrorMessage message={error} showSettingsButton={errorNeedsSettings} />}

          <Pressable
            style={[styles.primaryButton, styles.saveButton, !canSave && styles.buttonDisabled]}
            onPress={handleSave}
            disabled={!canSave}
          >
            {isSaving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>Save entry</Text>
            )}
          </Pressable>
          {photoUri && !coordinates && !isLocating && (
            <Text style={styles.hintText}>A location is needed before this entry can be saved.</Text>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  heading: { fontSize: 24, fontWeight: '800', color: '#1B1F3B' },
  cancelText: { color: '#4A55A2', fontWeight: '600', fontSize: 15 },

  photoPlaceholder: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
  },
  placeholderText: { color: '#777', textAlign: 'center', fontSize: 14, lineHeight: 20, marginBottom: 14 },
  preview: { width: '100%', height: 260, borderRadius: 14, backgroundColor: '#E6E8F0' },

  infoBox: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 16, marginTop: 14 },
  infoLabel: { fontSize: 12, fontWeight: '700', color: '#888', textTransform: 'uppercase', marginBottom: 4 },
  infoLabelSpaced: { marginTop: 12 },
  infoText: { fontSize: 15, color: '#1B1F3B', marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center' },

  fieldLabel: { fontSize: 14, fontWeight: '600', color: '#333', marginTop: 18, marginBottom: 6 },
  noteInput: {
    borderWidth: 1,
    borderColor: '#DADCE6',
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    minHeight: 90,
    textAlignVertical: 'top',
  },

  primaryButton: {
    backgroundColor: '#4A55A2',
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  primaryButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  saveButton: { marginTop: 18 },
  buttonDisabled: { opacity: 0.5 },
  secondaryButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#EEF0FB',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginTop: 10,
  },
  secondaryButtonText: { color: '#4A55A2', fontWeight: '600', fontSize: 14 },
  hintText: { color: '#777', fontSize: 12, textAlign: 'center', marginTop: 8 },

  // Camera screen
  cameraContainer: { flex: 1, backgroundColor: '#000000' },
  cameraCancel: { position: 'absolute', top: 56, left: 20, padding: 8 },
  cameraCancelText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  shutterRow: { position: 'absolute', bottom: 48, left: 0, right: 0, alignItems: 'center' },
  shutterOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterBusy: { opacity: 0.5 },
  shutterInner: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#FFFFFF' },
});
