import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
  Platform,
  ScrollView,
  TextInput,
  ActivityIndicator,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { GeoPhoto, generateId } from "@/lib/types";

interface Props {
  photos: GeoPhoto[];
  onChange: (photos: GeoPhoto[]) => void;
}

export function PhotoCapture({ photos, onChange }: Props) {
  const colors = useColors();
  const [loading, setLoading] = useState(false);
  const [cameraPermission, requestCameraPermission] = ImagePicker.useCameraPermissions();
  const [locationPermission, requestLocationPermission] = Location.useForegroundPermissions();

  async function getLocation(): Promise<Location.LocationObject | null> {
    if (Platform.OS === "web") return null;
    if (!locationPermission?.granted) {
      const res = await requestLocationPermission();
      if (!res.granted) return null;
    }
    try {
      return await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
    } catch {
      return null;
    }
  }

  async function takePhoto() {
    if (Platform.OS !== "web") {
      if (!cameraPermission?.granted) {
        const res = await requestCameraPermission();
        if (!res.granted) {
          Alert.alert("Permiso requerido", "Se necesita acceso a la cámara.");
          return;
        }
      }
    }

    setLoading(true);
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        quality: 0.7,
        allowsEditing: false,
      });

      if (result.canceled || !result.assets[0]) return;

      const asset = result.assets[0];
      const loc = await getLocation();

      const photo: GeoPhoto = {
        id: generateId(),
        uri: asset.uri,
        location: loc
          ? {
              latitude: loc.coords.latitude,
              longitude: loc.coords.longitude,
              altitude: loc.coords.altitude ?? undefined,
            }
          : { latitude: 0, longitude: 0 },
        timestamp: new Date().toISOString(),
        notes: "",
      };

      onChange([...photos, photo]);
    } finally {
      setLoading(false);
    }
  }

  async function pickFromGallery() {
    setLoading(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.7,
        allowsMultipleSelection: false,
      });

      if (result.canceled || !result.assets[0]) return;

      const asset = result.assets[0];
      const loc = await getLocation();

      const photo: GeoPhoto = {
        id: generateId(),
        uri: asset.uri,
        location: loc
          ? {
              latitude: loc.coords.latitude,
              longitude: loc.coords.longitude,
              altitude: loc.coords.altitude ?? undefined,
            }
          : { latitude: 0, longitude: 0 },
        timestamp: new Date().toISOString(),
        notes: "",
      };

      onChange([...photos, photo]);
    } finally {
      setLoading(false);
    }
  }

  function removePhoto(id: string) {
    onChange(photos.filter((p) => p.id !== id));
  }

  function updateNotes(id: string, notes: string) {
    onChange(photos.map((p) => (p.id === id ? { ...p, notes } : p)));
  }

  function hasLocation(photo: GeoPhoto): boolean {
    return photo.location.latitude !== 0 || photo.location.longitude !== 0;
  }

  return (
    <View style={styles.container}>
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: colors.primary }]}
          onPress={takePhoto}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Ionicons name="camera" size={18} color="#fff" />
          )}
          <Text style={styles.actionText}>Cámara</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: colors.secondary, borderWidth: 1.5, borderColor: colors.primary }]}
          onPress={pickFromGallery}
          disabled={loading}
        >
          <Ionicons name="image" size={18} color={colors.primary} />
          <Text style={[styles.actionText, { color: colors.primary }]}>Galería</Text>
        </TouchableOpacity>
      </View>

      {photos.length === 0 && (
        <View style={[styles.empty, { borderColor: colors.border }]}>
          <Ionicons name="camera-outline" size={28} color={colors.mutedForeground} />
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            Las fotos se geolocalizarán automáticamente con tu posición actual
          </Text>
        </View>
      )}

      {photos.map((photo) => (
        <View key={photo.id} style={[styles.photoCard, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.border }]}>
          <View style={styles.photoRow}>
            <Image source={{ uri: photo.uri }} style={styles.thumbnail} />
            <View style={styles.photoMeta}>
              <View style={styles.photoMetaRow}>
                <Ionicons
                  name={hasLocation(photo) ? "location" : "location-outline"}
                  size={13}
                  color={hasLocation(photo) ? colors.primary : colors.mutedForeground}
                />
                <Text style={[styles.metaText, { color: hasLocation(photo) ? colors.primary : colors.mutedForeground }]}>
                  {hasLocation(photo)
                    ? `${photo.location.latitude.toFixed(5)}, ${photo.location.longitude.toFixed(5)}`
                    : "Sin ubicación"}
                </Text>
              </View>
              <Text style={[styles.timestamp, { color: colors.mutedForeground }]}>
                {new Date(photo.timestamp).toLocaleString("es-CO")}
              </Text>
            </View>
            <TouchableOpacity onPress={() => removePhoto(photo.id)} style={styles.removeBtn}>
              <Ionicons name="close-circle" size={22} color={colors.destructive} />
            </TouchableOpacity>
          </View>
          <TextInput
            style={[styles.notesInput, { color: colors.foreground, borderColor: colors.border }]}
            value={photo.notes}
            onChangeText={(t) => updateNotes(photo.id, t)}
            placeholder="Nota sobre esta foto..."
            placeholderTextColor={colors.mutedForeground}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  actions: { flexDirection: "row", gap: 10 },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 10,
    gap: 8,
  },
  actionText: {
    color: "#fff",
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  empty: {
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderRadius: 10,
    padding: 20,
    alignItems: "center",
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  photoCard: {
    borderWidth: 1,
    overflow: "hidden",
    padding: 10,
    gap: 8,
  },
  photoRow: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  thumbnail: { width: 64, height: 64, borderRadius: 8 },
  photoMeta: { flex: 1, gap: 4 },
  photoMetaRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontSize: 11, fontFamily: "Inter_500Medium", flex: 1 },
  timestamp: { fontSize: 11, fontFamily: "Inter_400Regular" },
  removeBtn: { padding: 2 },
  notesInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
});
