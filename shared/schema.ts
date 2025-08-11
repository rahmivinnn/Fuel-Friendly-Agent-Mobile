import { pgTable, text, serial, integer, boolean, timestamp, decimal, uuid, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").unique(),
  password: text("password"),
  fullName: text("full_name"),
  email: text("email").unique(),
  phone: text("phone").unique(),
  googleId: text("google_id").unique(),
  profileImage: text("profile_image"),
  isEmailVerified: boolean("is_email_verified").default(false),
  isPhoneVerified: boolean("is_phone_verified").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const passwordResets = pgTable("password_resets", {
  id: serial("id").primaryKey(),
  email: text("email"),
  phone: text("phone"),
  resetCode: text("reset_code").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  isUsed: boolean("is_used").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const vehicles = pgTable("vehicles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  make: text("make").notNull(),
  model: text("model").notNull(),
  year: integer("year").notNull(),
  fuelType: text("fuel_type").notNull().default("gasoline"),
  isDefault: boolean("is_default").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const fuelFillUps = pgTable("fuel_fill_ups", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  vehicleId: integer("vehicle_id").notNull().references(() => vehicles.id),
  date: timestamp("date").notNull(),
  odometer: integer("odometer").notNull(),
  liters: decimal("liters", { precision: 8, scale: 3 }).notNull(),
  pricePerLiter: decimal("price_per_liter", { precision: 8, scale: 3 }).notNull(),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  stationName: text("station_name"),
  fuelType: text("fuel_type").notNull().default("gasoline"),
  isFull: boolean("is_full").default(true),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  fullName: true,
  email: true,
  phone: true,
  googleId: true,
  profileImage: true,
  isEmailVerified: true,
  isPhoneVerified: true,
});

export const loginSchema = z.object({
  identifier: z.string().min(1, "Email or phone is required"), // email or phone
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  email: z.string().email("Invalid email address").optional(),
  phone: z.string().min(10, "Valid phone number is required").optional(),
  password: z.string().min(6, "Password must be at least 6 characters"),
}).refine(data => data.email || data.phone, {
  message: "Either email or phone number is required",
  path: ["email"]
});

export const googleLoginSchema = z.object({
  idToken: z.string().min(1, "Google ID token is required"),
});

export const forgotPasswordSchema = z.object({
  identifier: z.string().min(1, "Email or phone is required"),
});

export const verifyResetCodeSchema = z.object({
  identifier: z.string().min(1, "Email or phone is required"),
  code: z.string().length(4, "Code must be 4 digits"),
});

export const resetPasswordSchema = z.object({
  identifier: z.string().min(1, "Email or phone is required"),
  code: z.string().length(4, "Code must be 4 digits"),
  newPassword: z.string().min(6, "Password must be at least 6 characters"),
});

export const insertVehicleSchema = createInsertSchema(vehicles).omit({
  id: true,
  createdAt: true,
});

export const insertFuelFillUpSchema = createInsertSchema(fuelFillUps).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type LoginRequest = z.infer<typeof loginSchema>;
export type RegisterRequest = z.infer<typeof registerSchema>;
export type GoogleLoginRequest = z.infer<typeof googleLoginSchema>;
export type ForgotPasswordRequest = z.infer<typeof forgotPasswordSchema>;
export type VerifyResetCodeRequest = z.infer<typeof verifyResetCodeSchema>;
export type ResetPasswordRequest = z.infer<typeof resetPasswordSchema>;

export type InsertVehicle = z.infer<typeof insertVehicleSchema>;
export type Vehicle = typeof vehicles.$inferSelect;

export type InsertFuelFillUp = z.infer<typeof insertFuelFillUpSchema>;
export type FuelFillUp = typeof fuelFillUps.$inferSelect;

// Fuel Stations Table
export const fuelStations = pgTable("fuel_stations", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  address: text("address").notNull(),
  city: text("city").notNull(),
  country: text("country").notNull(),
  countryCode: text("country_code").notNull(),
  latitude: decimal("latitude", { precision: 10, scale: 8 }).notNull(),
  longitude: decimal("longitude", { precision: 11, scale: 8 }).notNull(),
  phone: text("phone"),
  operatingHours: jsonb("operating_hours"),
  fuelTypes: text("fuel_types").array().notNull(),
  amenities: text("amenities").array().default([]),
  rating: decimal("rating", { precision: 3, scale: 2 }).default("0"),
  reviewCount: integer("review_count").default(0),
  pricePerLiter: jsonb("price_per_liter"), // {"regular": 1.25, "premium": 1.45, "diesel": 1.30}
  currency: text("currency").notNull().default("USD"),
  isActive: boolean("is_active").default(true),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Drivers Table
export const drivers = pgTable("drivers", {
  id: uuid("id").primaryKey().defaultRandom(),
  fullName: text("full_name").notNull(),
  phone: text("phone").notNull().unique(),
  email: text("email").unique(),
  avatar: text("avatar").default("👨🏽"),
  vehicleType: text("vehicle_type").notNull().default("Fuel Friend"),
  licenseNumber: text("license_number").notNull(),
  rating: decimal("rating", { precision: 3, scale: 2 }).default("5.0"),
  reviewCount: integer("review_count").default(0),
  country: text("country").notNull(),
  isActive: boolean("is_active").default(true),
  currentLatitude: decimal("current_latitude", { precision: 10, scale: 8 }),
  currentLongitude: decimal("current_longitude", { precision: 11, scale: 8 }),
  lastLocationUpdate: timestamp("last_location_update"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Orders Table
export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: integer("user_id").notNull().references(() => users.id),
  stationId: uuid("station_id").notNull().references(() => fuelStations.id),
  driverId: uuid("driver_id").references(() => drivers.id),
  fuelType: text("fuel_type").notNull(),
  quantity: decimal("quantity", { precision: 8, scale: 3 }).notNull(),
  pricePerLiter: decimal("price_per_liter", { precision: 8, scale: 3 }).notNull(),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("USD"),
  deliveryAddress: text("delivery_address").notNull(),
  deliveryLatitude: decimal("delivery_latitude", { precision: 10, scale: 8 }).notNull(),
  deliveryLongitude: decimal("delivery_longitude", { precision: 11, scale: 8 }).notNull(),
  scheduledDeliveryDate: timestamp("scheduled_delivery_date"),
  scheduledDeliveryTime: text("scheduled_delivery_time"),
  status: text("status").notNull().default("pending"), // pending, confirmed, in_progress, delivered, completed, cancelled
  paymentMethod: text("payment_method").notNull(), // credit_card, paypal, cash
  paymentStatus: text("payment_status").notNull().default("pending"), // pending, completed, failed, refunded
  paymentId: text("payment_id"),
  specialInstructions: text("special_instructions"),
  estimatedDeliveryTime: timestamp("estimated_delivery_time"),
  actualDeliveryTime: timestamp("actual_delivery_time"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Order Reviews Table
export const orderReviews = pgTable("order_reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().references(() => orders.id),
  userId: integer("user_id").notNull().references(() => users.id),
  driverId: uuid("driver_id").notNull().references(() => drivers.id),
  stationId: uuid("station_id").notNull().references(() => fuelStations.id),
  driverRating: integer("driver_rating").notNull(), // 1-5
  stationRating: integer("station_rating").notNull(), // 1-5
  serviceRating: integer("service_rating").notNull(), // 1-5
  driverReview: text("driver_review"),
  stationReview: text("station_review"),
  serviceReview: text("service_review"),
  createdAt: timestamp("created_at").defaultNow(),
});

// User Settings Table
export const userSettings = pgTable("user_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: integer("user_id").notNull().references(() => users.id).unique(),
  notificationSettings: jsonb("notification_settings").default({
    orderUpdates: true,
    paymentConfirmations: true,
    deliveryNotifications: true,
    promotionalOffers: false,
    driverUpdates: true,
    safetyAlerts: true,
    pushNotifications: true,
    smsNotifications: false,
    emailNotifications: true
  }),
  preferredCurrency: text("preferred_currency").default("USD"),
  preferredLanguage: text("preferred_language").default("en"),
  darkMode: boolean("dark_mode").default(false),
  autoSync: boolean("auto_sync").default(true),
  defaultDeliveryAddress: text("default_delivery_address"),
  defaultLatitude: decimal("default_latitude", { precision: 10, scale: 8 }),
  defaultLongitude: decimal("default_longitude", { precision: 11, scale: 8 }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Payment Methods Table
export const paymentMethods = pgTable("payment_methods", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: integer("user_id").notNull().references(() => users.id),
  type: text("type").notNull(), // credit_card, debit_card, paypal
  last4: text("last4"), // Last 4 digits for cards
  brand: text("brand"), // visa, mastercard, amex, etc.
  expiryMonth: integer("expiry_month"),
  expiryYear: integer("expiry_year"),
  holderName: text("holder_name"),
  isDefault: boolean("is_default").default(false),
  isActive: boolean("is_active").default(true),
  stripePaymentMethodId: text("stripe_payment_method_id"), // For Stripe integration
  paypalEmail: text("paypal_email"), // For PayPal
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Insert schemas
export const insertFuelStationSchema = createInsertSchema(fuelStations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDriverSchema = createInsertSchema(drivers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertOrderReviewSchema = createInsertSchema(orderReviews).omit({
  id: true,
  createdAt: true,
});

export const insertUserSettingsSchema = createInsertSchema(userSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPaymentMethodSchema = createInsertSchema(paymentMethods).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Type exports
export type InsertFuelStation = z.infer<typeof insertFuelStationSchema>;
export type FuelStation = typeof fuelStations.$inferSelect;

export type InsertDriver = z.infer<typeof insertDriverSchema>;
export type Driver = typeof drivers.$inferSelect;

export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof orders.$inferSelect;

export type InsertOrderReview = z.infer<typeof insertOrderReviewSchema>;
export type OrderReview = typeof orderReviews.$inferSelect;

export type InsertUserSettings = z.infer<typeof insertUserSettingsSchema>;
export type UserSettings = typeof userSettings.$inferSelect;

export type InsertPaymentMethod = z.infer<typeof insertPaymentMethodSchema>;
export type PaymentMethod = typeof paymentMethods.$inferSelect;
