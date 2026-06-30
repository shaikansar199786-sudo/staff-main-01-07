import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Alert, ScrollView, Modal, Platform } from 'react-native';
import { Text, Surface, Searchbar, ActivityIndicator, Avatar, Button, TextInput } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { db, auth } from '../../firebase';
import { collection, query, where, getDocs, doc, getDoc, updateDoc, setDoc } from 'firebase/firestore';
import { initializeApp, getApp, getApps } from 'firebase/app';
import { getAuth as getSecondaryAuth, createUserWithEmailAndPassword, initializeAuth, inMemoryPersistence } from 'firebase/auth';
import { ChevronLeft, User, Phone, Briefcase, MapPin, Plus, Edit2, Trash2, Calendar, Clock, Building, IndianRupee, Mail, Lock, Eye, EyeOff, Check, X } from 'lucide-react-native';
import DateTimePicker from '@react-native-community/datetimepicker';

const COLORS = {
  primary: '#a8ce3a',
  secondary: '#258ec8',
  text: '#1e293b',
  muted: '#64748b',
  background: '#f8fafc',
  white: '#ffffff',
  border: '#e2e8f0',
};

const CompleteProfiles = ({ navigation }) => {
  const [employees, setEmployees] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('active');

  // Form Modal States
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingStaffId, setEditingStaffId] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [fetchingBranches, setFetchingBranches] = useState(true);

  // Form Fields State
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState('staff');
  const [doctorType, setDoctorType] = useState('employee'); // 'head' | 'employee'
  const [selectedBranch, setSelectedBranch] = useState(null);
  const [salary, setSalary] = useState('');
  const [shiftType, setShiftType] = useState('single'); // 'single' | 'multi'

  // Shift Timings
  const [loginTime, setLoginTime] = useState(new Date(new Date().setHours(9, 0, 0, 0)));
  const [logoutTime, setLogoutTime] = useState(new Date(new Date().setHours(18, 0, 0, 0)));
  const [loginTime2, setLoginTime2] = useState(new Date(new Date().setHours(16, 0, 0, 0)));
  const [logoutTime2, setLogoutTime2] = useState(new Date(new Date().setHours(21, 0, 0, 0)));

  // DateTimePicker show flags
  const [showLoginPicker, setShowLoginPicker] = useState(false);
  const [showLogoutPicker, setShowLogoutPicker] = useState(false);
  const [showLogin2Picker, setShowLogin2Picker] = useState(false);
  const [showLogout2Picker, setShowLogout2Picker] = useState(false);

  const formatJoiningDate = (dateVal) => {
    if (!dateVal) return 'N/A';
    try {
      let d;
      if (dateVal.toDate && typeof dateVal.toDate === 'function') {
        d = dateVal.toDate();
      } else if (dateVal.seconds) {
        d = new Date(dateVal.seconds * 1000);
      } else {
        d = new Date(dateVal);
      }
      if (isNaN(d.getTime())) return 'N/A';
      return d.toLocaleDateString('en-GB'); // DD/MM/YYYY
    } catch (e) {
      return 'N/A';
    }
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  const timeToString = (date) => {
    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    const strHours = String(hours).padStart(2, '0');
    return `${strHours}:${minutes} ${ampm}`;
  };

  const stringToTime = (str) => {
    if (!str) return new Date();
    const isPM = str.toLowerCase().includes('pm');
    const isAM = str.toLowerCase().includes('am');
    const parts = str.replace(/[a-zA-Z]/g, '').trim().split(':').map(Number);
    let hrs = parts[0] || 0;
    const mins = parts[1] || 0;
    
    if (isPM && hrs < 12) hrs += 12;
    if (isAM && hrs === 12) hrs = 0;
    
    const d = new Date();
    d.setHours(hrs, mins, 0, 0);
    return d;
  };

  const fetchBranches = async () => {
    try {
      const q = query(collection(db, 'users'), where('role', '==', 'branch'));
      const querySnapshot = await getDocs(q);
      const data = [];
      querySnapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() });
      });
      setBranches(data);
      if (data.length > 0) {
        setSelectedBranch(data[0]);
      }
    } catch (e) {
      console.error('Error fetching branches:', e);
    } finally {
      setFetchingBranches(false);
    }
  };

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'users'));
      const querySnapshot = await getDocs(q);
      const data = [];
      querySnapshot.forEach((doc) => {
        const d = doc.data();
        if (['doctor', 'receptionist', 'staff', 'hr'].includes(d.role)) {
          data.push({ id: doc.id, ...d, status: d.status || 'active' });
        }
      });
      setEmployees(data);
    } catch (error) {
      console.error('Error fetching employees:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
    fetchBranches();
  }, []);

  const resetForm = () => {
    setName('');
    setPhone('');
    setEmail('');
    setPassword('');
    setRole('staff');
    setDoctorType('employee');
    if (branches.length > 0) {
      setSelectedBranch(branches[0]);
    } else {
      setSelectedBranch(null);
    }
    setSalary('');
    setShiftType('single');
    setLoginTime(new Date(new Date().setHours(9, 0, 0, 0)));
    setLogoutTime(new Date(new Date().setHours(18, 0, 0, 0)));
    setLoginTime2(new Date(new Date().setHours(16, 0, 0, 0)));
    setLogoutTime2(new Date(new Date().setHours(21, 0, 0, 0)));
    setEditingStaffId(null);
    setIsEditMode(false);
  };

  const openAddModal = () => {
    resetForm();
    setIsModalVisible(true);
  };

  const openEditModal = (staff) => {
    setName(staff.name || '');
    setPhone(staff.phone || '');
    setEmail(staff.email || '');
    setPassword('');
    setRole(staff.role || 'staff');
    setDoctorType(staff.doctorType || 'employee');
    
    if (staff.branchId && branches.length > 0) {
      const bMatch = branches.find(b => b.id === staff.branchId);
      if (bMatch) setSelectedBranch(bMatch);
    } else if (branches.length > 0) {
      setSelectedBranch(branches[0]);
    } else {
      setSelectedBranch(null);
    }

    setSalary(staff.salary ? String(staff.salary) : '');
    setShiftType(staff.shiftType || 'single');
    setLoginTime(stringToTime(staff.loginTime || '09:00 AM'));
    setLogoutTime(stringToTime(staff.logoutTime || '06:00 PM'));
    setLoginTime2(stringToTime(staff.loginTime2 || '04:00 PM'));
    setLogoutTime2(stringToTime(staff.logoutTime2 || '09:00 PM'));

    setEditingStaffId(staff.id);
    setIsEditMode(true);
    setIsModalVisible(true);
  };

  const handleSaveStaff = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter staff full name.');
      return;
    }
    const cleanPhone = phone.trim().replace(/\D/g, '').slice(-10);
    if (!phone.trim() || cleanPhone.length < 10) {
      Alert.alert('Error', 'Please enter a valid 10-digit mobile number.');
      return;
    }
    
    const isEmailRole = ['staff', 'hr'].includes(role);
    const emailToUse = email.trim().toLowerCase();
    
    if (isEmailRole) {
      if (!email.trim() || !email.includes('@')) {
        Alert.alert('Error', 'Please enter a valid email address.');
        return;
      }
      if (!isEditMode && (!password || password.trim().length < 6)) {
        Alert.alert('Error', 'Please enter a password of at least 6 characters.');
        return;
      }
    }
    
    if (['staff', 'receptionist'].includes(role) && !selectedBranch) {
      Alert.alert('Error', 'Please select a branch.');
      return;
    }

    if ((role === 'staff' || (role === 'doctor' && doctorType === 'employee')) && (!salary.trim() || isNaN(parseFloat(salary)))) {
      Alert.alert('Error', 'Please enter a valid monthly salary amount.');
      return;
    }

    setFormLoading(true);
    try {
      // Duplicate checks (excluding self if in edit mode)
      const usersRef = collection(db, 'users');
      
      const phoneQ = query(usersRef, where('phone', '==', cleanPhone));
      const phoneSnap = await getDocs(phoneQ);
      let duplicatePhone = false;
      phoneSnap.forEach(d => {
        if (!isEditMode || d.id !== editingStaffId) {
          duplicatePhone = true;
        }
      });
      
      if (duplicatePhone) {
        Alert.alert('Duplicate Phone', 'A staff member with this phone number already exists.');
        setFormLoading(false);
        return;
      }

      if (isEmailRole && emailToUse) {
        const emailQ = query(usersRef, where('email', '==', emailToUse));
        const emailSnap = await getDocs(emailQ);
        let duplicateEmail = false;
        emailSnap.forEach(d => {
          if (!isEditMode || d.id !== editingStaffId) {
            duplicateEmail = true;
          }
        });
        
        if (duplicateEmail) {
          Alert.alert('Duplicate Email', 'A staff member with this email address already exists.');
          setFormLoading(false);
          return;
        }
      }

      const docData = {
        name: name.trim(),
        phone: cleanPhone,
        role: role,
        updatedAt: new Date().toISOString()
      };

      if (isEmailRole) {
        docData.email = emailToUse;
      }

      if (['staff', 'receptionist'].includes(role)) {
        docData.branchId = selectedBranch.id;
        docData.branchName = selectedBranch.name;
      } else {
        docData.branchId = null;
        docData.branchName = null;
      }

      if (role === 'doctor') {
        docData.doctorType = doctorType;
      } else {
        docData.doctorType = null;
      }

      if (role === 'staff' || (role === 'doctor' && doctorType === 'employee')) {
        docData.salary = parseFloat(salary);
        docData.shiftType = shiftType;
        docData.loginTime = timeToString(loginTime);
        docData.logoutTime = timeToString(logoutTime);
        if (shiftType === 'multi') {
          docData.loginTime2 = timeToString(loginTime2);
          docData.logoutTime2 = timeToString(logoutTime2);
        } else {
          docData.loginTime2 = null;
          docData.logoutTime2 = null;
        }
      } else {
        docData.salary = null;
        docData.shiftType = null;
        docData.loginTime = null;
        docData.logoutTime = null;
        docData.loginTime2 = null;
        docData.logoutTime2 = null;
      }

      if (isEditMode) {
        const userRef = doc(db, 'users', editingStaffId);
        await updateDoc(userRef, docData);
        Alert.alert('Success', 'Staff member updated successfully.');
      } else {
        docData.status = 'active';
        docData.createdAt = new Date().toISOString();

        if (isEmailRole) {
          // Initialize secondary firebase auth explicitly with inMemoryPersistence
          let secondaryApp;
          if (getApps().some(app => app.name === 'SecondaryApp_Staff')) {
            secondaryApp = getApp('SecondaryApp_Staff');
          } else {
            secondaryApp = initializeApp(auth.app.options, 'SecondaryApp_Staff');
          }
          
          let secondaryAuth;
          try {
            secondaryAuth = initializeAuth(secondaryApp, {
              persistence: inMemoryPersistence
            });
          } catch (error) {
            secondaryAuth = getSecondaryAuth(secondaryApp);
          }

          const userCredential = await createUserWithEmailAndPassword(secondaryAuth, emailToUse, password);
          const newUserId = userCredential.user.uid;
          docData.uid = newUserId;
          await setDoc(doc(db, 'users', newUserId), docData);
        } else {
          // Non-email roles (like Doctor/Receptionist) can be stored under custom ids or doc references
          const newDocRef = doc(collection(db, 'users'));
          docData.uid = newDocRef.id;
          await setDoc(newDocRef, docData);
        }
        Alert.alert('Success', 'Staff member added successfully.');
      }
      
      setIsModalVisible(false);
      resetForm();
      fetchEmployees();
    } catch (e) {
      console.error('Error saving staff:', e);
      Alert.alert('Error', e.message || 'An error occurred while saving.');
    } finally {
      setFormLoading(false);
    }
  };

  const confirmDelete = (staff) => {
    Alert.alert(
      'Confirm Action',
      `Are you sure you want to change status of ${staff.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Suspend', 
          onPress: () => updateStatus(staff.id, 'inactive'),
          style: 'destructive'
        },
        { 
          text: 'Delete', 
          onPress: () => updateStatus(staff.id, 'deleted'),
          style: 'destructive' 
        },
        {
          text: 'Activate',
          onPress: () => updateStatus(staff.id, 'active')
        }
      ]
    );
  };

  const updateStatus = async (staffId, newStatus) => {
    try {
      const userRef = doc(db, 'users', staffId);
      await updateDoc(userRef, { status: newStatus });
      Alert.alert('Updated', `Staff status changed to ${newStatus}.`);
      fetchEmployees();
    } catch (e) {
      console.error('Error updating status:', e);
      Alert.alert('Error', 'Failed to update staff status.');
    }
  };

  const filteredEmployees = employees.filter(emp => {
    const matchesSearch = emp.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.role?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.phone?.includes(searchQuery);
    const matchesStatus = emp.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const renderStaffCard = ({ item }) => {
    const isDoctor = item.role === 'doctor';
    const isReceptionist = item.role === 'receptionist';
    const isHR = item.role === 'hr';
    
    let roleColor = '#3b82f6'; // Blue for staff
    let roleBg = '#eff6ff';
    if (isDoctor) {
      roleColor = '#a8ce3a'; // Green-yellow
      roleBg = '#f7fee7';
    } else if (isReceptionist) {
      roleColor = '#06b6d4'; // Cyan
      roleBg = '#ecfeff';
    } else if (isHR) {
      roleColor = '#8b5cf6'; // Purple
      roleBg = '#f5f3ff';
    }

    const joiningDate = formatJoiningDate(item.createdAt);

    return (
      <Surface style={styles.card}>
        <View style={styles.cardHeader}>
          <Avatar.Text
            size={40}
            label={item.name ? item.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : 'S'}
            style={[styles.avatar, { backgroundColor: roleColor }]}
            labelStyle={styles.avatarLabel}
          />
          <View style={styles.headerTextContainer}>
            <Text style={styles.staffName}>{item.name}</Text>
            <View style={styles.badgeRow}>
              <View style={[styles.badge, { backgroundColor: roleBg }]}>
                <Text style={[styles.badgeText, { color: roleColor }]}>
                  {item.role === 'doctor' ? `${item.doctorType === 'head' ? 'Head ' : 'Employee '}Doctor` : item.role.toUpperCase()}
                </Text>
              </View>
              <View style={[styles.badge, { backgroundColor: item.status === 'active' ? '#d1fae5' : '#fee2e2' }]}>
                <Text style={[styles.badgeText, { color: item.status === 'active' ? '#065f46' : '#991b1b' }]}>
                  {item.status.toUpperCase()}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.cardDetails}>
          <View style={styles.detailRow}>
            <Phone size={13} color={COLORS.muted} style={styles.detailIcon} />
            <Text style={styles.detailText}>{item.phone}</Text>
          </View>
          {item.email ? (
            <View style={styles.detailRow}>
              <Mail size={13} color={COLORS.muted} style={styles.detailIcon} />
              <Text style={styles.detailText}>{item.email}</Text>
            </View>
          ) : null}
          {item.branchName ? (
            <View style={styles.detailRow}>
              <Building size={13} color={COLORS.muted} style={styles.detailIcon} />
              <Text style={styles.detailText}>{item.branchName}</Text>
            </View>
          ) : null}
          <View style={styles.detailRow}>
            <Calendar size={13} color={COLORS.muted} style={styles.detailIcon} />
            <Text style={styles.detailText}>Joined: {joiningDate}</Text>
          </View>
        </View>

        <View style={styles.cardActions}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.detailsBtn]}
            onPress={() => navigation.navigate('EmployeeDetails', {
              employeeId: item.id,
              employeeName: item.name,
              employeeRole: item.role,
              employeePhone: item.phone
            })}
          >
            <User size={13} color={COLORS.secondary} />
            <Text style={styles.detailsBtnText}>Details</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, styles.editBtn]}
            onPress={() => openEditModal(item)}
          >
            <Edit2 size={13} color="#f59e0b" />
            <Text style={styles.editBtnText}>Edit</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, styles.deleteBtn]}
            onPress={() => confirmDelete(item)}
          >
            <Trash2 size={13} color="#ef4444" />
            <Text style={styles.deleteBtnText}>Status</Text>
          </TouchableOpacity>
        </View>
      </Surface>
    );
  };

  const ROLE_OPTIONS = [
    { value: 'staff', label: 'Regular Staff' },
    { value: 'doctor', label: 'Doctor' },
    { value: 'receptionist', label: 'Receptionist' },
    { value: 'hr', label: 'HR Admin' },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <ChevronLeft size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Staff Management</Text>
        <TouchableOpacity onPress={openAddModal} style={styles.addBtn}>
          <Plus size={24} color={COLORS.white} />
        </TouchableOpacity>
      </View>

      {/* Content */}
      <View style={styles.content}>
        <Searchbar
          placeholder="Search name, phone, or role..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchBar}
          inputStyle={styles.searchInput}
          iconColor={COLORS.primary}
          elevation={0}
        />

        {/* Filter Tabs */}
        <View style={styles.filterRow}>
          <TouchableOpacity
            style={[styles.filterTab, statusFilter === 'active' && styles.filterTabActive]}
            onPress={() => setStatusFilter('active')}
          >
            <Text style={[styles.filterTabText, statusFilter === 'active' && styles.filterTabTextActive]}>
              Active ({employees.filter(emp => emp.status === 'active').length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterTab, statusFilter === 'inactive' && styles.filterTabActive]}
            onPress={() => setStatusFilter('inactive')}
          >
            <Text style={[styles.filterTabText, statusFilter === 'inactive' && styles.filterTabTextActive]}>
              Suspended ({employees.filter(emp => emp.status === 'inactive').length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterTab, statusFilter === 'deleted' && styles.filterTabActive]}
            onPress={() => setStatusFilter('deleted')}
          >
            <Text style={[styles.filterTabText, statusFilter === 'deleted' && styles.filterTabTextActive]}>
              Deleted ({employees.filter(emp => emp.status === 'deleted').length})
            </Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loader}>
            <ActivityIndicator color={COLORS.primary} size="large" />
          </View>
        ) : (
          <FlatList
            data={filteredEmployees}
            renderItem={renderStaffCard}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={{ color: COLORS.muted }}>No employees found.</Text>
              </View>
            }
          />
        )}
      </View>

      {/* Glass Panel Add/Edit Modal */}
      <Modal
        visible={isModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <SafeAreaView style={styles.modalSafeArea} edges={['top', 'bottom']}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {isEditMode ? 'Edit Staff Member' : 'Add Staff Member'}
              </Text>
              <TouchableOpacity onPress={() => setIsModalVisible(false)} style={styles.modalCloseBtn}>
                <X size={20} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalScroll} showsVerticalScrollIndicator={false}>
              
              {/* 1. Assign Staff Role */}
              <Surface style={styles.formCard}>
                <Text style={styles.formTitle}>Assign Staff Role</Text>
                <View style={styles.roleGrid}>
                  {ROLE_OPTIONS.map((r) => {
                    const isSelected = role === r.value;
                    return (
                      <TouchableOpacity
                        key={r.value}
                        style={[
                          styles.roleGridBtn,
                          isSelected && styles.roleGridBtnActive
                        ]}
                        onPress={() => {
                          setRole(r.value);
                          // Reset validations/fields depending on role
                          if (r.value !== 'doctor') {
                            setDoctorType('employee');
                          }
                        }}
                      >
                        <Text style={[
                          styles.roleGridBtnText,
                          isSelected && styles.roleGridBtnTextActive
                        ]}>
                          {r.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Doctor Category Option */}
                {role === 'doctor' && (
                  <View style={styles.subFormSection}>
                    <Text style={styles.subFormTitle}>Doctor Category</Text>
                    <View style={{ flexDirection: 'row', gap: 12 }}>
                      <TouchableOpacity
                        style={[styles.categoryBtn, doctorType === 'head' ? styles.categoryBtnActive : styles.categoryBtnInactive]}
                        onPress={() => setDoctorType('head')}
                      >
                        <Text style={[styles.categoryBtnText, doctorType === 'head' && styles.categoryBtnTextActive]}>Head Doctor</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.categoryBtn, doctorType === 'employee' ? styles.categoryBtnActive : styles.categoryBtnInactive]}
                        onPress={() => setDoctorType('employee')}
                      >
                        <Text style={[styles.categoryBtnText, doctorType === 'employee' && styles.categoryBtnTextActive]}>Employee Doctor</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </Surface>

              {/* 2. Personal Details */}
              <Surface style={styles.formCard}>
                <Text style={styles.formTitle}>Staff Personal Details</Text>
                <TextInput
                  label="Full Name"
                  value={name}
                  onChangeText={setName}
                  mode="outlined"
                  style={styles.input}
                  left={<TextInput.Icon icon={() => <User size={18} color={COLORS.muted} />} />}
                />
                <TextInput
                  label="Phone Number"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  mode="outlined"
                  style={styles.input}
                  left={<TextInput.Icon icon={() => <Phone size={18} color={COLORS.muted} />} />}
                />
                {['staff', 'hr'].includes(role) && (
                  <TextInput
                    label="Email Address"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    mode="outlined"
                    style={styles.input}
                    left={<TextInput.Icon icon={() => <Mail size={18} color={COLORS.muted} />} />}
                  />
                )}
                {!isEditMode && ['staff', 'hr'].includes(role) && (
                  <TextInput
                    label="Password"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    mode="outlined"
                    style={styles.input}
                    left={<TextInput.Icon icon={() => <Lock size={18} color={COLORS.muted} />} />}
                    right={
                      <TextInput.Icon
                        icon={showPassword ? 'eye-off' : 'eye'}
                        onPress={() => setShowPassword(!showPassword)}
                      />
                    }
                  />
                )}
              </Surface>

              {/* 3. Branch Assignment */}
              {['staff', 'receptionist'].includes(role) && (
                <Surface style={styles.formCard}>
                  <Text style={styles.formTitle}>Select Clinic Branch Assignment</Text>
                  {fetchingBranches ? (
                    <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 12 }} />
                  ) : branches.length === 0 ? (
                    <Text style={styles.emptyText}>No branches available.</Text>
                  ) : (
                    branches.map((b) => {
                      const isSelected = selectedBranch?.id === b.id;
                      return (
                        <TouchableOpacity
                          key={b.id}
                          style={[styles.branchOption, isSelected && styles.selectedBranchOption]}
                          onPress={() => setSelectedBranch(b)}
                        >
                          <View style={styles.branchOptionLeft}>
                            <Building size={16} color={isSelected ? COLORS.secondary : COLORS.muted} />
                            <Text style={[styles.branchOptionName, isSelected && styles.selectedBranchOptionName]}>
                              {b.name}
                            </Text>
                          </View>
                          {isSelected && <Check size={16} color={COLORS.secondary} />}
                        </TouchableOpacity>
                      );
                    })
                  )}
                </Surface>
              )}

              {/* 4. Salary & Work Schedule */}
              {(role === 'staff' || (role === 'doctor' && doctorType === 'employee')) && (
                <Surface style={styles.formCard}>
                  <Text style={styles.formTitle}>Salary & Work Schedule</Text>

                  <TextInput
                    label="Monthly Base Salary (Rs)"
                    value={salary}
                    onChangeText={setSalary}
                    keyboardType="numeric"
                    mode="outlined"
                    style={styles.input}
                    left={<TextInput.Icon icon={() => <IndianRupee size={18} color={COLORS.muted} />} />}
                  />

                  <Text style={styles.scheduleLabel}>Shift Type</Text>
                  <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
                    <TouchableOpacity
                      style={[styles.categoryBtn, shiftType === 'single' ? styles.categoryBtnActive : styles.categoryBtnInactive]}
                      onPress={() => setShiftType('single')}
                    >
                      <Text style={[styles.categoryBtnText, shiftType === 'single' && styles.categoryBtnTextActive]}>Single Strict</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.categoryBtn, shiftType === 'multi' ? styles.categoryBtnActive : styles.categoryBtnInactive]}
                      onPress={() => setShiftType('multi')}
                    >
                      <Text style={[styles.categoryBtnText, shiftType === 'multi' && styles.categoryBtnTextActive]}>Multi Strict</Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.scheduleLabel}>Shift Timings</Text>
                  <View style={styles.timeRow}>
                    {/* Login Time */}
                    <TouchableOpacity style={styles.timeBtn} onPress={() => setShowLoginPicker(true)}>
                      <Clock size={16} color={COLORS.secondary} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.timeBtnLabel}>Login Time {shiftType === 'multi' && '1'}</Text>
                        <Text style={styles.timeBtnValue}>{formatTime(loginTime)}</Text>
                      </View>
                    </TouchableOpacity>

                    {/* Logout Time */}
                    <TouchableOpacity style={styles.timeBtn} onPress={() => setShowLogoutPicker(true)}>
                      <Clock size={16} color={COLORS.primary} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.timeBtnLabel}>Logout Time {shiftType === 'multi' && '1'}</Text>
                        <Text style={styles.timeBtnValue}>{formatTime(logoutTime)}</Text>
                      </View>
                    </TouchableOpacity>
                  </View>

                  {shiftType === 'multi' && (
                    <View style={[styles.timeRow, { marginTop: 8 }]}>
                      {/* Login Time 2 */}
                      <TouchableOpacity style={styles.timeBtn} onPress={() => setShowLogin2Picker(true)}>
                        <Clock size={16} color={COLORS.secondary} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.timeBtnLabel}>Login Time 2</Text>
                          <Text style={styles.timeBtnValue}>{formatTime(loginTime2)}</Text>
                        </View>
                      </TouchableOpacity>

                      {/* Logout Time 2 */}
                      <TouchableOpacity style={styles.timeBtn} onPress={() => setShowLogout2Picker(true)}>
                        <Clock size={16} color={COLORS.primary} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.timeBtnLabel}>Logout Time 2</Text>
                          <Text style={styles.timeBtnValue}>{formatTime(logoutTime2)}</Text>
                        </View>
                      </TouchableOpacity>
                    </View>
                  )}

                  {/* Deduction Rule Info */}
                  <View style={styles.ruleCard}>
                    <Text style={styles.ruleTitle}>Deduction Rule</Text>
                    <Text style={styles.ruleText}>
                      Every 3 days late (more than 15 min) = Rs 500 deduction from salary
                    </Text>
                  </View>
                </Surface>
              )}

              {/* Time Pickers */}
              {showLoginPicker && (
                <DateTimePicker
                  value={loginTime}
                  mode="time"
                  is24Hour={false}
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={(event, selectedDate) => {
                    setShowLoginPicker(false);
                    if (selectedDate) setLoginTime(selectedDate);
                  }}
                />
              )}
              {showLogoutPicker && (
                <DateTimePicker
                  value={logoutTime}
                  mode="time"
                  is24Hour={false}
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={(event, selectedDate) => {
                    setShowLogoutPicker(false);
                    if (selectedDate) setLogoutTime(selectedDate);
                  }}
                />
              )}
              {showLogin2Picker && (
                <DateTimePicker
                  value={loginTime2}
                  mode="time"
                  is24Hour={false}
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={(event, selectedDate) => {
                    setShowLogin2Picker(false);
                    if (selectedDate) setLoginTime2(selectedDate);
                  }}
                />
              )}
              {showLogout2Picker && (
                <DateTimePicker
                  value={logoutTime2}
                  mode="time"
                  is24Hour={false}
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={(event, selectedDate) => {
                    setShowLogout2Picker(false);
                    if (selectedDate) setLogoutTime2(selectedDate);
                  }}
                />
              )}

              {/* Submit Buttons */}
              <View style={styles.modalActions}>
                <Button
                  mode="contained"
                  buttonColor={COLORS.secondary}
                  onPress={handleSaveStaff}
                  loading={formLoading}
                  style={styles.modalSaveBtn}
                >
                  Save Profile
                </Button>
                <Button
                  mode="outlined"
                  textColor={COLORS.muted}
                  onPress={() => setIsModalVisible(false)}
                  style={styles.modalCancelBtn}
                >
                  Cancel
                </Button>
              </View>
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  addBtn: {
    backgroundColor: COLORS.secondary,
    padding: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  searchBar: {
    backgroundColor: COLORS.white,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  searchInput: {
    minHeight: 40,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterTabActive: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.muted,
  },
  filterTabTextActive: {
    color: COLORS.white,
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingBottom: 24,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.6)',
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatar: {
    marginRight: 12,
  },
  avatarLabel: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
  headerTextContainer: {
    flex: 1,
  },
  staffName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  cardDetails: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
    marginBottom: 12,
    gap: 6,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailIcon: {
    marginRight: 8,
  },
  detailText: {
    fontSize: 13,
    color: COLORS.muted,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  detailsBtn: {
    backgroundColor: '#eff6ff',
    borderColor: '#bfdbfe',
  },
  detailsBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.secondary,
  },
  editBtn: {
    backgroundColor: '#fffbeb',
    borderColor: '#fde68a',
  },
  editBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#d97706',
  },
  deleteBtn: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
  },
  deleteBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#dc2626',
  },

  // Modal styling
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
  },
  modalSafeArea: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalScroll: {
    padding: 16,
    backgroundColor: COLORS.background,
  },
  formCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.6)',
    padding: 16,
    marginBottom: 16,
    elevation: 1,
  },
  formTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  roleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  roleGridBtn: {
    flexBasis: '48%',
    flexGrow: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  roleGridBtnActive: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  roleGridBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.muted,
  },
  roleGridBtnTextActive: {
    color: COLORS.white,
  },
  subFormSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  subFormTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  categoryBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
  },
  categoryBtnActive: {
    backgroundColor: COLORS.primary + '15',
    borderColor: COLORS.primary,
  },
  categoryBtnInactive: {
    backgroundColor: COLORS.white,
    borderColor: COLORS.border,
  },
  categoryBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.muted,
  },
  categoryBtnTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  input: {
    marginBottom: 12,
    backgroundColor: COLORS.white,
  },
  emptyText: {
    textAlign: 'center',
    color: COLORS.muted,
    marginVertical: 12,
  },
  branchOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    marginBottom: 8,
  },
  selectedBranchOption: {
    backgroundColor: COLORS.secondary + '10',
    borderColor: COLORS.secondary,
  },
  branchOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  branchOptionName: {
    fontSize: 14,
    color: COLORS.text,
  },
  selectedBranchOptionName: {
    fontWeight: '600',
    color: COLORS.secondary,
  },
  scheduleLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: 8,
    marginBottom: 8,
  },
  timeRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  timeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  timeBtnLabel: {
    fontSize: 10,
    color: COLORS.muted,
  },
  timeBtnValue: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  ruleCard: {
    backgroundColor: '#fafaf9',
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#e7e5e4',
  },
  ruleTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#78716c',
    marginBottom: 2,
  },
  ruleText: {
    fontSize: 11,
    color: '#a8a29e',
  },
  modalActions: {
    gap: 8,
    marginTop: 8,
    marginBottom: 40,
  },
  modalSaveBtn: {
    paddingVertical: 4,
  },
  modalCancelBtn: {
    borderWidth: 1,
    borderColor: COLORS.border,
  },
});

export default CompleteProfiles;