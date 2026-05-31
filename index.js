import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, Alert, Dimensions, Modal } from 'react-native';
import { LineChart } from 'react-native-chart-kit';

const COLORS = {
  background: '#121212',
  foreground: '#E0E0E0',
  accent: '#78909C',
  primary: '#D81B60', 
  secondary: '#B0BEC5',
  healthy: '#43A047',
  overweight: '#FF9800',
  obese: '#B71C1C',
  underweight: '#0288D1'
};

const calculateBMI = (weight, height, unit) => {
  if (unit === 'Metric') {
    const heightM = height / 100;
    return heightM > 0 ? parseFloat((weight / (heightM * heightM)).toFixed(1)) : 0;
  } else {
    return height > 0 ? parseFloat(((weight / (height * height)) * 703).toFixed(1)) : 0;
  }
};

const calculateWtHR = (waist, height) => {
  return height > 0 ? parseFloat((waist / height).toFixed(2)) : 0;
};

const getBMIClass = (bmi) => {
  if (!bmi) return { label: '-', color: COLORS.secondary };
  if (bmi < 18.5) return { label: 'Underweight', color: COLORS.underweight };
  if (bmi < 25) return { label: 'Healthy', color: COLORS.healthy };
  if (bmi < 30) return { label: 'Overweight', color: COLORS.overweight };
  return { label: 'Obese', color: COLORS.obese };
};

const getWtHRClass = (wthr) => {
  if (!wthr) return { label: '-', color: COLORS.secondary };
  if (wthr <= 0.42) return { label: 'Underweight', color: COLORS.underweight };
  if (wthr <= 0.52) return { label: 'Healthy', color: COLORS.healthy };
  if (wthr <= 0.62) return { label: 'Increased Risk', color: COLORS.overweight };
  return { label: 'High Risk', color: COLORS.obese };
};

const formatDate = (dateObj) => {
  const yyyy = dateObj.getFullYear();
  const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
  const dd = String(dateObj.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const storage = {
  profile: null,
  history: [],
};

const HistoryRow = ({ item, unit, height, onUpdate, onDelete }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editWeight, setEditWeight] = useState(item.weight.toString());
  const [editWaist, setEditWaist] = useState(item.waist.toString());
  const [editDate, setEditDate] = useState(formatDate(item.date));

  const handleSave = () => {
    const parsedWeight = parseFloat(editWeight);
    const parsedWaist = parseFloat(editWaist);
    const parsedDate = new Date(editDate);

    if (isNaN(parsedWeight) || isNaN(parsedWaist) || isNaN(parsedDate.getTime())) {
      Alert.alert('Error', 'Ensure measurements are numbers and date is YYYY-MM-DD');
      return;
    }

    item.weight = parsedWeight;
    item.waist = parsedWaist;
    item.date = parsedDate;
    item.bmi = calculateBMI(parsedWeight, height, unit);
    item.wthr = calculateWtHR(parsedWaist, height);
    
    setIsEditing(false);
    onUpdate();
  };

  if (isEditing) {
    return (
      <View style={styles.historyRow}>
        <View style={styles.historyEditGroup}>
          <TextInput style={styles.historyInput} value={editDate} onChangeText={setEditDate} placeholder="YYYY-MM-DD" placeholderTextColor={COLORS.secondary}/>
          <TextInput style={styles.historyInput} value={editWeight} onChangeText={setEditWeight} keyboardType="numeric" placeholder="Wt"/>
          <TextInput style={styles.historyInput} value={editWaist} onChangeText={setEditWaist} keyboardType="numeric" placeholder="Waist"/>
        </View>
        <View style={styles.historyActions}>
          <TouchableOpacity onPress={handleSave} style={styles.historyBtn}><Text style={styles.historyBtnTextSave}>Save</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setIsEditing(false)} style={styles.historyBtn}><Text style={styles.historyBtnText}>Cancel</Text></TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.historyRow}>
      <Text style={styles.historyTextMain}>{formatDate(item.date)}</Text>
      <Text style={styles.historyText}>Wt: {item.weight}</Text>
      <Text style={styles.historyText}>Wst: {item.waist}</Text>
      <View style={styles.historyActions}>
        <TouchableOpacity onPress={() => setIsEditing(true)} style={styles.historyBtn}><Text style={styles.historyBtnText}>Edit</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => onDelete(item.id)} style={styles.historyBtn}><Text style={styles.historyBtnTextDelete}>Del</Text></TouchableOpacity>
      </View>
    </View>
  );
};

const ProfileSetupScreen = ({ onComplete }) => {
  const [height, setHeight] = useState(storage.profile?.height?.toString() || '');
  const [gender, setGender] = useState(storage.profile?.gender || 'Female');
  const [unit, setUnit] = useState(storage.profile?.unit || 'Metric');

  const handleSave = () => {
    const heightVal = parseFloat(height);
    if (isNaN(heightVal) || heightVal <= 0) {
      Alert.alert('Error', 'Please enter a valid height.');
      return;
    }
    storage.profile = { height: heightVal, gender, unit };
    onComplete();
  };

  const RadioButton = ({ label, selected, onSelect }) => (
    <TouchableOpacity style={styles.radioContainer} onPress={() => onSelect(label)}>
      <View style={[styles.radioOuter, selected && styles.radioOuterSelected]}>
        {selected && <View style={styles.radioInner} />}
      </View>
      <Text style={styles.radioText}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <ScrollView style={styles.containerSetup}>
      <Text style={styles.headerTitle}>Profile Setup</Text>
      
      <View style={styles.card}>
        <Text style={styles.inputLabel}>Unit System</Text>
        <View style={{ flexDirection: 'row', marginTop: 10 }}>
          <RadioButton label="Metric" selected={unit === 'Metric'} onSelect={setUnit} />
          <View style={{ width: 20 }} />
          <RadioButton label="Imperial" selected={unit === 'Imperial'} onSelect={setUnit} />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Height ({unit === 'Metric' ? 'cm' : 'inches'})</Text>
        <TextInput style={styles.input} placeholder={unit === 'Metric' ? "e.g., 171" : "e.g., 67"} placeholderTextColor={COLORS.secondary} keyboardType="numeric" value={height} onChangeText={setHeight} />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Gender</Text>
        <View style={styles.genderRow}>
          {['Female', 'Male', 'Other'].map(g => (
            <TouchableOpacity key={g} style={[styles.genderButton, gender === g && styles.genderButtonActive]} onPress={() => setGender(g)}>
              <Text style={[styles.genderText, gender === g && styles.genderTextActive]}>{g}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <TouchableOpacity style={styles.actionButton} onPress={handleSave}>
        <Text style={styles.actionButtonText}>SET PROFILE</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const DashboardScreen = ({ onSettingsPress }) => {
  const [weight, setWeight] = useState('');
  const [waist, setWaist] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [showHistory, setShowHistory] = useState(false);

  const unit = storage.profile?.unit || 'Metric';
  const height = storage.profile?.height || (unit === 'Metric' ? 171 : 67);

  const handleLogEntry = () => {
    const weightVal = parseFloat(weight);
    const waistVal = parseFloat(waist);

    if (isNaN(weightVal) || weightVal <= 0 || isNaN(waistVal) || waistVal <= 0) {
      Alert.alert('Error', 'Please enter valid numbers.');
      return;
    }

    storage.history.push({
      id: Date.now().toString() + Math.random().toString(),
      date: new Date(),
      weight: weightVal,
      waist: waistVal,
      bmi: calculateBMI(weightVal, height, unit),
      wthr: calculateWtHR(waistVal, height),
    });

    setWeight('');
    setWaist('');
    setRefresh(r => r + 1);
  };

  const handleDeleteHistory = (id) => {
    storage.history = storage.history.filter(item => item.id !== id);
    setRefresh(r => r + 1);
  };

  const sortedHistory = [...storage.history].sort((a, b) => b.date - a.date);
  const chronologicalHistory = [...storage.history].sort((a, b) => a.date - b.date);
  const latestEntry = chronologicalHistory.length > 0 ? chronologicalHistory[chronologicalHistory.length - 1] : null;
  
  const currentBMI = latestEntry?.bmi || 0;
  const currentWtHR = latestEntry?.wthr || 0;
  const bmiClass = getBMIClass(currentBMI);
  const wthrClass = getWtHRClass(currentWtHR);

  let displayHistory = chronologicalHistory;
  if (startDate || endDate) {
    const startTimestamp = startDate ? new Date(startDate).getTime() : 0;
    const endTimestamp = endDate ? new Date(endDate).getTime() + 86400000 : Infinity; 
    
    displayHistory = chronologicalHistory.filter(item => {
      const itemTime = item.date.getTime();
      return (isNaN(startTimestamp) ? true : itemTime >= startTimestamp) && 
             (isNaN(endTimestamp) ? true : itemTime <= endTimestamp);
    });
  }

  const hasData = displayHistory.length > 0;
  const chartLabels = hasData ? displayHistory.map(item => `${item.date.getMonth() + 1}/${item.date.getDate()}`) : ['No Data'];
  const bmiData = hasData ? displayHistory.map(item => item.bmi) : [0];
  const wthrData = hasData ? displayHistory.map(item => item.wthr) : [0];

  const chartConfig = {
    backgroundColor: '#1E1E1E',
    backgroundGradientFrom: '#1E1E1E',
    backgroundGradientTo: '#1E1E1E',
    decimalPlaces: 1,
    color: (opacity = 1) => `rgba(216, 27, 96, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(224, 224, 224, ${opacity})`,
    propsForDots: { r: '4' },
  };

  const screenWidth = Dimensions.get('window').width - 30;

  return (
    <ScrollView style={styles.containerDashboard}>
      <View style={styles.dashboardHeader}>
        <Text style={styles.headerTitle}>Dashboard</Text>
        <TouchableOpacity style={styles.settingsButton} onPress={onSettingsPress}>
          <Text style={styles.settingsText}>Settings</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.profileSummaryText}>
        {height} {unit === 'Metric' ? 'cm' : 'in'} | {storage.profile?.gender} | {unit}
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardHeader}>Log Measurement</Text>
        <View style={styles.loggingRow}>
          <TextInput
            style={[styles.input, styles.inputFlexible]}
            placeholder={unit === 'Metric' ? 'Weight (kg)' : 'Weight (lbs)'}
            placeholderTextColor={COLORS.secondary}
            keyboardType="numeric"
            value={weight}
            onChangeText={setWeight}
          />
          <TextInput
            style={[styles.input, styles.inputFlexible]}
            placeholder={unit === 'Metric' ? 'Waist (cm)' : 'Waist (in)'}
            placeholderTextColor={COLORS.secondary}
            keyboardType="numeric"
            value={waist}
            onChangeText={setWaist}
          />
          <TouchableOpacity style={styles.actionButtonSmall} onPress={handleLogEntry}>
            <Text style={styles.actionButtonText}>LOG</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={styles.manageLogLink} onPress={() => setShowHistory(true)}>
          <Text style={styles.manageLogText}>Manage Log History</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.metricsRow}>
        <View style={styles.metricCard}>
          <Text style={styles.metricValue}>{currentBMI.toFixed(1)}</Text>
          <Text style={styles.metricLabel}>Current BMI</Text>
          <Text style={[styles.classificationText, { color: bmiClass.color }]}>{bmiClass.label}</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricValue}>{currentWtHR.toFixed(2)}</Text>
          <Text style={styles.metricLabel}>WtHR</Text>
          <Text style={[styles.classificationText, { color: wthrClass.color }]}>{wthrClass.label}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardHeader}>Filter Charts</Text>
        <Text style={styles.filterSubtext}>Format: YYYY-MM-DD</Text>
        <View style={styles.loggingRow}>
          <TextInput style={[styles.input, styles.inputFlexible]} placeholder="Start Date" placeholderTextColor={COLORS.secondary} value={startDate} onChangeText={setStartDate} />
          <TextInput style={[styles.input, styles.inputFlexible]} placeholder="End Date" placeholderTextColor={COLORS.secondary} value={endDate} onChangeText={setEndDate} />
        </View>
      </View>

      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>BMI Trend</Text>
        <LineChart data={{ labels: chartLabels, datasets: [{ data: bmiData }] }} width={screenWidth} height={220} chartConfig={chartConfig} bezier style={styles.chartStyle} />
      </View>

      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>WtHR Trend</Text>
        <LineChart data={{ labels: chartLabels, datasets: [{ data: wthrData }] }} width={screenWidth} height={220} chartConfig={{ ...chartConfig, decimalPlaces: 2 }} bezier style={styles.chartStyle} />
      </View>
      
      <View style={{ height: 40 }} />

      <Modal visible={showHistory} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.headerTitle}>Measurement Log</Text>
              <TouchableOpacity onPress={() => setShowHistory(false)} style={styles.settingsButton}>
                <Text style={styles.settingsText}>Close</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.historyScroll}>
              {sortedHistory.length === 0 ? (
                <Text style={styles.emptyHistoryText}>No records found.</Text>
              ) : (
                sortedHistory.map((item) => (
                  <HistoryRow key={item.id} item={item} unit={unit} height={height} onUpdate={() => setRefresh(r => r + 1)} onDelete={handleDeleteHistory} />
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

    </ScrollView>
  );
};

export default function App() {
  const [isSetupComplete, setIsSetupComplete] = useState(false);

  useEffect(() => {
    if (storage.profile) setIsSetupComplete(true);
  }, []);

  return (
    <View style={styles.appContainer}>
      {!isSetupComplete ? (
        <ProfileSetupScreen onComplete={() => setIsSetupComplete(true)} />
      ) : (
        <DashboardScreen onSettingsPress={() => setIsSetupComplete(false)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  appContainer: { flex: 1, backgroundColor: COLORS.background },
  containerSetup: { flex: 1, padding: 20, backgroundColor: COLORS.background },
  containerDashboard: { flex: 1, padding: 15, backgroundColor: COLORS.background },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: COLORS.foreground, marginTop: 20, marginBottom: 10 },
  profileSummaryText: { fontSize: 16, color: COLORS.foreground, marginBottom: 20, marginTop: -10 },
  card: { backgroundColor: '#1E1E1E', borderRadius: 8, padding: 15, marginBottom: 20, borderWidth: 1, borderColor: COLORS.accent },
  cardHeader: { fontSize: 18, fontWeight: 'bold', color: COLORS.foreground, marginBottom: 5 },
  filterSubtext: { fontSize: 12, color: COLORS.secondary, marginBottom: 10 },
  metricsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  metricCard: { flex: 0.48, backgroundColor: '#1E1E1E', borderRadius: 8, padding: 20, alignItems: 'center', borderWidth: 1, borderColor: COLORS.accent },
  metricValue: { fontSize: 36, fontWeight: 'bold', color: COLORS.primary },
  metricLabel: { fontSize: 14, color: COLORS.foreground, marginTop: 5 },
  classificationText: { fontSize: 12, fontWeight: 'bold', marginTop: 5, textTransform: 'uppercase' },
  inputGroup: { marginBottom: 20 },
  inputLabel: { fontSize: 14, color: COLORS.foreground, marginBottom: 8, textTransform: 'uppercase' },
  input: { backgroundColor: '#262626', borderWidth: 1, borderColor: COLORS.accent, borderRadius: 8, color: COLORS.foreground, padding: 12, fontSize: 14 },
  inputFlexible: { flex: 1, marginRight: 8 }, 
  loggingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  manageLogLink: { marginTop: 15, alignSelf: 'flex-start' },
  manageLogText: { color: COLORS.primary, fontSize: 14, fontWeight: 'bold' },
  genderRow: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: '#262626', borderRadius: 8, borderWidth: 1, borderColor: COLORS.accent, overflow: 'hidden' },
  genderButton: { flex: 1, padding: 12, alignItems: 'center' },
  genderButtonActive: { backgroundColor: COLORS.primary },
  genderText: { fontSize: 16, color: COLORS.foreground },
  genderTextActive: { fontWeight: 'bold', color: '#000' },
  radioContainer: { flexDirection: 'row', alignItems: 'center' },
  radioOuter: { height: 20, width: 20, borderRadius: 10, borderWidth: 2, borderColor: COLORS.accent, alignItems: 'center', justifyContent: 'center' },
  radioOuterSelected: { borderColor: COLORS.primary },
  radioInner: { height: 10, width: 10, borderRadius: 5, backgroundColor: COLORS.primary },
  radioText: { color: COLORS.foreground, marginLeft: 8, fontSize: 16 },
  actionButton: { backgroundColor: COLORS.primary, borderRadius: 8, padding: 16, alignItems: 'center', marginTop: 20, marginBottom: 40 },
  actionButtonSmall: { backgroundColor: COLORS.primary, borderRadius: 4, paddingVertical: 10, paddingHorizontal: 15 },
  actionButtonText: { color: '#000', fontSize: 16, fontWeight: 'bold', textTransform: 'uppercase' },
  dashboardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  settingsButton: { backgroundColor: '#262626', borderRadius: 4, paddingHorizontal: 10, paddingVertical: 5 },
  settingsText: { color: COLORS.secondary, fontSize: 14 },
  chartContainer: { marginBottom: 20 },
  chartTitle: { fontSize: 18, color: COLORS.foreground, marginBottom: 10, marginLeft: 5 },
  chartStyle: { borderRadius: 8, borderWidth: 1, borderColor: COLORS.accent },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#1E1E1E', height: '80%', borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, borderBottomWidth: 1, borderBottomColor: '#333', paddingBottom: 15 },
  historyScroll: { flex: 1 },
  emptyHistoryText: { color: COLORS.secondary, textAlign: 'center', marginTop: 20 },
  historyRow: { backgroundColor: '#262626', padding: 12, borderRadius: 8, marginBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' },
  historyTextMain: { color: COLORS.foreground, fontWeight: 'bold', width: '25%' },
  historyText: { color: COLORS.secondary, fontSize: 13, width: '22%' },
  historyActions: { flexDirection: 'row', width: '31%', justifyContent: 'flex-end' },
  historyBtn: { marginLeft: 10 },
  historyBtnText: { color: COLORS.secondary, fontSize: 13 },
  historyBtnTextSave: { color: COLORS.primary, fontSize: 13, fontWeight: 'bold' },
  historyBtnTextDelete: { color: COLORS.obese, fontSize: 13, fontWeight: 'bold' },
  historyEditGroup: { flexDirection: 'row', width: '65%', justifyContent: 'space-between' },
  historyInput: { backgroundColor: '#1E1E1E', color: COLORS.foreground, borderWidth: 1, borderColor: COLORS.accent, borderRadius: 4, padding: 5, fontSize: 12, width: '30%' }
});
