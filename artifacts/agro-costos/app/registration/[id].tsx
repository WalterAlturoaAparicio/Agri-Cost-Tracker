import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Image,
  Platform,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import {
  COST_STAGE_LABELS,
  CostBreakdown,
  formatCurrency,
} from "@/lib/types";

export default function RegistrationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { registrations, deleteRegistration } = useApp();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const reg = registrations.find((r) => r.id === id);

  if (!reg) {
    return (
      <View style={[styles.notFound, { backgroundColor: colors.background }]}>
        <Ionicons name="alert-circle" size={48} color={colors.mutedForeground} />
        <Text style={[styles.notFoundText, { color: colors.mutedForeground }]}>Registro no encontrado</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.backLink, { color: colors.primary }]}>Volver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  function handleDelete() {
    Alert.alert(
      "Eliminar registro",
      "¿Estás seguro? Esta acción no se puede deshacer.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            await deleteRegistration(reg.id);
            router.back();
          },
        },
      ]
    );
  }

  const stageColors: Record<keyof CostBreakdown, string> = {
    germinador: "#2d7a2d",
    vivero: "#c8a84b",
    preparacionTerreno: "#e74c3c",
    siembra: "#2980b9",
    cosecha: "#8e44ad",
    insumos: "#00838f",
  };

  const dateStr = new Date(reg.date).toLocaleDateString("es-CO", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const nonZeroStages = (Object.keys(COST_STAGE_LABELS) as (keyof CostBreakdown)[]).filter(
    (k) => reg.costs[k].unitCost > 0 || reg.costs[k].units > 0
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 8, backgroundColor: colors.headerBackground }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>{reg.cropName}</Text>
          <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn}>
            <Ionicons name="trash-outline" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
        <View style={styles.headerMeta}>
          <View style={[styles.typePill, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
            <Text style={styles.typePillText}>
              {reg.cropType === "permanente" ? "Permanente" : "Transitorio"}
            </Text>
          </View>
          <Text style={styles.dateText}>{dateStr}</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 30 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.totalCard, { backgroundColor: colors.primary, borderRadius: colors.radius }]}>
          <Text style={styles.totalLabel}>Costo Total Real</Text>
          <Text style={styles.totalValue}>{formatCurrency(reg.totalCost)}</Text>
          <View style={styles.syncRow}>
            <Ionicons
              name={reg.synced ? "cloud-done" : "cloud-offline-outline"}
              size={14}
              color="rgba(255,255,255,0.7)"
            />
            <Text style={styles.syncText}>
              {reg.synced ? "Sincronizado" : "Pendiente de sincronización"}
            </Text>
          </View>
        </View>

        {nonZeroStages.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Costos por etapa</Text>
            {nonZeroStages.map((key) => {
              const stage = reg.costs[key];
              const subtotal = stage.unitCost * stage.units;
              const pct = reg.totalCost > 0 ? (subtotal / reg.totalCost) * 100 : 0;
              return (
                <View
                  key={key}
                  style={[styles.stageCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}
                >
                  <View style={styles.stageHeader}>
                    <View style={[styles.stageDot, { backgroundColor: stageColors[key] }]} />
                    <Text style={[styles.stageName, { color: colors.foreground }]}>
                      {COST_STAGE_LABELS[key]}
                    </Text>
                    <Text style={[styles.stageSubtotal, { color: stageColors[key] }]}>
                      {formatCurrency(subtotal)}
                    </Text>
                  </View>
                  <View style={[styles.progressTrack, { backgroundColor: colors.muted }]}>
                    <View
                      style={[styles.progressFill, { width: `${pct}%`, backgroundColor: stageColors[key] }]}
                    />
                  </View>
                  <View style={styles.stageDetails}>
                    <Text style={[styles.stageDetail, { color: colors.mutedForeground }]}>
                      ${stage.unitCost.toLocaleString("es-CO")} × {stage.units} {stage.unitLabel}
                    </Text>
                    <Text style={[styles.stagePct, { color: colors.mutedForeground }]}>
                      {pct.toFixed(1)}%
                    </Text>
                  </View>
                  {stage.description ? (
                    <Text style={[styles.stageDesc, { color: colors.mutedForeground }]}>
                      {stage.description}
                    </Text>
                  ) : null}
                </View>
              );
            })}
          </View>
        )}

        {reg.location && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Ubicación</Text>
            <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
              <View style={styles.infoRow}>
                <Ionicons name="map" size={16} color={colors.primary} />
                <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>Modo</Text>
                <Text style={[styles.infoValue, { color: colors.foreground }]}>
                  {reg.location.mode === "point" ? "Punto GPS" : "Polígono del lote"}
                </Text>
              </View>
              {reg.location.mode === "point" && reg.location.point && (
                <View style={styles.infoRow}>
                  <Ionicons name="location" size={16} color={colors.primary} />
                  <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>Coordenadas</Text>
                  <Text style={[styles.infoValue, { color: colors.foreground }]}>
                    {reg.location.point.latitude.toFixed(6)}, {reg.location.point.longitude.toFixed(6)}
                  </Text>
                </View>
              )}
              {reg.location.mode === "polygon" && reg.location.polygon && (
                <View style={styles.infoRow}>
                  <Ionicons name="stats-chart" size={16} color={colors.primary} />
                  <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>Puntos</Text>
                  <Text style={[styles.infoValue, { color: colors.foreground }]}>
                    {reg.location.polygon.length} vértices
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {reg.photos.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
              Fotos ({reg.photos.length})
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.photoRow}>
                {reg.photos.map((photo) => (
                  <View key={photo.id} style={[styles.photoCard, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
                    <Image source={{ uri: photo.uri }} style={styles.photo} />
                    <View style={styles.photoMeta}>
                      {photo.location.latitude !== 0 && (
                        <View style={styles.photoGeoRow}>
                          <Ionicons name="location" size={11} color={colors.primary} />
                          <Text style={[styles.photoGeoText, { color: colors.primary }]}>
                            {photo.location.latitude.toFixed(4)}, {photo.location.longitude.toFixed(4)}
                          </Text>
                        </View>
                      )}
                      {photo.notes ? (
                        <Text style={[styles.photoNote, { color: colors.mutedForeground }]} numberOfLines={2}>
                          {photo.notes}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        )}

        {reg.notes ? (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Notas</Text>
            <View style={[styles.notesCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
              <Text style={[styles.notesText, { color: colors.foreground }]}>{reg.notes}</Text>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 10,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  backBtn: { padding: 4 },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
    textAlign: "center",
  },
  deleteBtn: { padding: 4 },
  headerMeta: { flexDirection: "row", alignItems: "center", gap: 10 },
  typePill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  typePillText: { fontSize: 12, fontFamily: "Inter_500Medium", color: "#fff" },
  dateText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)", flex: 1 },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 20 },
  totalCard: {
    padding: 20,
    alignItems: "center",
    gap: 4,
  },
  totalLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.8)" },
  totalValue: { fontSize: 32, fontFamily: "Inter_700Bold", color: "#fff" },
  syncRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 4 },
  syncText: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.7)" },
  section: { gap: 10 },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  stageCard: {
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  stageHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  stageDot: { width: 10, height: 10, borderRadius: 5 },
  stageName: { flex: 1, fontSize: 14, fontFamily: "Inter_600SemiBold" },
  stageSubtotal: { fontSize: 14, fontFamily: "Inter_700Bold" },
  progressTrack: { height: 4, borderRadius: 2, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 2 },
  stageDetails: { flexDirection: "row", justifyContent: "space-between" },
  stageDetail: { fontSize: 12, fontFamily: "Inter_400Regular" },
  stagePct: { fontSize: 12, fontFamily: "Inter_500Medium" },
  stageDesc: { fontSize: 12, fontFamily: "Inter_400Regular", fontStyle: "italic" },
  infoCard: { borderWidth: 1, padding: 14, gap: 12 },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  infoLabel: { fontSize: 13, fontFamily: "Inter_500Medium", flex: 1 },
  infoValue: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 2, textAlign: "right" },
  photoRow: { flexDirection: "row", gap: 12, paddingBottom: 4 },
  photoCard: { width: 180, overflow: "hidden" },
  photo: { width: 180, height: 130 },
  photoMeta: { padding: 8, gap: 4 },
  photoGeoRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  photoGeoText: { fontSize: 10, fontFamily: "Inter_500Medium" },
  photoNote: { fontSize: 11, fontFamily: "Inter_400Regular" },
  notesCard: { borderWidth: 1, padding: 14 },
  notesText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  notFound: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  notFoundText: { fontSize: 16, fontFamily: "Inter_500Medium" },
  backLink: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
