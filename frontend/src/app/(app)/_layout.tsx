import { Stack } from 'expo-router';
import { DrawerProvider } from '@/context/drawer-context';
import { FocusProvider } from '@/context/focus-context';
import { ScheduleProvider } from '@/context/schedule-context';
import { ProfileProvider } from '@/context/profile-context';
import { AiSummaryProvider } from '@/context/ai-summary-context';
import AppDrawer from '@/components/navigation/AppDrawer';

export default function AppLayout() {
  return (
    <ProfileProvider>
      <AiSummaryProvider>
        <DrawerProvider>
          <ScheduleProvider>
            <FocusProvider>
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="countdown" options={{ headerShown: false }} />
                <Stack.Screen name="personal-info" options={{ headerShown: false }} />
                <Stack.Screen name="account-security" options={{ headerShown: false }} />
                <Stack.Screen name="help-center" options={{ headerShown: false }} />
                <Stack.Screen name="upgrade" options={{ headerShown: false }} />
              </Stack>
              <AppDrawer />
            </FocusProvider>
          </ScheduleProvider>
        </DrawerProvider>
      </AiSummaryProvider>
    </ProfileProvider>
  );
}
