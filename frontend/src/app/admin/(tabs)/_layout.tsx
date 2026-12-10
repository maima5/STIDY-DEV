import { Tabs } from 'expo-router';
import AdminBottomTabBar from '@/components/admin/AdminBottomTabBar';

export default function AdminTabsLayout() {
  return (
    <Tabs tabBar={(props) => <AdminBottomTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="users" />
      <Tabs.Screen name="activity" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
