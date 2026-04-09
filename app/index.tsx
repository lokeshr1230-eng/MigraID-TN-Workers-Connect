import { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';

export default function SplashScreen() {
  const [role, setRole] = useState('Worker');
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState(1);
  const [otp, setOtp] = useState('');

  const handleSendOtp = () => {
    if (phone.length < 10) return Alert.alert("Invalid Number", "Please enter a valid 10-digit mobile number.");
    setStep(2);
  };

  const handleVerifyOtp = () => {
    if (otp === '123456') {
      // --- THIS IS THE MAGIC LINE THAT FIXES THE BUG! ---
      // It actively carries the phone and role over to the 5-tabs page.
      router.replace({
        pathname: '/(tabs)',
        params: { phone: phone, role: role }
      });
    } else {
      Alert.alert("Error", "Incorrect OTP.");
      setOtp('');
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.container}>
      
      {/* HEADER LOGO & TEXT */}
      <View style={styles.headerContainer}>
        <View style={styles.logoCircle}>
          <Ionicons name="construct" size={40} color="white" />
        </View>
        <Text style={styles.title}>Workers Connect</Text>
        <Text style={styles.subtitle}>Secure Attendance Platform</Text>
      </View>

      {/* INTERACTIVE WHITE CARD */}
      <View style={styles.card}>
        {step === 1 ? (
          <>
            <Text style={styles.label}>SELECT YOUR ROLE</Text>
            <View style={styles.roleContainer}>
              <TouchableOpacity 
                style={[styles.roleBtn, role === 'Contractor' && styles.roleBtnActive]} 
                onPress={() => setRole('Contractor')}
              >
                <Text style={[styles.roleBtnText, role === 'Contractor' && styles.roleBtnTextActive]}>Contractor</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.roleBtn, role === 'Worker' && styles.roleBtnActive]} 
                onPress={() => setRole('Worker')}
              >
                <Text style={[styles.roleBtnText, role === 'Worker' && styles.roleBtnTextActive]}>Worker</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>ENTER MOBILE NUMBER</Text>
            <View style={styles.inputContainer}>
              <Text style={styles.countryCode}>+91</Text>
              <TextInput 
                style={styles.input} 
                keyboardType="phone-pad" 
                maxLength={10} 
                value={phone} 
                onChangeText={setPhone} 
                placeholder="9876543210"
                placeholderTextColor="#94A3B8"
              />
            </View>

            <TouchableOpacity style={styles.actionBtn} onPress={handleSendOtp}>
              <Text style={styles.actionBtnText}>Send OTP</Text>
              <Ionicons name="arrow-forward" size={20} color="white" style={{marginLeft: 8}} />
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity style={styles.backBtn} onPress={() => setStep(1)}>
              <Ionicons name="arrow-back" size={20} color="#64748B" />
              <Text style={styles.backBtnText}>Change Number</Text>
            </TouchableOpacity>

            <Text style={styles.label}>ENTER 6-DIGIT OTP SENT TO</Text>
            <Text style={styles.otpTarget}>+91 {phone}</Text>
            
            <View style={styles.inputContainer}>
              <TextInput 
                style={[styles.input, {textAlign: 'center', letterSpacing: 8, fontSize: 24}]} 
                keyboardType="number-pad" 
                maxLength={6} 
                secureTextEntry
                value={otp} 
                onChangeText={setOtp} 
                autoFocus
              />
            </View>

            <TouchableOpacity style={styles.actionBtn} onPress={handleVerifyOtp}>
              <Text style={styles.actionBtnText}>Verify & Secure Login</Text>
              <Ionicons name="shield-checkmark" size={20} color="white" style={{marginLeft: 8}} />
            </TouchableOpacity>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1E293B', justifyContent: 'center', alignItems: 'center', padding: 20 },
  headerContainer: { alignItems: 'center', marginBottom: 40 },
  logoCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#0066cc', justifyContent: 'center', alignItems: 'center', marginBottom: 20, elevation: 5 },
  title: { fontSize: 28, fontWeight: 'bold', color: 'white', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#94A3B8' },
  card: { backgroundColor: 'white', width: '100%', borderRadius: 20, padding: 25, elevation: 10 },
  label: { fontSize: 12, fontWeight: 'bold', color: '#64748B', letterSpacing: 1, marginBottom: 10 },
  roleContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 30 },
  roleBtn: { flex: 1, paddingVertical: 12, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, alignItems: 'center', marginHorizontal: 5 },
  roleBtnActive: { borderColor: '#0066cc', backgroundColor: '#EFF6FF' },
  roleBtnText: { fontSize: 16, fontWeight: '600', color: '#64748B' },
  roleBtnTextActive: { color: '#0066cc' },
  inputContainer: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, paddingHorizontal: 15, marginBottom: 30, height: 60 },
  countryCode: { fontSize: 18, fontWeight: 'bold', color: '#333', marginRight: 10 },
  input: { flex: 1, fontSize: 18, color: '#333' },
  actionBtn: { backgroundColor: '#10B981', flexDirection: 'row', height: 60, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  actionBtnText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
  backBtn: { flexDirection: 'row', alignItems: 'center', marginBottom: 25 },
  backBtnText: { fontSize: 16, color: '#64748B', marginLeft: 5 },
  otpTarget: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 25 }
});