import { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, FlatList, ActivityIndicator, Modal, Alert, TextInput, PanResponder, Animated, ScrollView, Image } from 'react-native';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons'; 
import Svg, { Line, Circle } from 'react-native-svg';
import * as Location from 'expo-location'; 
import { useLocalSearchParams, Tabs, useRouter } from 'expo-router'; 
import * as ImagePicker from 'expo-image-picker'; 

// --- THE CUSTOM PHYSICS ENGINE: PATTERN LOCK ---
const CustomPatternLock = ({ onComplete, resetKey }) => {
  const [pattern, setPattern] = useState([]);
  const patternRef = useRef([]); 
  const [currentPoint, setCurrentPoint] = useState(null);

  const DOTS = [
    { id: '1', x: 40, y: 40 },  { id: '2', x: 125, y: 40 },  { id: '3', x: 210, y: 40 },
    { id: '4', x: 40, y: 125 }, { id: '5', x: 125, y: 125 }, { id: '6', x: 210, y: 125 },
    { id: '7', x: 40, y: 210 }, { id: '8', x: 125, y: 210 }, { id: '9', x: 210, y: 210 },
  ];

  useEffect(() => { setPattern([]); patternRef.current = []; setCurrentPoint(null); }, [resetKey]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => { const { locationX, locationY } = e.nativeEvent; handleTouch(locationX, locationY, true); },
      onPanResponderMove: (e) => { const { locationX, locationY } = e.nativeEvent; setCurrentPoint({ x: locationX, y: locationY }); handleTouch(locationX, locationY, false); },
      onPanResponderRelease: () => { setCurrentPoint(null); if (patternRef.current.length > 0) onComplete(patternRef.current.join('')); }
    })
  ).current;

  const handleTouch = (x, y, isStart) => {
    const hitDot = DOTS.find(d => Math.hypot(d.x - x, d.y - y) < 30);
    if (hitDot) {
      setPattern(prev => {
        let nextPattern = prev;
        if (isStart) nextPattern = [hitDot.id];
        else if (!prev.includes(hitDot.id)) nextPattern = [...prev, hitDot.id];
        patternRef.current = nextPattern; 
        return nextPattern;
      });
    }
  };

  return (
    <View style={{ width: 250, height: 250, marginTop: 20 }} {...panResponder.panHandlers}>
      <Svg height="250" width="250" style={StyleSheet.absoluteFill}>
        {pattern.map((dotId, index) => {
          if (index === 0) return null;
          const prevDot = DOTS.find(d => d.id === pattern[index - 1]);
          const currDot = DOTS.find(d => d.id === dotId);
          return <Line key={`line-${index}`} x1={prevDot.x} y1={prevDot.y} x2={currDot.x} y2={currDot.y} stroke="#0066cc" strokeWidth="6" strokeLinecap="round" />;
        })}
        {currentPoint && pattern.length > 0 && <Line x1={DOTS.find(d => d.id === pattern[pattern.length - 1]).x} y1={DOTS.find(d => d.id === pattern[pattern.length - 1]).y} x2={currentPoint.x} y2={currentPoint.y} stroke="#0066cc" strokeWidth="6" strokeLinecap="round" opacity="0.6" />}
        {DOTS.map(dot => <Circle key={dot.id} cx={dot.x} cy={dot.y} r={pattern.includes(dot.id) ? "12" : "8"} fill={pattern.includes(dot.id) ? "#0066cc" : "#CBD5E1"} />)}
      </Svg>
    </View>
  );
};

const WORKER_ROLES = [
  "Construction & Building", "Textiles & Garments", "Factories & Manufacturing",
  "Hotels & Hospitality", "Security Services", "Agriculture & Farming",
  "Retail & Warehouses", "Domestic Work", "Daily Wage Labour", "Other"
];

export default function HomeScreen() {
  const params = useLocalSearchParams();
  const router = useRouter(); 
  
  const [ACTIVE_PHONE] = useState(params.phone ? params.phone as string : '9876543210'); 
  const [PASSED_ROLE] = useState(params.role ? (params.role as string).toUpperCase() : 'WORKER');

  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loggedInUser, setLoggedInUser] = useState(null); 
  const [punchingIn, setPunchingIn] = useState(false);
  const [activeTab, setActiveTab] = useState('attendance'); 

  const [contractorModalVisible, setContractorModalVisible] = useState(false);
  const [contractorName, setContractorName] = useState('');

  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState(WORKER_ROLES[0]);
  const [editDob, setEditDob] = useState(''); 
  const [editPhone, setEditPhone] = useState(ACTIVE_PHONE);
  const [editPhoto, setEditPhoto] = useState(null); 
  const [roleModalVisible, setRoleModalVisible] = useState(false);

  const [changePhoneModalVisible, setChangePhoneModalVisible] = useState(false);
  const [changePhoneStep, setChangePhoneStep] = useState(1);
  const [oldPhoneOtp, setOldPhoneOtp] = useState('');
  const [newPhoneNumber, setNewPhoneNumber] = useState('');
  const [newPhoneOtp, setNewPhoneOtp] = useState('');

  useEffect(() => {
    if (loggedInUser) {
      setEditName(loggedInUser.fullName || '');
      setEditRole(loggedInUser.industryRole || (loggedInUser.role === 'CONTRACTOR' ? 'Contractor' : WORKER_ROLES[0]));
      setEditDob(loggedInUser.dateOfBirth || '');
      setEditPhone(loggedInUser.phoneNumber || ACTIVE_PHONE);
      setEditPhoto(loggedInUser.profilePhotoUrl || null);
    }
  }, [loggedInUser]);

  const flipAnim = useRef(new Animated.Value(0)).current;
  const [isFlipped, setIsFlipped] = useState(false);

  const [selectedProfile, setSelectedProfile] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [loginMode, setLoginMode] = useState('PATTERN'); 
  const [securityInput, setSecurityInput] = useState('');
  const [resetKey, setResetKey] = useState(0); 

  const [registerModalVisible, setRegisterModalVisible] = useState(false);
  const [newName, setNewName] = useState('');
  const [registerMode, setRegisterMode] = useState('PATTERN'); 
  const [newSecurityInput, setNewSecurityInput] = useState('');

  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [profileToDelete, setProfileToDelete] = useState(null);
  const [deleteMode, setDeleteMode] = useState('PATTERN');
  const [deleteInput, setDeleteInput] = useState('');
  const [deleteResetKey, setDeleteResetKey] = useState(0);

  const [forgotModalVisible, setForgotModalVisible] = useState(false);
  const [forgotStep, setForgotStep] = useState(1);
  const [forgotPhone, setForgotPhone] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [resetMode, setResetMode] = useState('PATTERN');
  const [resetInput, setResetInput] = useState('');
  const [resetResetKey, setResetResetKey] = useState(0);

  const BACKEND_URL = 'http://192.168.29.122:8080';

  useEffect(() => { 
    fetchProfiles(); 
  }, [ACTIVE_PHONE, PASSED_ROLE]);

  const fetchProfiles = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/auth/profiles?phoneNumber=${ACTIVE_PHONE}`);
      const fetchedProfiles = response.data;
      setProfiles(fetchedProfiles);

      if (PASSED_ROLE === 'CONTRACTOR') {
         const existingContractor = fetchedProfiles.find(p => p.industryRole === 'Contractor');
         if (existingContractor) {
             setSelectedProfile(existingContractor);
             setLoginMode('PATTERN');
             setModalVisible(true);
         } else {
             setContractorModalVisible(true);
         }
      }
      setLoading(false);
    } catch (error) { setLoading(false); }
  };

  const handleContractorLoginFinal = async () => {
    if (contractorName.trim() === '') return Alert.alert("Required", "Please enter your name.");
    try {
      const response = await axios.post(`${BACKEND_URL}/api/auth/register`, { 
        phoneNumber: ACTIVE_PHONE, fullName: contractorName, pattern: '0000', role: 'CONTRACTOR' 
      });
      await axios.put(`${BACKEND_URL}/api/auth/profile/${response.data.wcId}`, { industryRole: 'Contractor' });
      
      setContractorModalVisible(false);
      setLoggedInUser({ wcId: response.data.wcId, fullName: contractorName, phoneNumber: ACTIVE_PHONE, role: 'CONTRACTOR', industryRole: 'Contractor' });
      setActiveTab('attendance'); 
    } catch (error) { Alert.alert("Error", "Could not create contractor profile."); }
  };

  const handleFlipCard = () => {
    Animated.spring(flipAnim, { toValue: isFlipped ? 0 : 180, friction: 8, tension: 10, useNativeDriver: true }).start();
    setIsFlipped(!isFlipped);
  };
  const frontInterpolate = flipAnim.interpolate({ inputRange: [0, 180], outputRange: ['0deg', '180deg'] });
  const backInterpolate = flipAnim.interpolate({ inputRange: [0, 180], outputRange: ['180deg', '360deg'] });
  const frontOpacity = flipAnim.interpolate({ inputRange: [89, 90], outputRange: [1, 0] });
  const backOpacity = flipAnim.interpolate({ inputRange: [89, 90], outputRange: [0, 1] });
  const frontAnimatedStyle = { transform: [{ rotateY: frontInterpolate }], opacity: frontOpacity };
  const backAnimatedStyle = { transform: [{ rotateY: backInterpolate }], opacity: backOpacity, position: 'absolute' as 'absolute', top: 0, left: 0, right: 0, bottom: 0 };


  const verifySecurityCode = async (enteredCode) => {
    try {
      const response = await axios.post(`${BACKEND_URL}/api/auth/login`, { wcId: selectedProfile.wcId, pattern: enteredCode });
      if (response.data.success) { 
        const fullProfileResponse = await axios.get(`${BACKEND_URL}/api/auth/profiles?phoneNumber=${ACTIVE_PHONE}`);
        const fullProfile = fullProfileResponse.data.find(p => p.wcId === selectedProfile.wcId);
        setModalVisible(false); setLoggedInUser(fullProfile || selectedProfile); setActiveTab('attendance'); setIsFlipped(false); flipAnim.setValue(0);
      }
    } catch (error) { Alert.alert("Access Denied", "Incorrect PIN or Pattern."); setSecurityInput(''); setResetKey(prev => prev + 1); }
  };

  const handleRegisterWorker = async () => {
    if (newName.trim() === '' || newSecurityInput.length < 4) return Alert.alert("Invalid Input", "Provide a name and connect at least 4 dots.");
    try {
      const response = await axios.post(`${BACKEND_URL}/api/auth/register`, { phoneNumber: ACTIVE_PHONE, fullName: newName, pattern: newSecurityInput, role: 'WORKER' });
      Alert.alert("Success!", `${newName} registered with ID: ${response.data.wcId}`);
      setRegisterModalVisible(false); setNewName(''); setNewSecurityInput(''); fetchProfiles(); 
    } catch (error) { Alert.alert("Registration Failed", "Could not connect to the server."); }
  };

  const handlePunchIn = async () => {
    setPunchingIn(true);
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') { Alert.alert("Permission Denied", "GPS is required."); setPunchingIn(false); return; }
      let loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest });
      const response = await axios.post(`${BACKEND_URL}/api/attendance/punch-in`, { wcId: loggedInUser.wcId, latitude: loc.coords.latitude, longitude: loc.coords.longitude });
      if (response.data.success) Alert.alert("✅ Present!", `Distance: ${response.data.distanceMeters}m\n\n${response.data.message}`);
    } catch (error) {
      if (error.response && error.response.status === 403) Alert.alert("❌ Access Denied", `Distance: ${error.response.data.distanceMeters}m\n\nYou are outside the zone!`);
      else Alert.alert("Error", "Could not connect to the server.");
    }
    setPunchingIn(false);
  };

  const handleDeletePress = (profile) => {
    setProfileToDelete(profile);
    setDeleteInput(''); setDeleteMode('PATTERN'); setDeleteResetKey(prev => prev + 1);
    setDeleteModalVisible(true);
  };

  const verifyAndDeleteProfile = async (enteredCode) => {
    try {
      const verifyRes = await axios.post(`${BACKEND_URL}/api/auth/login`, { wcId: profileToDelete.wcId, pattern: enteredCode });
      if (verifyRes.data.success) {
        await axios.delete(`${BACKEND_URL}/api/auth/profile/${profileToDelete.wcId}`);
        Alert.alert("Deleted", "Account has been permanently removed.");
        setDeleteModalVisible(false);
        if (loggedInUser && loggedInUser.wcId === profileToDelete.wcId) {
            setLoggedInUser(null);
            setTimeout(() => router.replace('/'), 100); 
        }
        fetchProfiles();
      }
    } catch (error) {
      Alert.alert("Access Denied", "Incorrect Security PIN/Pattern. Cannot delete profile.");
      setDeleteInput(''); setDeleteResetKey(prev => prev + 1);
    }
  };

  const handleForgotSendOTP = () => {
    if (forgotPhone.length < 10) return Alert.alert("Invalid Number", "Enter a valid 10-digit mobile number.");
    Alert.alert("SMS Sent", "A mock OTP of '123456' has been sent.");
    setForgotStep(2);
  };

  const handleForgotVerifyOTP = () => {
    if (forgotOtp === '123456') { setForgotStep(3); setResetMode('PATTERN'); setResetResetKey(prev => prev + 1);
    } else { Alert.alert("Error", "Incorrect OTP."); setForgotOtp(''); }
  };

  const handleResetPasswordSubmit = async () => {
    if (resetInput.length < 4) return Alert.alert("Invalid Input", "Please provide a valid 4-point Pattern or PIN.");
    try {
      await axios.post(`${BACKEND_URL}/api/auth/reset-password`, { wcId: selectedProfile.wcId, newPattern: resetInput });
      Alert.alert("Success!", "Security lock has been reset. You can now log in.");
      setForgotModalVisible(false);
    } catch (error) { Alert.alert("Error", "Could not reset password at this time."); }
  };

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.2, base64: true });
    if (!result.canceled) setEditPhoto(`data:image/jpeg;base64,${result.assets[0].base64}`);
  };

  const handleSaveChanges = async () => {
    try {
      await axios.put(`${BACKEND_URL}/api/auth/profile/${loggedInUser.wcId}`, { fullName: editName, industryRole: editRole, dateOfBirth: editDob, profilePhotoUrl: editPhoto });
      setLoggedInUser({ ...loggedInUser, fullName: editName, industryRole: editRole, dateOfBirth: editDob, profilePhotoUrl: editPhoto });
      Alert.alert("Saved", "Profile information permanently updated in the database!");
      fetchProfiles();
    } catch (error) { Alert.alert("Error", "Could not save changes to the database."); }
  };

  const initiatePhoneChange = () => {
    setChangePhoneStep(1); setOldPhoneOtp(''); setNewPhoneNumber(''); setNewPhoneOtp('');
    setChangePhoneModalVisible(true);
    Alert.alert("Security Check", `A mock OTP '123456' has been sent to your current number: ${editPhone}`);
  };

  const handleOldPhoneOtpVerify = () => {
    if (oldPhoneOtp === '123456') setChangePhoneStep(2);
    else { Alert.alert("Error", "Incorrect OTP for current number."); setOldPhoneOtp(''); }
  };

  const sendNewPhoneOtp = () => {
    if (newPhoneNumber.length < 10) return Alert.alert("Invalid Number", "Enter a valid 10-digit mobile number.");
    Alert.alert("OTP Sent", `A mock OTP '123456' has been sent to ${newPhoneNumber}`);
    setChangePhoneStep(3);
  };

  const handleNewPhoneOtpVerify = async () => {
    if (newPhoneOtp === '123456') {
      try {
        await axios.put(`${BACKEND_URL}/api/auth/profile/${loggedInUser.wcId}`, { phoneNumber: newPhoneNumber });
        setEditPhone(newPhoneNumber);
        setLoggedInUser({ ...loggedInUser, phoneNumber: newPhoneNumber });
        setChangePhoneModalVisible(false);
        Alert.alert("Success!", "Your mobile number has been successfully updated in the database.");
        fetchProfiles();
      } catch (error) { Alert.alert("Error", "Could not update phone number in the database."); }
    } else { Alert.alert("Error", "Incorrect OTP for new number."); setNewPhoneOtp(''); }
  };

  const renderSecurityPad = (mode, currentInput, setCurrentInput, resetKey, onSubmit, isRegistering = false) => {
    if (mode === 'PATTERN') {
      return <CustomPatternLock resetKey={resetKey} onComplete={(pattern) => { setCurrentInput(pattern); if (!isRegistering && onSubmit) onSubmit(pattern); }} />;
    } else {
      return (
        <View style={styles.keypad}>
          {[['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9']].map((row, rIdx) => (
            <View key={rIdx} style={styles.keypadRow}>
              {row.map(num => (
                <TouchableOpacity key={num} style={styles.keyButton} onPress={() => {
                  if (currentInput.length < 4) { const newVal = currentInput + num; setCurrentInput(newVal); if (newVal.length === 4 && !isRegistering && onSubmit) onSubmit(newVal); }
                }}><Text style={styles.keyText}>{num}</Text></TouchableOpacity>
              ))}
            </View>
          ))}
          <View style={styles.keypadRow}>
            <View style={styles.keyButtonEmpty} />
            <TouchableOpacity style={styles.keyButton} onPress={() => {
               if (currentInput.length < 4) { const newVal = currentInput + '0'; setCurrentInput(newVal); if (newVal.length === 4 && !isRegistering && onSubmit) onSubmit(newVal); }
            }}><Text style={styles.keyText}>0</Text></TouchableOpacity>
            <TouchableOpacity style={styles.keyButton} onPress={() => setCurrentInput(currentInput.slice(0, -1))}><Ionicons name="backspace-outline" size={28} color="#333" /></TouchableOpacity>
          </View>
        </View>
      );
    }
  };

  const renderProfile = ({ item }) => (
    <TouchableOpacity style={styles.profileCard} onPress={() => { setSelectedProfile(item); setSecurityInput(''); setLoginMode('PATTERN'); setResetKey(prev => prev + 1); setModalVisible(true); }}>
      <View style={styles.avatar}>
        {item.profilePhotoUrl ? (
          <Image source={{ uri: item.profilePhotoUrl }} style={{ width: 70, height: 70, borderRadius: 35 }} />
        ) : (
          <Text style={styles.avatarText}>{item.fullName.charAt(0)}</Text>
        )}
      </View>
      <Text style={styles.profileName}>{item.fullName}</Text>
      <Text style={styles.wcId}>{item.wcId}</Text>
      <TouchableOpacity style={styles.deleteIconBtn} onPress={(e) => { e.stopPropagation(); handleDeletePress(item); }}><Ionicons name="trash" size={20} color="#EF4444" /></TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <>
      <Tabs.Screen options={{ tabBarStyle: { display: 'none' } }} />

      {loggedInUser ? (
        <View style={styles.dashboardRoot}>
          <View style={styles.tabContentArea}>
            
            {activeTab === 'attendance' && (
              <View style={styles.attendanceTab}>
                <Text style={styles.screenTitle}>{loggedInUser.industryRole === 'Contractor' ? 'Contractor Dashboard' : 'Daily Attendance'}</Text>
                
                <TouchableOpacity activeOpacity={1} onPress={handleFlipCard} style={styles.flipCardContainer}>
                  <Animated.View style={[styles.flipCard, styles.flipCardFront, frontAnimatedStyle]}>
                    <Text style={styles.cardHeaderSmall}>IDENTITY CARD</Text>
                    <Ionicons name="qr-code" size={130} color="#1E293B" style={{ marginVertical: 20 }} />
                    <Text style={styles.tapToReveal}>Tap to reveal Identity Card</Text>
                  </Animated.View>
                  <Animated.View style={[styles.flipCard, styles.flipCardBack, backAnimatedStyle]}>
                    <Text style={styles.cardHeaderSmall}>IDENTITY CARD</Text>
                    <View style={styles.idRow}>
                      <View style={styles.idAvatar}>
                         {loggedInUser.profilePhotoUrl ? (
                           <Image source={{ uri: loggedInUser.profilePhotoUrl }} style={{ width: 80, height: 80, borderRadius: 40 }} />
                         ) : (
                           <Text style={styles.avatarTextLarge}>{loggedInUser.fullName.charAt(0)}</Text>
                         )}
                      </View>
                      <View style={styles.idDetails}>
                        <Text style={styles.idName}>{loggedInUser.fullName}</Text>
                        <Text style={styles.idSub}>ID: {loggedInUser.wcId}</Text>
                        <Text style={styles.idSub}>{loggedInUser.industryRole === 'Contractor' ? 'Site Contractor' : (loggedInUser.industryRole || 'Construction Worker')}</Text>
                      </View>
                    </View>
                  </Animated.View>
                </TouchableOpacity>

                {loggedInUser.industryRole !== 'Contractor' && (
                  <TouchableOpacity style={styles.punchInBtn} onPress={handlePunchIn} disabled={punchingIn}>
                    {punchingIn ? <ActivityIndicator size="large" color="white" /> : <><Ionicons name="finger-print" size={40} color="white" /><Text style={styles.punchInText}>PUNCH IN</Text></>}
                  </TouchableOpacity>
                )}
              </View>
            )}

            {activeTab === 'work' && (<View style={styles.placeholderTab}><Ionicons name="briefcase-outline" size={80} color="#CBD5E1" /><Text style={styles.placeholderText}>{loggedInUser.industryRole === 'Contractor' ? 'Manage your work sites here.' : 'Work history & tasks will appear here.'}</Text></View>)}
            {activeTab === 'help' && (<View style={styles.placeholderTab}><Ionicons name="help-buoy-outline" size={80} color="#CBD5E1" /><Text style={styles.placeholderText}>Need assistance? Contact support.</Text></View>)}

            {activeTab === 'profile' && (
              <ScrollView style={{ flex: 1, width: '100%' }} showsVerticalScrollIndicator={false}>
                <Text style={styles.screenTitle}>My Profile</Text>
                
                <TouchableOpacity style={styles.profileEditHeader} onPress={pickImage}>
                   <View style={styles.editAvatar}>
                     {editPhoto ? (
                        <Image source={{ uri: editPhoto }} style={{ width: 100, height: 100, borderRadius: 50 }} />
                     ) : (
                        <Text style={styles.avatarTextLarge}>{editName ? editName.charAt(0) : 'U'}</Text>
                     )}
                     <View style={styles.cameraIconBadge}><Ionicons name="camera" size={18} color="white" /></View>
                   </View>
                </TouchableOpacity>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Full Name</Text>
                  <TextInput style={styles.textInput} value={editName} onChangeText={setEditName} />
                </View>

                {loggedInUser.industryRole !== 'Contractor' && (
                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Industry / Role</Text>
                    <TouchableOpacity style={styles.dropdownButton} onPress={() => setRoleModalVisible(true)}>
                      <Text style={styles.dropdownText}>{editRole}</Text>
                      <Ionicons name="chevron-down" size={20} color="#64748B" />
                    </TouchableOpacity>
                  </View>
                )}

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Date of Birth</Text>
                  <TextInput style={styles.textInput} value={editDob} onChangeText={setEditDob} placeholder="DD-MMM-YYYY" />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Mobile Number</Text>
                  <View style={styles.phoneChangeRow}>
                    <TextInput style={[styles.textInput, { flex: 1, marginBottom: 0, backgroundColor: '#F1F5F9' }]} value={editPhone} editable={false} />
                    <TouchableOpacity style={styles.changePhoneBtn} onPress={initiatePhoneChange}>
                      <Text style={styles.changePhoneText}>Change</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity style={styles.saveProfileBtn} onPress={handleSaveChanges}>
                  <Text style={styles.saveProfileText}>Save Changes</Text>
                </TouchableOpacity>

                {/* FIX: CONTRACTOR SECURE LOGOUT (INSIDE PROFILE) */}
                {loggedInUser.industryRole === 'Contractor' && (
                  <TouchableOpacity style={[styles.dangerZoneBtn, {marginBottom: 15, backgroundColor: 'white', borderColor: '#E2E8F0'}]} onPress={() => { setLoggedInUser(null); setTimeout(() => router.replace('/'), 100); }}>
                    <Ionicons name="log-out-outline" size={20} color="#333" />
                    <Text style={[styles.dangerZoneText, {color: '#333'}]}>Log Out</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity style={styles.dangerZoneBtn} onPress={() => handleDeletePress(loggedInUser)}>
                  <Ionicons name="trash-outline" size={20} color="#EF4444" />
                  <Text style={styles.dangerZoneText}>Delete My Account</Text>
                </TouchableOpacity>
                <View style={{height: 40}} />
              </ScrollView>
            )}
          </View>

          <View style={styles.customTabBar}>
            <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('attendance')}><Ionicons name={activeTab === 'attendance' ? "calendar" : "calendar-outline"} size={24} color={activeTab === 'attendance' ? "#0066cc" : "#64748B"} /><Text style={[styles.tabLabel, activeTab === 'attendance' && styles.tabLabelActive]}>Dashboard</Text></TouchableOpacity>
            <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('work')}><Ionicons name={activeTab === 'work' ? "briefcase" : "briefcase-outline"} size={24} color={activeTab === 'work' ? "#0066cc" : "#64748B"} /><Text style={[styles.tabLabel, activeTab === 'work' && styles.tabLabelActive]}>Work</Text></TouchableOpacity>
            <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('help')}><Ionicons name={activeTab === 'help' ? "help-buoy" : "help-buoy-outline"} size={24} color={activeTab === 'help' ? "#0066cc" : "#64748B"} /><Text style={[styles.tabLabel, activeTab === 'help' && styles.tabLabelActive]}>Help</Text></TouchableOpacity>
            <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('profile')}><Ionicons name={activeTab === 'profile' ? "person" : "person-outline"} size={24} color={activeTab === 'profile' ? "#0066cc" : "#64748B"} /><Text style={[styles.tabLabel, activeTab === 'profile' && styles.tabLabelActive]}>Profile</Text></TouchableOpacity>
            
            {/* FIX: HIDDEN FOR CONTRACTORS IN BOTTOM BAR */}
            {loggedInUser.industryRole !== 'Contractor' && (
              <TouchableOpacity style={styles.tabItem} onPress={() => { setLoggedInUser(null); setTimeout(() => router.replace('/'), 100); }}>
                <Ionicons name="log-out-outline" size={24} color="#EF4444" />
                <Text style={[styles.tabLabel, { color: '#EF4444' }]}>Logout</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

      ) : PASSED_ROLE !== 'CONTRACTOR' ? (
        <View style={styles.container}>
          <View style={styles.gridHeaderRow}>
            <TouchableOpacity onPress={() => router.replace('/')}><Ionicons name="arrow-back" size={28} color="#1E293B" /></TouchableOpacity>
            <Text style={[styles.header, {marginBottom: 0}]}>Worker Profiles</Text>
            <View style={{width: 28}} />
          </View>
          
          {loading ? <ActivityIndicator size="large" color="#0066cc" style={{marginTop: 50}} /> : profiles.filter(p => p.industryRole !== 'Contractor').length > 0 ? <FlatList data={profiles.filter(p => p.industryRole !== 'Contractor')} keyExtractor={(item) => item.wcId} renderItem={renderProfile} numColumns={2} columnWrapperStyle={styles.row} /> : <Text style={styles.noUsersText}>No workers found on this device.</Text>}
          <TouchableOpacity style={styles.addButton} onPress={() => { setNewName(''); setNewSecurityInput(''); setRegisterMode('PATTERN'); setResetKey(prev => prev + 1); setRegisterModalVisible(true); }}><Text style={styles.addButtonText}>+ Add Worker</Text></TouchableOpacity>
        </View>
      ) : (
        <View style={styles.container}>
           <ActivityIndicator size="large" color="#0066cc" style={{marginTop: 50}} /> 
        </View>
      )}

      {/* MODALS */}
      <Modal visible={contractorModalVisible} animationType="slide" transparent={true}><View style={styles.modalOverlay}><View style={[styles.modalContent, {height: '50%'}]}><TouchableOpacity style={styles.closeButton} onPress={() => { setContractorModalVisible(false); router.replace('/'); }}><Ionicons name="close" size={28} color="#333" /></TouchableOpacity><Text style={styles.modalName}>Contractor Setup</Text><Text style={styles.modalInstruction}>Your OTP has been verified.</Text><Text style={styles.inputLabel}>Enter Full Name to continue</Text><TextInput style={styles.textInput} value={contractorName} onChangeText={setContractorName} placeholder="e.g. John Doe" /><TouchableOpacity style={styles.submitRegisterBtn} onPress={handleContractorLoginFinal}><Text style={styles.submitRegisterText}>Go to Dashboard</Text></TouchableOpacity></View></View></Modal>
      <Modal visible={roleModalVisible} animationType="fade" transparent={true}><View style={styles.modalOverlay}><View style={styles.roleModalContent}><View style={styles.registerHeader}><Text style={styles.modalName}>Select Role</Text><TouchableOpacity onPress={() => setRoleModalVisible(false)}><Ionicons name="close" size={24} color="#333" /></TouchableOpacity></View><ScrollView style={{width: '100%'}}>{WORKER_ROLES.map((role, idx) => (<TouchableOpacity key={idx} style={styles.roleOption} onPress={() => { setEditRole(role); setRoleModalVisible(false); }}><Text style={[styles.roleOptionText, editRole === role && { color: '#0066cc', fontWeight: 'bold' }]}>{role}</Text>{editRole === role && <Ionicons name="checkmark" size={20} color="#0066cc" />}</TouchableOpacity>))}</ScrollView></View></View></Modal>
      <Modal visible={changePhoneModalVisible} animationType="slide" transparent={true}><View style={styles.modalOverlay}><View style={[styles.modalContent, {height: '70%'}]}><TouchableOpacity style={styles.closeButton} onPress={() => setChangePhoneModalVisible(false)}><Ionicons name="close" size={28} color="#333" /></TouchableOpacity><Text style={styles.modalName}>Change Mobile Number</Text>{changePhoneStep === 1 && (<><Text style={styles.inputLabel}>Enter OTP sent to old number ({editPhone})</Text><TextInput style={styles.textInput} keyboardType="number-pad" maxLength={6} secureTextEntry value={oldPhoneOtp} onChangeText={setOldPhoneOtp} /><TouchableOpacity style={styles.submitRegisterBtn} onPress={handleOldPhoneOtpVerify}><Text style={styles.submitRegisterText}>Verify Old Number</Text></TouchableOpacity></>)}{changePhoneStep === 2 && (<><Text style={styles.inputLabel}>Enter New Mobile Number</Text><TextInput style={styles.textInput} keyboardType="phone-pad" maxLength={10} value={newPhoneNumber} onChangeText={setNewPhoneNumber} /><TouchableOpacity style={styles.submitRegisterBtn} onPress={sendNewPhoneOtp}><Text style={styles.submitRegisterText}>Send OTP to New Number</Text></TouchableOpacity></>)}{changePhoneStep === 3 && (<><Text style={styles.inputLabel}>Enter OTP sent to new number ({newPhoneNumber})</Text><TextInput style={styles.textInput} keyboardType="number-pad" maxLength={6} secureTextEntry value={newPhoneOtp} onChangeText={setNewPhoneOtp} /><TouchableOpacity style={styles.submitRegisterBtn} onPress={handleNewPhoneOtpVerify}><Text style={styles.submitRegisterText}>Confirm Change</Text></TouchableOpacity></>)}</View></View></Modal>
      <Modal visible={modalVisible} animationType="slide" transparent={true}><View style={styles.modalOverlay}><View style={styles.modalContent}><TouchableOpacity style={styles.closeButton} onPress={() => setModalVisible(false)}><Ionicons name="close" size={28} color="#333" /></TouchableOpacity>{selectedProfile && (<><View style={styles.modalAvatar}>{selectedProfile.profilePhotoUrl ? (<Image source={{ uri: selectedProfile.profilePhotoUrl }} style={{ width: 70, height: 70, borderRadius: 35 }} />) : (<Text style={styles.avatarText}>{selectedProfile.fullName.charAt(0)}</Text>)}</View><Text style={styles.modalName}>Welcome back, {selectedProfile.fullName}</Text><Text style={styles.modalInstruction}>{loginMode === 'PATTERN' ? "Draw your pattern" : "Enter your PIN"}</Text>{loginMode === 'PIN' && (<View style={styles.passcodeContainer}>{[0, 1, 2, 3].map((index) => <View key={index} style={[styles.passcodeDot, securityInput.length > index && styles.passcodeDotFilled]} />)}</View>)}<View style={styles.inputArea}>{renderSecurityPad(loginMode, securityInput, setSecurityInput, resetKey, verifySecurityCode, false)}</View><TouchableOpacity style={styles.switchModeButton} onPress={() => { setLoginMode(loginMode === 'PATTERN' ? 'PIN' : 'PATTERN'); setSecurityInput(''); setResetKey(prev => prev + 1); }}><Text style={styles.switchModeText}>Switch to {loginMode === 'PATTERN' ? 'PIN Pad' : 'Pattern Lock'}</Text></TouchableOpacity><TouchableOpacity onPress={() => { setModalVisible(false); setForgotPhone(ACTIVE_PHONE); setForgotStep(1); setForgotOtp(''); setResetInput(''); setForgotModalVisible(true); }} style={{marginTop: 5}}><Text style={{color: '#64748B', fontWeight: 'bold'}}>Forgot password?</Text></TouchableOpacity></>)}</View></View></Modal>
      <Modal visible={registerModalVisible} animationType="slide" transparent={true}><View style={styles.modalOverlay}><View style={[styles.modalContent, { height: '90%' }]}><View style={styles.registerHeader}><Text style={styles.modalName}>Register Worker</Text><TouchableOpacity onPress={() => setRegisterModalVisible(false)}><Ionicons name="close" size={28} color="#333" /></TouchableOpacity></View><TextInput style={styles.textInput} placeholder="Full Name" value={newName} onChangeText={setNewName} /><Text style={styles.inputLabel}>Create Security {registerMode === 'PATTERN' ? 'Pattern' : 'PIN'}</Text>{registerMode === 'PIN' && (<View style={styles.passcodeContainer}>{[0, 1, 2, 3].map((index) => <View key={index} style={[styles.passcodeDot, newSecurityInput.length > index && styles.passcodeDotFilled]} />)}</View>)}<View style={styles.inputArea}>{renderSecurityPad(registerMode, newSecurityInput, setNewSecurityInput, resetKey, null, true)}</View><TouchableOpacity style={styles.submitRegisterBtn} onPress={handleRegisterWorker}><Text style={styles.submitRegisterText}>Create Profile</Text></TouchableOpacity><TouchableOpacity style={styles.switchModeButton} onPress={() => { setRegisterMode(registerMode === 'PATTERN' ? 'PIN' : 'PATTERN'); setNewSecurityInput(''); setResetKey(prev => prev + 1); }}><Text style={styles.switchModeText}>Switch to {registerMode === 'PATTERN' ? 'PIN Pad' : 'Pattern Lock'}</Text></TouchableOpacity></View></View></Modal>
      <Modal visible={deleteModalVisible} animationType="slide" transparent={true}><View style={styles.modalOverlay}><View style={styles.modalContent}><TouchableOpacity style={styles.closeButton} onPress={() => setDeleteModalVisible(false)}><Ionicons name="close" size={28} color="#333" /></TouchableOpacity>{profileToDelete && (<><View style={[styles.modalAvatar, {backgroundColor: '#EF4444'}]}><Ionicons name="trash" size={32} color="white" /></View><Text style={styles.modalName}>Delete {profileToDelete.fullName}?</Text><Text style={styles.modalInstruction}>Enter current {deleteMode === 'PATTERN' ? 'pattern' : 'PIN'} to confirm deletion.</Text>{deleteMode === 'PIN' && (<View style={styles.passcodeContainer}>{[0, 1, 2, 3].map((index) => <View key={index} style={[styles.passcodeDot, deleteInput.length > index && styles.passcodeDotFilled]} />)}</View>)}<View style={styles.inputArea}>{renderSecurityPad(deleteMode, deleteInput, setDeleteInput, deleteResetKey, verifyAndDeleteProfile, false)}</View><TouchableOpacity style={styles.switchModeButton} onPress={() => { setDeleteMode(deleteMode === 'PATTERN' ? 'PIN' : 'PATTERN'); setDeleteInput(''); setDeleteResetKey(prev => prev + 1); }}><Text style={styles.switchModeText}>Switch to {deleteMode === 'PATTERN' ? 'PIN Pad' : 'Pattern Lock'}</Text></TouchableOpacity></>)}</View></View></Modal>
      <Modal visible={forgotModalVisible} animationType="slide" transparent={true}><View style={styles.modalOverlay}><View style={[styles.modalContent, {height: '80%'}]}><TouchableOpacity style={styles.closeButton} onPress={() => setForgotModalVisible(false)}><Ionicons name="close" size={28} color="#333" /></TouchableOpacity><Text style={styles.modalName}>Reset Password</Text>{forgotStep === 1 && (<><Text style={styles.inputLabel}>Confirm Mobile Number</Text><TextInput style={styles.textInput} keyboardType="phone-pad" value={forgotPhone} onChangeText={setForgotPhone} /><TouchableOpacity style={styles.submitRegisterBtn} onPress={handleForgotSendOTP}><Text style={styles.submitRegisterText}>Send OTP</Text></TouchableOpacity></>)}{forgotStep === 2 && (<><Text style={styles.inputLabel}>Enter 6-Digit OTP</Text><TextInput style={styles.textInput} keyboardType="number-pad" maxLength={6} secureTextEntry value={forgotOtp} onChangeText={setForgotOtp} /><TouchableOpacity style={styles.submitRegisterBtn} onPress={handleForgotVerifyOTP}><Text style={styles.submitRegisterText}>Verify OTP</Text></TouchableOpacity></>)}{forgotStep === 3 && (<><Text style={styles.inputLabel}>Create New {resetMode === 'PATTERN' ? 'Pattern' : 'PIN'}</Text>{resetMode === 'PIN' && (<View style={styles.passcodeContainer}>{[0, 1, 2, 3].map((index) => <View key={index} style={[styles.passcodeDot, resetInput.length > index && styles.passcodeDotFilled]} />)}</View>)}<View style={styles.inputArea}>{renderSecurityPad(resetMode, resetInput, setResetInput, resetResetKey, null, true)}</View><TouchableOpacity style={styles.submitRegisterBtn} onPress={handleResetPasswordSubmit}><Text style={styles.submitRegisterText}>Update Password</Text></TouchableOpacity><TouchableOpacity style={styles.switchModeButton} onPress={() => { setResetMode(resetMode === 'PATTERN' ? 'PIN' : 'PATTERN'); setResetInput(''); setResetResetKey(prev => prev + 1); }}><Text style={styles.switchModeText}>Switch to {resetMode === 'PATTERN' ? 'PIN Pad' : 'Pattern Lock'}</Text></TouchableOpacity></>)}</View></View></Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA', paddingTop: 80, paddingHorizontal: 20 },
  header: { fontSize: 28, fontWeight: 'bold', color: '#1E293B', marginBottom: 30, textAlign: 'center' },
  gridHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30 },
  row: { justifyContent: 'space-between' },
  profileCard: { backgroundColor: 'white', width: '47%', padding: 20, borderRadius: 16, alignItems: 'center', marginBottom: 20, elevation: 3 },
  avatar: { width: 70, height: 70, borderRadius: 35, backgroundColor: '#0066cc', justifyContent: 'center', alignItems: 'center', marginBottom: 10, overflow: 'hidden' },
  avatarText: { color: 'white', fontSize: 32, fontWeight: 'bold' },
  profileName: { fontSize: 18, fontWeight: '600', color: '#333' },
  wcId: { fontSize: 12, color: '#888', marginTop: 4 },
  deleteIconBtn: { marginTop: 15, padding: 5 },
  addButton: { backgroundColor: '#10B981', paddingVertical: 16, borderRadius: 12, alignItems: 'center', marginTop: 'auto', marginBottom: 40 },
  addButtonText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
  noUsersText: { textAlign: 'center', fontSize: 16, color: '#666', marginTop: 20 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end', alignItems: 'center' },
  modalContent: { backgroundColor: 'white', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 30, alignItems: 'center', height: '90%', width: '100%' },
  closeButton: { alignSelf: 'flex-end', padding: 5 },
  modalAvatar: { width: 70, height: 70, borderRadius: 35, backgroundColor: '#0066cc', justifyContent: 'center', alignItems: 'center', marginVertical: 10, overflow: 'hidden' },
  modalName: { fontSize: 22, fontWeight: 'bold', color: '#333', marginBottom: 5 },
  modalInstruction: { fontSize: 16, color: '#666', marginBottom: 10, textAlign: 'center' },
  inputArea: { width: '100%', alignItems: 'center', flex: 1 },
  passcodeContainer: { flexDirection: 'row', gap: 20, marginBottom: 15, marginTop: 10 },
  passcodeDot: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#E2E8F0' },
  passcodeDotFilled: { backgroundColor: '#0066cc' },
  keypad: { width: '100%', maxWidth: 280, gap: 15, marginTop: 20 },
  keypadRow: { flexDirection: 'row', justifyContent: 'space-between' },
  keyButton: { width: 70, height: 70, borderRadius: 35, backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center' },
  keyButtonEmpty: { width: 70, height: 70 },
  keyText: { fontSize: 28, fontWeight: '600', color: '#333' },
  switchModeButton: { marginTop: 10, marginBottom: 20, padding: 15 },
  switchModeText: { color: '#0066cc', fontSize: 16, fontWeight: 'bold' },
  registerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginBottom: 20 },
  inputLabel: { fontSize: 14, fontWeight: 'bold', color: '#64748B', marginBottom: 8, marginTop: 15, alignSelf: 'flex-start' },
  textInput: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 15, fontSize: 16, color: '#333', width: '100%', marginBottom: 5 },
  submitRegisterBtn: { backgroundColor: '#10B981', paddingVertical: 16, borderRadius: 12, alignItems: 'center', marginTop: 15, width: '100%' },
  submitRegisterText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
  dashboardRoot: { flex: 1, backgroundColor: '#F8FAFC' },
  tabContentArea: { flex: 1, paddingHorizontal: 20, paddingTop: 60 },
  attendanceTab: { flex: 1, alignItems: 'center' },
  screenTitle: { fontSize: 26, fontWeight: 'bold', color: '#1E293B', marginBottom: 30, alignSelf: 'flex-start' },
  flipCardContainer: { width: '100%', height: 260, marginBottom: 40 },
  flipCard: { width: '100%', height: '100%', borderRadius: 20, padding: 25, elevation: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.15, shadowRadius: 10 },
  flipCardFront: { backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
  flipCardBack: { backgroundColor: '#E0F2FE', borderWidth: 1, borderColor: '#BAE6FD', justifyContent: 'center' },
  cardHeaderSmall: { fontSize: 12, fontWeight: 'bold', color: '#64748B', letterSpacing: 1.5, position: 'absolute', top: 20, left: 25 },
  tapToReveal: { fontSize: 14, color: '#94A3B8', position: 'absolute', bottom: 20 },
  idRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  idAvatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#0066cc', justifyContent: 'center', alignItems: 'center', marginRight: 20, overflow: 'hidden' },
  avatarTextLarge: { color: 'white', fontSize: 36, fontWeight: 'bold' },
  idDetails: { flex: 1 },
  idName: { fontSize: 22, fontWeight: 'bold', color: '#1E293B', marginBottom: 5 },
  idSub: { fontSize: 14, color: '#64748B', marginBottom: 2 },
  placeholderTab: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  placeholderText: { marginTop: 20, fontSize: 16, color: '#64748B', textAlign: 'center' },
  punchInBtn: { backgroundColor: '#10B981', flexDirection: 'row', paddingVertical: 18, paddingHorizontal: 40, borderRadius: 100, alignItems: 'center', elevation: 5, marginBottom: 20 },
  punchInText: { color: 'white', fontSize: 20, fontWeight: 'bold', marginLeft: 10 },
  customTabBar: { flexDirection: 'row', height: 75, backgroundColor: 'white', borderTopWidth: 1, borderColor: '#E2E8F0', justifyContent: 'space-around', alignItems: 'center', paddingBottom: 10 },
  tabItem: { alignItems: 'center', justifyContent: 'center', flex: 1, height: '100%' },
  tabLabel: { fontSize: 11, marginTop: 4, color: '#64748B', fontWeight: '600' },
  tabLabelActive: { color: '#0066cc', fontWeight: 'bold' },
  
  // Profile Edit Styles
  profileEditHeader: { alignItems: 'center', marginBottom: 30 },
  editAvatar: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#0066cc', justifyContent: 'center', alignItems: 'center', elevation: 5, overflow: 'hidden' },
  cameraIconBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#1E293B', padding: 8, borderRadius: 20, borderWidth: 2, borderColor: 'white' },
  formGroup: { marginBottom: 20 },
  formLabel: { fontSize: 14, fontWeight: 'bold', color: '#64748B', marginBottom: 8 },
  saveProfileBtn: { backgroundColor: '#0066cc', paddingVertical: 16, borderRadius: 12, alignItems: 'center', marginTop: 10, marginBottom: 20 },
  saveProfileText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  dangerZoneBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FEF2F2', paddingVertical: 16, borderRadius: 12, borderWidth: 1, borderColor: '#FECACA' },
  dangerZoneText: { color: '#EF4444', fontSize: 16, fontWeight: 'bold', marginLeft: 8 },
  dropdownButton: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 15, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 },
  dropdownText: { fontSize: 16, color: '#333' },
  roleModalContent: { backgroundColor: 'white', width: '85%', maxHeight: '70%', borderRadius: 20, padding: 25, elevation: 10 },
  roleOption: { paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#F1F5F9', flexDirection: 'row', justifyContent: 'space-between' },
  roleOptionText: { fontSize: 16, color: '#333' },
  phoneChangeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  changePhoneBtn: { backgroundColor: '#E0F2FE', paddingVertical: 14, paddingHorizontal: 20, borderRadius: 10 },
  changePhoneText: { color: '#0066cc', fontWeight: 'bold' }
});