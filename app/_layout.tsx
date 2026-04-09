import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    // This tells the app to load screens without the ugly default top header bar
    <Stack screenOptions={{ headerShown: false }}>
      {/* 1. The Gateway loads FIRST */}
      <Stack.Screen name="index" />
      
      {/* 2. The Tabs load ONLY when told to by the Gateway */}
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}