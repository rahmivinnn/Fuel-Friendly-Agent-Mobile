import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
  Alert,
} from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTheme } from '../contexts/ThemeContext';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { formatPrice } from '../utils/currency';
import OrderNotification from '../components/OrderNotification';

const { width } = Dimensions.get('window');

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

interface DriverStats {
  totalOrders: number;
  completedOrders: number;
  activeOrders: number;
  totalEarnings: number;
  rating: string;
}

export default function AgentHomeScreen() {
  const { isDarkMode } = useTheme();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const [notificationOrder, setNotificationOrder] = useState<Order | null>(null);
  const [showNotification, setShowNotification] = useState(false);

  // Fetch driver stats
  const { data: driverStats, isLoading: statsLoading } = useQuery<DriverStats>({
    queryKey: ['/api/agent/driver-stats/04da6bf3-3082-41de-846e-0626fba2deb3'],
    queryFn: async () => {
      const response = await fetch('http://localhost:3000/api/agent/driver-stats/04da6bf3-3082-41de-846e-0626fba2deb3');
      const result = await response.json();
      return result.data.stats;
    },
    refetchInterval: 30000,
  });

  // Fetch pending orders
  const { data: pendingOrders, isLoading: ordersLoading } = useQuery<Order[]>({
    queryKey: ['/api/agent/pending-orders'],
    queryFn: async () => {
      const response = await fetch('http://localhost:3000/api/agent/pending-orders');
      const result = await response.json();
      return result.data;
    },
    refetchInterval: 10000,
  });

  // Fetch active orders
  const { data: activeOrders, isLoading: activeLoading } = useQuery<Order[]>({
    queryKey: ['/api/agent/active-orders'],
    queryFn: async () => {
      const response = await fetch('http://localhost:3000/api/agent/active-orders');
      const result = await response.json();
      return result.data;
    },
    refetchInterval: 15000,
  });

  // WebSocket simulation for real-time notifications
  useEffect(() => {
    const ws = new WebSocket('ws://localhost:3000/ws');
    
    ws.onopen = () => {
      console.log('🔌 WebSocket connected');
      ws.send(JSON.stringify({ 
        type: 'register_agent', 
        agentId: '04da6bf3-3082-41de-846e-0626fba2deb3' 
      }));
    };

    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      console.log('📥 WebSocket message received:', message);
      
      if (message.type === 'new_order') {
        setNotificationOrder(message.data);
        setShowNotification(true);
      }
    };

    ws.onclose = () => console.log('WebSocket disconnected');
    ws.onerror = (error) => console.log('WebSocket error:', error);

    return () => ws.close();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries();
    setRefreshing(false);
  };

  const handleAcceptOrder = async (orderId: string) => {
    try {
      const response = await fetch(`http://localhost:3000/api/agent/orders/${orderId}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      
      if (response.ok) {
        setShowNotification(false);
        setNotificationOrder(null);
        queryClient.invalidateQueries();
        Alert.alert('Success', 'Order accepted successfully!');
      }
    } catch (error) {
      console.error('Error accepting order:', error);
      Alert.alert('Error', 'Failed to accept order');
    }
  };

  const handleDeclineOrder = async (orderId: string) => {
    try {
      const response = await fetch(`http://localhost:3000/api/agent/orders/${orderId}/decline`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      
      if (response.ok) {
        setShowNotification(false);
        setNotificationOrder(null);
      }
    } catch (error) {
      console.error('Error declining order:', error);
    }
  };

  const renderStatCard = (title: string, value: string | number, icon: string, color: string) => (
    <View style={[
      styles.statCard,
      { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }
    ]}>
      <View style={[styles.statIcon, { backgroundColor: color }]}>
        <Icon name={icon} size={24} color="#FFFFFF" />
      </View>
      <Text style={[styles.statValue, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
        {value}
      </Text>
      <Text style={[styles.statTitle, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
        {title}
      </Text>
    </View>
  );

  const renderOrderCard = (order: Order, isActive: boolean = false) => (
    <View
      key={order.id}
      style={[
        styles.orderCard,
        {
          backgroundColor: isDarkMode ? '#374151' : '#FFFFFF',
          borderLeftColor: isActive ? '#22C55E' : '#3B82F6',
        }
      ]}
    >
      <View style={styles.orderHeader}>
        <View>
          <Text style={[styles.customerName, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
            {order.customerName}
          </Text>
          <Text style={[styles.orderDetails, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
            {order.fuelType.toUpperCase()} • {order.quantity}L • {formatPrice(order.totalAmount, order.currency)}
          </Text>
        </View>
        <View style={[
          styles.statusBadge,
          { backgroundColor: isActive ? '#22C55E' : '#3B82F6' }
        ]}>
          <Text style={styles.statusText}>
            {isActive ? 'ACTIVE' : 'PENDING'}
          </Text>
        </View>
      </View>

      <View style={styles.orderLocation}>
        <Icon name="location-on" size={16} color="#22C55E" />
        <Text style={[styles.locationText, { color: isDarkMode ? '#D1D5DB' : '#4B5563' }]}>
          {order.deliveryAddress}
        </Text>
      </View>

      <View style={styles.orderTime}>
        <Icon name="schedule" size={16} color="#F59E0B" />
        <Text style={[styles.timeText, { color: isDarkMode ? '#D1D5DB' : '#4B5563' }]}>
          Scheduled: {order.scheduledTime}
        </Text>
      </View>

      {isActive && (
        <View style={styles.actionButtons}>
          <TouchableOpacity style={[styles.actionButton, styles.callButton]}>
            <Icon name="phone" size={20} color="#FFFFFF" />
            <Text style={styles.actionButtonText}>Call</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionButton, styles.messageButton]}>
            <Icon name="message" size={20} color="#FFFFFF" />
            <Text style={styles.actionButtonText}>Message</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionButton, styles.trackButton]}>
            <Icon name="navigation" size={20} color="#FFFFFF" />
            <Text style={styles.actionButtonText}>Track</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: isDarkMode ? '#1F2937' : '#F3F4F6' }]}>
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.greeting, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
              Good Morning
            </Text>
            <Text style={[styles.agentName, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
              Agent Ahmad Rizki
            </Text>
          </View>
          <TouchableOpacity style={styles.profileButton}>
            <View style={styles.profileAvatar}>
              <Text style={styles.profileInitial}>AR</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          {renderStatCard('Total Orders', driverStats?.totalOrders || 0, 'assignment', '#3B82F6')}
          {renderStatCard('Active Orders', driverStats?.activeOrders || 0, 'local-shipping', '#22C55E')}
          {renderStatCard('Rating', driverStats?.rating || '0.0', 'star', '#F59E0B')}
          {renderStatCard('Earnings', `$${driverStats?.totalEarnings || 0}`, 'account-balance-wallet', '#8B5CF6')}
        </View>

        {/* Order Requests Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
              Order Requests
            </Text>
            <TouchableOpacity>
              <Text style={styles.seeAllText}>See all</Text>
            </TouchableOpacity>
          </View>

          {ordersLoading ? (
            <View style={styles.loadingContainer}>
              <Text style={[styles.loadingText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                Loading orders...
              </Text>
            </View>
          ) : pendingOrders?.length === 0 ? (
            <View style={[styles.emptyContainer, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
              <Icon name="inbox" size={48} color={isDarkMode ? '#6B7280' : '#9CA3AF'} />
              <Text style={[styles.emptyText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                No pending order requests
              </Text>
            </View>
          ) : (
            pendingOrders?.map(order => renderOrderCard(order))
          )}
        </View>

        {/* Current Orders Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
              Current Orders
            </Text>
            <TouchableOpacity>
              <Text style={styles.seeAllText}>See all</Text>
            </TouchableOpacity>
          </View>

          {activeLoading ? (
            <View style={styles.loadingContainer}>
              <Text style={[styles.loadingText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                Loading active orders...
              </Text>
            </View>
          ) : activeOrders?.length === 0 ? (
            <View style={[styles.emptyContainer, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
              <Icon name="assignment" size={48} color={isDarkMode ? '#6B7280' : '#9CA3AF'} />
              <Text style={[styles.emptyText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                No active orders
              </Text>
            </View>
          ) : (
            activeOrders?.slice(0, 3).map(order => renderOrderCard(order, true))
          )}
        </View>
      </ScrollView>

      {/* Order Notification */}
      {notificationOrder && (
        <OrderNotification
          order={notificationOrder}
          onAccept={handleAcceptOrder}
          onDecline={handleDeclineOrder}
          onClose={() => setShowNotification(false)}
          isVisible={showNotification}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  agentName: {
    fontSize: 16,
    marginTop: 4,
  },
  profileButton: {
    padding: 4,
  },
  profileAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#22C55E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileInitial: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  statCard: {
    width: (width - 60) / 2,
    margin: 10,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statTitle: {
    fontSize: 12,
    textAlign: 'center',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  seeAllText: {
    color: '#22C55E',
    fontSize: 14,
    fontWeight: '600',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
  },
  emptyContainer: {
    margin: 20,
    padding: 40,
    borderRadius: 12,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    marginTop: 12,
    textAlign: 'center',
  },
  orderCard: {
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  customerName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  orderDetails: {
    fontSize: 14,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  orderLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  locationText: {
    fontSize: 14,
    marginLeft: 8,
    flex: 1,
  },
  orderTime: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  timeText: {
    fontSize: 14,
    marginLeft: 8,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginHorizontal: 4,
  },
  callButton: {
    backgroundColor: '#22C55E',
  },
  messageButton: {
    backgroundColor: '#3B82F6',
  },
  trackButton: {
    backgroundColor: '#8B5CF6',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
});