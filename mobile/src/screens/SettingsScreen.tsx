import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import Icon from 'react-native-vector-icons/MaterialIcons';

export default function SettingsScreen() {
  const { isDarkMode, toggleTheme } = useTheme();

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Logout', style: 'destructive', onPress: () => console.log('Logout') },
      ]
    );
  };

  const handleAbout = () => {
    Alert.alert(
      'About FuelFriend',
      'FuelFriend Agent v1.0.0\nWorldwide fuel delivery platform\n\nBuilt with React Native',
      [{ text: 'OK' }]
    );
  };

  const renderSettingItem = (
    icon: string,
    title: string,
    subtitle?: string,
    onPress?: () => void,
    rightComponent?: React.ReactNode,
    showChevron: boolean = true
  ) => (
    <TouchableOpacity
      style={[styles.settingItem, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={styles.settingLeft}>
        <View style={[styles.settingIcon, { backgroundColor: '#22C55E' }]}>
          <Icon name={icon} size={20} color="#FFFFFF" />
        </View>
        <View style={styles.settingContent}>
          <Text style={[styles.settingTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
            {title}
          </Text>
          {subtitle && (
            <Text style={[styles.settingSubtitle, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
              {subtitle}
            </Text>
          )}
        </View>
      </View>
      <View style={styles.settingRight}>
        {rightComponent}
        {showChevron && onPress && (
          <Icon name="chevron-right" size={20} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: isDarkMode ? '#1F2937' : '#F3F4F6' }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
          Settings
        </Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Profile Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
            PROFILE
          </Text>
          
          {renderSettingItem(
            'person',
            'Ahmad Rizki',
            'Agent ID: 04da6bf3-3082-41de-846e-0626fba2deb3',
            () => console.log('Edit profile')
          )}
          
          {renderSettingItem(
            'star',
            'Rating',
            '4.8 stars (127 reviews)',
            () => console.log('View ratings')
          )}
          
          {renderSettingItem(
            'account-balance-wallet',
            'Earnings',
            'View your earnings and payment history',
            () => console.log('View earnings')
          )}
        </View>

        {/* Preferences Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
            PREFERENCES
          </Text>
          
          {renderSettingItem(
            'dark-mode',
            'Dark Mode',
            'Switch between light and dark theme',
            undefined,
            <Switch
              value={isDarkMode}
              onValueChange={toggleTheme}
              trackColor={{ false: '#D1D5DB', true: '#22C55E' }}
              thumbColor="#FFFFFF"
            />,
            false
          )}
          
          {renderSettingItem(
            'notifications',
            'Notifications',
            'Manage your notification preferences',
            () => console.log('Notification settings')
          )}
          
          {renderSettingItem(
            'language',
            'Language',
            'English (US)',
            () => console.log('Language settings')
          )}
          
          {renderSettingItem(
            'location-on',
            'Location Services',
            'Always allow for order tracking',
            () => console.log('Location settings')
          )}
        </View>

        {/* Work Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
            WORK
          </Text>
          
          {renderSettingItem(
            'schedule',
            'Work Schedule',
            'Set your availability hours',
            () => console.log('Work schedule')
          )}
          
          {renderSettingItem(
            'local-gas-station',
            'Preferred Stations',
            'Manage your preferred fuel stations',
            () => console.log('Preferred stations')
          )}
          
          {renderSettingItem(
            'route',
            'Delivery Zones',
            'Set your preferred delivery areas',
            () => console.log('Delivery zones')
          )}
        </View>

        {/* Support Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
            SUPPORT
          </Text>
          
          {renderSettingItem(
            'help',
            'Help Center',
            'Get help and support',
            () => console.log('Help center')
          )}
          
          {renderSettingItem(
            'feedback',
            'Send Feedback',
            'Share your thoughts with us',
            () => console.log('Send feedback')
          )}
          
          {renderSettingItem(
            'bug-report',
            'Report Issue',
            'Report bugs and technical issues',
            () => console.log('Report issue')
          )}
          
          {renderSettingItem(
            'info',
            'About',
            'App version and information',
            handleAbout
          )}
        </View>

        {/* Legal Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
            LEGAL
          </Text>
          
          {renderSettingItem(
            'policy',
            'Privacy Policy',
            'How we handle your data',
            () => console.log('Privacy policy')
          )}
          
          {renderSettingItem(
            'description',
            'Terms of Service',
            'Terms and conditions',
            () => console.log('Terms of service')
          )}
        </View>

        {/* Logout Section */}
        <View style={styles.section}>
          <TouchableOpacity
            style={[styles.logoutButton, { backgroundColor: isDarkMode ? '#DC2626' : '#EF4444' }]}
            onPress={handleLogout}
          >
            <Icon name="logout" size={20} color="#FFFFFF" />
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: isDarkMode ? '#6B7280' : '#9CA3AF' }]}>
            FuelFriend Agent v1.0.0
          </Text>
          <Text style={[styles.footerText, { color: isDarkMode ? '#6B7280' : '#9CA3AF' }]}>
            © 2025 FuelFriend Inc.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 12,
    marginLeft: 20,
    letterSpacing: 0.5,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    marginHorizontal: 20,
    marginBottom: 2,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  settingContent: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 14,
  },
  settingRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 12,
  },
  logoutText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  footerText: {
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 4,
  },
});