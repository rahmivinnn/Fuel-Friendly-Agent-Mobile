import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  FlatList,
} from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTheme } from '../contexts/ThemeContext';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { formatPrice } from '../utils/currency';

interface Order {
  id: string;
  customerName: string;
  fuelType: string;
  quantity: number;
  totalAmount: number;
  currency: string;
  deliveryAddress: string;
  scheduledTime: string;
  status: string;
  station: {
    name: string;
    address: string;
  };
}

export default function AllOrdersScreen() {
  const { isDarkMode } = useTheme();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'new' | 'active' | 'history'>('new');
  const [refreshing, setRefreshing] = useState(false);

  // Fetch orders based on active tab
  const { data: orders, isLoading } = useQuery<Order[]>({
    queryKey: [`/api/agent/orders/${activeTab}`],
    queryFn: async () => {
      let endpoint = '';
      switch (activeTab) {
        case 'new':
          endpoint = '/api/agent/pending-orders';
          break;
        case 'active':
          endpoint = '/api/agent/active-orders';
          break;
        case 'history':
          endpoint = '/api/agent/completed-orders';
          break;
      }
      const response = await fetch(`http://localhost:3000${endpoint}`);
      const result = await response.json();
      return result.data;
    },
    refetchInterval: 15000,
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries();
    setRefreshing(false);
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending':
        return '#F59E0B';
      case 'confirmed':
      case 'active':
        return '#22C55E';
      case 'completed':
        return '#3B82F6';
      case 'cancelled':
        return '#EF4444';
      default:
        return '#6B7280';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending':
        return 'hourglass-empty';
      case 'confirmed':
      case 'active':
        return 'local-shipping';
      case 'completed':
        return 'check-circle';
      case 'cancelled':
        return 'cancel';
      default:
        return 'help';
    }
  };

  const renderTabButton = (tab: 'new' | 'active' | 'history', label: string, count: number = 0) => (
    <TouchableOpacity
      onPress={() => setActiveTab(tab)}
      style={[
        styles.tabButton,
        {
          backgroundColor: activeTab === tab 
            ? '#22C55E' 
            : (isDarkMode ? '#374151' : '#F3F4F6'),
        }
      ]}
    >
      <Text style={[
        styles.tabButtonText,
        {
          color: activeTab === tab 
            ? '#FFFFFF' 
            : (isDarkMode ? '#D1D5DB' : '#374151'),
        }
      ]}>
        {label}
      </Text>
      {count > 0 && (
        <View style={[
          styles.tabBadge,
          {
            backgroundColor: activeTab === tab ? '#FFFFFF' : '#22C55E',
          }
        ]}>
          <Text style={[
            styles.tabBadgeText,
            {
              color: activeTab === tab ? '#22C55E' : '#FFFFFF',
            }
          ]}>
            {count}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );

  const renderOrderItem = ({ item }: { item: Order }) => (
    <TouchableOpacity
      style={[
        styles.orderCard,
        {
          backgroundColor: isDarkMode ? '#374151' : '#FFFFFF',
          borderLeftColor: getStatusColor(item.status),
        }
      ]}
    >
      <View style={styles.orderHeader}>
        <View style={styles.orderInfo}>
          <Text style={[styles.customerName, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
            {item.customerName}
          </Text>
          <Text style={[styles.orderDetails, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
            {item.fuelType.toUpperCase()} • {item.quantity}L
          </Text>
        </View>
        
        <View style={styles.orderMeta}>
          <Text style={[styles.orderAmount, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
            {formatPrice(item.totalAmount, item.currency)}
          </Text>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
            <Icon name={getStatusIcon(item.status)} size={14} color="#FFFFFF" />
            <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
          </View>
        </View>
      </View>

      <View style={styles.orderLocation}>
        <Icon name="location-on" size={16} color="#22C55E" />
        <Text style={[styles.locationText, { color: isDarkMode ? '#D1D5DB' : '#4B5563' }]}>
          {item.deliveryAddress}
        </Text>
      </View>

      <View style={styles.orderFooter}>
        <View style={styles.stationInfo}>
          <Icon name="local-gas-station" size={16} color="#6B7280" />
          <Text style={[styles.stationText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
            {item.station.name}
          </Text>
        </View>
        
        <View style={styles.timeInfo}>
          <Icon name="schedule" size={16} color="#F59E0B" />
          <Text style={[styles.timeText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
            {item.scheduledTime}
          </Text>
        </View>
      </View>

      {activeTab === 'active' && (
        <View style={styles.actionButtons}>
          <TouchableOpacity style={[styles.actionButton, styles.callButton]}>
            <Icon name="phone" size={18} color="#FFFFFF" />
            <Text style={styles.actionButtonText}>Call</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionButton, styles.messageButton]}>
            <Icon name="message" size={18} color="#FFFFFF" />
            <Text style={styles.actionButtonText}>Message</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionButton, styles.trackButton]}>
            <Icon name="navigation" size={18} color="#FFFFFF" />
            <Text style={styles.actionButtonText}>Track</Text>
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Icon 
        name={activeTab === 'new' ? 'inbox' : activeTab === 'active' ? 'local-shipping' : 'history'} 
        size={64} 
        color={isDarkMode ? '#6B7280' : '#9CA3AF'} 
      />
      <Text style={[styles.emptyTitle, { color: isDarkMode ? '#D1D5DB' : '#4B5563' }]}>
        {activeTab === 'new' && 'No New Orders'}
        {activeTab === 'active' && 'No Active Orders'}
        {activeTab === 'history' && 'No Order History'}
      </Text>
      <Text style={[styles.emptySubtitle, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
        {activeTab === 'new' && 'New fuel delivery requests will appear here'}
        {activeTab === 'active' && 'Your active deliveries will appear here'}
        {activeTab === 'history' && 'Your completed orders will appear here'}
      </Text>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: isDarkMode ? '#1F2937' : '#F3F4F6' }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
          My Orders
        </Text>
        <TouchableOpacity style={styles.filterButton}>
          <Icon name="filter-list" size={24} color={isDarkMode ? '#D1D5DB' : '#4B5563'} />
        </TouchableOpacity>
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        {renderTabButton('new', 'New', orders?.length || 0)}
        {renderTabButton('active', 'Active', orders?.length || 0)}
        {renderTabButton('history', 'History', orders?.length || 0)}
      </View>

      {/* Orders List */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
            Loading orders...
          </Text>
        </View>
      ) : (
        <FlatList
          data={orders || []}
          renderItem={renderOrderItem}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={renderEmptyState}
          contentContainerStyle={[
            styles.listContainer,
            (!orders || orders.length === 0) && styles.emptyListContainer
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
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
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  filterButton: {
    padding: 8,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginHorizontal: 4,
  },
  tabButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  tabBadge: {
    marginLeft: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 20,
    alignItems: 'center',
  },
  tabBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  listContainer: {
    paddingHorizontal: 20,
  },
  emptyListContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  orderCard: {
    marginBottom: 16,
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
  orderInfo: {
    flex: 1,
  },
  customerName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  orderDetails: {
    fontSize: 14,
  },
  orderMeta: {
    alignItems: 'flex-end',
  },
  orderAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  orderLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  locationText: {
    fontSize: 14,
    marginLeft: 8,
    flex: 1,
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  stationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  stationText: {
    fontSize: 12,
    marginLeft: 6,
  },
  timeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeText: {
    fontSize: 12,
    marginLeft: 6,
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