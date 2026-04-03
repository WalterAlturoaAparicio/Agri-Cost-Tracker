import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  FlatList,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { CostStage, UNIT_LABELS, formatCurrency } from "@/lib/types";

interface Props {
  label: string;
  value: CostStage;
  onChange: (stage: CostStage) => void;
  bgColor: string;
  accentColor: string;
  icon: keyof typeof Ionicons.glyphMap;
}

export function CostStageInput({ label, value, onChange, bgColor, accentColor, icon }: Props) {
  const colors = useColors();
  const [expanded, setExpanded] = useState(false);
  const [unitPickerVisible, setUnitPickerVisible] = useState(false);

  const subtotal = value.unitCost * value.units;

  function update(partial: Partial<CostStage>) {
    onChange({ ...value, ...partial });
  }

  return (
    <View style={[styles.container, { backgroundColor: bgColor, borderColor: accentColor }]}>
      <TouchableOpacity
        style={styles.header}
        onPress={() => setExpanded(!expanded)}
        activeOpacity={0.8}
      >
        <View style={[styles.iconBadge, { backgroundColor: accentColor }]}>
          <Ionicons name={icon} size={16} color="#fff" />
        </View>
        <View style={styles.headerText}>
          <Text style={[styles.stageLabel, { color: colors.foreground }]}>{label}</Text>
          {subtotal > 0 && (
            <Text style={[styles.subtotal, { color: accentColor }]}>
              {formatCurrency(subtotal)}
            </Text>
          )}
        </View>
        <Ionicons
          name={expanded ? "chevron-up" : "chevron-down"}
          size={18}
          color={accentColor}
        />
      </TouchableOpacity>

      {expanded && (
        <View style={styles.body}>
          <View style={styles.row}>
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>
                Costo / unidad
              </Text>
              <View style={[styles.inputWrap, { borderColor: accentColor + "60" }]}>
                <Text style={[styles.currency, { color: accentColor }]}>$</Text>
                <TextInput
                  style={[styles.input, { color: colors.foreground }]}
                  keyboardType="numeric"
                  value={value.unitCost > 0 ? String(value.unitCost) : ""}
                  onChangeText={(t) => update({ unitCost: parseFloat(t) || 0 })}
                  placeholder="0"
                  placeholderTextColor={colors.mutedForeground}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>Cantidad</Text>
              <View style={[styles.inputWrap, { borderColor: accentColor + "60" }]}>
                <TextInput
                  style={[styles.input, { color: colors.foreground }]}
                  keyboardType="numeric"
                  value={value.units > 0 ? String(value.units) : ""}
                  onChangeText={(t) => update({ units: parseFloat(t) || 0 })}
                  placeholder="0"
                  placeholderTextColor={colors.mutedForeground}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>Unidad</Text>
              <TouchableOpacity
                style={[styles.unitBtn, { borderColor: accentColor + "60" }]}
                onPress={() => setUnitPickerVisible(true)}
              >
                <Text style={[styles.unitText, { color: accentColor }]}>{value.unitLabel}</Text>
                <Ionicons name="chevron-down" size={12} color={accentColor} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={[styles.descRow]}>
            <TextInput
              style={[
                styles.descInput,
                { color: colors.foreground, borderColor: accentColor + "40" },
              ]}
              value={value.description}
              onChangeText={(t) => update({ description: t })}
              placeholder="Descripción (opcional)"
              placeholderTextColor={colors.mutedForeground}
              multiline
            />
          </View>

          {subtotal > 0 && (
            <View style={[styles.subtotalRow, { borderTopColor: accentColor + "30" }]}>
              <Text style={[styles.subtotalLabel, { color: colors.mutedForeground }]}>Subtotal</Text>
              <Text style={[styles.subtotalValue, { color: accentColor }]}>
                {formatCurrency(subtotal)}
              </Text>
            </View>
          )}
        </View>
      )}

      <Modal visible={unitPickerVisible} transparent animationType="fade">
        <TouchableOpacity
          style={styles.overlay}
          onPress={() => setUnitPickerVisible(false)}
          activeOpacity={1}
        >
          <View style={[styles.picker, { backgroundColor: colors.card }]}>
            <Text style={[styles.pickerTitle, { color: colors.foreground }]}>
              Seleccionar unidad
            </Text>
            <FlatList
              data={UNIT_LABELS}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.pickerItem,
                    item === value.unitLabel && { backgroundColor: accentColor + "20" },
                  ]}
                  onPress={() => {
                    update({ unitLabel: item });
                    setUnitPickerVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.pickerItemText,
                      { color: colors.foreground },
                      item === value.unitLabel && { color: accentColor, fontWeight: "600" },
                    ]}
                  >
                    {item}
                  </Text>
                  {item === value.unitLabel && (
                    <Ionicons name="checkmark" size={16} color={accentColor} />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    borderWidth: 1.5,
    marginBottom: 12,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 10,
  },
  iconBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  headerText: {
    flex: 1,
  },
  stageLabel: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  subtotal: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    marginTop: 1,
  },
  body: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    gap: 10,
  },
  row: {
    flexDirection: "row",
    gap: 8,
  },
  inputGroup: {
    flex: 1,
    gap: 4,
  },
  inputLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    height: 38,
  },
  currency: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    marginRight: 2,
  },
  input: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    padding: 0,
  },
  unitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    height: 38,
    gap: 4,
  },
  unitText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    flex: 1,
  },
  descRow: {},
  descInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    minHeight: 38,
  },
  subtotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 10,
    borderTopWidth: 1,
  },
  subtotalLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  subtotalValue: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
  },
  picker: {
    borderRadius: 16,
    padding: 16,
    width: "100%",
    maxHeight: 400,
  },
  pickerTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 12,
  },
  pickerItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 2,
  },
  pickerItemText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
});
