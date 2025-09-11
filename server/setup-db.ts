import { drizzle } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import * as schema from '@shared/schema';

// Create SQLite database for development
const sqlite = new Database('./dev.db');
const db = drizzle(sqlite, { schema });

async function setupDatabase() {
  try {
    console.log('Setting up database...');
    
    // Create tables manually since we're using SQLite
    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE,
        password TEXT,
        full_name TEXT,
        email TEXT UNIQUE,
        phone TEXT UNIQUE,
        google_id TEXT UNIQUE,
        profile_image TEXT,
        is_email_verified BOOLEAN DEFAULT 0,
        is_phone_verified BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS password_resets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT,
        phone TEXT,
        reset_code TEXT NOT NULL,
        expires_at DATETIME NOT NULL,
        is_used BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS vehicles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id),
        make TEXT NOT NULL,
        model TEXT NOT NULL,
        year INTEGER NOT NULL,
        fuel_type TEXT NOT NULL DEFAULT 'gasoline',
        is_default BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS fuel_fill_ups (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id),
        vehicle_id INTEGER NOT NULL REFERENCES vehicles(id),
        date DATETIME NOT NULL,
        odometer INTEGER NOT NULL,
        liters DECIMAL(8,3) NOT NULL,
        price_per_liter DECIMAL(8,3) NOT NULL,
        total_amount DECIMAL(10,2) NOT NULL,
        station_name TEXT,
        fuel_type TEXT NOT NULL DEFAULT 'gasoline',
        is_full BOOLEAN DEFAULT 1,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS fuel_stations (
        id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
        name TEXT NOT NULL,
        address TEXT NOT NULL,
        city TEXT NOT NULL,
        country TEXT NOT NULL,
        country_code TEXT NOT NULL,
        latitude DECIMAL(10,8) NOT NULL,
        longitude DECIMAL(11,8) NOT NULL,
        phone TEXT,
        operating_hours TEXT,
        fuel_types TEXT NOT NULL,
        amenities TEXT DEFAULT '[]',
        rating DECIMAL(3,2) DEFAULT 0,
        review_count INTEGER DEFAULT 0,
        price_per_liter TEXT,
        currency TEXT NOT NULL DEFAULT 'USD',
        is_active BOOLEAN DEFAULT 1,
        image_url TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS drivers (
        id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
        full_name TEXT NOT NULL,
        phone TEXT NOT NULL UNIQUE,
        email TEXT UNIQUE,
        avatar TEXT DEFAULT '👨🏽',
        vehicle_type TEXT NOT NULL DEFAULT 'Fuel Friend',
        license_number TEXT NOT NULL,
        rating DECIMAL(3,2) DEFAULT 5.0,
        review_count INTEGER DEFAULT 0,
        country TEXT NOT NULL,
        is_active BOOLEAN DEFAULT 1,
        current_latitude DECIMAL(10,8),
        current_longitude DECIMAL(11,8),
        last_location_update DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
        user_id INTEGER NOT NULL REFERENCES users(id),
        station_id TEXT NOT NULL REFERENCES fuel_stations(id),
        driver_id TEXT REFERENCES drivers(id),
        fuel_type TEXT NOT NULL,
        quantity DECIMAL(8,3) NOT NULL,
        price_per_liter DECIMAL(8,3) NOT NULL,
        total_amount DECIMAL(10,2) NOT NULL,
        currency TEXT NOT NULL DEFAULT 'USD',
        delivery_address TEXT NOT NULL,
        delivery_latitude DECIMAL(10,8) NOT NULL,
        delivery_longitude DECIMAL(11,8) NOT NULL,
        scheduled_delivery_date DATETIME,
        scheduled_delivery_time TEXT,
        status TEXT NOT NULL DEFAULT 'pending',
        payment_method TEXT NOT NULL,
        payment_status TEXT NOT NULL DEFAULT 'pending',
        payment_id TEXT,
        special_instructions TEXT,
        estimated_delivery_time DATETIME,
        actual_delivery_time DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS order_reviews (
        id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
        order_id TEXT NOT NULL REFERENCES orders(id),
        user_id INTEGER NOT NULL REFERENCES users(id),
        driver_id TEXT NOT NULL REFERENCES drivers(id),
        station_id TEXT NOT NULL REFERENCES fuel_stations(id),
        driver_rating INTEGER NOT NULL,
        station_rating INTEGER NOT NULL,
        service_rating INTEGER NOT NULL,
        driver_review TEXT,
        station_review TEXT,
        service_review TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS user_settings (
        id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
        user_id INTEGER NOT NULL REFERENCES users(id) UNIQUE,
        notification_settings TEXT DEFAULT '{}',
        preferred_currency TEXT DEFAULT 'USD',
        preferred_language TEXT DEFAULT 'en',
        dark_mode BOOLEAN DEFAULT 0,
        auto_sync BOOLEAN DEFAULT 1,
        default_delivery_address TEXT,
        default_latitude DECIMAL(10,8),
        default_longitude DECIMAL(11,8),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS payment_methods (
        id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
        user_id INTEGER NOT NULL REFERENCES users(id),
        type TEXT NOT NULL,
        last4 TEXT,
        brand TEXT,
        expiry_month INTEGER,
        expiry_year INTEGER,
        holder_name TEXT,
        is_default BOOLEAN DEFAULT 0,
        is_active BOOLEAN DEFAULT 1,
        stripe_payment_method_id TEXT,
        paypal_email TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log('✅ Database tables created successfully!');
    
    // Insert some sample data
    console.log('Inserting sample data...');
    
    // Sample fuel stations
    sqlite.exec(`
      INSERT OR IGNORE INTO fuel_stations (id, name, address, city, country, country_code, latitude, longitude, phone, fuel_types, rating, review_count, price_per_liter, currency) VALUES
      ('station-1', 'Shell Station Downtown', '123 Main St', 'Jakarta', 'Indonesia', 'ID', -6.2088, 106.8456, '+62-21-1234567', '["gasoline","diesel"]', 4.5, 150, '{"regular":1.25,"premium":1.45,"diesel":1.30}', 'USD'),
      ('station-2', 'Petronas Central', '456 Central Ave', 'Jakarta', 'Indonesia', 'ID', -6.2000, 106.8500, '+62-21-2345678', '["gasoline","diesel"]', 4.2, 89, '{"regular":1.23,"premium":1.43,"diesel":1.28}', 'USD'),
      ('station-3', 'BP Express', '789 Business District', 'Jakarta', 'Indonesia', 'ID', -6.2100, 106.8400, '+62-21-3456789', '["gasoline","diesel"]', 4.7, 203, '{"regular":1.27,"premium":1.47,"diesel":1.32}', 'USD');
    `);

    // Sample drivers
    sqlite.exec(`
      INSERT OR IGNORE INTO drivers (id, full_name, phone, email, country, current_latitude, current_longitude, rating, review_count) VALUES
      ('driver-1', 'Ahmad Rahman', '+62-812-3456789', 'ahmad@example.com', 'Indonesia', -6.2088, 106.8456, 4.8, 45),
      ('driver-2', 'Siti Nurhaliza', '+62-813-4567890', 'siti@example.com', 'Indonesia', -6.2000, 106.8500, 4.6, 32),
      ('driver-3', 'Budi Santoso', '+62-814-5678901', 'budi@example.com', 'Indonesia', -6.2100, 106.8400, 4.9, 67);
    `);

    console.log('✅ Sample data inserted successfully!');
    console.log('🎉 Database setup complete!');
    
  } catch (error) {
    console.error('❌ Database setup failed:', error);
    throw error;
  }
}

setupDatabase().catch(console.error);