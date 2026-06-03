import { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";

export default function CardSelector({onSelect}: {onSelect: (value: string) => void}) {
  const [isOpen, setIsOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  // allows users to select up to 3 test cards to test the payment flow, Visa is default
  const options = [
    "4242424242424242 - Visa | accept", 
    "4000000000000002 - Generic | Decline", 
    "4000000000009979 - Stolen Card | Decline"
  ];

  // sends selected card to usePaymentFlow
  const handleSelect = (option: string) => {
    setSelected(option);
    setIsOpen(false);
    onSelect(option.split(' - ')[0])
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity 
        style={styles.dropdownButton}
        onPress={() => setIsOpen(!isOpen)}
      >
        <Text style={styles.dropdownText}>
          {selected ?? "Select an option"}
        </Text>
      </TouchableOpacity>

      {isOpen && (
        <View style={styles.dropdownList}>
          {options.map((option, index) => (
            <TouchableOpacity
              key={index}
              style={styles.option}
              onPress={() => handleSelect(option)}
            >
              <Text style={styles.optionText}>{option}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 240,
  },
  dropdownButton: {
    padding: 12,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: "#ccc",
    backgroundColor: "white",
  },
  dropdownText: {
    color: "black",
  },
  dropdownList: {
    marginTop: 6,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: "#ccc",
    backgroundColor: "white",
  },
  option: {
    padding: 12,
  },
  optionText: {
    color: "black",
  },
});
