import React, { useState } from "react";
import { View, Text, Image } from "react-native";
import { getAvatarUrl } from "../utils/avatar";
import { colors } from "../constants/theme";

function getInitials(name: string): string {
  return name?.slice(0, 2).toUpperCase() ?? "?";
}

type AvatarProps = {
  avatarUrl?: string | null;
  name: string;
  size?: number;
  color?: string;
};

export default function Avatar({ avatarUrl, name, size = 36, color = colors.primary }: AvatarProps) {
  const [error, setError] = useState(false);
  const resolvedUrl = getAvatarUrl(avatarUrl);
  const showImage = resolvedUrl && !error;

  const containerStyle = {
    width: size,
    height: size,
    borderRadius: size / 2,
    backgroundColor: color + "25",
    borderWidth: 1,
    borderColor: color + "50",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  };

  if (showImage) {
    return (
      <View style={containerStyle}>
        <Image
          source={{ uri: resolvedUrl }}
          style={{ width: size, height: size, borderRadius: size / 2 }}
          onError={() => setError(true)}
        />
      </View>
    );
  }

  return (
    <View style={containerStyle}>
      <Text style={{ fontSize: size * 0.3, fontWeight: "700" as const, color }}>
        {getInitials(name)}
      </Text>
    </View>
  );
}
