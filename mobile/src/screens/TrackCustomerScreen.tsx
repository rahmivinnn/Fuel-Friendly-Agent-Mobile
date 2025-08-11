import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ScrollView,
} from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { useTheme } from '../contexts/ThemeContext';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { formatPrice } from '../utils/currency';

const { width, height } = Dimensions.get('window');

interface CustomerOrder {
  id: string;
  customerName: string;
  customerPhone: string;
  fuelType: string;
  quantity: number;
  totalAmount: number;
  currency: string;
  deliveryAddress: string;
  deliveryLatitude: number;
  deliveryLongitude: number;
  scheduledTime: string;
  status: string;
  specialInstructions?: string;
  station: {
    name: string;
    address: string;
    latitude: number;
    longitude: number;
  };
}

// Mock data for demonstration
const mockOrderData: CustomerOrder = {
  id: '123',
  customerName: 'Budi Santoso',
  customerPhone: '+62812345678',
  fuelType: 'premium',
  quantity: 25,
  totalAmount: 262500,
  currency: 'IDR',
  deliveryAddress: 'Jl. Sudirman No. 123, Menara BCA, Lantai 15, Jakarta Pusat',
  deliveryLatitude: -6.2088,
  deliveryLongitude: 106.8456,
  scheduledTime: '14:00',
  status: 'active',
  specialInstructions: 'Please call when you arrive',
  station: {
    name: 'Pertamina Senayan City',
    address: 'Jl. Asia Afrika No. 8, Senayan, Jakarta Selatan',
    latitude: -6.2251,
    longitude: 106.8031,
  },
};

export default function TrackCustomerScreen() {
  const { isDarkMode } = useTheme();
  const [currentLocation, setCurrentLocation] = useState({
    latitude: -6.2146,
    longitude: 106.8450,
  });
  const [orderData] = useState<CustomerOrder>(mockOrderData);
  const [showDetails, setShowDetails] = useState(false);

  // Simulate real-time location updates
  useEffect(() => {
    const locationInterval = setInterval(() => {
      setCurrentLocation(prev => ({
        latitude: prev.latitude + (Math.random() - 0.5) * 0.001,
        longitude: prev.longitude + (Math.random() - 0.5) * 0.001,
      }));
    }, 5000);

    return () => clearInterval(locationInterval);
  }, []);

  const mapStyle = isDarkMode ? [
    {
      elementType: 'geometry',
      stylers: [{ color: '#212121' }],
    },
    {
      elementType: 'labels.icon',
      stylers: [{ visibility: 'off' }],
    },
    {
      elementType: 'labels.text.fill',
      stylers: [{ color: '#757575' }],
    },
    {
      elementType: 'labels.text.stroke',
      stylers: [{ color: '#212121' }],
    },
  ] : [];

  const handleCall = () => {
    console.log('Calling customer:', orderData.customerPhone);
  };

  const handleMessage = () => {
    console.log('Messaging customer');
  };

  const handleNavigate = () => {
    console.log('Opening navigation to customer location');
  };

  return (
    <View style={[styles.container, { backgroundColor: isDarkMode ? '#1F2937' : '#F3F4F6' }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF' }]}>
        <TouchableOpacity style={styles.backButton}>
          <Icon name="arrow-back" size={24} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={[styles.headerTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
            Track Customer
          </Text>
          <Text style={[styles.headerSubtitle, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
            {orderData.customerName}
          </Text>
        </View>
        <TouchableOpacity 
          style={styles.detailsButton}
          onPress={() => setShowDetails(!showDetails)}
        >
          <Icon name="info" size={24} color="#22C55E" />
        </TouchableOpacity>
      </View>

      {/* Map */}
      <View style={styles.mapContainer}>
        <MapView
          style={styles.map}
          customMapStyle={mapStyle}
          initialRegion={{
            latitude: currentLocation.latitude,
            longitude: currentLocation.longitude,
            latitudeDelta: 0.02,
            longitudeDelta: 0.02,
          }}
          showsUserLocation={false}
          showsMyLocationButton={false}
        >
          {/* Current Location (Agent) */}
          <Marker
            coordinate={currentLocation}
            title="Your Location"
            description="Agent Location"
          >
            <View style={styles.agentMarker}>
              <Icon name="local-shipping" size={20} color="#FFFFFF" />
            </View>
          </Marker>

          {/* Customer Location */}
          <Marker
            coordinate={{
              latitude: orderData.deliveryLatitude,
              longitude: orderData.deliveryLongitude,
            }}
            title={orderData.customerName}
            description={orderData.deliveryAddress}
          >
            <View style={styles.customerMarker}>
              <Icon name="person-pin" size={24} color="#FFFFFF" />
            </View>
          </Marker>

          {/* Station Location */}
          <Marker
            coordinate={{
              latitude: orderData.station.latitude,
              longitude: orderData.station.longitude,
            }}
            title={orderData.station.name}
            description={orderData.station.address}
          >
            <View style={styles.stationMarker}>
              <Icon name="local-gas-station" size={20} color="#FFFFFF" />
            </View>
          </Marker>

          {/* Route Line */}
          <Polyline
            coordinates={[
              currentLocation,
              {
                latitude: orderData.deliveryLatitude,
                longitude: orderData.deliveryLongitude,
              },
            ]}
            strokeColor="#22C55E"
            strokeWidth={3}
            strokePattern={[5, 5]}
          />
        </MapView>

        {/* Map Controls */}
        <View style={styles.mapControls}>
          <TouchableOpacity style={[styles.mapButton, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
            <Icon name="my-location" size={20} color="#22C55E" />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.mapButton, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
            <Icon name="layers" size={20} color={isDarkMode ? '#D1D5DB' : '#4B5563'} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Customer Details Panel */}
      {showDetails && (
        <ScrollView style={[styles.detailsPanel, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
          <View style={styles.detailsHeader}>
            <Text style={[styles.detailsTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
              Order Details
            </Text>
          </View>

          <View style={styles.detailsContent}>
            {/* Customer Info */}
            <View style={styles.infoSection}>
              <Text style={[styles.sectionTitle, { color: isDarkMode ? '#D1D5DB' : '#4B5563' }]}>
                Customer Information
              </Text>
              <View style={styles.infoRow}>
                <Icon name="person" size={20} color="#22C55E" />
                <Text style={[styles.infoText, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                  {orderData.customerName}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Icon name="phone" size={20} color="#22C55E" />
                <Text style={[styles.infoText, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                  {orderData.customerPhone}
                </Text>
              </View>
            </View>

            {/* Order Info */}
            <View style={styles.infoSection}>
              <Text style={[styles.sectionTitle, { color: isDarkMode ? '#D1D5DB' : '#4B5563' }]}>
                Order Information
              </Text>
              <View style={styles.infoRow}>
                <Icon name="local-gas-station" size={20} color="#22C55E" />
                <Text style={[styles.infoText, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                  {orderData.fuelType.toUpperCase()} • {orderData.quantity}L
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Icon name="account-balance-wallet" size={20} color="#22C55E" />
                <Text style={[styles.infoText, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                  {formatPrice(orderData.totalAmount, orderData.currency)}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Icon name="schedule" size={20} color="#22C55E" />
                <Text style={[styles.infoText, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                  Scheduled: {orderData.scheduledTime}
                </Text>
              </View>
            </View>

            {/* Delivery Address */}
            <View style={styles.infoSection}>
              <Text style={[styles.sectionTitle, { color: isDarkMode ? '#D1D5DB' : '#4B5563' }]}>
                Delivery Address
              </Text>
              <View style={styles.infoRow}>
                <Icon name="location-on" size={20} color="#22C55E" />
                <Text style={[styles.infoText, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                  {orderData.deliveryAddress}
                </Text>
              </View>
            </View>

            {/* Special Instructions */}
            {orderData.specialInstructions && (
              <View style={styles.infoSection}>
                <Text style={[styles.sectionTitle, { color: isDarkMode ? '#D1D5DB' : '#4B5563' }]}>
                  Special Instructions
                </Text>
                <View style={styles.infoRow}>
                  <Icon name="note" size={20} color="#F59E0B" />
                  <Text style={[styles.infoText, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                    {orderData.specialInstructions}
                  </Text>
                </View>
              </View>
            )}
          </View>
        </ScrollView>
      )}

      {/* Action Buttons */}
      <View style={[styles.actionBar, { backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF' }]}>
        <TouchableOpacity style={[styles.actionButton, styles.callButton]} onPress={handleCall}>
          <Icon name="phone" size={20} color="#FFFFFF" />
          <Text style={styles.actionButtonText}>Call</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.actionButton, styles.messageButton]} onPress={handleMessage}>
          <Icon name="message" size={20} color="#FFFFFF" />
          <Text style={styles.actionButtonText}>Message</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.actionButton, styles.navigateButton]} onPress={handleNavigate}>
          <Icon name="navigation" size={20} color="#FFFFFF" />
          <Text style={styles.actionButtonText}>Navigate</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    zIndex: 1,
  },
  backButton: {
    padding: 8,
    marginRight: 12,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    fontSize: 14,
    marginTop: 2,
  },
  detailsButton: {
    padding: 8,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  mapControls: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    flexDirection: 'column',
  },
  mapButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  agentMarker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#22C55E',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  customerMarker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  stationMarker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F59E0B',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  detailsPanel: {
    maxHeight: height * 0.4,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  detailsHeader: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  detailsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  detailsContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  infoSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 16,
    marginLeft: 12,
    flex: 1,
  },
  actionBar: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    marginHorizontal: 4,
  },
  callButton: {
    backgroundColor: '#22C55E',
  },
  messageButton: {
    backgroundColor: '#3B82F6',
  },
  navigateButton: {
    backgroundColor: '#8B5CF6',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
});