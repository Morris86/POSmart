import React from "react";
import { View, Text, StyleSheet, Pressable, Image } from "react-native";
import { light as C } from "@/theme/colors";
import { MenuItem } from "@/Interfaces/intefaces";


type Props = {
  item: MenuItem;
  onPress?: () => void;
};

function hashString(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export default function MenuItemCard({ item, onPress }: Props) {
  const imageUri = item.imageUrl?.trim() ?? "";
  const cacheKey = `menu-card-${item.id}-${hashString(imageUri || "no-image")}`;
  

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [
      styles.card,
      pressed && styles.cardPressed,
    ]}>
      {imageUri ? (
        <Image
          source={{ uri: imageUri}}
          style={styles.thumbnail}
        />
      ) : (
        <View style={styles.thumbnail} />
      )}
      <View style={styles.infoRow}>
        <Text style={styles.name} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.price}>${item.price.toFixed(2)}</Text>
      </View>
      {item.description ? (
        <Text style={styles.description} numberOfLines={2}>
          {item.description}
        </Text>
      ) : null}
      
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: C.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    gap: 10,
  },
  cardPressed: {
    backgroundColor: C.muted,
  },
  thumbnail: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    height: 120,
    backgroundColor: "#f3f3f3ff",
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  name: {
    color: C.text,
    fontSize: 12,
    fontWeight: "600",
    flex: 1,
    marginRight: 6,
  },
  price: {
    color: C.text,
    fontSize: 12,
    fontWeight: "600",
  },
  description: {
    color: C.subtext,
    fontSize: 11,
  },
});
