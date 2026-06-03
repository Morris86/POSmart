import { Text, StyleSheet, View, Pressable, TextInput } from 'react-native'
import { useState } from 'react';
import { useOrder } from '@/context/orderContext';
import { usePayment } from '@/context/paymentContext';

interface TipOption {
  percentage: number;
  amount: number;
}

export function AddTip() {
  const { total } = useOrder();
  const { proceedWithPayment } = usePayment();

  const [selectedTip, setSelectedTip] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [isCustomSelected, setIsCustomSelected] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const tipOptions: TipOption[] = [
    { percentage: 20, amount: Math.round((total * 0.20) * 100) / 100 },
    { percentage: 18, amount: Math.round((total * 0.18) * 100) / 100 },
    { percentage: 15, amount: Math.round((total * 0.15) * 100) / 100 },
  ];

  const handleTipSelection = (tipAmount: number) => {
    setSelectedTip(tipAmount);
    setIsCustomSelected(false);
    setCustomAmount('');
  };

  const handleCustomSelect = () => {
    setIsCustomSelected(true);
    setSelectedTip(null);
  };

  const handleCustomAmountChange = (value: string) => {
    // Only allow valid numeric input
    if (/^\d*\.?\d{0,2}$/.test(value)) {
      setCustomAmount(value);
    }
  };

  const getEffectiveTip = (): number => {
    if (isCustomSelected) {
      return Math.round((parseFloat(customAmount || '0')) * 100) / 100;
    }
    return selectedTip ?? 0;
  };

  const handleAddTip = () => {
    setIsProcessing(true);
    proceedWithPayment(getEffectiveTip());
  };

  const handleNoTip = () => {
    setIsProcessing(true);
    proceedWithPayment(0);
  };

  const canProceed =
    selectedTip !== null ||
    (isCustomSelected && customAmount !== '' && parseFloat(customAmount) > 0);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Add a Tip?</Text>
      <Text style={styles.subtitle}>Order Total: ${total.toFixed(2)}</Text>

      <View style={styles.tipsContainer}>
        {tipOptions.map((option, index) => {
          const isSelected = !isCustomSelected && selectedTip === option.amount;
          return (
            <Pressable
              key={index}
              style={[styles.tipButton, isSelected && styles.tipButtonSelected]}
              onPress={() => handleTipSelection(option.amount)}
            >
              <Text style={[styles.tipPercentage, isSelected && styles.tipTextSelected]}>
                {option.percentage}%
              </Text>
              <Text style={[styles.tipAmount, isSelected && styles.tipTextSelected]}>
                ${option.amount.toFixed(2)}
              </Text>
            </Pressable>
          );
        })}

        <Pressable
          style={[styles.tipButton, isCustomSelected && styles.tipButtonSelected]}
          onPress={handleCustomSelect}
        >
          <Text style={[styles.tipPercentage, isCustomSelected && styles.tipTextSelected]}>
            Custom
          </Text>
          <Text style={[styles.tipAmount, isCustomSelected && styles.tipTextSelected]}>
            ✎
          </Text>
        </Pressable>
      </View>

      {isCustomSelected && (
        <View style={styles.customInputContainer}>
          <Text style={styles.currencySymbol}>$</Text>
          <TextInput
            style={styles.customInput}
            placeholder="0.00"
            keyboardType="decimal-pad"
            value={customAmount}
            onChangeText={handleCustomAmountChange}
            autoFocus
          />
        </View>
      )}

      <Pressable
        style={({ pressed }) => [
          styles.button,
          (!canProceed || isProcessing) && styles.disabled,
          pressed && canProceed && !isProcessing && styles.buttonPress,
        ]}
        onPress={handleAddTip}
        disabled={!canProceed || isProcessing}
      >
        <Text style={styles.buttonText}>
          Add Tip{canProceed ? ` $${getEffectiveTip().toFixed(2)}` : ''}
        </Text>
      </Pressable>

      <Pressable
        style={({ pressed }) => [styles.noTipButton, pressed && !isProcessing && styles.noTipButtonPress]}
        disabled={isProcessing}
        onPress={handleNoTip}
      >
        <Text style={styles.noTipText}>No Tip</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 24,
    paddingHorizontal: 16,
  },
  label: {
    color: '#000',
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    color: '#666',
    fontSize: 14,
    fontWeight: '500',
  },
  tipsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  tipButton: {
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#E0E0E0',
  },
  tipButtonSelected: {
    backgroundColor: '#EBF2FF',
    borderColor: '#0066FF',
  },
  tipPercentage: {
    color: '#666',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  tipAmount: {
    color: '#000',
    fontSize: 20,
    fontWeight: '700',
  },
  tipTextSelected: {
    color: '#0066FF',
  },
  customInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#0066FF',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#EBF2FF',
  },
  currencySymbol: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0066FF',
    marginRight: 4,
  },
  customInput: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    minWidth: 80,
  },
  button: {
    backgroundColor: '#0066FF',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 10,
    width: 240,
    alignItems: 'center',
  },
  buttonPress: {
    backgroundColor: '#25487d',
  },
  disabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
  },
  noTipButton: {
    paddingVertical: 8,
  },
  noTipButtonPress: {
    opacity: 0.5,
  },
  noTipText: {
    color: '#666',
    fontWeight: '500',
    fontSize: 14,
    textDecorationLine: 'underline',
  },
});