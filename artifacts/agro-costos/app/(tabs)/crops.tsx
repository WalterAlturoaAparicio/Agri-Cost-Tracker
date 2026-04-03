import React, { useState } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import { Crop, CropType } from "@/lib/types";

export default function CropsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { crops, addCrop, deleteCrop, registrations } = useApp();
  const [addVisible, setAddVisible] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<CropType>("permanente");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  async function handleAdd() {
    if (!name.trim()) return;
    await addCrop({ name: name.trim(), type });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setName("");
    setType("permanente");
    setAddVisible(false);
  }

  function handleDelete(crop: Crop) {
    const usedInRegs = registrations.filter((r) => r.cropId === crop.id).length;
    if (usedInRegs > 0) {
      Alert.alert(
        "No se puede eliminar",
        `Este cultivo tiene ${usedInRegs} registro${usedInRegs !== 1 ? "s" : ""} asociado${usedInRegs !== 1 ? "s" : ""}.`
      );
      return;
    }
    Alert.alert(
      "Eliminar cultivo",
      `¿Seguro que quieres eliminar "${crop.name}"?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: () => deleteCrop(crop.id),
        },
      ]
    );
  }

  const cropTypeColors: Record<CropType, { bg: string; text: string; border: string }> = {
    permanente: { bg: "#e8f5e8", text: "#2d7a2d", border: "#a5d6a7" },
    transitorio: { bg: "#fff8e1", text: "#c8a84b", border: "#ffe082" },
  };

  const countForCrop = (id: string) => registrations.filter((r) => r.cropId === id).length;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, backgroundColor: colors.headerBackground }]}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.headerTitle}>Cultivos</Text>
            <Text style={styles.headerSubtitle}>
              {crops.length} cultivo{crops.length !== 1 ? "s" : ""} registrados
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: "rgba(255,255,255,0.2)" }]}
            onPress={() => setAddVisible(true)}
          >
            <Ionicons name="add" size={22} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={crops}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, { paddingBottom: bottomPad + 20 }]}
        renderItem={({ item }) => {
          const tc = cropTypeColors[item.type];
          const count = countForCrop(item.id);
          return (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: tc.border, borderRadius: colors.radius }]}>
              <View style={[styles.cardLeft, { backgroundColor: tc.bg }]}>
                <Ionicons name="leaf" size={24} color={tc.text} />
              </View>
              <View style={styles.cardContent}>
                <Text style={[styles.cropName, { color: colors.foreground }]}>{item.name}</Text>
                <View style={styles.cardMeta}>
                  <View style={[styles.typePill, { backgroundColor: tc.bg }]}>
                    <Text style={[styles.typeText, { color: tc.text }]}>
                      {item.type === "permanente" ? "Permanente" : "Transitorio"}
                    </Text>
                  </View>
                  <Text style={[styles.countText, { color: colors.mutedForeground }]}>
                    {count} registro{count !== 1 ? "s" : ""}
                  </Text>
                  {item.isCustom && (
                    <View style={[styles.customBadge, { backgroundColor: colors.accent + "20" }]}>
                      <Text style={[styles.customText, { color: colors.accent }]}>Propio</Text>
                    </View>
                  )}
                </View>
              </View>
              {item.isCustom && (
                <TouchableOpacity
                  onPress={() => handleDelete(item)}
                  style={styles.deleteBtn}
                >
                  <Ionicons name="trash-outline" size={18} color={colors.destructive} />
                </TouchableOpacity>
              )}
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="leaf-outline" size={48} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Sin cultivos</Text>
          </View>
        }
        showsVerticalScrollIndicator={false}
      />

      <TouchableOpacity
        style={[styles.fab, { backgroundColor: colors.primary, bottom: bottomPad + 90 }]}
        onPress={() => setAddVisible(true)}
        activeOpacity={0.9}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      <Modal visible={addVisible} transparent animationType="slide">
        <TouchableOpacity style={styles.overlay} onPress={() => setAddVisible(false)} activeOpacity={1}>
          <View style={[styles.modal, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Nuevo cultivo</Text>
            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.foreground }]}
              value={name}
              onChangeText={setName}
              placeholder="Nombre del cultivo"
              placeholderTextColor={colors.mutedForeground}
              autoFocus
            />
            <View style={styles.typeRow}>
              {(["permanente", "transitorio"] as CropType[]).map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[
                    styles.typeBtn,
                    { borderColor: colors.border, backgroundColor: colors.muted },
                    type === t && { borderColor: colors.primary, backgroundColor: colors.primary + "15" },
                  ]}
                  onPress={() => setType(t)}
                >
                  <Text style={[styles.typeBtnText, { color: type === t ? colors.primary : colors.mutedForeground }]}>
                    {t === "permanente" ? "Permanente" : "Transitorio"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              style={[styles.saveBtn, { backgroundColor: name.trim() ? colors.primary : colors.muted }]}
              onPress={handleAdd}
              disabled={!name.trim()}
            >
              <Ionicons name="checkmark" size={18} color={name.trim() ? "#fff" : colors.mutedForeground} />
              <Text style={[styles.saveBtnText, { color: name.trim() ? "#fff" : colors.mutedForeground }]}>
                Agregar cultivo
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold", color: "#fff" },
  headerSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.7)", marginTop: 2 },
  addBtn: { padding: 10, borderRadius: 12, marginTop: 4 },
  list: { padding: 16, gap: 10 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    overflow: "hidden",
  },
  cardLeft: {
    width: 56,
    alignSelf: "stretch",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
  },
  cardContent: {
    flex: 1,
    padding: 14,
    gap: 6,
  },
  cropName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  cardMeta: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  typePill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 20 },
  typeText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  countText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  customBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 20 },
  customText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  deleteBtn: { padding: 14 },
  empty: { alignItems: "center", justifyContent: "center", padding: 40, gap: 12 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  fab: {
    position: "absolute",
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modal: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, gap: 14 },
  modalTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  input: { borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, fontFamily: "Inter_400Regular" },
  typeRow: { flexDirection: "row", gap: 10 },
  typeBtn: { flex: 1, alignItems: "center", borderWidth: 1.5, borderRadius: 10, paddingVertical: 12 },
  typeBtnText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  saveBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 14, borderRadius: 12, gap: 8 },
  saveBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
