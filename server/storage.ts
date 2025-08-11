import {
  users, passwordResets, fuelStations, drivers, orders, orderReviews, userSettings, paymentMethods,
  type User, type InsertUser, type FuelStation, type InsertFuelStation,
  type Driver, type InsertDriver, type Order, type InsertOrder,
  type OrderReview, type InsertOrderReview, type UserSettings, type InsertUserSettings,
  type PaymentMethod, type InsertPaymentMethod
} from "@shared/schema";
import { eq, or, and, gt, sql, desc, asc } from "drizzle-orm";
import { db } from "./db";

// modify the interface with any CRUD methods
// you might need

export interface IStorage {
  // User methods
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByPhone(phone: string): Promise<User | undefined>;
  getUserByEmailOrPhone(identifier: string): Promise<User | undefined>;
  getUserByGoogleId(googleId: string): Promise<User | undefined>;
  createUser(user: Partial<InsertUser>): Promise<User>;
  updateUser(id: number, updates: Partial<User>): Promise<User | undefined>;
  
  // Password Reset methods
  createPasswordReset(email: string | null, phone: string | null, code: string): Promise<void>;
  verifyResetCode(identifier: string, code: string): Promise<boolean>;
  resetPassword(identifier: string, code: string, newPassword: string): Promise<boolean>;
  
  // Fuel Station methods
  getFuelStations(country?: string, latitude?: number, longitude?: number, radius?: number): Promise<FuelStation[]>;
  getFuelStation(id: string): Promise<FuelStation | undefined>;
  createFuelStation(station: InsertFuelStation): Promise<FuelStation>;
  updateFuelStation(id: string, updates: Partial<FuelStation>): Promise<FuelStation | undefined>;
  searchFuelStations(query: string, country?: string): Promise<FuelStation[]>;
  
  // Driver methods
  getDriver(id: string): Promise<Driver | undefined>;
  getDriversByCountry(country: string): Promise<Driver[]>;
  findAvailableDriver(country: string, latitude?: number, longitude?: number): Promise<Driver | undefined>;
  updateDriverLocation(id: string, latitude: number, longitude: number): Promise<void>;
  
  // Order methods
  createOrder(order: InsertOrder): Promise<Order>;
  getOrder(id: string): Promise<Order | undefined>;
  getUserOrders(userId: number): Promise<Order[]>;
  updateOrderStatus(id: string, status: string, driverId?: string): Promise<Order | undefined>;
  getDriverOrders(driverId: string, status?: string): Promise<Order[]>;
  getPendingOrders(): Promise<Order[]>;
  
  // Order Review methods
  createOrderReview(review: InsertOrderReview): Promise<OrderReview>;
  getOrderReviews(orderId: string): Promise<OrderReview[]>;
  getDriverReviews(driverId: string): Promise<OrderReview[]>;
  getStationReviews(stationId: string): Promise<OrderReview[]>;
  
  // User Settings methods
  getUserSettings(userId: number): Promise<UserSettings | undefined>;
  createUserSettings(settings: InsertUserSettings): Promise<UserSettings>;
  updateUserSettings(userId: number, updates: Partial<UserSettings>): Promise<UserSettings | undefined>;
  
  // Payment Methods
  getUserPaymentMethods(userId: number): Promise<PaymentMethod[]>;
  createPaymentMethod(method: InsertPaymentMethod): Promise<PaymentMethod>;
  updatePaymentMethod(id: string, updates: Partial<PaymentMethod>): Promise<PaymentMethod | undefined>;
  deletePaymentMethod(id: string): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async getUserByPhone(phone: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.phone, phone));
    return user || undefined;
  }

  async getUserByEmailOrPhone(identifier: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(
      or(eq(users.email, identifier), eq(users.phone, identifier))
    );
    return user || undefined;
  }

  async getUserByGoogleId(googleId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.googleId, googleId));
    return user || undefined;
  }

  async createUser(insertUser: Partial<InsertUser>): Promise<User> {
    const [user] = await db
      .insert(users)
      .values({
        ...insertUser,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    return user;
  }

  async updateUser(id: number, updates: Partial<User>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  async createPasswordReset(email: string | null, phone: string | null, code: string): Promise<void> {
    // Delete existing unused reset codes for this user
    await db
      .delete(passwordResets)
      .where(
        and(
          or(
            email ? eq(passwordResets.email, email) : undefined,
            phone ? eq(passwordResets.phone, phone) : undefined
          ),
          eq(passwordResets.isUsed, false)
        )
      );
    
    // Create new reset code (expires in 10 minutes)
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await db.insert(passwordResets).values({
      email,
      phone,
      resetCode: code,
      expiresAt,
      isUsed: false,
    });
  }

  async verifyResetCode(identifier: string, code: string): Promise<boolean> {
    const [resetRecord] = await db
      .select()
      .from(passwordResets)
      .where(
        and(
          or(
            eq(passwordResets.email, identifier),
            eq(passwordResets.phone, identifier)
          ),
          eq(passwordResets.resetCode, code),
          eq(passwordResets.isUsed, false),
          gt(passwordResets.expiresAt, new Date())
        )
      );
    
    return !!resetRecord;
  }

  async resetPassword(identifier: string, code: string, newPassword: string): Promise<boolean> {
    // Verify the reset code is valid
    const [resetRecord] = await db
      .select()
      .from(passwordResets)
      .where(
        and(
          or(
            eq(passwordResets.email, identifier),
            eq(passwordResets.phone, identifier)
          ),
          eq(passwordResets.resetCode, code),
          eq(passwordResets.isUsed, false),
          gt(passwordResets.expiresAt, new Date())
        )
      );
    
    if (!resetRecord) {
      return false;
    }

    // Update user password
    await db
      .update(users)
      .set({ password: newPassword, updatedAt: new Date() })
      .where(
        or(
          resetRecord.email ? eq(users.email, resetRecord.email) : undefined,
          resetRecord.phone ? eq(users.phone, resetRecord.phone) : undefined
        )
      );

    // Mark reset code as used
    await db
      .update(passwordResets)
      .set({ isUsed: true })
      .where(eq(passwordResets.id, resetRecord.id));

    return true;
  }

  // Fuel Station methods
  async getFuelStations(country?: string, latitude?: number, longitude?: number, radius?: number): Promise<FuelStation[]> {
    let conditions = [eq(fuelStations.isActive, true)];
    
    if (country) {
      conditions.push(eq(fuelStations.country, country));
    }
    
    let query = db.select().from(fuelStations).where(and(...conditions));
    
    // If coordinates provided, order by distance
    if (latitude && longitude) {
      // Using Haversine formula for distance calculation in SQL
      return await query.orderBy(
        sql`(
          6371 * acos (
            cos ( radians(${latitude}) )
            * cos( radians( CAST(${fuelStations.latitude} AS FLOAT) ) )
            * cos( radians( CAST(${fuelStations.longitude} AS FLOAT) ) - radians(${longitude}) )
            + sin ( radians(${latitude}) )
            * sin( radians( CAST(${fuelStations.latitude} AS FLOAT) ) )
          )
        )`
      ).limit(50);
    } else {
      return await query.orderBy(desc(fuelStations.rating)).limit(50);
    }
  }

  async getFuelStation(id: string): Promise<FuelStation | undefined> {
    const [station] = await db.select().from(fuelStations).where(eq(fuelStations.id, id));
    return station || undefined;
  }

  async createFuelStation(station: InsertFuelStation): Promise<FuelStation> {
    const [newStation] = await db
      .insert(fuelStations)
      .values({
        ...station,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    return newStation;
  }

  async updateFuelStation(id: string, updates: Partial<FuelStation>): Promise<FuelStation | undefined> {
    const [station] = await db
      .update(fuelStations)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(fuelStations.id, id))
      .returning();
    return station || undefined;
  }

  async searchFuelStations(query: string, country?: string): Promise<FuelStation[]> {
    let conditions = [
      eq(fuelStations.isActive, true),
      or(
        sql`LOWER(${fuelStations.name}) LIKE LOWER(${'%' + query + '%'})`,
        sql`LOWER(${fuelStations.address}) LIKE LOWER(${'%' + query + '%'})`,
        sql`LOWER(${fuelStations.city}) LIKE LOWER(${'%' + query + '%'})`
      )
    ];

    if (country) {
      conditions.push(eq(fuelStations.country, country));
    }

    return await db
      .select()
      .from(fuelStations)
      .where(and(...conditions))
      .limit(20);
  }

  // Driver methods
  async getDriver(id: string): Promise<Driver | undefined> {
    const [driver] = await db.select().from(drivers).where(eq(drivers.id, id));
    return driver || undefined;
  }

  async getDriversByCountry(country: string): Promise<Driver[]> {
    return await db
      .select()
      .from(drivers)
      .where(and(eq(drivers.country, country), eq(drivers.isActive, true)))
      .orderBy(desc(drivers.rating));
  }

  async createDriver(driver: InsertDriver): Promise<Driver> {
    const [newDriver] = await db
      .insert(drivers)
      .values({
        ...driver,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    return newDriver;
  }

  async findAvailableDriver(country: string, latitude?: number, longitude?: number): Promise<Driver | undefined> {
    let conditions = [eq(drivers.country, country), eq(drivers.isActive, true)];
    
    let query = db.select().from(drivers).where(and(...conditions));

    if (latitude && longitude) {
      const results = await query.orderBy(
        sql`(
          6371 * acos (
            cos ( radians(${latitude}) )
            * cos( radians( CAST(${drivers.currentLatitude} AS FLOAT) ) )
            * cos( radians( CAST(${drivers.currentLongitude} AS FLOAT) ) - radians(${longitude}) )
            + sin ( radians(${latitude}) )
            * sin( radians( CAST(${drivers.currentLatitude} AS FLOAT) ) )
          )
        )`
      ).limit(1);
      return results[0] || undefined;
    } else {
      const results = await query.orderBy(desc(drivers.rating)).limit(1);
      return results[0] || undefined;
    }
  }

  async updateDriverLocation(id: string, latitude: number, longitude: number): Promise<void> {
    await db
      .update(drivers)
      .set({
        currentLatitude: latitude.toString(),
        currentLongitude: longitude.toString(),
        lastLocationUpdate: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(drivers.id, id));
  }

  // Order methods
  async createOrder(order: InsertOrder): Promise<Order> {
    const [newOrder] = await db
      .insert(orders)
      .values({
        ...order,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    return newOrder;
  }

  async getOrder(id: string): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    return order || undefined;
  }

  async getUserOrders(userId: number): Promise<Order[]> {
    return await db
      .select()
      .from(orders)
      .where(eq(orders.userId, userId))
      .orderBy(desc(orders.createdAt));
  }

  async updateOrderStatus(id: string, status: string, driverId?: string): Promise<Order | undefined> {
    const updateData: any = {
      status,
      updatedAt: new Date(),
    };
    
    if (driverId) {
      updateData.driverId = driverId;
    }
    
    if (status === 'delivered') {
      updateData.actualDeliveryTime = new Date();
    }

    const [order] = await db
      .update(orders)
      .set(updateData)
      .where(eq(orders.id, id))
      .returning();
    return order || undefined;
  }

  async getDriverOrders(driverId: string, status?: string): Promise<Order[]> {
    let conditions = [eq(orders.driverId, driverId)];
    
    if (status) {
      conditions.push(eq(orders.status, status));
    }
    
    return await db
      .select()
      .from(orders)
      .where(and(...conditions))
      .orderBy(desc(orders.createdAt));
  }

  async getPendingOrders(): Promise<Order[]> {
    return await db
      .select()
      .from(orders)
      .where(eq(orders.status, 'pending'))
      .orderBy(desc(orders.createdAt));
  }

  // Order Review methods
  async createOrderReview(review: InsertOrderReview): Promise<OrderReview> {
    const [newReview] = await db
      .insert(orderReviews)
      .values({
        ...review,
        createdAt: new Date(),
      })
      .returning();
    
    // Update driver rating
    await this.updateDriverRating(review.driverId);
    
    // Update station rating
    await this.updateStationRating(review.stationId);
    
    return newReview;
  }

  async getOrderReviews(orderId: string): Promise<OrderReview[]> {
    return await db
      .select()
      .from(orderReviews)
      .where(eq(orderReviews.orderId, orderId))
      .orderBy(desc(orderReviews.createdAt));
  }

  async getDriverReviews(driverId: string): Promise<OrderReview[]> {
    return await db
      .select()
      .from(orderReviews)
      .where(eq(orderReviews.driverId, driverId))
      .orderBy(desc(orderReviews.createdAt));
  }

  async getStationReviews(stationId: string): Promise<OrderReview[]> {
    return await db
      .select()
      .from(orderReviews)
      .where(eq(orderReviews.stationId, stationId))
      .orderBy(desc(orderReviews.createdAt));
  }

  private async updateDriverRating(driverId: string): Promise<void> {
    const reviews = await this.getDriverReviews(driverId);
    if (reviews.length > 0) {
      const avgRating = reviews.reduce((sum, review) => sum + review.driverRating, 0) / reviews.length;
      await db
        .update(drivers)
        .set({ 
          rating: avgRating.toFixed(2),
          reviewCount: reviews.length,
          updatedAt: new Date() 
        })
        .where(eq(drivers.id, driverId));
    }
  }

  private async updateStationRating(stationId: string): Promise<void> {
    const reviews = await this.getStationReviews(stationId);
    if (reviews.length > 0) {
      const avgRating = reviews.reduce((sum, review) => sum + review.stationRating, 0) / reviews.length;
      await db
        .update(fuelStations)
        .set({ 
          rating: avgRating.toFixed(2),
          reviewCount: reviews.length,
          updatedAt: new Date() 
        })
        .where(eq(fuelStations.id, stationId));
    }
  }

  // User Settings methods
  async getUserSettings(userId: number): Promise<UserSettings | undefined> {
    const [settings] = await db.select().from(userSettings).where(eq(userSettings.userId, userId));
    return settings || undefined;
  }

  async createUserSettings(settings: InsertUserSettings): Promise<UserSettings> {
    const [newSettings] = await db
      .insert(userSettings)
      .values({
        ...settings,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    return newSettings;
  }

  async updateUserSettings(userId: number, updates: Partial<UserSettings>): Promise<UserSettings | undefined> {
    const [settings] = await db
      .update(userSettings)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(userSettings.userId, userId))
      .returning();
    return settings || undefined;
  }

  // Payment Methods
  async getUserPaymentMethods(userId: number): Promise<PaymentMethod[]> {
    return await db
      .select()
      .from(paymentMethods)
      .where(and(eq(paymentMethods.userId, userId), eq(paymentMethods.isActive, true)))
      .orderBy(desc(paymentMethods.isDefault), desc(paymentMethods.createdAt));
  }

  async createPaymentMethod(method: InsertPaymentMethod): Promise<PaymentMethod> {
    const [newMethod] = await db
      .insert(paymentMethods)
      .values({
        ...method,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    return newMethod;
  }

  async updatePaymentMethod(id: string, updates: Partial<PaymentMethod>): Promise<PaymentMethod | undefined> {
    const [method] = await db
      .update(paymentMethods)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(paymentMethods.id, id))
      .returning();
    return method || undefined;
  }

  async deletePaymentMethod(id: string): Promise<boolean> {
    const result = await db
      .update(paymentMethods)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(paymentMethods.id, id));
    return (result.rowCount ?? 0) > 0;
  }
}

export const storage = new DatabaseStorage();

// Keep the MemStorage for backward compatibility if needed (not fully implemented)
export class MemStorage {
  private users: Map<number, User>;
  currentId: number;

  constructor() {
    this.users = new Map();
    this.currentId = 1;
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.email === email,
    );
  }

  async getUserByPhone(phone: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.phone === phone,
    );
  }

  async getUserByEmailOrPhone(identifier: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.email === identifier || user.phone === identifier,
    );
  }

  async getUserByGoogleId(googleId: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.googleId === googleId,
    );
  }

  async createUser(insertUser: Partial<InsertUser>): Promise<User> {
    const id = this.currentId++;
    const user: User = { 
      id,
      username: insertUser.username || null,
      password: insertUser.password || null,
      fullName: insertUser.fullName || null,
      email: insertUser.email || null,
      phone: insertUser.phone || null,
      googleId: insertUser.googleId || null,
      profileImage: insertUser.profileImage || null,
      isEmailVerified: false,
      isPhoneVerified: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: number, updates: Partial<User>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    const updatedUser = { ...user, ...updates, updatedAt: new Date() };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  // Mock implementations for forgot password (in-memory storage)
  async createPasswordReset(email: string | null, phone: string | null, code: string): Promise<void> {
    // In memory storage - just log for now
  }

  async verifyResetCode(identifier: string, code: string): Promise<boolean> {
    // Mock verification - accept any 4-digit code
    return code.length === 4 && /^\d{4}$/.test(code);
  }

  async resetPassword(identifier: string, code: string, newPassword: string): Promise<boolean> {
    // Find user and update password
    const user = Array.from(this.users.values()).find(
      (u) => u.email === identifier || u.phone === identifier
    );
    
    if (!user || !this.verifyResetCode(identifier, code)) {
      return false;
    }

    // Update password
    const updatedUser = { ...user, password: newPassword, updatedAt: new Date() };
    this.users.set(user.id, updatedUser);
    return true;
  }
}
