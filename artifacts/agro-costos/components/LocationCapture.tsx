import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import * as Location from "expo-location";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { GeoPoint, LocationMode, RegistrationLocation } from "@/lib/types";

interface Props {
  value?: RegistrationLocation;
  onChange: (loc: RegistrationLocation) => void;
}

export function LocationCapture({ value, onChange }: Props) {
  const colors = useColors();
  const [permission, requestPermission] = Location.useForegroundPermissions();
  const [mode, setMode] = useState<LocationMode>(value?.mode ?? "point");
  const [loading, setLoading] = useState(false);
  const [polygonPoints, setPolygonPoints] = useState<GeoPoint[]>(
    value?.polygon ?? []
  );
  const [pointLocation, setPointLocation] = useState<GeoPoint | undefined>(
    value?.point
  );

  function coordStr(pt: GeoPoint) {
    return `${pt.latitude.toFixed(6)}, ${pt.longitude.toFixed(6)}`;
  }

  async function getCurrentLocation(): Promise<GeoPoint | null> {
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) return null;
    }
    try {
      setLoading(true);
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      return {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        altitude: loc.coords.altitude ?? undefined,
      };
    } catch {
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function capturePoint() {
    const pt = await getCurrentLocation();
    if (!pt) {
      Alert.alert("Error", "No se pudo obtener la ubicación actual.");
      return;
    }
    setPointLocation(pt);
    onChange({ mode: "point", point: pt });
  }

  async function addPolygonPoint() {
    const pt = await getCurrentLocation();
    if (!pt) {
      Alert.alert("Error", "No se pudo obtener la ubicación actual.");
      return;
    }
    const updated = [...polygonPoints, pt];
    setPolygonPoints(updated);
    onChange({ mode: "polygon", polygon: updated });
  }

  function removePolygonPoint(index: number) {
    const updated = polygonPoints.filter((_, i) => i !== index);
    setPolygonPoints(updated);
    onChange({ mode: "polygon", polygon: updated });
  }

  function clearPolygon() {
    setPolygonPoints([]);
    onChange({ mode: "polygon", polygon: [] });
  }

  function switchMode(m: LocationMode) {
    setMode(m);
    if (m === "point") {
      onChange({ mode: "point", point: pointLocation });
    } else {
      onChange({ mode: "polygon", polygon: polygonPoints });
    }
  }

  if (Platform.OS === "web") {
    return (
      <View style={[styles.webFallback, { backgroundColor: colors.muted, borderRadius: colors.radius }]}>
        <Ionicons name="location-outline" size={24} color={colors.mutedForeground} />
        <Text style={[styles.webFallbackText, { color: colors.mutedForeground }]}>
          La captura de ubicación GPS está disponible en dispositivos móviles.
        </Text>
      </View>
    );
  }

  if (!permission) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!permission.granted && !permission.canAskAgain) {
    return (
      <View style={[styles.permDenied, { backgroundColor: colors.muted, borderRadius: colors.radius }]}>
        <Ionicons name="location-off" size={28} color={colors.mutedForeground} />
        <Text style={[styles.permText, { color: colors.mutedForeground }]}>
          Permiso de ubicación denegado. Habilítalo en Configuración.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={[styles.modeToggle, { backgroundColor: colors.muted }]}>
        {(["point", "polygon"] as LocationMode[]).map((m) => (
          <TouchableOpacity
            key={m}
            style={[
              styles.modeBtn,
              mode === m && { backgroundColor: colors.primary },
            ]}
            onPress={() => switchMode(m)}
          >
            <Ionicons
              name={m === "point" ? "location" : "map"}
              size={14}
              color={mode === m ? "#fff" : colors.mutedForeground}
            />
            <Text
              style={[
                styles.modeBtnText,
                { color: mode === m ? "#fff" : colors.mutedForeground },
              ]}
            >
              {m === "point" ? "Punto" : "Polígono"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {mode === "point" && (
        <View style={styles.pointSection}>
          <TouchableOpacity
            style={[styles.captureBtn, { backgroundColor: colors.primary }]}
            onPress={capturePoint}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Ionicons name="locate" size={18} color="#fff" />
            )}
            <Text style={styles.captureBtnText}>
              {loading ? "Obteniendo..." : pointLocation ? "Actualizar punto" : "Capturar punto GPS"}
            </Text>
          </TouchableOpacity>

          {pointLocation && (
            <View style={[styles.coordCard, { backgroundColor: colors.secondary, borderRadius: colors.radius }]}>
              <Ionicons name="location" size={16} color={colors.primary} />
              <View style={styles.coordText}>
                <Text style={[styles.coordLabel, { color: colors.mutedForeground }]}>Ubicación capturada</Text>
                <Text style={[styles.coordValue, { color: colors.foreground }]}>
                  {coordStr(pointLocation)}
                </Text>
                {pointLocation.altitude !== undefined && (
                  <Text style={[styles.coordAlt, { color: colors.mutedForeground }]}>
                    Alt: {pointLocation.altitude.toFixed(1)}m
                  </Text>
                )}
              </View>
              <TouchableOpacity onPress={() => {
                setPointLocation(undefined);
                onChange({ mode: "point" });
              }}>
                <Ionicons name="close-circle" size={20} color={colors.destructive} />
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {mode === "polygon" && (
        <View style={styles.polygonSection}>
          <View style={styles.polygonActions}>
            <TouchableOpacity
              style={[styles.captureBtn, { backgroundColor: colors.primary, flex: 1 }]}
              onPress={addPolygonPoint}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Ionicons name="add-circle" size={18} color="#fff" />
              )}
              <Text style={styles.captureBtnText}>
                {loading ? "Obteniendo..." : "Agregar punto"}
              </Text>
            </TouchableOpacity>
            {polygonPoints.length > 0 && (
              <TouchableOpacity
                style={[styles.clearBtn, { borderColor: colors.destructive }]}
                onPress={clearPolygon}
              >
                <Ionicons name="trash" size={16} color={colors.destructive} />
              </TouchableOpacity>
            )}
          </View>

          {polygonPoints.length > 0 && (
            <View style={[styles.polygonList, { backgroundColor: colors.secondary, borderRadius: colors.radius }]}>
              <View style={styles.polygonHeader}>
                <Ionicons name="map" size={14} color={colors.primary} />
                <Text style={[styles.polygonTitle, { color: colors.primary }]}>
                  {polygonPoints.length} punto{polygonPoints.length !== 1 ? "s" : ""}
                  {polygonPoints.length >= 3 ? " — polígono cerrado" : ""}
                </Text>
              </View>
              {polygonPoints.map((pt, i) => (
                <View key={i} style={styles.polygonPointRow}>
                  <View style={[styles.pointBadge, { backgroundColor: colors.primary }]}>
                    <Text style={styles.pointBadgeText}>{i + 1}</Text>
                  </View>
                  <Text style={[styles.coordValue, { color: colors.foreground, flex: 1, fontSize: 12 }]}>
                    {coordStr(pt)}
                  </Text>
                  <TouchableOpacity onPress={() => removePolygonPoint(i)}>
                    <Ionicons name="close" size={16} color={colors.destructive} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          {polygonPoints.length === 0 && (
            <View style={[styles.emptyPolygon, { borderColor: colors.border }]}>
              <Ionicons name="map-outline" size={24} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                Agrega al menos 3 puntos GPS caminando por el perímetro del cultivo
              </Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  center: { padding: 20, alignItems: "center" },
  modeToggle: {
    flexDirection: "row",
    borderRadius: 10,
    padding: 3,
    gap: 3,
  },
  modeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    borderRadius: 8,
    gap: 5,
  },
  modeBtnText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  pointSection: { gap: 10 },
  polygonSection: { gap: 10 },
  polygonActions: { flexDirection: "row", gap: 8 },
  captureBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    gap: 8,
  },
  captureBtnText: {
    color: "#fff",
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  clearBtn: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  coordCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    gap: 10,
  },
  coordText: { flex: 1 },
  coordLabel: { fontSize: 11, fontFamily: "Inter_500Medium" },
  coordValue: { fontSize: 13, fontFamily: "Inter_500Medium", marginTop: 2 },
  coordAlt: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  polygonList: { padding: 12, gap: 8 },
  polygonHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  polygonTitle: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  polygonPointRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  pointBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  pointBadgeText: { color: "#fff", fontSize: 10, fontFamily: "Inter_700Bold" },
  emptyPolygon: {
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
  webFallback: {
    padding: 20,
    alignItems: "center",
    gap: 10,
  },
  webFallbackText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  permDenied: {
    padding: 20,
    alignItems: "center",
    gap: 8,
  },
  permText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
});
