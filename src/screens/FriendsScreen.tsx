import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  SectionList,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import {
  friendsApi,
  type Friend,
  type FriendRequest,
  type SearchUser,
} from "../services/api.service";
import { colors } from "../constants/theme";
import BottomTabBar from "../components/BottomTabBar";

function getInitials(name: string): string {
  return name?.slice(0, 2).toUpperCase() ?? "??";
}

function AvatarCircle({
  name,
  size = 36,
  color = colors.primary,
}: {
  name: string;
  size?: number;
  color?: string;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color + "25",
        borderWidth: 1,
        borderColor: color + "50",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ fontSize: size * 0.3, fontWeight: "700", color }}>
        {getInitials(name)}
      </Text>
    </View>
  );
}

export default function FriendsScreen({
  navigation,
}: {
  navigation: { goBack: () => void; navigate: (name: string, params?: any) => void };
}) {
  const insets = useSafeAreaInsets();
  const [friends, setFriends] = useState<Friend[]>([]);
  const [received, setReceived] = useState<FriendRequest[]>([]);
  const [sent, setSent] = useState<FriendRequest[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchUser[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [friendsRes, requestsRes] = await Promise.all([
        friendsApi.getFriends(),
        friendsApi.getRequests(),
      ]);
      if (friendsRes.success && friendsRes.data) setFriends(friendsRes.data);
      if (requestsRes.success && requestsRes.data) {
        setReceived(requestsRes.data.received ?? []);
        setSent(requestsRes.data.sent ?? []);
      }
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const runSearch = useCallback(async (q: string) => {
    if (q.length < 2) {
      setSearchResults([]);
      setHasSearched(false);
      setSearchError(null);
      return;
    }
    setSearchError(null);
    setHasSearched(false);
    setSearching(true);
    try {
      const res = await friendsApi.searchUsers(q);
      if (res.success && res.data) {
        setSearchResults(res.data);
      } else {
        setSearchResults([]);
        setSearchError(res.error || "Error al buscar");
      }
    } catch (e) {
      setSearchResults([]);
      setSearchError(e instanceof Error ? e.message : "Error al conectar con el servidor");
    } finally {
      setSearching(false);
      setHasSearched(true);
    }
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (q.length < 2) {
      setSearchResults([]);
      setHasSearched(false);
      setSearchError(null);
      setSearching(false);
      return;
    }
    setSearching(true);
    debounceRef.current = setTimeout(() => runSearch(q), 400);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [searchQuery, runSearch]);

  const handleSendRequest = async (userId: string) => {
    setActionId(userId);
    try {
      await friendsApi.sendRequest(userId);
      setSearchResults((prev) => prev.filter((u) => u.id !== userId));
      fetchData();
    } catch {
    } finally {
      setActionId(null);
    }
  };

  const handleAccept = async (requestId: string) => {
    setActionId(requestId);
    try {
      await friendsApi.acceptRequest(requestId);
      fetchData();
    } catch {
    } finally {
      setActionId(null);
    }
  };

  const handleReject = async (requestId: string) => {
    setActionId(requestId);
    try {
      await friendsApi.rejectRequest(requestId);
      fetchData();
    } catch {
    } finally {
      setActionId(null);
    }
  };

  const sections = [
    ...(received.length > 0
      ? [
          {
            title: "Solicitudes recibidas",
            icon: "mail-outline" as const,
            iconColor: colors.primary,
            data: received.map((r) => ({ type: "received" as const, ...r })),
          },
        ]
      : []),
    ...(sent.length > 0
      ? [
          {
            title: "Solicitudes enviadas",
            icon: "paper-plane-outline" as const,
            iconColor: colors.textMuted,
            data: sent.map((r) => ({ type: "sent" as const, ...r })),
          },
        ]
      : []),
    ...(friends.length > 0
      ? [
          {
            title: `Mis amigos (${friends.length})`,
            icon: "people-outline" as const,
            iconColor: colors.success,
            data: friends.map((f) => ({ type: "friend" as const, ...f })),
          },
        ]
      : []),
  ];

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
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              backgroundColor: colors.primary,
              alignItems: "center",
              justifyContent: "center",
              marginRight: 10,
            }}
          >
            <Text style={{ fontSize: 10, fontWeight: "800", color: "#fff" }}>BF</Text>
          </View>
          <Text style={{ fontSize: 15, fontWeight: "700", color: colors.text }}>
            Amigos
          </Text>
        </View>
      </View>

      <SectionList
        sections={sections as any}
        keyExtractor={(item: any) => item.id}
        contentContainerStyle={{ paddingBottom: 16 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <View
            style={{
              margin: 16,
              marginBottom: 8,
              backgroundColor: colors.card,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.cardBorder,
              padding: 14,
            }}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: "600",
                color: colors.text,
                marginBottom: 4,
              }}
            >
              Buscar personas
            </Text>
            <Text
              style={{ fontSize: 12, color: colors.textMuted, marginBottom: 10 }}
            >
              Busca por <Text style={{ color: colors.text }}>@usuario</Text> o correo. Resultados automáticos.
            </Text>
            <View style={{ position: "relative" }}>
              <View
                style={{
                  position: "absolute",
                  left: 12,
                  top: 0,
                  bottom: 0,
                  justifyContent: "center",
                  zIndex: 1,
                }}
              >
                {searching ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Ionicons name="search" size={16} color={colors.textMuted} />
                )}
              </View>
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="@usuario o correo"
                placeholderTextColor={colors.textMuted}
                returnKeyType="search"
                autoCapitalize="none"
                autoCorrect={false}
                style={{
                  height: 42,
                  borderRadius: 10,
                  borderWidth: 1,
                  paddingLeft: 36,
                  paddingRight: searchQuery ? 36 : 12,
                  fontSize: 14,
                  color: colors.text,
                  backgroundColor: colors.inputBg,
                  borderColor: searching ? colors.primary + "60" : colors.cardBorder + "99",
                }}
              />
              {searchQuery ? (
                <TouchableOpacity
                  onPress={() => setSearchQuery("")}
                  style={{
                    position: "absolute",
                    right: 10,
                    top: 0,
                    bottom: 0,
                    justifyContent: "center",
                  }}
                >
                  <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                </TouchableOpacity>
              ) : null}
            </View>

            {searchError && (
              <View
                style={{
                  marginTop: 10,
                  backgroundColor: colors.error + "15",
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: colors.error + "30",
                  padding: 10,
                }}
              >
                <Text style={{ fontSize: 13, color: colors.error }}>{searchError}</Text>
              </View>
            )}

            {hasSearched && !searchError && searchResults.length === 0 && (
              <View
                style={{
                  marginTop: 10,
                  backgroundColor: colors.cardBorder + "20",
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: colors.cardBorder,
                  padding: 10,
                  alignItems: "center",
                }}
              >
                <Text style={{ fontSize: 13, color: colors.textMuted }}>
                  Sin resultados para "{searchQuery}"
                </Text>
                <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 2 }}>
                  Prueba con otro correo o usuario
                </Text>
              </View>
            )}

            {searchResults.length > 0 && (
              <View style={{ marginTop: 10, gap: 6 }}>
                {searchResults.map((u) => (
                  <View
                    key={u.id}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      backgroundColor: colors.background,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: colors.cardBorder + "60",
                      padding: 10,
                    }}
                  >
                    <AvatarCircle name={u.username} size={34} />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={{ fontSize: 13, fontWeight: "600", color: colors.text }}>
                        @{u.username}
                      </Text>
                      {u.email && (
                        <Text style={{ fontSize: 11, color: colors.textMuted }}>
                          {u.email}
                        </Text>
                      )}
                    </View>
                    <TouchableOpacity
                      onPress={() => handleSendRequest(u.id)}
                      disabled={!!actionId}
                      style={{
                        backgroundColor: colors.primary,
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        borderRadius: 8,
                      }}
                    >
                      {actionId === u.id ? (
                        <ActivityIndicator size="small" color="#fff" />
                      ) : (
                        <Text style={{ fontSize: 12, fontWeight: "600", color: "#fff" }}>
                          Agregar
                        </Text>
                      )}
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            {searchResults.length === 0 &&
              searchQuery.trim().length >= 2 &&
              !searching && (
                <Text
                  style={{
                    marginTop: 8,
                    fontSize: 12,
                    color: colors.textMuted,
                    textAlign: "center",
                  }}
                >
                  Sin resultados para "{searchQuery}"
                </Text>
              )}
          </View>
        }
        ListEmptyComponent={
          !loading ? (
            <View style={{ alignItems: "center", paddingVertical: 32 }}>
              <Ionicons
                name="people-outline"
                size={40}
                color={colors.textMuted}
                style={{ marginBottom: 8 }}
              />
              <Text style={{ color: colors.textMuted, fontSize: 14 }}>
                Aún no tienes amigos
              </Text>
              <Text
                style={{ color: colors.textMuted, fontSize: 12, marginTop: 4 }}
              >
                Busca personas para agregar
              </Text>
            </View>
          ) : null
        }
        renderSectionHeader={({ section }) => (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingHorizontal: 16,
              paddingVertical: 8,
              marginTop: 4,
            }}
          >
            <Ionicons
              name={section.icon}
              size={14}
              color={section.iconColor}
              style={{ marginRight: 6 }}
            />
            <Text
              style={{
                fontSize: 12,
                fontWeight: "600",
                color: colors.textMuted,
                textTransform: "uppercase",
                letterSpacing: 0.5,
              }}
            >
              {section.title}
            </Text>
          </View>
        )}
        renderItem={({ item }) => {
          const friendUserId = item.type === "friend"
            ? item.id
            : item.type === "received" || item.type === "sent"
              ? (item as any).user?._id
              : null;
          return (
          <TouchableOpacity
            onPress={() => {
              if (item.type === "friend" && friendUserId) {
                navigation.navigate("FriendProfile", { userId: friendUserId } as any);
              }
            }}
            activeOpacity={item.type === "friend" ? 0.7 : 1}
            style={{
              marginHorizontal: 16,
              marginBottom: 6,
              backgroundColor: colors.card,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: colors.cardBorder + "60",
              padding: 12,
              flexDirection: "row",
              alignItems: "center",
            }}
          >
            <AvatarCircle
              name={item.type === "received" || item.type === "sent"
                ? (item as any).user?.username ?? "?"
                : (item as any).username ?? "?"}
              size={38}
              color={
                item.type === "friend"
                  ? colors.success
                  : item.type === "received"
                    ? colors.primary
                    : colors.textMuted
              }
            />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "500",
                  color: colors.text,
                }}
              >
                @{item.type === "received" || item.type === "sent"
                  ? (item as any).user?.username ?? "?"
                  : (item as any).username ?? "?"}
              </Text>
              {item.type === "friend" && (
                <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 1 }}>
                  Ver perfil y transacciones →
                </Text>
              )}
            </View>

            {item.type === "received" && (
              <View style={{ flexDirection: "row", gap: 6 }}>
                <TouchableOpacity
                  onPress={() => handleAccept(item.id)}
                  disabled={!!actionId}
                  style={{
                    backgroundColor: colors.success,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 8,
                  }}
                >
                  {actionId === item.id ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={{ fontSize: 12, fontWeight: "600", color: "#fff" }}>
                      Aceptar
                    </Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleReject(item.id)}
                  disabled={!!actionId}
                  style={{
                    borderWidth: 1,
                    borderColor: colors.cardBorder,
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 8,
                  }}
                >
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>
                    Rechazar
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {item.type === "sent" && (
              <View
                style={{
                  backgroundColor: colors.primary + "15",
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: colors.primary + "30",
                }}
              >
                <Text style={{ fontSize: 11, color: colors.primary }}>
                  Pendiente
                </Text>
              </View>
            )}

            {item.type === "friend" && (
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            )}
          </TouchableOpacity>
          );
        }}
      />

      {loading && (
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.background + "CC",
          }}
        >
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      )}

      <BottomTabBar active="friends" navigation={navigation} />
    </View>
  );
}
