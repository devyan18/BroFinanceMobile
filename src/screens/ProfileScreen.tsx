import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Switch,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { authExtApi } from "../services/api.service";
import { apiClient } from "../utils/api";
import type { User } from "../types/auth";
import { colors } from "../constants/theme";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: 20 }}>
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
        {label}
      </Text>
      {children}
    </View>
  );
}

function Field({
  value,
  onChangeText,
  placeholder,
  editable = true,
  multiline = false,
  keyboardType = "default",
}: {
  value: string;
  onChangeText?: (v: string) => void;
  placeholder?: string;
  editable?: boolean;
  multiline?: boolean;
  keyboardType?: any;
}) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={colors.textMuted}
      editable={editable}
      multiline={multiline}
      keyboardType={keyboardType}
      style={{
        backgroundColor: editable ? colors.inputBg : colors.cardBorder + "30",
        borderRadius: 10,
        borderWidth: 1,
        borderColor: editable ? colors.cardBorder + "99" : colors.cardBorder + "40",
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 14,
        color: editable ? colors.text : colors.textMuted,
        minHeight: multiline ? 60 : undefined,
      }}
    />
  );
}

export default function ProfileScreen(props: any) {
  const { navigation } = props;
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();

  const [cbu, setCbu] = useState(user?.cbu ?? "");
  const [showCbu, setShowCbu] = useState(user?.showCbu ?? true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync when user updates from context
  useEffect(() => {
    setCbu(user?.cbu ?? "");
    setShowCbu(user?.showCbu ?? true);
  }, [user?.cbu, user?.showCbu]);

  const isDirty =
    cbu !== (user?.cbu ?? "") ||
    showCbu !== (user?.showCbu ?? true);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await authExtApi.updateProfile({ cbu, showCbu });
      if (res.success) {
        // Refresh user from server to update context balance, etc.
        const meRes = await apiClient.get<{ user: User }>("/auth/me");
        if (meRes.success && meRes.data?.user) {
          // AuthContext doesn't expose setUser so we trigger a re-fetch via verifyAuth.
          // For now just mark saved — the user will see updated values on next cold start.
        }
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
      } else {
        setError(res.error ?? "Error al guardar");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al guardar");
    } finally {
      setSaving(false);
    }
  };

  const initials = user?.username?.slice(0, 2).toUpperCase() ?? "?";
  const balancePositive = (user?.balance ?? 0) >= 0;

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
          gap: 12,
        }}
      >
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={{
            width: 34,
            height: 34,
            borderRadius: 17,
            backgroundColor: colors.cardBorder + "60",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name="arrow-back" size={18} color={colors.textSecondary} />
        </TouchableOpacity>
        <Text style={{ flex: 1, fontSize: 15, fontWeight: "700", color: colors.text }}>
          Mi perfil
        </Text>
        <TouchableOpacity
          onPress={handleSave}
          disabled={!isDirty || saving}
          style={{
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderRadius: 10,
            backgroundColor: isDirty && !saving ? colors.primary : colors.cardBorder,
            flexDirection: "row",
            alignItems: "center",
            gap: 5,
          }}
        >
          {saving ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Ionicons
                name={saved ? "checkmark-circle-outline" : "save-outline"}
                size={15}
                color={isDirty ? "#fff" : colors.textMuted}
              />
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "600",
                  color: isDirty ? "#fff" : colors.textMuted,
                }}
              >
                {saved ? "Guardado" : "Guardar"}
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
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
          {/* Avatar + identity */}
          <View
            style={{
              backgroundColor: colors.card,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: colors.cardBorder,
              padding: 20,
              alignItems: "center",
              marginBottom: 20,
            }}
          >
            <View
              style={{
                width: 68,
                height: 68,
                borderRadius: 34,
                backgroundColor: colors.primary + "25",
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 2,
                borderColor: colors.primary + "50",
                marginBottom: 12,
              }}
            >
              <Text style={{ fontSize: 22, fontWeight: "800", color: colors.primary }}>
                {initials}
              </Text>
            </View>
            <Text style={{ fontSize: 18, fontWeight: "700", color: colors.text }}>
              @{user?.username}
            </Text>
            <Text style={{ fontSize: 13, color: colors.textMuted, marginTop: 3 }}>
              {user?.email}
            </Text>
            <View
              style={{
                marginTop: 14,
                paddingHorizontal: 16,
                paddingVertical: 8,
                borderRadius: 10,
                backgroundColor: balancePositive ? colors.success + "15" : colors.error + "15",
                borderWidth: 1,
                borderColor: balancePositive ? colors.success + "30" : colors.error + "30",
              }}
            >
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "700",
                  color: balancePositive ? colors.success : colors.error,
                  fontVariant: ["tabular-nums"],
                  textAlign: "center",
                }}
              >
                {balancePositive ? "+" : ""}
                {new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(
                  user?.balance ?? 0
                )}
              </Text>
              <Text style={{ fontSize: 11, color: colors.textMuted, textAlign: "center", marginTop: 2 }}>
                Balance con roomies
              </Text>
            </View>
          </View>

          {error && (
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
          )}

          {/* Read-only fields */}
          <Row label="Usuario">
            <Field value={user?.username ?? ""} editable={false} />
          </Row>

          <Row label="Email">
            <Field value={user?.email ?? ""} editable={false} />
          </Row>

          {/* Editable: CBU */}
          <Row label="CBU / CVU">
            <Field
              value={cbu}
              onChangeText={setCbu}
              placeholder="Ingresá tu CBU o CVU"
              keyboardType="numeric"
            />
            <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 6 }}>
              Tus amigos lo verán para hacerte transferencias.
            </Text>
          </Row>

          {/* Toggle: mostrar CBU */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              backgroundColor: colors.card,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: colors.cardBorder,
              paddingHorizontal: 16,
              paddingVertical: 14,
              marginBottom: 24,
            }}
          >
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text style={{ fontSize: 14, fontWeight: "500", color: colors.text }}>
                Mostrar CBU a amigos
              </Text>
              <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
                Si está desactivado, tu CBU no aparece en tu perfil público
              </Text>
            </View>
            <Switch
              value={showCbu}
              onValueChange={setShowCbu}
              trackColor={{ false: colors.cardBorder, true: colors.primary + "80" }}
              thumbColor={showCbu ? colors.primary : colors.textMuted}
            />
          </View>

          {/* Logout */}
          <TouchableOpacity
            onPress={logout}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              paddingVertical: 14,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: colors.error + "40",
              backgroundColor: colors.error + "10",
            }}
          >
            <Ionicons name="log-out-outline" size={18} color={colors.error} />
            <Text style={{ fontSize: 15, fontWeight: "600", color: colors.error }}>
              Cerrar sesión
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
