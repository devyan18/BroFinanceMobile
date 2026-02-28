import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { colors } from "../constants/theme";

export default function SignUpScreen({
  navigation,
}: {
  navigation: { navigate: (name: string) => void };
}) {
  const insets = useSafeAreaInsets();
  const { register } = useAuth();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    setError("");
    if (username.length < 3) {
      setError("Usuario debe tener al menos 3 caracteres.");
      return;
    }
    if (password.length < 5) {
      setError("Contraseña debe tener al menos 5 caracteres.");
      return;
    }
    setLoading(true);
    try {
      await register({ username, email, password });
    } catch (e: unknown) {
      setError(
        e instanceof Error ? e.message : "No se pudo crear la cuenta."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={{ flex: 1, backgroundColor: colors.background }}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
    >
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          padding: 24,
          paddingTop: insets.top + 24,
          paddingBottom: insets.bottom + 80,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="mb-8 items-center">
          <View
            className="h-9 w-9 items-center justify-center rounded-lg"
            style={{ backgroundColor: colors.primary }}
          >
            <Text className="text-xs font-bold text-white">BF</Text>
          </View>
          <Text className="mt-2 text-base font-semibold text-white">
            Bro Finances
          </Text>
        </View>

        <View
          className="rounded-xl border p-6"
          style={{
            backgroundColor: colors.card,
            borderColor: colors.cardBorder + "80",
          }}
        >
          <Text className="text-base font-semibold text-white">
            Crear cuenta
          </Text>
          <Text className="mt-1 text-xs" style={{ color: colors.textMuted }}>
            Regístrate para gestionar gastos con tus roomies.
          </Text>

          {error ? (
            <View
              className="mt-5 flex-row items-center gap-3 rounded-lg border px-4 py-3"
              style={{
                borderColor: colors.error + "33",
                backgroundColor: colors.error + "1A",
              }}
            >
              <Text style={{ color: colors.error }}>{error}</Text>
            </View>
          ) : null}

          <View className="mt-6 gap-4">
            <View>
              <Text
                className="mb-2 text-sm font-semibold"
                style={{ color: colors.textSecondary }}
              >
                Usuario
              </Text>
              <TextInput
                value={username}
                onChangeText={setUsername}
                placeholder="@usuario"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                className="h-11 rounded-lg border px-3 text-sm text-white"
                style={{
                  backgroundColor: colors.inputBg,
                  borderColor: colors.cardBorder + "99",
                }}
              />
            </View>
            <View>
              <Text
                className="mb-2 text-sm font-semibold"
                style={{ color: colors.textSecondary }}
              >
                Correo
              </Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="tu@email.com"
                placeholderTextColor={colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                className="h-11 rounded-lg border px-3 text-sm text-white"
                style={{
                  backgroundColor: colors.inputBg,
                  borderColor: colors.cardBorder + "99",
                }}
              />
            </View>
            <View>
              <Text
                className="mb-2 text-sm font-semibold"
                style={{ color: colors.textSecondary }}
              >
                Contraseña
              </Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Mínimo 5 caracteres"
                placeholderTextColor={colors.textMuted}
                secureTextEntry
                className="h-11 rounded-lg border px-3 text-sm text-white"
                style={{
                  backgroundColor: colors.inputBg,
                  borderColor: colors.cardBorder + "99",
                }}
              />
            </View>

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={loading}
              className="mt-2 h-11 items-center justify-center rounded-lg"
              style={{ backgroundColor: colors.primary }}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text className="text-sm font-semibold text-white">
                  Registrarse
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation.navigate("SignIn")}
              className="mt-2 items-center py-2"
            >
              <Text style={{ color: colors.textMuted }}>
                ¿Ya tienes cuenta?{" "}
                <Text className="font-semibold" style={{ color: colors.primary }}>
                  Iniciar sesión
                </Text>
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
