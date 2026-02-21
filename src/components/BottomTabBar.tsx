import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../constants/theme";

type Tab = "home" | "friends" | "profile";

interface BottomTabBarProps {
  active: Tab;
  navigation: { navigate: (name: string) => void; goBack: () => void };
}

export default function BottomTabBar({ active, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  const tabs: { key: Tab; label: string; icon: string; activeIcon: string; screen: string }[] = [
    { key: "home",    label: "Inicio",  icon: "home-outline",    activeIcon: "home",    screen: "Home" },
    { key: "friends", label: "Amigos",  icon: "people-outline",  activeIcon: "people",  screen: "Friends" },
    { key: "profile", label: "Perfil",  icon: "person-outline",  activeIcon: "person",  screen: "Profile" },
  ];

  const handlePress = (tab: Tab, screen: string) => {
    if (tab === active) return;
    navigation.navigate(screen);
  };

  return (
    <View
      style={{
        backgroundColor: colors.card,
        borderTopWidth: 1,
        borderTopColor: colors.cardBorder,
        paddingBottom: insets.bottom > 0 ? insets.bottom : 16,
        flexDirection: "row",
      }}
    >
      {tabs.map((tab) => {
        const isActive = tab.key === active;
        return (
          <TouchableOpacity
            key={tab.key}
            onPress={() => handlePress(tab.key, tab.screen)}
            style={{
              flex: 1,
              alignItems: "center",
              paddingTop: 10,
              paddingBottom: 4,
            }}
          >
            <Ionicons
              name={(isActive ? tab.activeIcon : tab.icon) as any}
              size={22}
              color={isActive ? colors.primary : colors.textMuted}
            />
            <Text
              style={{
                fontSize: 11,
                marginTop: 3,
                fontWeight: isActive ? "600" : "400",
                color: isActive ? colors.primary : colors.textMuted,
              }}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
