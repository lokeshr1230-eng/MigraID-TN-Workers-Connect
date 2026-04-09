import { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, TextInput, ActivityIndicator, Alert } from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';

export default function ContractorDashboard() {
  const [location, setLocation] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [siteName, setSiteName] = useState('');
  const [loading, setLoading] = useState(true);

  const BACKEND_URL = 'http://192.168.29.122:8080';

  // Ask for GPS Permissions the second they open this screen
  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setErrorMsg('GPS Permission was denied. Please enable it in your phone settings.');
        setLoading(false);
        return;
      }
      fetchLocation();
    })();
  }, []);

  const fetchLocation = async () => {
    setLoading(true);
    try {
      // Accuracy.Highest forces the phone to use the actual GPS satellite chip, not just Wi-Fi towers
      let loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest });
      setLocation({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude
      });
      setErrorMsg(null);
    } catch (error) {
      setErrorMsg("Could not fetch satellite data. Are you indoors?");
    }
    setLoading(false);
  };

  const handleSaveWorkSite = async () => {
    if (!siteName.trim()) {
      Alert.alert("Missing Info", "Please provide a name for this Work Site.");
      return;
    }

    try {
      // Send the GPS data to our new Spring Boot Endpoint
      const response = await axios.post(`${BACKEND_URL}/api/worksites/create`, {
        siteName: siteName,
        latitude: location.latitude,
        longitude: location.longitude
      });

      // Check the boolean flag that Spring Boot calculated!
      if (response.data.withinTNBoundary) {
         Alert.alert("Success! 📍", `Geo-Fence Locked for ${siteName}!\nTN Boundary Verified ✅`);
         setSiteName(''); // Clear the input
      } else {
         Alert.alert("Warning! ⚠️", `Geo-Fence saved, but coordinates are OUTSIDE Tamil Nadu boundaries!`);
      }
    } catch (error) {
      Alert.alert("Error", "Could not connect to the backend server.");
    }
  };
  return (
    <View style={styles.container}>
      <View style={styles.headerContainer}>
        <Text style={styles.header}>Master Dashboard</Text>
        <Text style={styles.subHeader}>Contractor Portal</Text>
      </View>

      <View style={styles.card}>
        <View style={styles.iconContainer}>
          <Ionicons name="location-sharp" size={40} color="#10B981" />
        </View>
        <Text style={styles.cardTitle}>Establish Geo-Fence</Text>
        <Text style={styles.cardDesc}>
          Stand in the exact center of your construction site. We will use your phone's GPS to create the master boundary.
        </Text>

        <Text style={styles.inputLabel}>Work Site Name</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g., Tower A - Foundation"
          value={siteName}
          onChangeText={setSiteName}
        />

        <View style={styles.gpsBox}>
          <Text style={styles.gpsLabel}>Current Coordinates:</Text>
          {loading ? (
            <ActivityIndicator size="small" color="#0066cc" />
          ) : location ? (
            <Text style={styles.gpsData}>
              Lat: {location.latitude.toFixed(6)}{'\n'}Lng: {location.longitude.toFixed(6)}
            </Text>
          ) : (
            <Text style={styles.gpsError}>{errorMsg}</Text>
          )}
          
          <TouchableOpacity onPress={fetchLocation} style={styles.refreshBtn}>
            <Ionicons name="refresh" size={18} color="#0066cc" />
            <Text style={styles.refreshText}>Refresh GPS</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity 
          style={[styles.saveBtn, (!location || !siteName) && styles.saveBtnDisabled]} 
          onPress={handleSaveWorkSite}
          disabled={!location || !siteName}
        >
          <Text style={styles.saveBtnText}>Lock in Work Site</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// --- STYLES ---
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1E293B', paddingTop: 60, paddingHorizontal: 20 },
  headerContainer: { marginBottom: 30 },
  header: { fontSize: 32, fontWeight: 'bold', color: 'white' },
  subHeader: { fontSize: 18, color: '#94A3B8', marginTop: 5 },
  card: { backgroundColor: 'white', borderRadius: 24, padding: 25, elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10 },
  iconContainer: { width: 70, height: 70, borderRadius: 35, backgroundColor: '#D1FAE5', justifyContent: 'center', alignItems: 'center', alignSelf: 'center', marginBottom: 20 },
  cardTitle: { fontSize: 22, fontWeight: 'bold', color: '#1E293B', textAlign: 'center', marginBottom: 10 },
  cardDesc: { fontSize: 14, color: '#64748B', textAlign: 'center', marginBottom: 25, lineHeight: 20 },
  inputLabel: { fontSize: 14, fontWeight: 'bold', color: '#64748B', marginBottom: 8 },
  input: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, padding: 16, fontSize: 16, color: '#333', marginBottom: 25 },
  gpsBox: { backgroundColor: '#F1F5F9', borderRadius: 12, padding: 20, alignItems: 'center', marginBottom: 30 },
  gpsLabel: { fontSize: 12, fontWeight: 'bold', color: '#64748B', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 },
  gpsData: { fontSize: 18, fontWeight: '700', color: '#0F172A', textAlign: 'center', lineHeight: 28 },
  gpsError: { color: '#EF4444', textAlign: 'center', fontSize: 14 },
  refreshBtn: { flexDirection: 'row', alignItems: 'center', marginTop: 15, paddingVertical: 8, paddingHorizontal: 15, backgroundColor: '#E0F2FE', borderRadius: 20 },
  refreshText: { color: '#0066cc', fontWeight: 'bold', marginLeft: 6 },
  saveBtn: { backgroundColor: '#10B981', paddingVertical: 18, borderRadius: 16, alignItems: 'center' },
  saveBtnDisabled: { backgroundColor: '#94A3B8' },
  saveBtnText: { color: 'white', fontSize: 18, fontWeight: 'bold' }
});