import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Share,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import {
  comprasApi,
  friendsApi,
  authExtApi,
  paymentsApi,
  type FriendStatus,
  type PublicUser,
  type TransferInfoResponse,
} from "../services/api.service";
import type { Compra } from "../types/compras";
import { formatMoney, formatDate } from "../utils/formatters";
import { colors } from "../constants/theme";

function getInitials(name: string): string {
  return name?.slice(0, 2).toUpperCase() ?? "?";
}

function isAcreedorFn(c: Compra, myId: string): boolean {
  const aid = typeof c.acreedorId === "object" ? c.acreedorId._id : c.acreedorId;
  return aid === myId;
}

function getAcreedorId(c: Compra): string {
  return typeof c.acreedorId === "object" ? c.acreedorId._id : c.acreedorId;
}

function estadoBadge(estado?: string) {
  if (!estado || estado === "aceptado") return null;
  const map: Record<string, { label: string; color: string }> = {
    pendiente: { label: "Pendiente", color: colors.primary },
    rechazado: { label: "Rechazado", color: colors.error },
    pago_pendiente: { label: "Pago enviado", color: colors.success },
    pagado: { label: "Pagado", color: colors.success },
  };
  const b = map[estado];
  if (!b) return null;
  return (
    <View
      style={{
        alignSelf: "flex-start",
        marginTop: 3,
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 6,
        backgroundColor: b.color + "20",
        borderWidth: 1,
        borderColor: b.color + "40",
      }}
    >
      <Text style={{ fontSize: 10, fontWeight: "600", color: b.color }}>{b.label}</Text>
    </View>
  );
}

export default function FriendProfileScreen(props: any) {
  const { route, navigation } = props;
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const userId: string = route?.params?.userId;

  const [profileUser, setProfileUser] = useState<PublicUser | null>(null);
  const [friendStatus, setFriendStatus] = useState<{ status: FriendStatus; requestId?: string } | null>(null);
  const [compras, setCompras] = useState<Compra[]>([]);
  const [loading, setLoading] = useState(true);
  const [friendLoading, setFriendLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [payModalVisible, setPayModalVisible] = useState(false);
  const [payCompraIds, setPayCompraIds] = useState<string[]>([]);
  const [payResult, setPayResult] = useState<TransferInfoResponse | null>(null);
  const [payLoading, setPayLoading] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [notifyLoading, setNotifyLoading] = useState(false);

  const fetchData = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    try {
      const [profileRes, comprasRes, statusRes] = await Promise.all([
        authExtApi.getUserPublic(userId),
        comprasApi.getAll(1, 200),
        friendsApi.getStatus(userId),
      ]);
      if (profileRes.success && profileRes.data?.user) {
        setProfileUser(profileRes.data.user);
      } else {
        setError("Usuario no encontrado");
      }
      if (comprasRes.success && comprasRes.data) {
        // filter only compras involving this friend
        const filtered = comprasRes.data.filter((c) => {
          const aid = typeof c.acreedorId === "object" ? c.acreedorId._id : c.acreedorId;
          const did = typeof c.deudorId === "object" ? c.deudorId._id : c.deudorId;
          return aid === userId || did === userId;
        });
        setCompras(filtered);
      }
      if (statusRes.success && statusRes.data) {
        setFriendStatus(statusRes.data);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al cargar");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSendRequest = async () => {
    if (!profileUser) return;
    setFriendLoading(true);
    try {
      await friendsApi.sendRequest(profileUser._id);
      setFriendStatus({ status: "pending_sent" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al enviar solicitud");
    } finally {
      setFriendLoading(false);
    }
  };

  const handleAcceptRequest = async () => {
    if (!friendStatus?.requestId) return;
    setFriendLoading(true);
    try {
      await friendsApi.acceptRequest(friendStatus.requestId);
      setFriendStatus({ status: "friend" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al aceptar");
    } finally {
      setFriendLoading(false);
    }
  };

  const handleOpenPay = async (acreedorId: string, ids: string[]) => {
    setPayCompraIds(ids);
    setPayModalVisible(true);
    setPayResult(null);
    setPayError(null);
    setPayLoading(true);
    try {
      const res = await paymentsApi.getTransferInfo({ acreedorId, compraIds: ids });
      if (res.success && res.data) setPayResult(res.data);
      else setPayError(res.error ?? "Error al cargar datos");
    } catch {
      setPayError("Error al cargar datos de transferencia");
    } finally {
      setPayLoading(false);
    }
  };

  const closePayModal = () => {
    setPayModalVisible(false);
    setPayResult(null);
    setPayError(null);
    setPayCompraIds([]);
  };

  const handleNotifyPayment = async () => {
    if (payCompraIds.length === 0) return;
    setNotifyLoading(true);
    try {
      await Promise.all(payCompraIds.map((id) => comprasApi.requestPayment(id)));
      closePayModal();
      await fetchData();
    } catch {
    } finally {
      setNotifyLoading(false);
    }
  };

  const myId = user?._id ?? "";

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
          {profileUser?.username ?? "Perfil"}
        </Text>
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}>
          <Ionicons name="alert-circle-outline" size={40} color={colors.error} />
          <Text style={{ color: colors.error, marginTop: 12, textAlign: "center" }}>{error}</Text>
          <TouchableOpacity onPress={fetchData} style={{ marginTop: 16 }}>
            <Text style={{ color: colors.primary, fontWeight: "600" }}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : profileUser ? (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          {/* Profile card */}
          <View
            style={{
              backgroundColor: colors.card,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: colors.cardBorder,
              padding: 20,
              marginBottom: 16,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 16 }}>
              {/* Avatar */}
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: colors.primary + "25",
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 2,
                  borderColor: colors.primary + "50",
                }}
              >
                <Text style={{ fontSize: 18, fontWeight: "800", color: colors.primary }}>
                  {getInitials(profileUser.username)}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 18, fontWeight: "700", color: colors.text }}>
                  @{profileUser.username}
                </Text>
                {profileUser.email && (
                  <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
                    {profileUser.email}
                  </Text>
                )}
              </View>

              {/* Friend action */}
              {friendStatus && friendStatus.status !== "self" && (
                <>
                  {friendStatus.status === "none" && (
                    <TouchableOpacity
                      onPress={handleSendRequest}
                      disabled={friendLoading}
                      style={{
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        borderRadius: 10,
                        backgroundColor: colors.primary + "20",
                        borderWidth: 1,
                        borderColor: colors.primary + "50",
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 5,
                      }}
                    >
                      {friendLoading
                        ? <ActivityIndicator size="small" color={colors.primary} />
                        : <Ionicons name="person-add-outline" size={14} color={colors.primary} />
                      }
                      <Text style={{ fontSize: 12, fontWeight: "600", color: colors.primary }}>
                        Agregar
                      </Text>
                    </TouchableOpacity>
                  )}
                  {friendStatus.status === "pending_sent" && (
                    <View
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 7,
                        borderRadius: 10,
                        backgroundColor: colors.cardBorder + "40",
                      }}
                    >
                      <Text style={{ fontSize: 12, color: colors.textMuted }}>Enviada</Text>
                    </View>
                  )}
                  {friendStatus.status === "pending_received" && (
                    <TouchableOpacity
                      onPress={handleAcceptRequest}
                      disabled={friendLoading}
                      style={{
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        borderRadius: 10,
                        backgroundColor: colors.success + "15",
                        borderWidth: 1,
                        borderColor: colors.success + "40",
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 5,
                      }}
                    >
                      {friendLoading
                        ? <ActivityIndicator size="small" color={colors.success} />
                        : <Ionicons name="checkmark-outline" size={14} color={colors.success} />
                      }
                      <Text style={{ fontSize: 12, fontWeight: "600", color: colors.success }}>
                        Aceptar
                      </Text>
                    </TouchableOpacity>
                  )}
                  {friendStatus.status === "friend" && (
                    <View
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 7,
                        borderRadius: 10,
                        backgroundColor: colors.success + "15",
                        borderWidth: 1,
                        borderColor: colors.success + "30",
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <Ionicons name="checkmark-circle-outline" size={14} color={colors.success} />
                      <Text style={{ fontSize: 12, fontWeight: "600", color: colors.success }}>
                        Amigos
                      </Text>
                    </View>
                  )}
                </>
              )}
            </View>

            {/* CBU */}
            {profileUser.cbu && (
              <View
                style={{
                  backgroundColor: colors.inputBg,
                  borderRadius: 10,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: colors.cardBorder,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: "600", color: colors.textMuted, marginBottom: 4 }}>
                  CBU / CVU
                </Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Text
                    selectable
                    style={{ flex: 1, fontSize: 13, fontFamily: "monospace", color: colors.text }}
                    numberOfLines={2}
                  >
                    {profileUser.cbu}
                  </Text>
                  <TouchableOpacity
                    onPress={() => Share.share({ message: profileUser.cbu! })}
                    hitSlop={8}
                  >
                    <Ionicons name="share-outline" size={18} color={colors.primary} />
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>

          {/* Transactions */}
          <View style={{ marginBottom: 8 }}>
            <Text
              style={{
                fontSize: 12,
                fontWeight: "600",
                color: colors.textMuted,
                textTransform: "uppercase",
                letterSpacing: 0.5,
                marginBottom: 10,
              }}
            >
              Transacciones · {compras.length}
            </Text>

            {compras.length === 0 ? (
              <View
                style={{
                  backgroundColor: colors.card,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: colors.cardBorder,
                  padding: 32,
                  alignItems: "center",
                }}
              >
                <Ionicons name="receipt-outline" size={28} color={colors.textMuted} />
                <Text style={{ color: colors.textMuted, marginTop: 10, fontSize: 14 }}>
                  Sin transacciones con {profileUser.username}
                </Text>
              </View>
            ) : (
              <View style={{ gap: 8 }}>
                {compras.map((c) => {
                  const isIn = isAcreedorFn(c, myId);
                  const isPaid = c.estado === "pagado";
                  const tipoDesc = typeof c.tipo === "object" ? c.tipo.descripcion : "";
                  const acreedor = typeof c.acreedorId === "object" ? c.acreedorId : null;

                  return (
                    <View
                      key={c._id}
                      style={{
                        backgroundColor: colors.card,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: colors.cardBorder + "60",
                        padding: 14,
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 12,
                        opacity: isPaid ? 0.65 : 1,
                      }}
                    >
                      {/* Direction dot */}
                      <View
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: 4,
                          backgroundColor: isIn ? colors.success : colors.error,
                          marginTop: 2,
                          alignSelf: "flex-start",
                        }}
                      />
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{
                            fontSize: 14,
                            fontWeight: "500",
                            color: isPaid ? colors.textMuted : colors.text,
                            textDecorationLine: isPaid ? "line-through" : "none",
                          }}
                          numberOfLines={1}
                        >
                          {c.descripcion}
                        </Text>
                        <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 1 }}>
                          {acreedor?.username ?? "?"} · {formatDate(c.createdAt)}
                          {tipoDesc ? ` · ${tipoDesc}` : ""}
                        </Text>
                        {estadoBadge(c.estado)}
                      </View>
                      <View style={{ alignItems: "flex-end", gap: 6 }}>
                        <Text
                          style={{
                            fontSize: 14,
                            fontWeight: "700",
                            color: isPaid ? colors.textMuted : isIn ? colors.success : colors.error,
                            fontVariant: ["tabular-nums"],
                          }}
                        >
                          {isIn ? "+" : "-"}{formatMoney(isIn ? c.montoAcreedor : c.montoDeudor)}
                        </Text>
                        {!isIn && c.estado === "aceptado" && (
                          <TouchableOpacity
                            onPress={() => handleOpenPay(getAcreedorId(c), [c._id])}
                            style={{
                              paddingHorizontal: 10,
                              paddingVertical: 5,
                              borderRadius: 8,
                              backgroundColor: colors.primary + "15",
                              borderWidth: 1,
                              borderColor: colors.primary + "50",
                            }}
                          >
                            <Text style={{ fontSize: 11, fontWeight: "600", color: colors.primary }}>
                              Pagar
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>
      ) : null}

      {/* Pay modal */}
      <Modal visible={payModalVisible} transparent animationType="slide" onRequestClose={closePayModal}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" }}>
          <TouchableOpacity style={{ flex: 1 }} onPress={closePayModal} activeOpacity={1} />
          <View
            style={{
              backgroundColor: colors.card,
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              padding: 20,
              paddingBottom: 20 + (insets.bottom || 16),
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <Text style={{ fontSize: 18, fontWeight: "700", color: colors.text }}>Transferir</Text>
              <TouchableOpacity onPress={closePayModal} hitSlop={12}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            {payLoading ? (
              <View style={{ paddingVertical: 32, alignItems: "center" }}>
                <ActivityIndicator size="large" color={colors.primary} />
              </View>
            ) : payError ? (
              <Text style={{ color: colors.error, padding: 12 }}>{payError}</Text>
            ) : payResult ? (
              <View style={{ gap: 14 }}>
                <Text style={{ fontSize: 14, color: colors.textMuted }}>{payResult.descripcion}</Text>
                <Text style={{ fontSize: 24, fontWeight: "800", color: colors.text, fontVariant: ["tabular-nums"] }}>
                  {formatMoney(payResult.monto)}
                </Text>
                <View>
                  <Text style={{ fontSize: 12, fontWeight: "600", color: colors.textMuted, marginBottom: 6 }}>
                    CBU / CVU de {payResult.acreedorUsername}
                  </Text>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Text
                      selectable
                      style={{
                        flex: 1,
                        fontSize: 13,
                        fontFamily: "monospace",
                        color: colors.text,
                        backgroundColor: colors.inputBg,
                        borderRadius: 10,
                        padding: 12,
                        borderWidth: 1,
                        borderColor: colors.cardBorder,
                      }}
                      numberOfLines={2}
                    >
                      {payResult.cbu}
                    </Text>
                    <TouchableOpacity
                      onPress={() => Share.share({ message: payResult!.cbu })}
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        backgroundColor: colors.primary + "20",
                        borderWidth: 1,
                        borderColor: colors.primary + "50",
                      }}
                    >
                      <Ionicons name="share-outline" size={20} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={{ borderTopWidth: 1, borderTopColor: colors.cardBorder, paddingTop: 14, gap: 8 }}>
                  <TouchableOpacity
                    onPress={handleNotifyPayment}
                    disabled={notifyLoading}
                    style={{
                      backgroundColor: colors.success + "15",
                      borderWidth: 1,
                      borderColor: colors.success + "50",
                      paddingVertical: 14,
                      borderRadius: 12,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                    }}
                  >
                    {notifyLoading
                      ? <ActivityIndicator size="small" color={colors.success} />
                      : <Ionicons name="checkmark-done-outline" size={18} color={colors.success} />
                    }
                    <Text style={{ fontSize: 15, fontWeight: "600", color: colors.success }}>
                      Ya hice la transferencia
                    </Text>
                  </TouchableOpacity>
                  <Text style={{ fontSize: 11, color: colors.textMuted, textAlign: "center" }}>
                    El cobrador deberá confirmar que recibió el pago
                  </Text>
                </View>
              </View>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}
