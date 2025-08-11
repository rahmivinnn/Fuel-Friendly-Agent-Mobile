import React from 'react';
import { View, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useTheme } from '../contexts/ThemeContext';
import Icon from 'react-native-vector-icons/MaterialIcons';

const { width } = Dimensions.get('window');

export default function BottomNavigation({ state, descriptors, navigation }: BottomTabBarProps) {
  const { isDarkMode } = useTheme();

  const getIconName = (routeName: string, isFocused: boolean) => {
    switch (routeName) {
      case 'AgentHome':
        return 'home';
      case 'AllOrders':
        return 'list-alt';
      case 'TrackCustomer':
        return 'location-on';
      case 'Settings':
        return 'settings';
      default:
        return 'home';
    }
  };

  return (
    <View style={[
      styles.container,
      {
        backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF',
        borderTopColor: isDarkMode ? '#374151' : '#E5E7EB',
      }
    ]}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const isFocused = state.index === index;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        return (
          <TouchableOpacity
            key={route.key}
            onPress={onPress}
            style={styles.tabButton}
            activeOpacity={0.6}
          >
            <View style={[
              styles.iconContainer,
              {
                transform: [{ scale: isFocused ? 1.1 : 1 }],
                opacity: isFocused ? 1 : 0.7,
              }
            ]}>
              <Icon
                name={getIconName(route.name, isFocused)}
                size={28}
                color={isFocused ? '#22C55E' : (isDarkMode ? '#9CA3AF' : '#6B7280')}
              />
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    maxWidth: 512,
    marginHorizontal: 'auto',
    width: '100%',
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  iconContainer: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});