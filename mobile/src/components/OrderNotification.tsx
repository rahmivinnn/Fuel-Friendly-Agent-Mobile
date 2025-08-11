import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Animated,
} from 'react-native';
import Modal from 'react-native-modal';
import { useTheme } from '../contexts/ThemeContext';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { formatPrice } from '../utils/currency';

const { width, height } = Dimensions.get('window');

interface Order {
  id: string;
  customerName: string;
  fuelType: string;
  quantity: number;
  totalAmount: number;
  currency: string;
  deliveryAddress: string;
  scheduledTime: string;
  estimatedDeliveryTime: string;
  specialInstructions?: string;
  station: {
    name: string;
    address: string;
  };
}

interface OrderNotificationProps {
  order: Order | null;
  onAccept: (orderId: string) => void;
  onDecline: (orderId: string) => void;
  onClose: () => void;
  isVisible: boolean;
}

export default function OrderNotification({
  order,
  onAccept,
  onDecline,
  onClose,
  isVisible,
}: OrderNotificationProps) {
  const { isDarkMode } = useTheme();
  const [timeLeft, setTimeLeft] = useState(30);
  const [isExpanded, setIsExpanded] = useState(false);
  const progressAnim = new Animated.Value(1);

  useEffect(() => {
    if (!isVisible || !order) return;

    setTimeLeft(30);
    
    // Start countdown animation
    Animated.timing(progressAnim, {
      toValue: 0,
      duration: 30000,
      useNativeDriver: false,
    }).start();

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          setTimeout(() => onDecline(order.id), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isVisible, order, onDecline]);

  if (!isVisible || !order) return null;

  return (
    <Modal
      isVisible={isVisible}
      animationIn="slideInDown"
      animationOut="slideOutUp"
      backdropOpacity={0.5}
      style={styles.modal}
      onBackdropPress={onClose}
    >
      <View style={[
        styles.container,
        {
          backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF',
          borderColor: isDarkMode ? '#374151' : '#E5E7EB',
        }
      ]}>
        {/* Header */}
        <View style={[
          styles.header,
          { backgroundColor: isDarkMode ? '#374151' : '#F9FAFB' }
        ]}>
          <View style={styles.headerLeft}>
            <View style={styles.iconContainer}>
              <Icon name="local-gas-station" size={32} color="#22C55E" />
            </View>
            <View>
              <Text style={[styles.title, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                New Fuel Order
              </Text>
              <Text style={[styles.timeLeftText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                Time to respond: {timeLeft}s
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Icon name="close" size={24} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
          </TouchableOpacity>
        </View>

        {/* Order Summary */}
        <View style={styles.content}>
          <View style={styles.orderSummary}>
            <View style={styles.summaryRow}>
              <View style={[styles.fuelBadge, { backgroundColor: '#22C55E' }]}>
                <Text style={styles.fuelBadgeText}>
                  {order.fuelType.toUpperCase()} • {order.quantity}L
                </Text>
              </View>
              <Text style={[styles.totalAmount, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                {formatPrice(order.totalAmount, order.currency)}
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => setIsExpanded(!isExpanded)}
              style={styles.expandButton}
            >
              <Text style={styles.expandText}>
                {isExpanded ? 'Less ↑' : 'Details ↓'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Station Info */}
          <View style={[
            styles.stationInfo,
            { backgroundColor: isDarkMode ? '#374151' : '#F3F4F6' }
          ]}>
            <Text style={[styles.stationName, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
              {order.station.name}
            </Text>
            <Text style={[styles.stationAddress, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
              {order.station.address}
            </Text>
          </View>

          {/* Expandable Details */}
          {isExpanded && (
            <View style={[
              styles.details,
              { backgroundColor: isDarkMode ? '#374151' : '#F9FAFB' }
            ]}>
              <View style={styles.detailRow}>
                <Icon name="location-on" size={20} color="#22C55E" />
                <View style={styles.detailContent}>
                  <Text style={[styles.detailLabel, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                    Delivery Address
                  </Text>
                  <Text style={[styles.detailValue, { color: isDarkMode ? '#D1D5DB' : '#4B5563' }]}>
                    {order.deliveryAddress}
                  </Text>
                </View>
              </View>

              <View style={styles.detailRow}>
                <Icon name="schedule" size={20} color="#22C55E" />
                <View style={styles.detailContent}>
                  <Text style={[styles.detailLabel, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                    Scheduled Time
                  </Text>
                  <Text style={[styles.detailValue, { color: isDarkMode ? '#D1D5DB' : '#4B5563' }]}>
                    {order.scheduledTime}
                  </Text>
                </View>
              </View>

              {order.specialInstructions && (
                <View style={styles.detailRow}>
                  <Icon name="info" size={20} color="#22C55E" />
                  <View style={styles.detailContent}>
                    <Text style={[styles.detailLabel, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                      Special Instructions
                    </Text>
                    <Text style={[styles.detailValue, { color: isDarkMode ? '#D1D5DB' : '#4B5563' }]}>
                      {order.specialInstructions}
                    </Text>
                  </View>
                </View>
              )}
            </View>
          )}

          {/* Action Buttons */}
          <View style={styles.actions}>
            <TouchableOpacity
              onPress={() => onAccept(order.id)}
              style={[styles.actionButton, styles.acceptButton]}
            >
              <Text style={styles.acceptButtonText}>Accept Order</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              onPress={() => onDecline(order.id)}
              style={[
                styles.actionButton,
                styles.declineButton,
                {
                  borderColor: isDarkMode ? '#6B7280' : '#D1D5DB',
                  backgroundColor: isDarkMode ? 'transparent' : '#FFFFFF',
                }
              ]}
            >
              <Text style={[
                styles.declineButtonText,
                { color: isDarkMode ? '#D1D5DB' : '#374151' }
              ]}>
                Decline
              </Text>
            </TouchableOpacity>
          </View>

          {/* Progress Bar */}
          <View style={styles.progressContainer}>
            <View style={[
              styles.progressBar,
              { backgroundColor: isDarkMode ? '#374151' : '#E5E7EB' }
            ]}>
              <Animated.View
                style={[
                  styles.progressFill,
                  {
                    width: progressAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0%', '100%'],
                    }),
                    backgroundColor: timeLeft > 10 ? '#22C55E' : '#EF4444',
                  },
                ]}
              />
            </View>
            <View style={[
              styles.timeIndicator,
              {
                backgroundColor: timeLeft > 10 ? '#22C55E' : '#EF4444',
              }
            ]}>
              <Text style={styles.timeIndicatorText}>{timeLeft}s</Text>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modal: {
    margin: 0,
    justifyContent: 'flex-start',
    paddingTop: 40,
  },
  container: {
    marginHorizontal: 16,
    marginTop: 20,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  timeLeftText: {
    fontSize: 14,
  },
  closeButton: {
    padding: 8,
  },
  content: {
    padding: 20,
  },
  orderSummary: {
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  fuelBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  fuelBadgeText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  expandButton: {
    alignSelf: 'flex-end',
  },
  expandText: {
    color: '#22C55E',
    fontSize: 14,
    fontWeight: '600',
  },
  stationInfo: {
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
  },
  stationName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  stationAddress: {
    fontSize: 14,
  },
  details: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  detailContent: {
    marginLeft: 12,
    flex: 1,
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 14,
  },
  actions: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptButton: {
    backgroundColor: '#22C55E',
    marginRight: 8,
  },
  acceptButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  declineButton: {
    borderWidth: 1,
    marginLeft: 8,
  },
  declineButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    marginRight: 12,
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  timeIndicator: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  timeIndicatorText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
});