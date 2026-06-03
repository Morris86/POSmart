import { StyleSheet, Pressable, Text, View } from 'react-native'
import { RenderContent } from './UIPaymentStates';
import { ReactNode } from 'react';

interface Button {
  label: string;
  onPress: () => void;
  disabled: boolean;
  additionalDisabled?: boolean;
}

interface StateWrapperProps {
  button?: Button;
  children?: ReactNode;
}

export function StateWrapper({ button, children }: StateWrapperProps) {
  const isDisabled = button ? (button.disabled || (button.additionalDisabled ?? false)) : false;

  return (
    <View style={styles.container}>
      <RenderContent />
      
      {button && (
        <Pressable
          style={({ pressed }) => [
            styles.button,
            isDisabled && styles.disabled,
            pressed && !isDisabled && styles.buttonPress
          ]}
          disabled={isDisabled}
          onPress={button.onPress}
        >
          <Text style={styles.buttonText}>{button.label}</Text>
        </Pressable>
      )}
      
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 20,
    alignItems: 'center',
  },
  button: {
    backgroundColor: "#0066FF",
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 10,
    width: 240,
    alignItems: "center",
  },
  buttonPress: {
    backgroundColor: "#25487dff"
  },
  disabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: "white",
    fontWeight: "600",
  },
});
