import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { comprasApi } from "../services/api.service";
import type { TipoCompra, Roommate } from "../types/compras";
import { getSubfilters, hasSubfilters, isOtros } from "../constants/subfilters";
import { colors } from "../constants/theme";

function SectionLabel({ children }: { children: string }) {
  return (
    <Text
      style={{
        fontSize: 12,
        fontWeight: "600",
        color: colors.textMuted,
        textTransform: "uppercase",
        letterSpacing: 0.5,
        marginBottom: 8,
      }}
    >
      {children}
    </Text>
  );
}

function ChipSelector({
  options,
  selected,
  onSelect,
  getLabel,
  getId,
}: {
  options: any[];
  selected: string;
  onSelect: (id: string) => void;
  getLabel: (item: any) => string;
  getId: (item: any) => string;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }}>
      <View style={{ flexDirection: "row", paddingHorizontal: 16, gap: 8 }}>
        {options.map((item) => {
          const id = getId(item);
          const isActive = selected === id;
          return (
            <TouchableOpacity
              key={id}
              onPress={() => onSelect(id)}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 10,
                borderWidth: 1,
                backgroundColor: isActive ? colors.primary + "20" : colors.card,
                borderColor: isActive ? colors.primary : colors.cardBorder + "80",
              }}
            >
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: isActive ? "600" : "400",
                  color: isActive ? colors.primary : colors.textSecondary,
                }}
              >
                {getLabel(item)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </ScrollView>
  );
}

export default function NewExpenseScreen({
  navigation,
}: {
  navigation: { goBack: () => void };
}) {
  const insets = useSafeAreaInsets();
  const [tipos, setTipos] = useState<TipoCompra[]>([]);
  const [roommates, setRoommates] = useState<Roommate[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const [tipo, setTipo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [montoTotal, setMontoTotal] = useState("");
  const [isSolo, setIsSolo] = useState(true);
  // map: { [userId]: montoDeudor string }
  const [deudores, setDeudores] = useState<Record<string, string>>({});

  useEffect(() => {
    const load = async () => {
      try {
        const [tiposRes, usersRes] = await Promise.all([
          comprasApi.getTipos(),
          comprasApi.getUsuarios(),
        ]);
        if (tiposRes.success && tiposRes.data) setTipos(tiposRes.data);
        if (usersRes.success && usersRes.data) setRoommates(usersRes.data);
      } catch {
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const tipoDesc = tipos.find((t) => t._id === tipo)?.descripcion ?? "";
  const subfilters = getSubfilters(tipoDesc);
  const needsDesc = isOtros(tipoDesc) || !hasSubfilters(tipoDesc);

  const selectedIds = Object.keys(deudores);
  const montoTotalNum = parseFloat(montoTotal) || 0;
  const totalDeudado = selectedIds.reduce(
    (sum, id) => sum + (parseFloat(deudores[id]) || 0),
    0,
  );
  const deudoresValid =
    isSolo ||
    (selectedIds.length > 0 &&
      selectedIds.every(
        (id) => parseFloat(deudores[id]) > 0 && parseFloat(deudores[id]) <= montoTotalNum,
      ));

  const canSubmit =
    tipo &&
    montoTotal &&
    montoTotalNum > 0 &&
    (needsDesc ? descripcion.trim().length > 0 : descripcion.length > 0) &&
    deudoresValid;

  const toggleDeudor = (id: string) => {
    setDeudores((prev) => {
      const next = { ...prev };
      if (next[id] !== undefined) {
        delete next[id];
      } else {
        next[id] = "";
      }
      return next;
    });
  };

  const splitEqually = () => {
    if (selectedIds.length === 0 || montoTotalNum <= 0) return;
    // +1 para incluir la parte del acreedor
    const each = (montoTotalNum / (selectedIds.length + 1)).toFixed(2);
    setDeudores((prev) => {
      const next: Record<string, string> = {};
      Object.keys(prev).forEach((id) => { next[id] = each; });
      return next;
    });
  };

  const handleCreate = async () => {
    if (!canSubmit) return;
    setError("");
    setCreating(true);
    try {
      if (isSolo) {
        await comprasApi.create({
          descripcion: descripcion.trim(),
          montoTotal: montoTotalNum,
          montoDeudor: montoTotalNum,
          tipo,
        });
      } else {
        await comprasApi.createBatch({
          descripcion: descripcion.trim(),
          montoTotal: montoTotalNum,
          tipo,
          deudores: selectedIds.map((id) => ({
            deudorId: id,
            montoDeudor: parseFloat(deudores[id]),
          })),
        });
      }
      navigation.goBack();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error al crear gasto");
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.background,
        }}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <View
        style={{
          backgroundColor: colors.card,
          borderBottomWidth: 1,
          borderBottomColor: colors.cardBorder,
          paddingTop: insets.top + 10,
          paddingBottom: 12,
          paddingHorizontal: 16,
          flexDirection: "row",
          alignItems: "center",
        }}
      >
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          disabled={creating}
          style={{
            width: 34,
            height: 34,
            borderRadius: 17,
            backgroundColor: colors.cardBorder + "60",
            alignItems: "center",
            justifyContent: "center",
            marginRight: 12,
          }}
        >
          <Ionicons name="close" size={18} color={colors.textSecondary} />
        </TouchableOpacity>
        <Text style={{ flex: 1, fontSize: 15, fontWeight: "700", color: colors.text }}>
          Nuevo gasto
        </Text>
        <TouchableOpacity
          onPress={handleCreate}
          disabled={!canSubmit || creating}
          style={{
            backgroundColor: canSubmit ? colors.primary : colors.cardBorder,
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderRadius: 10,
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
          }}
        >
          {creating ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Ionicons name="checkmark" size={16} color={canSubmit ? "#fff" : colors.textMuted} />
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "600",
                  color: canSubmit ? "#fff" : colors.textMuted,
                }}
              >
                Guardar
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        behavior="padding"
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === "android" ? 20 : 0}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
          keyboardShouldPersistTaps="handled"
        >
          {error ? (
            <View
              style={{
                marginBottom: 16,
                borderRadius: 10,
                borderWidth: 1,
                paddingHorizontal: 14,
                paddingVertical: 10,
                borderColor: colors.error + "33",
                backgroundColor: colors.error + "15",
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
              }}
            >
              <Ionicons name="alert-circle-outline" size={16} color={colors.error} />
              <Text style={{ color: colors.error, fontSize: 13, flex: 1 }}>{error}</Text>
            </View>
          ) : null}

          {/* Tipo */}
          <View style={{ marginBottom: 20 }}>
            <SectionLabel>Categoría</SectionLabel>
            <ChipSelector
              options={tipos}
              selected={tipo}
              onSelect={(id) => { setTipo(id); setDescripcion(""); }}
              getLabel={(t) => t.descripcion}
              getId={(t) => t._id}
            />
          </View>

          {/* Descripción */}
          {tipo && (needsDesc || subfilters) && (
            <View style={{ marginBottom: 20 }}>
              <SectionLabel>Descripción</SectionLabel>
              {subfilters ? (
                <ChipSelector
                  options={subfilters.map((s) => ({ id: s, label: s }))}
                  selected={descripcion}
                  onSelect={setDescripcion}
                  getLabel={(s) => s.label}
                  getId={(s) => s.id}
                />
              ) : (
                <TextInput
                  value={descripcion}
                  onChangeText={setDescripcion}
                  placeholder="Describe el gasto"
                  placeholderTextColor={colors.textMuted}
                  style={{
                    height: 44,
                    borderRadius: 10,
                    borderWidth: 1,
                    paddingHorizontal: 12,
                    fontSize: 14,
                    color: colors.text,
                    backgroundColor: colors.inputBg,
                    borderColor: colors.cardBorder + "99",
                  }}
                />
              )}
            </View>
          )}

          {/* Monto total */}
          <View style={{ marginBottom: 20 }}>
            <SectionLabel>Monto total</SectionLabel>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: colors.inputBg,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: colors.cardBorder + "99",
                paddingHorizontal: 12,
              }}
            >
              <Text style={{ fontSize: 16, color: colors.textMuted, marginRight: 6 }}>$</Text>
              <TextInput
                value={montoTotal}
                onChangeText={setMontoTotal}
                placeholder="0.00"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
                style={{
                  flex: 1,
                  height: 44,
                  fontSize: 20,
                  fontWeight: "600",
                  color: colors.text,
                }}
              />
            </View>
          </View>

          {/* ¿Quién te debe? */}
          <View style={{ marginBottom: 20 }}>
            <SectionLabel>¿Quién te debe?</SectionLabel>

            {/* Mode toggle */}
            <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
              <TouchableOpacity
                onPress={() => { setIsSolo(true); setDeudores({}); }}
                style={{
                  flex: 1,
                  paddingVertical: 9,
                  borderRadius: 10,
                  borderWidth: 1,
                  alignItems: "center",
                  backgroundColor: isSolo ? colors.primary + "20" : colors.card,
                  borderColor: isSolo ? colors.primary : colors.cardBorder + "80",
                }}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "600",
                    color: isSolo ? colors.primary : colors.textSecondary,
                  }}
                >
                  Solo yo
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setIsSolo(false)}
                style={{
                  flex: 1,
                  paddingVertical: 9,
                  borderRadius: 10,
                  borderWidth: 1,
                  alignItems: "center",
                  flexDirection: "row",
                  justifyContent: "center",
                  gap: 5,
                  backgroundColor: !isSolo ? colors.primary + "20" : colors.card,
                  borderColor: !isSolo ? colors.primary : colors.cardBorder + "80",
                }}
              >
                <Ionicons
                  name="people-outline"
                  size={15}
                  color={!isSolo ? colors.primary : colors.textSecondary}
                />
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "600",
                    color: !isSolo ? colors.primary : colors.textSecondary,
                  }}
                >
                  Compartido
                </Text>
              </TouchableOpacity>
            </View>

            {!isSolo && (
              <View
                style={{
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: colors.cardBorder + "80",
                  backgroundColor: colors.card,
                  overflow: "hidden",
                }}
              >
                {roommates.length === 0 ? (
                  <View
                    style={{
                      padding: 16,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <Ionicons name="information-circle-outline" size={14} color={colors.textMuted} />
                    <Text style={{ fontSize: 12, color: colors.textMuted, flex: 1 }}>
                      Agrega amigos para poder compartir gastos.
                    </Text>
                  </View>
                ) : (
                  <>
                    {roommates.map((r, index) => {
                      const selected = deudores[r.id] !== undefined;
                      return (
                        <View
                          key={r.id}
                          style={{
                            borderTopWidth: index === 0 ? 0 : 1,
                            borderTopColor: colors.cardBorder + "50",
                          }}
                        >
                          <TouchableOpacity
                            onPress={() => toggleDeudor(r.id)}
                            style={{
                              flexDirection: "row",
                              alignItems: "center",
                              paddingHorizontal: 14,
                              paddingVertical: 12,
                              gap: 12,
                              backgroundColor: selected ? colors.primary + "10" : "transparent",
                            }}
                          >
                            {/* Checkbox */}
                            <View
                              style={{
                                width: 20,
                                height: 20,
                                borderRadius: 6,
                                borderWidth: 2,
                                borderColor: selected ? colors.primary : colors.cardBorder,
                                backgroundColor: selected ? colors.primary : "transparent",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              {selected && (
                                <Ionicons name="checkmark" size={12} color="#fff" />
                              )}
                            </View>
                            <Text
                              style={{
                                flex: 1,
                                fontSize: 14,
                                fontWeight: selected ? "600" : "400",
                                color: selected ? colors.text : colors.textSecondary,
                              }}
                            >
                              @{r.username}
                            </Text>
                            {selected && (
                              <View
                                style={{
                                  flexDirection: "row",
                                  alignItems: "center",
                                  backgroundColor: colors.inputBg,
                                  borderRadius: 8,
                                  borderWidth: 1,
                                  borderColor: colors.primary + "50",
                                  paddingHorizontal: 8,
                                  height: 34,
                                  gap: 4,
                                }}
                              >
                                <Text style={{ fontSize: 14, color: colors.textMuted }}>$</Text>
                                <TextInput
                                  value={deudores[r.id]}
                                  onChangeText={(v) =>
                                    setDeudores((prev) => ({ ...prev, [r.id]: v }))
                                  }
                                  placeholder="0"
                                  placeholderTextColor={colors.textMuted}
                                  keyboardType="decimal-pad"
                                  style={{
                                    width: 70,
                                    fontSize: 14,
                                    fontWeight: "600",
                                    color: colors.text,
                                    padding: 0,
                                  }}
                                />
                              </View>
                            )}
                          </TouchableOpacity>
                        </View>
                      );
                    })}

                    {/* Split equally button */}
                    {selectedIds.length >= 1 && montoTotalNum > 0 && (
                      <TouchableOpacity
                        onPress={splitEqually}
                        style={{
                          margin: 10,
                          paddingVertical: 10,
                          borderRadius: 10,
                          borderWidth: 1,
                          borderColor: colors.primary + "40",
                          alignItems: "center",
                          flexDirection: "row",
                          justifyContent: "center",
                          gap: 6,
                        }}
                      >
                        <Ionicons name="git-branch-outline" size={14} color={colors.primary} />
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: "600",
                            color: colors.primary,
                          }}
                        >
                          {selectedIds.length === 1
                            ? "Dividir en 2 (50/50)"
                            : `Dividir equitativamente (${selectedIds.length + 1} personas)`}
                        </Text>
                      </TouchableOpacity>
                    )}

                    {/* Total summary */}
                    {selectedIds.length > 0 && montoTotalNum > 0 && (
                      <View
                        style={{
                          flexDirection: "row",
                          justifyContent: "space-between",
                          alignItems: "center",
                          paddingHorizontal: 14,
                          paddingVertical: 10,
                          borderTopWidth: 1,
                          borderTopColor: colors.cardBorder + "50",
                          backgroundColor: colors.inputBg + "60",
                        }}
                      >
                        <Text style={{ fontSize: 12, color: colors.textMuted }}>
                          Total cobrado
                        </Text>
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: "700",
                            color:
                              totalDeudado > montoTotalNum
                                ? colors.error
                                : colors.success,
                            fontVariant: ["tabular-nums"],
                          }}
                        >
                          ${totalDeudado.toFixed(2)} / ${montoTotalNum.toFixed(2)}
                        </Text>
                      </View>
                    )}

                    {/* Warning if any amount exceeds total */}
                    {selectedIds.some(
                      (id) => parseFloat(deudores[id]) > montoTotalNum,
                    ) && (
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 6,
                          paddingHorizontal: 14,
                          paddingVertical: 8,
                          backgroundColor: colors.error + "10",
                        }}
                      >
                        <Ionicons name="warning-outline" size={14} color={colors.error} />
                        <Text style={{ fontSize: 12, color: colors.error, flex: 1 }}>
                          El monto de algún deudor supera el monto total
                        </Text>
                      </View>
                    )}
                  </>
                )}
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
