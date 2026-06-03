import { token } from "@/Interfaces/intefaces";
import { checkOnboarding, create_stripe_account } from "@/queries/Stripe";
import { getOnboardURL, saveOnboardURL } from "@/util/Payments/saveUrl";
import { getUser } from "@/util/Users/userUtils";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ActivityIndicator, AppState, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { light as C } from "@/theme/colors";

interface response {
  token: token,
  onboarding_url: string
}

export default function Onboarding() {
  const [loading, setLoading] = useState(false)
  const [onboardingURL, setOnboardingURL] = useState<string | null>(null)
  const [hasStripeAccount, setHasStripeAccount] = useState(false)
  const queryClient = useQueryClient()

  useEffect(() => {
    const init = async () => {
      const user: token = await getUser()
      if (user?.stripe_account_id) {
        setHasStripeAccount(true)
        return
      }
      const url = await getOnboardURL()
      if (url) setOnboardingURL(url)
    }
    init()
  }, [])

  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (nextState) => {
      if (nextState === 'active' && loading) {
        const status = await checkOnboarding()
        if (status.valid) {
          setLoading(false)
          setOnboardingURL(null)
          await saveOnboardURL('')
          setHasStripeAccount(true)
          await queryClient.invalidateQueries()
        }
      }
    })
    return () => subscription.remove()
  }, [loading])

  const handleSubmit = async () => {
    setLoading(true)
    try {
      const resp: response = await create_stripe_account()
      await saveOnboardURL(resp.onboarding_url)
      setOnboardingURL(resp.onboarding_url)
      await Linking.openURL(resp.onboarding_url)
    } catch {
      setLoading(false)
    }
  }

  const handleContinue = async () => {
    if (!onboardingURL) return
    setLoading(true)
    try {
      await Linking.openURL(onboardingURL)
    } catch {
      setLoading(false)
    }
  }

  const handleReset = async () => {
    await saveOnboardURL('')
    setOnboardingURL(null)
    setLoading(false)
  }

  // Already onboarded
  if (hasStripeAccount) {
    return (
      <View style={styles.container}>
        <Text style={styles.icon}>✅</Text>
        <Text style={styles.title}>You're all set!</Text>
        <Text style={styles.subtitle}>
          Your Stripe account is connected. You're ready to accept payments.
        </Text>
      </View>
    )
  }

  // Incomplete onboarding
  if (onboardingURL) {
    return (
      <View style={styles.container}>
        <Text style={styles.icon}>⚠️</Text>
        <Text style={styles.title}>Finish Setting Up</Text>
        <Text style={styles.subtitle}>
          Your Stripe onboarding is incomplete. Complete it to start accepting payments.
        </Text>
        <Pressable
          onPress={handleContinue}
          style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.8 }]}
        >
          <Text style={styles.primaryBtnText}>Continue Onboarding</Text>

        </Pressable>
        <Pressable
          onPress={handleReset}
          style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.7 }]}
        >
          <Text style={styles.secondaryBtnText}>Start Over</Text>
        </Pressable>
      </View>
    )
  }

  // Not started
  return (
    <View style={styles.container}>
      <Text style={styles.icon}>🏦</Text>
      <Text style={styles.title}>Connect Your Bank</Text>
      <Text style={styles.subtitle}>
        Set up a Stripe account to start accepting payments at your restaurant.
      </Text>
      <Pressable
        onPress={handleSubmit}
        disabled={loading}
        style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.8 }]}
      >
        {loading
          ? <ActivityIndicator color="#fff" />
          : <Text style={styles.primaryBtnText}>Start Onboarding</Text>
        }
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 12,
  },
  icon: {
    fontSize: 52,
    marginBottom: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: '#111827',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 8,
  },
  primaryBtn: {
    width: '100%',
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.brand,
    marginTop: 8,
  },
  primaryBtnText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 15,
  },
  secondaryBtn: {
    width: '100%',
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  secondaryBtnText: {
    color: '#374151',
    fontWeight: '800',
    fontSize: 15,
  },
})