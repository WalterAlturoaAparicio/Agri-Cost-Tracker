import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
  Platform,
  Modal,
  FlatList,
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as Haptics from "expo-haptics";
import { KeyboardAwareScrollViewCompat } from "react-native-keyboard-controller";

import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import { CostStageInput } from "@/components/CostStageInput";
import { LocationCapture } from "@/components/LocationCapture";
import { PhotoCapture } from "@/components/PhotoCapture";
import {
  CostBreakdown,
  CostStage,
  CropType,
  GeoPhoto,
  RegistrationLocation,
  EMPTY_COST_BREAKDOWN,
  COST_STAGE_LABELS,
  formatCurrency,
  calculateTotalCost,
  generateId,
} from "@/lib/types";

type Step = "basic" | "costs" | "location" | "photos" | "summary";

const STEPS: { id: Step; label: string; icon: string }[] = [
  { id: "basic", label: "Cultivo", icon: "leaf" },
  { id: "costs", label: "Costos", icon: "calculator" },
  { id: "location", label: "Ubicación", icon: "location" },
  { id: "photos", label: "Fotos", icon: "camera" },
  { id: "summary", label: "Resumen", icon: "checkmark-circle" },
];

const STAGE_ICONS: Record<keyof CostBreakdown, string> = {
  germinador: "seedling" as any,
  vivero: "flower" as any,
  preparacionTerreno: "hammer",
  siembra: "nutrition" as any,
  cosecha: "basket",
  insumos: "flask",
} as any;

const STAGE_ICONS_FALLBACK: Record<keyof CostBreakdown, keyof typeof Ionicons.glyphMap> = {
  germinador: "leaf-outline",
  vivero: "flower-outline" as any,
  preparacionTerreno: "hammer-outline",
  siembra: "nutrition-outline" as any,
  cosecha: "basket-outline",
  insumos: "flask-outline",
} as any;

const STAGE_DISPLAY_ICONS: Record<keyof CostBreakdown, keyof typeof Ionicons.glyphMap> = {
  germinador: "leaf-outline",
  vivero: "color-palette-outline",
  preparacionTerreno: "hammer-outline",
  siembra: "sunny-outline",
  cosecha: "basket-outline",
  insumos: "flask-outline",
};

export default function NewRegistrationScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { addRegistration, addCrop, crops } = useApp();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const [step, setStep] = useState<Step>("basic");
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedCropId, setSelectedCropId] = useState("");
  const [cropType, setCropType] = useState<CropType>("permanente");
  const [cropSelectorVisible, setCropSelectorVisible] = useState(false);
  const [addCropVisible, setAddCropVisible] = useState(false);
  const [newCropName, setNewCropName] = useState("");
  const [newCropType, setNewCropType] = useState<CropType>("permanente");
  const [costs, setCosts] = useState<CostBreakdown>(EMPTY_COST_BREAKDOWN);
  const [location, setLocation] = useState<RegistrationLocation | undefined>();
  const [photos, setPhotos] = useState<GeoPhoto[]>([]);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const selectedCrop = crops.find((c) => c.id === selectedCropId);
  const totalCost = calculateTotalCost(costs);

  const stageColors: Record<keyof CostBreakdown, { bg: string; accent: string }> = {
    germinador: { bg: colors.stageBg1, accent: colors.stageAccent1 },
    vivero: { bg: colors.stageBg2, accent: colors.stageAccent2 },
    preparacionTerreno: { bg: colors.stageBg3, accent: colors.stageAccent3 },
    siembra: { bg: colors.stageBg4, accent: colors.stageAccent4 },
    cosecha: { bg: colors.stageBg5, accent: colors.stageAccent5 },
    insumos: { bg: colors.stageBg6, accent: colors.stageAccent6 },
  };

  function updateStage(key: keyof CostBreakdown, val: CostStage) {
    setCosts((prev) => ({ ...prev, [key]: val }));
  }

  async function handleAddCrop() {
    if (!newCropName.trim()) return;
    const crop = await addCrop({ name: newCropName.trim(), type: newCropType });
    setSelectedCropId(crop.id);
    setCropType(crop.type);
    setNewCropName("");
    setAddCropVisible(false);
    setCropSelectorVisible(false);
  }

  function canAdvance(): boolean {
    if (step === "basic") return !!selectedCropId;
    return true;
  }

  function goNext() {
    const idx = STEPS.findIndex((s) => s.id === step);
    if (idx < STEPS.length - 1) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setStep(STEPS[idx + 1].id);
    }
  }

  function goBack() {
    const idx = STEPS.findIndex((s) => s.id === step);
    if (idx > 0) {
      setStep(STEPS[idx - 1].id);
    } else {
      router.back();
    }
  }

  async function handleSave() {
    if (!selectedCrop) {
      Alert.alert("Error", "Selecciona un cultivo.");
      return;
    }
    setSaving(true);
    try {
      await addRegistration({
        date: date.toISOString().split("T")[0],
        cropId: selectedCrop.id,
        cropName: selectedCrop.name,
        cropType,
        costs,
        location,
        photos,
        notes,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/(tabs)/");
    } catch {
      Alert.alert("Error", "No se pudo guardar el registro. Inténtalo de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  const stepIdx = STEPS.findIndex((s) => s.id === step);
  const progress = (stepIdx + 1) / STEPS.length;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 8, backgroundColor: colors.headerBackground }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={goBack} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Nuevo Registro</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={[styles.progressBar, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
          <View style={[styles.progressFill, { width: `${progress * 100}%`, backgroundColor: colors.accent }]} />
        </View>
        <View style={styles.stepIndicators}>
          {STEPS.map((s, i) => (
            <TouchableOpacity
              key={s.id}
              onPress={() => {
                if (i <= stepIdx || i === stepIdx + 1) setStep(s.id);
              }}
              style={styles.stepDot}
            >
              <View
                style={[
                  styles.stepDotInner,
                  i < stepIdx && { backgroundColor: colors.accent },
                  i === stepIdx && { backgroundColor: "#fff" },
                  i > stepIdx && { backgroundColor: "rgba(255,255,255,0.2)" },
                ]}
              >
                <Ionicons
                  name={s.icon as keyof typeof Ionicons.glyphMap}
                  size={12}
                  color={i === stepIdx ? colors.primary : i < stepIdx ? colors.primary : "rgba(255,255,255,0.6)"}
                />
              </View>
              <Text style={[styles.stepLabel, { color: i === stepIdx ? "#fff" : "rgba(255,255,255,0.5)" }]}>
                {s.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <KeyboardAwareScrollViewCompat
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPad + 100 }]}
        keyboardShouldPersistTaps="handled"
        bottomOffset={20}
        showsVerticalScrollIndicator={false}
      >
        {step === "basic" && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Información básica</Text>

            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Fecha</Text>
            <TouchableOpacity
              style={[styles.field, { borderColor: colors.border, backgroundColor: colors.card }]}
              onPress={() => setShowDatePicker(true)}
            >
              <Ionicons name="calendar" size={18} color={colors.primary} />
              <Text style={[styles.fieldText, { color: colors.foreground }]}>
                {date.toLocaleDateString("es-CO", { day: "2-digit", month: "long", year: "numeric" })}
              </Text>
              <Ionicons name="chevron-down" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>

            {showDatePicker && (
              <DateTimePicker
                value={date}
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onChange={(_, d) => {
                  setShowDatePicker(Platform.OS === "ios");
                  if (d) setDate(d);
                }}
                maximumDate={new Date()}
              />
            )}

            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Cultivo</Text>
            <TouchableOpacity
              style={[styles.field, { borderColor: selectedCropId ? colors.primary : colors.border, backgroundColor: colors.card }]}
              onPress={() => setCropSelectorVisible(true)}
            >
              <Ionicons name="leaf" size={18} color={selectedCrop ? colors.primary : colors.mutedForeground} />
              <Text style={[styles.fieldText, { color: selectedCrop ? colors.foreground : colors.mutedForeground }]}>
                {selectedCrop ? selectedCrop.name : "Seleccionar cultivo..."}
              </Text>
              <Ionicons name="chevron-down" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>

            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Tipo de cultivo</Text>
            <View style={styles.typeRow}>
              {(["permanente", "transitorio"] as CropType[]).map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[
                    styles.typeBtn,
                    { borderColor: colors.border, backgroundColor: colors.card },
                    cropType === t && { borderColor: colors.primary, backgroundColor: colors.primary + "15" },
                  ]}
                  onPress={() => setCropType(t)}
                >
                  <Ionicons
                    name={t === "permanente" ? "tree-outline" : "calendar-outline" as any}
                    size={18}
                    color={cropType === t ? colors.primary : colors.mutedForeground}
                  />
                  <Text style={[styles.typeBtnText, { color: cropType === t ? colors.primary : colors.mutedForeground }]}>
                    {t === "permanente" ? "Permanente" : "Transitorio"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Notas (opcional)</Text>
            <TextInput
              style={[styles.notesInput, { borderColor: colors.border, backgroundColor: colors.card, color: colors.foreground }]}
              value={notes}
              onChangeText={setNotes}
              placeholder="Observaciones generales..."
              placeholderTextColor={colors.mutedForeground}
              multiline
              numberOfLines={3}
            />
          </View>
        )}

        {step === "costs" && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Costos por etapa</Text>
            <Text style={[styles.sectionSubtitle, { color: colors.mutedForeground }]}>
              Ingresa el costo unitario y la cantidad para cada etapa del cultivo
            </Text>

            {(Object.keys(COST_STAGE_LABELS) as (keyof CostBreakdown)[]).map((key) => (
              <CostStageInput
                key={key}
                label={COST_STAGE_LABELS[key]}
                value={costs[key]}
                onChange={(val) => updateStage(key, val)}
                bgColor={stageColors[key].bg}
                accentColor={stageColors[key].accent}
                icon={STAGE_DISPLAY_ICONS[key]}
              />
            ))}

            {totalCost > 0 && (
              <View style={[styles.totalCard, { backgroundColor: colors.primary, borderRadius: colors.radius }]}>
                <Text style={styles.totalLabel}>Costo Total Real</Text>
                <Text style={styles.totalValue}>{formatCurrency(totalCost)}</Text>
              </View>
            )}
          </View>
        )}

        {step === "location" && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Ubicación del cultivo</Text>
            <Text style={[styles.sectionSubtitle, { color: colors.mutedForeground }]}>
              Registra la ubicación con GPS. Puedes capturar un punto central o el polígono del lote.
            </Text>
            <LocationCapture
              value={location}
              onChange={setLocation}
            />
          </View>
        )}

        {step === "photos" && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Fotos geolocalizadas</Text>
            <Text style={[styles.sectionSubtitle, { color: colors.mutedForeground }]}>
              Toma fotos del cultivo. Cada foto se guardará con su ubicación GPS automáticamente.
            </Text>
            <PhotoCapture photos={photos} onChange={setPhotos} />
          </View>
        )}

        {step === "summary" && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Resumen del registro</Text>

            <View style={[styles.summaryCard, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.border }]}>
              <View style={styles.summaryRow}>
                <Ionicons name="calendar" size={16} color={colors.primary} />
                <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Fecha</Text>
                <Text style={[styles.summaryValue, { color: colors.foreground }]}>
                  {date.toLocaleDateString("es-CO", { day: "2-digit", month: "long", year: "numeric" })}
                </Text>
              </View>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <View style={styles.summaryRow}>
                <Ionicons name="leaf" size={16} color={colors.primary} />
                <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Cultivo</Text>
                <Text style={[styles.summaryValue, { color: colors.foreground }]}>
                  {selectedCrop?.name ?? "—"}
                </Text>
              </View>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <View style={styles.summaryRow}>
                <Ionicons name="information-circle" size={16} color={colors.primary} />
                <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Tipo</Text>
                <Text style={[styles.summaryValue, { color: colors.foreground }]}>
                  {cropType === "permanente" ? "Permanente" : "Transitorio"}
                </Text>
              </View>
            </View>

            <Text style={[styles.subsectionTitle, { color: colors.foreground }]}>Costos por etapa</Text>
            {(Object.keys(COST_STAGE_LABELS) as (keyof CostBreakdown)[]).map((key) => {
              const stage = costs[key];
              const subtotal = stage.unitCost * stage.units;
              if (subtotal === 0) return null;
              return (
                <View key={key} style={[styles.costSummaryRow, { borderBottomColor: colors.border }]}>
                  <View style={[styles.stageDot, { backgroundColor: stageColors[key].accent }]} />
                  <Text style={[styles.costLabel, { color: colors.foreground }]}>
                    {COST_STAGE_LABELS[key]}
                  </Text>
                  <Text style={[styles.costValue, { color: stageColors[key].accent }]}>
                    {formatCurrency(subtotal)}
                  </Text>
                </View>
              );
            })}

            <View style={[styles.totalCard, { backgroundColor: colors.primary, borderRadius: colors.radius }]}>
              <Text style={styles.totalLabel}>Costo Total Real</Text>
              <Text style={styles.totalValue}>{formatCurrency(totalCost)}</Text>
            </View>

            {location && (
              <View style={[styles.infoChip, { backgroundColor: colors.secondary }]}>
                <Ionicons name="location" size={14} color={colors.primary} />
                <Text style={[styles.infoChipText, { color: colors.primary }]}>
                  {location.mode === "point" ? "Punto GPS capturado" : `Polígono con ${location.polygon?.length ?? 0} puntos`}
                </Text>
              </View>
            )}

            {photos.length > 0 && (
              <View style={[styles.infoChip, { backgroundColor: colors.secondary }]}>
                <Ionicons name="camera" size={14} color={colors.primary} />
                <Text style={[styles.infoChipText, { color: colors.primary }]}>
                  {photos.length} foto{photos.length !== 1 ? "s" : ""} geolocalizadas
                </Text>
              </View>
            )}
          </View>
        )}
      </KeyboardAwareScrollViewCompat>

      <View style={[styles.footer, { backgroundColor: colors.background, paddingBottom: bottomPad + 90, borderTopColor: colors.border }]}>
        {step === "summary" ? (
          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: colors.primary }]}
            onPress={handleSave}
            disabled={saving}
          >
            <Ionicons name={saving ? "time" : "checkmark-circle"} size={20} color="#fff" />
            <Text style={styles.saveBtnText}>{saving ? "Guardando..." : "Guardar Registro"}</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: canAdvance() ? colors.primary : colors.muted }]}
            onPress={goNext}
            disabled={!canAdvance()}
          >
            <Text style={[styles.saveBtnText, { color: canAdvance() ? "#fff" : colors.mutedForeground }]}>
              Continuar
            </Text>
            <Ionicons name="arrow-forward" size={18} color={canAdvance() ? "#fff" : colors.mutedForeground} />
          </TouchableOpacity>
        )}
      </View>

      <Modal visible={cropSelectorVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modal, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>Seleccionar cultivo</Text>
              <TouchableOpacity onPress={() => setCropSelectorVisible(false)}>
                <Ionicons name="close" size={24} color={colors.foreground} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={crops}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.cropItem,
                    { borderBottomColor: colors.border },
                    item.id === selectedCropId && { backgroundColor: colors.primary + "10" },
                  ]}
                  onPress={() => {
                    setSelectedCropId(item.id);
                    setCropType(item.type);
                    setCropSelectorVisible(false);
                  }}
                >
                  <Ionicons name="leaf" size={18} color={item.id === selectedCropId ? colors.primary : colors.mutedForeground} />
                  <Text style={[styles.cropItemText, { color: colors.foreground }]}>{item.name}</Text>
                  {item.isCustom && (
                    <View style={[styles.customBadge, { backgroundColor: colors.accent + "20" }]}>
                      <Text style={[styles.customBadgeText, { color: colors.accent }]}>Custom</Text>
                    </View>
                  )}
                  {item.id === selectedCropId && (
                    <Ionicons name="checkmark" size={18} color={colors.primary} />
                  )}
                </TouchableOpacity>
              )}
              ListFooterComponent={
                <TouchableOpacity
                  style={[styles.addCropBtn, { borderColor: colors.primary }]}
                  onPress={() => setAddCropVisible(true)}
                >
                  <Ionicons name="add-circle" size={18} color={colors.primary} />
                  <Text style={[styles.addCropText, { color: colors.primary }]}>Agregar nuevo cultivo</Text>
                </TouchableOpacity>
              }
            />
          </View>
        </View>
      </Modal>

      <Modal visible={addCropVisible} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} onPress={() => setAddCropVisible(false)} activeOpacity={1}>
          <View style={[styles.addCropModal, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.foreground, marginBottom: 16 }]}>Nuevo cultivo</Text>
            <TextInput
              style={[styles.addCropInput, { borderColor: colors.border, color: colors.foreground }]}
              value={newCropName}
              onChangeText={setNewCropName}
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
                    { borderColor: colors.border, backgroundColor: colors.muted, flex: 1 },
                    newCropType === t && { borderColor: colors.primary, backgroundColor: colors.primary + "15" },
                  ]}
                  onPress={() => setNewCropType(t)}
                >
                  <Text style={[styles.typeBtnText, { color: newCropType === t ? colors.primary : colors.mutedForeground }]}>
                    {t === "permanente" ? "Permanente" : "Transitorio"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              style={[styles.saveBtn, { backgroundColor: newCropName.trim() ? colors.primary : colors.muted }]}
              onPress={handleAddCrop}
              disabled={!newCropName.trim()}
            >
              <Text style={[styles.saveBtnText, { color: newCropName.trim() ? "#fff" : colors.mutedForeground }]}>
                Agregar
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
    paddingBottom: 12,
    gap: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backBtn: { padding: 4 },
  headerTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  progressBar: {
    height: 3,
    borderRadius: 2,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 2,
  },
  stepIndicators: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  stepDot: { alignItems: "center", gap: 4 },
  stepDotInner: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  stepLabel: { fontSize: 10, fontFamily: "Inter_500Medium" },
  scroll: { flex: 1 },
  scrollContent: { padding: 16 },
  section: { gap: 12 },
  sectionTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  sectionSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  subsectionTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", marginTop: 4 },
  fieldLabel: { fontSize: 12, fontFamily: "Inter_500Medium", marginBottom: -4 },
  field: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 10,
  },
  fieldText: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  typeRow: { flexDirection: "row", gap: 10 },
  typeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderRadius: 10,
    paddingVertical: 12,
    gap: 6,
  },
  typeBtnText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  notesInput: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    minHeight: 80,
    textAlignVertical: "top",
  },
  totalCard: {
    padding: 16,
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  totalLabel: { fontSize: 12, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.8)" },
  totalValue: { fontSize: 26, fontFamily: "Inter_700Bold", color: "#fff" },
  summaryCard: {
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  summaryRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  summaryLabel: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium" },
  summaryValue: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  divider: { height: 1 },
  costSummaryRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    gap: 10,
    borderBottomWidth: 1,
  },
  stageDot: { width: 8, height: 8, borderRadius: 4 },
  costLabel: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular" },
  costValue: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  infoChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 8,
  },
  infoChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  saveBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#fff" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modal: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  cropItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  cropItemText: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  customBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 20 },
  customBadgeText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  addCropBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    gap: 10,
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 14,
    marginTop: 12,
  },
  addCropText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  addCropModal: {
    margin: 32,
    borderRadius: 16,
    padding: 20,
    gap: 12,
  },
  addCropInput: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
});
