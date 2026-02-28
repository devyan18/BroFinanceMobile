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

export default function SignInScreen({
  navigation,
}: {
  navigation: { navigate: (name: string) => void };
}) {
  const insets = useSafeAreaInsets();
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    setError("");
    setLoading(true);
    try {
      await login({ identifier, password });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Correo/usuario o contraseña incorrectos.");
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
            Iniciar sesión
          </Text>
          <Text className="mt-1 text-xs" style={{ color: colors.textMuted }}>
            Entra a tu cuenta para continuar.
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
                Correo o usuario
              </Text>
              <TextInput
                value={identifier}
                onChangeText={setIdentifier}
                placeholder="tu@email.com o @usuario"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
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
                placeholder="••••••••"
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
                <Text className="text-sm font-semibold text-white">Entrar</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation.navigate("SignUp")}
              className="mt-2 items-center py-2"
            >
              <Text style={{ color: colors.textMuted }}>
                ¿No tienes cuenta?{" "}
                <Text
                  className="font-semibold"
                  style={{ color: colors.primary }}
                >
                  Registrarse
                </Text>
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
