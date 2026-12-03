import { Stack } from 'expo-router';

export default function AiSummaryStackLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="processing" />
      <Stack.Screen name="result" />
    </Stack>
  );
}
