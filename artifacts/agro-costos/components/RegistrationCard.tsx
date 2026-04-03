import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { CostRegistration, formatCurrency, CropType } from "@/lib/types";

interface Props {
  registration: CostRegistration;
  onPress: () => void;
}

export function RegistrationCard({ registration, onPress }: Props) {
  const colors = useColors();

  const date = new Date(registration.date);
  const dateStr = date.toLocaleDateString("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const cropTypeColors: Record<CropType, { bg: string; text: string }> = {
    permanente: { bg: "#e8f5e8", text: "#2d7a2d" },
    transitorio: { bg: "#fff8e1", text: "#c8a84b" },
  };
  const typeStyle = cropTypeColors[registration.cropType];

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={styles.row}>
        <View style={[styles.cropBadge, { backgroundColor: colors.primary + "15" }]}>
          <Ionicons name="leaf" size={18} color={colors.primary} />
        </View>
        <View style={styles.info}>
          <View style={styles.topRow}>
            <Text style={[styles.cropName, { color: colors.foreground }]} numberOfLines={1}>
              {registration.cropName}
            </Text>
            <View style={[styles.typePill, { backgroundColor: typeStyle.bg }]}>
              <Text style={[styles.typeText, { color: typeStyle.text }]}>
                {registration.cropType === "permanente" ? "Permanente" : "Transitorio"}
              </Text>
            </View>
          </View>
          <View style={styles.bottomRow}>
            <Text style={[styles.date, { color: colors.mutedForeground }]}>{dateStr}</Text>
            <View style={styles.indicators}>
              {registration.location && (
                <Ionicons name="location" size={12} color={colors.primary} />
              )}
              {registration.photos.length > 0 && (
                <View style={styles.photoBadge}>
                  <Ionicons name="camera" size={12} color={colors.mutedForeground} />
                  <Text style={[styles.photoCount, { color: colors.mutedForeground }]}>
                    {registration.photos.length}
                  </Text>
                </View>
              )}
              {!registration.synced && (
                <Ionicons name="cloud-offline-outline" size={12} color={colors.warning} />
              )}
            </View>
          </View>
        </View>
        <View style={styles.costSection}>
          <Text style={[styles.totalCost, { color: colors.primary }]}>
            {formatCurrency(registration.totalCost)}
          </Text>
          <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    padding: 14,
    marginBottom: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  cropBadge: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  info: { flex: 1, gap: 4 },
  topRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  cropName: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    flex: 1,
  },
  typePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 20,
  },
  typeText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  date: { fontSize: 12, fontFamily: "Inter_400Regular" },
  indicators: { flexDirection: "row", alignItems: "center", gap: 6 },
  photoBadge: { flexDirection: "row", alignItems: "center", gap: 2 },
  photoCount: { fontSize: 11, fontFamily: "Inter_500Medium" },
  costSection: { alignItems: "flex-end", gap: 4 },
  totalCost: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
  },
});
