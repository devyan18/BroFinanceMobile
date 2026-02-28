import React, { useCallback, useEffect, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Modal,
  Share,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import Swipeable from "react-native-gesture-handler/Swipeable";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { comprasApi, paymentsApi, type TransferInfoResponse } from "../services/api.service";
import type { Compra } from "../types/compras";
import { formatMoney, formatDate } from "../utils/formatters";
import { colors } from "../constants/theme";
import BottomTabBar from "../components/BottomTabBar";
import Avatar from "../components/Avatar";

function getTipoDesc(c: Compra): string {
  const t = c.tipo;
  return typeof t === "object" && t?.descripcion ? t.descripcion : "";
}

function getAcreedorUsername(c: Compra): string {
  return typeof c.acreedorId === "object" ? c.acreedorId.username : "";
}

function getDeudorUsername(c: Compra): string {
  return typeof c.deudorId === "object" ? c.deudorId.username : "";
}

function getDeudorId(c: Compra): string {
  return typeof c.deudorId === "object" ? c.deudorId._id : c.deudorId;
}

function getCounterpartId(c: Compra, myId: string): string | null {
  if (isSolo(c)) return null;
  const aid = getAcreedorId(c);
  const did = getDeudorId(c);
  return myId === aid ? did : aid;
}

function getAcreedorId(c: Compra): string {
  return typeof c.acreedorId === "object" ? c.acreedorId._id : c.acreedorId;
}

function isAcreedor(c: Compra, myId: string): boolean {
  return myId === getAcreedorId(c);
}

function isSolo(c: Compra): boolean {
  const aid = typeof c.acreedorId === "object" ? c.acreedorId._id : c.acreedorId;
  const did = typeof c.deudorId === "object" ? c.deudorId._id : c.deudorId;
  return aid === did;
}

function getCounterpartAvatarUrl(item: Compra, isIn: boolean): string | undefined {
  const obj = isIn ? item.deudorId : item.acreedorId;
  return typeof obj === "object" ? obj.avatarUrl : undefined;
}

export default function HomeScreen({
  navigation,
}: {
  navigation: { navigate: (name: string, params?: { userId: string }) => void; goBack: () => void };
}) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [compras, setCompras] = useState<Compra[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const [payModalVisible, setPayModalVisible] = useState(false);
  const [payCompraIds, setPayCompraIds] = useState<string[]>([]);
  const [payAcreedorId, setPayAcreedorId] = useState<string | null>(null);
  const [payResult, setPayResult] = useState<TransferInfoResponse | null>(null);
  const [payLoading, setPayLoading] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [notifyPaymentLoading, setNotifyPaymentLoading] = useState(false);

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [openSwipeId, setOpenSwipeId] = useState<string | null>(null);
  const [editCompra, setEditCompra] = useState<Compra | null>(null);
  const [editDescripcion, setEditDescripcion] = useState("");
  const [editMontoTotal, setEditMontoTotal] = useState("");
  const [editMontoDeudor, setEditMontoDeudor] = useState("");
  const [editTipoId, setEditTipoId] = useState("");
  const [editLoading, setEditLoading] = useState(false);

  const fetchCompras = useCallback(async () => {
    try {
      const res = await comprasApi.getAll(1, 100);
      if (res.success && res.data) setCompras(res.data);
    } catch {
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchCompras();
    }, [fetchCompras]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchCompras();
  };

  const handleAction = async (id: string, action: () => Promise<any>) => {
    setActionLoading(id);
    try {
      await action();
      await fetchCompras();
    } catch {
    } finally {
      setActionLoading(null);
    }
  };

  const handleOpenPay = async (acreedorId: string, compraIds: string[]) => {
    setPayCompraIds(compraIds);
    setPayAcreedorId(acreedorId);
    setPayModalVisible(true);
    setPayResult(null);
    setPayError(null);
    setPayLoading(true);
    try {
      const res = await paymentsApi.getTransferInfo({ acreedorId, compraIds });
      if (res.success && res.data) setPayResult(res.data);
      else setPayError(res.error || "Error al cargar datos");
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
    setPayAcreedorId(null);
  };

  const handleOpenEdit = (compra: Compra) => {
    setOpenSwipeId(null);
    setEditCompra(compra);
    setEditDescripcion(compra.descripcion);
    setEditMontoTotal(String(compra.montoTotal));
    setEditMontoDeudor(String(compra.montoDeudor));
    setEditTipoId(typeof compra.tipo === "object" ? compra.tipo._id : compra.tipo);
    setEditModalVisible(true);
  };

  const handleEditCompra = async () => {
    if (!editCompra) return;
    setEditLoading(true);
    try {
      const res = await comprasApi.update(editCompra._id, {
        descripcion: editDescripcion,
        montoTotal: parseFloat(editMontoTotal),
        montoDeudor: parseFloat(editMontoDeudor),
      });
      if (res.success) {
        setEditModalVisible(false);
        setEditCompra(null);
        await fetchCompras();
      }
    } catch {
    } finally {
      setEditLoading(false);
    }
  };

  const shareCbu = () => {
    if (payResult?.cbu) {
      Share.share({ message: payResult.cbu, title: "CBU / CVU" });
    }
  };

  const handleNotifyPayment = async () => {
    if (payCompraIds.length === 0) return;
    setNotifyPaymentLoading(true);
    try {
      await Promise.all(payCompraIds.map((id) => comprasApi.requestPayment(id)));
      closePayModal();
      await fetchCompras();
    } catch {
    } finally {
      setNotifyPaymentLoading(false);
    }
  };

  const [sectorTab, setSectorTab] = useState<"todos" | "roomies" | "personal">("todos");

  const comprasFiltradas = compras.filter((c) => {
    if (sectorTab === "personal") return isSolo(c);
    if (sectorTab === "roomies") return !isSolo(c);
    return true;
  });

  const totalOwed = compras
    .filter((c) => !isSolo(c) && isAcreedor(c, user?._id ?? ""))
    .reduce((sum, c) => sum + c.montoAcreedor, 0);

  const totalOwing = compras
    .filter((c) => !isSolo(c) && !isAcreedor(c, user?._id ?? ""))
    .reduce((sum, c) => sum + c.montoDeudor, 0);

  const renderItem = ({ item }: { item: Compra }) => {
    const myId = user?._id ?? "";
    const isIn = isAcreedor(item, myId);
    const solo = isSolo(item);
    const tipoDesc = getTipoDesc(item);
    const counterpart = isIn ? getDeudorUsername(item) : getAcreedorUsername(item);
    const counterpartId = getCounterpartId(item, myId);
    const isLoading = actionLoading === item._id;

    const isPaid = item.estado === "pagado";
    const isPendingPayment = item.estado === "pago_pendiente";
    const isActive = item.estado === "aceptado";
    const isPending = item.estado === "pendiente";

    const amountColor = isPaid
      ? colors.textMuted
      : solo
        ? colors.textMuted
        : isIn
          ? colors.success
          : colors.error;

    const amountPrefix = solo || isPaid ? "" : isIn ? "+" : "-";

    // Determine which action buttons to show
    const showAcceptReject = isPending && !isIn; // deudor can accept/reject
    const showPagar = isActive && !isIn && !solo; // deudor opens pay modal (CBU)
    const showConfirmReject = isPendingPayment && isIn; // acreedor can confirm/reject
    const showEdit = isIn && !isPaid && !isPendingPayment; // acreedor can edit

    const cardContent = (
      <View
        style={{
          backgroundColor: isPendingPayment && isIn
            ? colors.success + "08"
            : isPending && !isIn
              ? colors.primary + "08"
              : colors.card,
          borderWidth: 1,
          borderColor: isPendingPayment && isIn
            ? colors.success + "40"
            : isPending && !isIn
              ? colors.primary + "40"
              : colors.cardBorder + "60",
          ...(showEdit && openSwipeId === item._id
            ? {
                borderTopLeftRadius: 12,
                borderBottomLeftRadius: 12,
                borderTopRightRadius: 0,
                borderBottomRightRadius: 0,
              }
            : { borderRadius: 12 }),
          padding: 12,
          marginBottom: 8,
        }}
      >
        {/* Main row */}
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          {solo ? (
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: colors.cardBorder,
                alignItems: "center",
                justifyContent: "center",
                marginRight: 12,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: colors.textMuted }}>
                YO
              </Text>
            </View>
          ) : (
            <TouchableOpacity
              onPress={() => counterpartId && navigation.navigate("FriendProfile", { userId: counterpartId })}
              style={{ marginRight: 12 }}
              activeOpacity={0.7}
            >
              <Avatar
                avatarUrl={getCounterpartAvatarUrl(item, isIn)}
                name={counterpart}
                size={36}
                color={isIn ? colors.success : colors.error}
              />
            </TouchableOpacity>
          )}

          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 14,
                fontWeight: "500",
                color: isPaid ? colors.textMuted : colors.text,
                marginBottom: 2,
                textDecorationLine: isPaid ? "line-through" : "none",
              }}
              numberOfLines={1}
            >
              {item.descripcion}
            </Text>
            <Text style={{ fontSize: 11, color: colors.textMuted }}>
              {tipoDesc}
              {!solo && ` · ${isIn ? "te debe" : "le debes a"} ${counterpart}`}
              {solo && " · Gasto personal"}
            </Text>
            {isPendingPayment && isIn && (
              <Text style={{ fontSize: 11, color: colors.success, marginTop: 2, fontWeight: "600" }}>
                ✓ {counterpart} dice haber pagado
              </Text>
            )}
            {isPendingPayment && !isIn && (
              <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 2 }}>
                Esperando confirmación...
              </Text>
            )}
            {isPaid && (
              <Text style={{ fontSize: 11, color: colors.success, marginTop: 2, fontWeight: "600" }}>
                ✓ Pagado
              </Text>
            )}
          </View>

          <Text
            style={{
              fontSize: 14,
              fontWeight: "700",
              color: amountColor,
              fontVariant: ["tabular-nums"],
            }}
          >
            {amountPrefix}
            {formatMoney(isIn || solo ? item.montoAcreedor : item.montoDeudor)}
          </Text>
        </View>

        {/* Action buttons */}
        {(showAcceptReject || showPagar || showConfirmReject) && (
          <View
            style={{
              flexDirection: "row",
              gap: 8,
              marginTop: 10,
              paddingTop: 10,
              borderTopWidth: 1,
              borderTopColor: colors.cardBorder + "50",
            }}
          >
            {showAcceptReject && (
              <>
                <TouchableOpacity
                  onPress={() => handleAction(item._id, () => comprasApi.reject(item._id))}
                  disabled={isLoading}
                  style={{
                    flex: 1,
                    paddingVertical: 7,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: colors.error + "60",
                    alignItems: "center",
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: "600", color: colors.error }}>
                    Rechazar
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleAction(item._id, () => comprasApi.accept(item._id))}
                  disabled={isLoading}
                  style={{
                    flex: 1,
                    paddingVertical: 7,
                    borderRadius: 8,
                    backgroundColor: colors.primary + "20",
                    borderWidth: 1,
                    borderColor: colors.primary + "60",
                    alignItems: "center",
                    flexDirection: "row",
                    justifyContent: "center",
                    gap: 4,
                  }}
                >
                  {isLoading ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Text style={{ fontSize: 12, fontWeight: "600", color: colors.primary }}>
                      Aceptar
                    </Text>
                  )}
                </TouchableOpacity>
              </>
            )}

            {showPagar && (
              <TouchableOpacity
                onPress={() => handleOpenPay(getAcreedorId(item), [item._id])}
                style={{
                  flex: 1,
                  paddingVertical: 7,
                  borderRadius: 8,
                  backgroundColor: colors.primary + "15",
                  borderWidth: 1,
                  borderColor: colors.primary + "50",
                  alignItems: "center",
                  flexDirection: "row",
                  justifyContent: "center",
                  gap: 4,
                }}
              >
                <Ionicons name="card-outline" size={14} color={colors.primary} />
                <Text style={{ fontSize: 12, fontWeight: "600", color: colors.primary }}>
                  Pagar
                </Text>
              </TouchableOpacity>
            )}

            {showConfirmReject && (
              <>
                <TouchableOpacity
                  onPress={() => handleAction(item._id, () => comprasApi.rejectPayment(item._id))}
                  disabled={isLoading}
                  style={{
                    flex: 1,
                    paddingVertical: 7,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: colors.error + "60",
                    alignItems: "center",
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: "600", color: colors.error }}>
                    No recibido
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleAction(item._id, () => comprasApi.confirmPayment(item._id))}
                  disabled={isLoading}
                  style={{
                    flex: 1,
                    paddingVertical: 7,
                    borderRadius: 8,
                    backgroundColor: colors.success + "15",
                    borderWidth: 1,
                    borderColor: colors.success + "50",
                    alignItems: "center",
                    flexDirection: "row",
                    justifyContent: "center",
                    gap: 4,
                  }}
                >
                  {isLoading ? (
                    <ActivityIndicator size="small" color={colors.success} />
                  ) : (
                    <>
                      <Ionicons name="checkmark-done-outline" size={14} color={colors.success} />
                      <Text style={{ fontSize: 12, fontWeight: "600", color: colors.success }}>
                        Confirmar pago
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </>
            )}
          </View>
        )}
      </View>
    );

    if (showEdit) {
      return (
        <Swipeable
          onSwipeableOpen={() => setOpenSwipeId(item._id)}
          onSwipeableClose={() => setOpenSwipeId((prev) => (prev === item._id ? null : prev))}
          renderRightActions={() => (
            <TouchableOpacity
              onPress={() => handleOpenEdit(item)}
              style={{
                justifyContent: "center",
                alignItems: "center",
                backgroundColor: colors.primary,
                width: 80,
                marginBottom: 8,
                borderTopRightRadius: 12,
                borderBottomRightRadius: 12,
              }}
            >
              <Ionicons name="pencil-outline" size={22} color="#fff" />
              <Text style={{ fontSize: 12, fontWeight: "600", color: "#fff", marginTop: 4 }}>
                Editar
              </Text>
            </TouchableOpacity>
          )}
        >
          {cardContent}
        </Swipeable>
      );
    }
    return cardContent;
  };

  const balance = user?.balance ?? 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header con safe area */}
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
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                backgroundColor: colors.primary,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: 10, fontWeight: "800", color: "#fff" }}>BF</Text>
            </View>
            <View>
              <Text style={{ fontSize: 15, fontWeight: "700", color: colors.text }}>
                Bro Finances
              </Text>
              <Text style={{ fontSize: 11, color: colors.textMuted }}>
                @{user?.username}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={() => navigation.navigate("Profile")}
            style={{ padding: 2 }}
            activeOpacity={0.7}
          >
            <Avatar
              name={user?.username ?? "U"}
              avatarUrl={user?.avatarUrl}
              size={36}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Balance + Stats */}
      <View
        style={{
          margin: 16,
          marginBottom: 8,
          borderRadius: 16,
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.cardBorder,
          padding: 16,
        }}
      >
        <Text style={{ fontSize: 12, color: colors.textMuted, marginBottom: 4 }}>
          Balance neto
        </Text>
        <Text
          style={{
            fontSize: 28,
            fontWeight: "800",
            color: balance >= 0 ? colors.success : colors.error,
            marginBottom: 12,
            fontVariant: ["tabular-nums"],
          }}
        >
          {balance >= 0 ? "+" : ""}{formatMoney(balance)}
        </Text>

        <View style={{ flexDirection: "row", gap: 12 }}>
          <View
            style={{
              flex: 1,
              backgroundColor: colors.success + "10",
              borderRadius: 10,
              padding: 10,
              borderWidth: 1,
              borderColor: colors.success + "25",
            }}
          >
            <Text style={{ fontSize: 10, color: colors.textMuted, marginBottom: 2 }}>
              Te deben
            </Text>
            <Text style={{ fontSize: 14, fontWeight: "700", color: colors.success }}>
              {formatMoney(totalOwed)}
            </Text>
          </View>
          <View
            style={{
              flex: 1,
              backgroundColor: colors.error + "10",
              borderRadius: 10,
              padding: 10,
              borderWidth: 1,
              borderColor: colors.error + "25",
            }}
          >
            <Text style={{ fontSize: 10, color: colors.textMuted, marginBottom: 2 }}>
              Debes
            </Text>
            <Text style={{ fontSize: 14, fontWeight: "700", color: colors.error }}>
              {formatMoney(totalOwing)}
            </Text>
          </View>
        </View>
      </View>

      {/* Sector tabs */}
      <View style={{ flexDirection: "row", paddingHorizontal: 16, paddingVertical: 8, gap: 6 }}>
        {(["todos", "roomies", "personal"] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            onPress={() => setSectorTab(tab)}
            style={{
              flex: 1,
              paddingVertical: 7,
              borderRadius: 9,
              alignItems: "center",
              backgroundColor: sectorTab === tab ? colors.primary : colors.card,
              borderWidth: 1,
              borderColor: sectorTab === tab ? colors.primary : colors.cardBorder + "60",
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: "600", color: sectorTab === tab ? "#fff" : colors.textSecondary }}>
              {tab === "todos" ? "Todos" : tab === "roomies" ? "Roomies" : "Personal"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Lista */}
      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={comprasFiltradas}
          renderItem={renderItem}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16, paddingTop: 8 }}
          ListHeaderComponent={
            comprasFiltradas.length > 0 ? (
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
                Movimientos recientes
              </Text>
            ) : null
          }
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingVertical: 48 }}>
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: colors.card,
                  borderWidth: 1,
                  borderColor: colors.cardBorder,
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 12,
                }}
              >
                <Ionicons name="receipt-outline" size={24} color={colors.textMuted} />
              </View>
              <Text style={{ color: colors.textMuted, fontSize: 14, marginBottom: 16 }}>
                No hay gastos todavía
              </Text>
              <TouchableOpacity
                onPress={() => navigation.navigate("NewExpense")}
                style={{
                  backgroundColor: colors.primary,
                  paddingHorizontal: 20,
                  paddingVertical: 10,
                  borderRadius: 10,
                }}
              >
                <Text style={{ color: "#fff", fontWeight: "600", fontSize: 14 }}>
                  Crear primer gasto
                </Text>
              </TouchableOpacity>
            </View>
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          }
        />
      )}

      {/* FAB nuevo gasto */}
      <TouchableOpacity
        onPress={() => navigation.navigate("NewExpense")}
        style={{
          position: "absolute",
          bottom: 70 + (insets.bottom > 0 ? insets.bottom : 16),
          right: 20,
          width: 52,
          height: 52,
          borderRadius: 26,
          backgroundColor: colors.primary,
          alignItems: "center",
          justifyContent: "center",
          shadowColor: colors.primary,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.4,
          shadowRadius: 8,
          elevation: 8,
        }}
      >
        <Ionicons name="add" size={26} color="#fff" />
      </TouchableOpacity>

      {/* Modal: transferir (CBU) + Ya hice la transferencia */}
      <Modal
        visible={payModalVisible}
        transparent
        animationType="slide"
        onRequestClose={closePayModal}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.6)",
            justifyContent: "flex-end",
          }}
        >
          <TouchableOpacity style={{ flex: 1 }} onPress={closePayModal} activeOpacity={1} />
          <View
            style={{
              backgroundColor: colors.card,
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              padding: 20,
              paddingBottom: 20 + (insets.bottom || 16),
              maxHeight: "80%",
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
                <Text style={{ marginTop: 12, fontSize: 14, color: colors.textMuted }}>Cargando...</Text>
              </View>
            ) : payError ? (
              <View style={{ paddingVertical: 16 }}>
                <Text style={{ color: colors.error, fontSize: 14 }}>{payError}</Text>
              </View>
            ) : payResult ? (
              <View style={{ gap: 16 }}>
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
                        fontSize: 14,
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
                      onPress={shareCbu}
                      style={{
                        paddingHorizontal: 16,
                        paddingVertical: 12,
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
                <Text style={{ fontSize: 12, color: colors.textMuted }}>
                  Transfiere este monto al CBU indicado
                </Text>

                {payCompraIds.length > 0 && (
                  <View style={{ borderTopWidth: 1, borderTopColor: colors.cardBorder, paddingTop: 16, gap: 8 }}>
                    <TouchableOpacity
                      onPress={handleNotifyPayment}
                      disabled={notifyPaymentLoading}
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
                      {notifyPaymentLoading ? (
                        <ActivityIndicator size="small" color={colors.success} />
                      ) : (
                        <>
                          <Ionicons name="checkmark-done-outline" size={18} color={colors.success} />
                          <Text style={{ fontSize: 15, fontWeight: "600", color: colors.success }}>
                            Ya hice la transferencia
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>
                    <Text style={{ fontSize: 11, color: colors.textMuted, textAlign: "center" }}>
                      El cobrador deberá confirmar que recibió el pago
                    </Text>
                  </View>
                )}
              </View>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* Edit Modal */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior="padding"
          keyboardVerticalOffset={Platform.OS === "android" ? 20 : 0}
          style={{ flex: 1 }}
        >
          <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" }}>
            <TouchableOpacity style={{ flex: 1 }} onPress={() => setEditModalVisible(false)} activeOpacity={1} />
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
                <Text style={{ fontSize: 18, fontWeight: "700", color: colors.text }}>Editar gasto</Text>
                <TouchableOpacity onPress={() => setEditModalVisible(false)} hitSlop={12}>
                  <Ionicons name="close" size={24} color={colors.textMuted} />
                </TouchableOpacity>
              </View>

              {editCompra && !isSolo(editCompra) && (
                <View
                  style={{
                    backgroundColor: colors.primary + "15",
                    borderWidth: 1,
                    borderColor: colors.primary + "40",
                    borderRadius: 10,
                    padding: 10,
                    marginBottom: 14,
                  }}
                >
                  <Text style={{ fontSize: 12, color: colors.primary }}>
                    Al editar un gasto aceptado, el deudor deberá volver a aceptarlo.
                  </Text>
                </View>
              )}

              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <Text style={{ fontSize: 11, fontWeight: "600", color: colors.textMuted, marginBottom: 6, textTransform: "uppercase" }}>
                  Descripción
                </Text>
                <TextInput
                  value={editDescripcion}
                  onChangeText={setEditDescripcion}
                  style={{
                    backgroundColor: colors.inputBg,
                    borderWidth: 1,
                    borderColor: colors.cardBorder,
                    borderRadius: 10,
                    padding: 12,
                    fontSize: 14,
                    color: colors.text,
                    marginBottom: 14,
                  }}
                />

                <Text style={{ fontSize: 11, fontWeight: "600", color: colors.textMuted, marginBottom: 6, textTransform: "uppercase" }}>
                  Monto total ($)
                </Text>
                <TextInput
                  value={editMontoTotal}
                  onChangeText={setEditMontoTotal}
                  keyboardType="decimal-pad"
                  style={{
                    backgroundColor: colors.inputBg,
                    borderWidth: 1,
                    borderColor: colors.cardBorder,
                    borderRadius: 10,
                    padding: 12,
                    fontSize: 14,
                    color: colors.text,
                    fontVariant: ["tabular-nums"],
                    marginBottom: 14,
                  }}
                />

                {editCompra && !isSolo(editCompra) && (
                  <>
                    <Text style={{ fontSize: 11, fontWeight: "600", color: colors.textMuted, marginBottom: 6, textTransform: "uppercase" }}>
                      Monto que debe el deudor ($)
                    </Text>
                    <TextInput
                      value={editMontoDeudor}
                      onChangeText={setEditMontoDeudor}
                      keyboardType="decimal-pad"
                      style={{
                        backgroundColor: colors.inputBg,
                        borderWidth: 1,
                        borderColor: colors.cardBorder,
                        borderRadius: 10,
                        padding: 12,
                        fontSize: 14,
                        color: colors.text,
                        fontVariant: ["tabular-nums"],
                        marginBottom: 14,
                      }}
                    />
                  </>
                )}

                <TouchableOpacity
                  onPress={handleEditCompra}
                  disabled={editLoading || !editDescripcion || !editMontoTotal}
                  style={{
                    backgroundColor: editLoading || !editDescripcion || !editMontoTotal
                      ? colors.cardBorder
                      : colors.primary,
                    paddingVertical: 14,
                    borderRadius: 12,
                    alignItems: "center",
                    marginTop: 4,
                  }}
                >
                  {editLoading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={{ color: "#fff", fontWeight: "700", fontSize: 15 }}>
                      Guardar cambios
                    </Text>
                  )}
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <BottomTabBar active="home" navigation={navigation} />
    </View>
  );
}
