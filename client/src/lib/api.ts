import { apiRequest } from './queryClient';

// Authentication
export const authAPI = {
  login: async (identifier: string, password: string) => {
    return apiRequest('POST', '/api/auth/login', { identifier, password });
  },
  
  register: async (fullName: string, email: string, phone: string, password: string) => {
    return apiRequest('POST', '/api/auth/register', { fullName, email, phone, password });
  },
  
  getProfile: async () => {
    return apiRequest('GET', '/api/auth/me');
  },
  
  forgotPassword: async (identifier: string) => {
    return apiRequest('POST', '/api/auth/forgot-password', { identifier });
  },
  
  verifyResetCode: async (identifier: string, code: string) => {
    return apiRequest('POST', '/api/auth/verify-reset-code', { identifier, code });
  },
  
  resetPassword: async (identifier: string, code: string, newPassword: string) => {
    return apiRequest('POST', '/api/auth/reset-password', { identifier, code, newPassword });
  }
};

// Fuel Stations
export const fuelStationsAPI = {
  search: async (params: {
    country?: string;
    latitude?: number;
    longitude?: number;
    search?: string;
  }) => {
    const queryString = new URLSearchParams();
    if (params.country) queryString.append('country', params.country);
    if (params.latitude) queryString.append('latitude', params.latitude.toString());
    if (params.longitude) queryString.append('longitude', params.longitude.toString());
    if (params.search) queryString.append('search', params.search);
    
    return apiRequest('GET', `/api/fuel-stations?${queryString.toString()}`);
  },
  
  getById: async (id: string) => {
    return apiRequest('GET', `/api/fuel-stations/${id}`);
  },
  
  getReviews: async (id: string) => {
    return apiRequest('GET', `/api/fuel-stations/${id}/reviews`);
  }
};

// Orders
export const ordersAPI = {
  create: async (orderData: {
    stationId: string;
    fuelType: string;
    quantity: number;
    pricePerLiter: number;
    totalAmount: number;
    currency: string;
    deliveryAddress: string;
    deliveryLatitude: number;
    deliveryLongitude: number;
    scheduledDeliveryDate?: Date;
    scheduledDeliveryTime?: string;
    paymentMethod: string;
    specialInstructions?: string;
  }) => {
    return apiRequest('POST', '/api/orders', orderData);
  },
  
  getUserOrders: async () => {
    return apiRequest('GET', '/api/orders');
  },
  
  getById: async (id: string) => {
    return apiRequest('GET', `/api/orders/${id}`);
  },
  
  updateStatus: async (id: string, status: string) => {
    return apiRequest('PUT', `/api/orders/${id}/status`, { status });
  },
  
  addReview: async (id: string, reviewData: {
    driverRating: number;
    stationRating: number;
    serviceRating: number;
    driverReview?: string;
    stationReview?: string;
    serviceReview?: string;
  }) => {
    return apiRequest('POST', `/api/orders/${id}/review`, reviewData);
  }
};

// Drivers
export const driversAPI = {
  getByCountry: async (country: string) => {
    return apiRequest('GET', `/api/drivers?country=${country}`);
  },
  
  getById: async (id: string) => {
    return apiRequest('GET', `/api/drivers/${id}`);
  },
  
  getReviews: async (id: string) => {
    return apiRequest('GET', `/api/drivers/${id}/reviews`);
  }
};

// Settings
export const settingsAPI = {
  get: async () => {
    return apiRequest('GET', '/api/settings');
  },
  
  update: async (settings: any) => {
    return apiRequest('PUT', '/api/settings', settings);
  },
  
  updateNotifications: async (notificationSettings: any) => {
    return apiRequest('PUT', '/api/settings/notifications', { notificationSettings });
  },
  
  updateLocation: async (address: string, latitude: number, longitude: number) => {
    return apiRequest('PUT', '/api/settings/location', { address, latitude, longitude });
  }
};

// Payments
export const paymentsAPI = {
  getMethods: async () => {
    return apiRequest('GET', '/api/payments/methods');
  },
  
  addMethod: async (methodData: {
    type: string;
    last4?: string;
    brand?: string;
    expiryMonth?: number;
    expiryYear?: number;
    holderName?: string;
    isDefault?: boolean;
    stripePaymentMethodId?: string;
    paypalEmail?: string;
  }) => {
    return apiRequest('POST', '/api/payments/methods', methodData);
  },
  
  updateMethod: async (id: string, updates: any) => {
    return apiRequest('PUT', `/api/payments/methods/${id}`, updates);
  },
  
  deleteMethod: async (id: string) => {
    return apiRequest('DELETE', `/api/payments/methods/${id}`);
  },
  
  process: async (orderId: string, paymentMethodId: string, amount: number) => {
    return apiRequest('POST', '/api/payments/process', { orderId, paymentMethodId, amount });
  }
};