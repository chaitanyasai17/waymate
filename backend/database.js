import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath =
  process.env.DB_PATH ||
  (process.env.NODE_ENV === 'test'
    ? ':memory:'
    : process.env.VERCEL
      ? '/tmp/rideshare.db'
      : path.resolve(__dirname, 'rideshare.db'));

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Database connection error:', err.message);
  } else {
    if (process.env.NODE_ENV !== 'test') {
      console.log('Connected to the SQLite database.');
    }
    db.run('PRAGMA foreign_keys = ON');
  }
});

export const closeDb = () => {
  return new Promise((resolve, reject) => {
    db.close((err) => {
      if (err) reject(err);
      else resolve();
    });
  });
};

// Helper for wrapping db.run/get/all in promises
export const dbRun = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
};

export const dbGet = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

export const dbAll = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

let initPromise = null;

export const initDb = () => {
  if (!initPromise) {
    initPromise = _initDb().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
};

const _initDb = async () => {
  // Create tables
  await dbRun(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT,
      password_hash TEXT NOT NULL,
      role TEXT CHECK(role IN ('passenger', 'driver', 'admin')) NOT NULL,
      verified BOOLEAN DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS rides (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      driver_id INTEGER NOT NULL,
      origin TEXT NOT NULL,
      destination TEXT NOT NULL,
      departure_time DATETIME NOT NULL,
      seats_available INTEGER NOT NULL,
      price_per_seat REAL NOT NULL,
      car_model TEXT,
      car_plate TEXT,
      FOREIGN KEY(driver_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ride_id INTEGER NOT NULL,
      passenger_id INTEGER NOT NULL,
      status TEXT CHECK(status IN ('pending_deposits', 'confirmed', 'completed', 'cancelled_by_passenger', 'cancelled_by_driver', 'disputed')) NOT NULL,
      total_amount REAL NOT NULL,
      deposit_amount REAL NOT NULL,
      seats_booked INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(ride_id) REFERENCES rides(id) ON DELETE CASCADE,
      FOREIGN KEY(passenger_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS deposits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      status TEXT CHECK(status IN ('held', 'refunded', 'forfeited', 'applied_to_payment')) NOT NULL,
      stripe_payment_intent_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      resolved_at DATETIME,
      FOREIGN KEY(booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS deposit_status_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      deposit_id INTEGER NOT NULL,
      old_status TEXT,
      new_status TEXT NOT NULL,
      reason TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(deposit_id) REFERENCES deposits(id) ON DELETE CASCADE
    )
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read BOOLEAN DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS driver_verifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      license_number TEXT NOT NULL,
      vehicle_plate TEXT NOT NULL,
      vehicle_model TEXT NOT NULL,
      document_name TEXT NOT NULL,
      status TEXT CHECK(status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
      submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      reviewed_at DATETIME,
      notes TEXT,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Seed default users if empty
  const userCount = await dbGet('SELECT COUNT(*) as count FROM users');
  if (userCount.count === 0) {
    console.log('Seeding initial data...');
    const adminHash = await bcrypt.hash('admin123', 10);
    const driverHash = await bcrypt.hash('driver123', 10);
    const passengerHash = await bcrypt.hash('passenger123', 10);

    // Insert Users
    const admin = await dbRun(
      'INSERT INTO users (name, email, role, password_hash, verified) VALUES (?, ?, ?, ?, ?)',
      ['System Admin', 'admin@blablacar.com', 'admin', adminHash, 1]
    );

    const driver1 = await dbRun(
      'INSERT INTO users (name, email, phone, role, password_hash, verified) VALUES (?, ?, ?, ?, ?, ?)',
      ['Rahul Sharma', 'rahul@blablacar.com', '+91 98765 43210', 'driver', driverHash, 1]
    );

    const driver2 = await dbRun(
      'INSERT INTO users (name, email, phone, role, password_hash, verified) VALUES (?, ?, ?, ?, ?, ?)',
      ['Priya Patel', 'priya@blablacar.com', '+91 87654 32109', 'driver', driverHash, 0] // starts unverified
    );

    const passenger1 = await dbRun(
      'INSERT INTO users (name, email, phone, role, password_hash, verified) VALUES (?, ?, ?, ?, ?, ?)',
      ['Amit Kumar', 'amit@blablacar.com', '+91 76543 21098', 'passenger', passengerHash, 1]
    );

    const passenger2 = await dbRun(
      'INSERT INTO users (name, email, phone, role, password_hash, verified) VALUES (?, ?, ?, ?, ?, ?)',
      ['Neha Singh', 'neha@blablacar.com', '+91 65432 10987', 'passenger', passengerHash, 0]
    );

    // Seed pending driver verification for Priya Patel (driver2)
    await dbRun(
      `INSERT INTO driver_verifications (user_id, license_number, vehicle_plate, vehicle_model, document_name, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [driver2.id, 'DL-9908123910', 'DL 3C AB 9999', 'Toyota Innova', 'Priya_Driving_License_and_RC.pdf', 'pending']
    );

    // Insert Rides
    // 2 days from now
    const date1 = new Date();
    date1.setDate(date1.getDate() + 2);
    date1.setHours(8, 0, 0, 0);

    // 5 days from now
    const date2 = new Date();
    date2.setDate(date2.getDate() + 5);
    date2.setHours(14, 30, 0, 0);

    // Yesterday (for testing completed / past rides)
    const datePast = new Date();
    datePast.setDate(datePast.getDate() - 1);
    datePast.setHours(9, 0, 0, 0);

    await dbRun(
      `INSERT INTO rides (driver_id, origin, destination, departure_time, seats_available, price_per_seat, car_model, car_plate)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [driver1.id, 'Mumbai', 'Pune', date1.toISOString(), 4, 400, 'Maruti Suzuki Swift', 'MH 12 AB 1234']
    );

    await dbRun(
      `INSERT INTO rides (driver_id, origin, destination, departure_time, seats_available, price_per_seat, car_model, car_plate)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [driver1.id, 'Pune', 'Mumbai', date2.toISOString(), 3, 450, 'Maruti Suzuki Swift', 'MH 12 AB 1234']
    );

    await dbRun(
      `INSERT INTO rides (driver_id, origin, destination, departure_time, seats_available, price_per_seat, car_model, car_plate)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [driver2.id, 'Delhi', 'Jaipur', date1.toISOString(), 6, 600, 'Toyota Innova', 'DL 3C AB 9999']
    );

    await dbRun(
      `INSERT INTO rides (driver_id, origin, destination, departure_time, seats_available, price_per_seat, car_model, car_plate)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [driver2.id, 'Delhi', 'Agra', datePast.toISOString(), 4, 350, 'Toyota Innova', 'DL 3C AB 9999']
    );

    const date3 = new Date();
    date3.setDate(date3.getDate() + 1);
    date3.setHours(7, 30, 0, 0);

    await dbRun(
      `INSERT INTO rides (driver_id, origin, destination, departure_time, seats_available, price_per_seat, car_model, car_plate)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [driver1.id, 'Bangalore', 'Mysore', date3.toISOString(), 3, 300, 'Honda City', 'KA 01 MJ 4421']
    );

    console.log('Seeding finished successfully.');
  }
};

export default db;
