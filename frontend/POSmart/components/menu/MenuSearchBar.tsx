import React from "react";
import { View, TextInput, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { light as C } from "@/theme/colors";

type Props = {
  value: string;
  onChangeText: (text: string) => void;
};

export default function MenuSearchBar({ value, onChangeText }: Props) {
  return (
    <View style={styles.wrap}>
      <Ionicons
        name="search"
        size={18}
        color={C.subtext}
        style={{ marginRight: 8 }}
      />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder="Search menu..."
        placeholderTextColor={C.subtext}
        style={styles.input}
        autoCorrect={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.surface,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  input: {
    flex: 1,
    color: C.text,
    fontSize: 16,
  },
});
