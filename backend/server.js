import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDb, dbGet, dbRun, dbAll } from './database.js';
import { authenticateToken, requireRole } from './middleware/auth.js';
import { createPaymentIntent } from './services/stripeService.js';
import {
  confirmDepositPayment,
  completeBooking,
  processPassengerNoShow,
  cancelBooking,
  disputeBooking,
  resolveDispute
} from './services/depositStateMachine.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'rideshare-default-secret-key-123456';

app.use(cors());
app.use(express.json());

// Initialize SQLite database (awaited per request for serverless cold starts)
const dbReady = initDb()
  .then(() => {
    console.log('Database initialized successfully.');
  })
  .catch((err) => {
    console.error('Database initialization failed:', err);
  });

app.use('/api', async (req, res, next) => {
  try {
    await dbReady;
    await initDb();
    next();
  } catch (err) {
    res.status(500).json({ error: 'Database initialization failed: ' + err.message });
  }
});


// ==================== AUTH ROUTES ====================

app.post('/api/auth/register', async (req, res) => {
  const { name, email, phone, password, role } = req.body;
  
  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  if (!['passenger', 'driver'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role' });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    // Standard validation: verify if user already exists
    const existing = await dbGet('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    // Auto verify drivers for ease of local demo, otherwise false
    const verified = role === 'driver' ? 1 : 0;

    const result = await dbRun(
      'INSERT INTO users (name, email, phone, password_hash, role, verified) VALUES (?, ?, ?, ?, ?, ?)',
      [name, email, phone || null, passwordHash, role, verified]
    );

    const user = { id: result.id, name, email, role, verified };
    const token = jwt.sign(user, JWT_SECRET, { expiresIn: '24h' });

    res.status(201).json({ token, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password required' });
  }

  try {
    const user = await dbGet('SELECT * FROM users WHERE email = ?', [email]);
    if (!user) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const payload = { id: user.id, name: user.name, email: user.email, role: user.role, verified: user.verified };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });

    res.json({ token, user: payload });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const user = await dbGet('SELECT id, name, email, phone, role, verified, created_at FROM users WHERE id = ?', [req.user.id]);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== RIDE ROUTES ====================

// Search rides
app.get('/api/rides', async (req, res) => {
  const { origin, destination, date, seats, minPrice, maxPrice, timeOfDay, verifiedOnly } = req.query;

  let query = `
    SELECT r.*, u.name as driver_name, u.verified as driver_verified 
    FROM rides r 
    JOIN users u ON r.driver_id = u.id 
    WHERE 1=1
  `;
  const params = [];

  if (origin) {
    query += ' AND r.origin LIKE ?';
    params.push(`%${origin}%`);
  }
  if (destination) {
    query += ' AND r.destination LIKE ?';
    params.push(`%${destination}%`);
  }
  if (date) {
    query += ' AND date(r.departure_time) = date(?)';
    params.push(date);
  } else {
    // Show only future rides by default (normalize both ISO 'T' and SQLite space formats)
    query += " AND datetime(r.departure_time) >= datetime('now', '-1 hour')";
  }
  if (seats) {
    query += ' AND r.seats_available >= ?';
    params.push(parseInt(seats, 10));
  }
  if (minPrice) {
    query += ' AND r.price_per_seat >= ?';
    params.push(parseFloat(minPrice));
  }
  if (maxPrice) {
    query += ' AND r.price_per_seat <= ?';
    params.push(parseFloat(maxPrice));
  }
  if (verifiedOnly === 'true') {
    query += ' AND u.verified = 1';
  }

  try {
    let rides = await dbAll(query, params);

    // Apply client-side filter for time of day since SQLite date parsing can be verbose
    if (timeOfDay) {
      rides = rides.filter(ride => {
        const hour = new Date(ride.departure_time).getHours();
        if (timeOfDay === 'morning') return hour >= 6 && hour < 12;
        if (timeOfDay === 'afternoon') return hour >= 12 && hour < 17;
        if (timeOfDay === 'evening') return hour >= 17 && hour < 22;
        if (timeOfDay === 'night') return hour >= 22 || hour < 6;
        return true;
      });
    }

    res.json(rides);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single ride detail
app.get('/api/rides/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const ride = await dbGet(`
      SELECT r.*, u.name as driver_name, u.email as driver_email, u.phone as driver_phone, u.verified as driver_verified 
      FROM rides r
      JOIN users u ON r.driver_id = u.id
      WHERE r.id = ?
    `, [id]);

    if (!ride) {
      return res.status(404).json({ error: 'Ride not found' });
    }

    res.json(ride);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Publish a ride
app.post('/api/rides', authenticateToken, requireRole(['driver', 'admin']), async (req, res) => {
  const { origin, destination, departure_time, seats_available, price_per_seat, car_model, car_plate } = req.body;

  if (!origin || !destination || !departure_time || !seats_available || !price_per_seat) {
    return res.status(400).json({ error: 'Missing required parameters' });
  }

  const parsedSeats = parseInt(seats_available, 10);
  const parsedPrice = parseFloat(price_per_seat);
  const parsedDate = new Date(departure_time);
  if (!Number.isInteger(parsedSeats) || parsedSeats < 1 || parsedSeats > 10) {
    return res.status(400).json({ error: 'Seats available must be between 1 and 10' });
  }
  if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
    return res.status(400).json({ error: 'Price per seat must be greater than 0' });
  }
  if (Number.isNaN(parsedDate.getTime())) {
    return res.status(400).json({ error: 'Invalid departure time' });
  }

  try {
    const result = await dbRun(
      `INSERT INTO rides (driver_id, origin, destination, departure_time, seats_available, price_per_seat, car_model, car_plate)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, origin.trim(), destination.trim(), parsedDate.toISOString(), parsedSeats, parsedPrice, car_model || null, car_plate || null]
    );

    res.status(201).json({ id: result.id, message: 'Ride published successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== BOOKING & DEPOSIT ROUTES ====================

// 1. Create Booking (triggers "pending_deposits" and holds)
app.post('/api/bookings', authenticateToken, requireRole(['passenger', 'admin']), async (req, res) => {
  const { ride_id, seats_booked } = req.body;

  const parsedSeatsBooked = parseInt(seats_booked, 10);
  if (!ride_id || !Number.isInteger(parsedSeatsBooked) || parsedSeatsBooked < 1) {
    return res.status(400).json({ error: 'Invalid ride_id or seats_booked' });
  }

  try {
    const ride = await dbGet('SELECT * FROM rides WHERE id = ?', [ride_id]);
    if (!ride) {
      return res.status(404).json({ error: 'Ride not found' });
    }

    if (ride.seats_available < parsedSeatsBooked) {
      return res.status(400).json({ error: 'Not enough seats available' });
    }

    if (ride.driver_id === req.user.id) {
      return res.status(400).json({ error: 'Drivers cannot book their own rides' });
    }

    const totalAmount = ride.price_per_seat * parsedSeatsBooked;
    const depositAmount = totalAmount * 0.5; // 50% deposit

    // Create Booking
    const bookingResult = await dbRun(
      'INSERT INTO bookings (ride_id, passenger_id, status, total_amount, deposit_amount, seats_booked) VALUES (?, ?, ?, ?, ?, ?)',
      [ride_id, req.user.id, 'pending_deposits', totalAmount, depositAmount, parsedSeatsBooked]
    );

    const bookingId = bookingResult.id;

    // Create Escrow Deposits placeholder for both Passenger and Driver
    const passDepositResult = await dbRun(
      'INSERT INTO deposits (booking_id, user_id, amount, status) VALUES (?, ?, ?, ?)',
      [bookingId, req.user.id, depositAmount, 'held'] // Set directly to held for mock interface later or updated during payment step
    );

    const drvDepositResult = await dbRun(
      'INSERT INTO deposits (booking_id, user_id, amount, status) VALUES (?, ?, ?, ?)',
      [bookingId, ride.driver_id, depositAmount, 'held']
    );

    // Generate Stripe Payment Intent secrets for both
    const passPI = await createPaymentIntent(depositAmount);
    const drvPI = await createPaymentIntent(depositAmount);

    // Save PI IDs in deposits
    await dbRun('UPDATE deposits SET stripe_payment_intent_id = ? WHERE id = ?', [passPI.id, passDepositResult.id]);
    await dbRun('UPDATE deposits SET stripe_payment_intent_id = ? WHERE id = ?', [drvPI.id, drvDepositResult.id]);

    // Decrement seats available in ride
    await dbRun('UPDATE rides SET seats_available = seats_available - ? WHERE id = ?', [parsedSeatsBooked, ride_id]);

    res.status(201).json({
      bookingId,
      totalAmount,
      depositAmount,
      passengerDeposit: {
        id: passDepositResult.id,
        clientSecret: passPI.clientSecret,
        paymentIntentId: passPI.id
      },
      driverDeposit: {
        id: drvDepositResult.id,
        clientSecret: drvPI.clientSecret,
        paymentIntentId: drvPI.id
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Pay/Confirm Security Deposit (Passenger and Driver pay)
app.post('/api/bookings/:id/pay-deposit', authenticateToken, async (req, res) => {
  const bookingId = req.params.id;
  const { payment_intent_id } = req.body; // Can be client-sent mock PI

  try {
    const booking = await dbGet('SELECT * FROM bookings WHERE id = ?', [bookingId]);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    const ride = await dbGet('SELECT driver_id FROM rides WHERE id = ?', [booking.ride_id]);
    if (req.user.role !== 'admin' && req.user.id !== booking.passenger_id && req.user.id !== ride?.driver_id) {
      return res.status(403).json({ error: 'Unauthorized: not a party to this booking' });
    }

    const userId = req.user.id;
    // Call state machine to confirm payment
    await confirmDepositPayment(bookingId, userId, payment_intent_id || `pi_mock_${Math.random().toString(36).substring(7)}`);

    res.json({ message: 'Deposit payment recorded successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Complete Booking (Driver)
app.post('/api/bookings/:id/complete', authenticateToken, requireRole(['driver', 'admin']), async (req, res) => {
  const bookingId = req.params.id;

  try {
    const booking = await dbGet('SELECT b.*, r.driver_id FROM bookings b JOIN rides r ON b.ride_id = r.id WHERE b.id = ?', [bookingId]);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (req.user.role !== 'admin' && req.user.id !== booking.driver_id) {
      return res.status(403).json({ error: 'Unauthorized: only the ride driver can complete this booking' });
    }
    await completeBooking(bookingId);
    res.json({ message: 'Booking marked as completed and deposits resolved.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Passenger No-Show (Driver)
app.post('/api/bookings/:id/no-show', authenticateToken, requireRole(['driver', 'admin']), async (req, res) => {
  const bookingId = req.params.id;

  try {
    const booking = await dbGet('SELECT b.*, r.driver_id FROM bookings b JOIN rides r ON b.ride_id = r.id WHERE b.id = ?', [bookingId]);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (req.user.role !== 'admin' && req.user.id !== booking.driver_id) {
      return res.status(403).json({ error: 'Unauthorized: only the ride driver can report a no-show' });
    }
    await processPassengerNoShow(bookingId);
    res.json({ message: 'Passenger no-show registered and deposit forfeited.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Cancel Booking (Either Party)
app.post('/api/bookings/:id/cancel', authenticateToken, async (req, res) => {
  const bookingId = req.params.id;
  const { reason } = req.body;

  try {
    const booking = await dbGet('SELECT b.*, r.driver_id FROM bookings b JOIN rides r ON b.ride_id = r.id WHERE b.id = ?', [bookingId]);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (req.user.role !== 'admin' && req.user.id !== booking.passenger_id && req.user.id !== booking.driver_id) {
      return res.status(403).json({ error: 'Unauthorized: not a party to this booking' });
    }
    await cancelBooking(bookingId, req.user.id, reason || 'No reason given');
    res.json({ message: 'Booking cancelled successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Dispute Booking (Passenger / Driver)
app.post('/api/bookings/:id/dispute', authenticateToken, async (req, res) => {
  const bookingId = req.params.id;
  const { reason } = req.body;

  if (!reason) {
    return res.status(400).json({ error: 'Reason for dispute is required' });
  }

  try {
    const booking = await dbGet('SELECT b.*, r.driver_id FROM bookings b JOIN rides r ON b.ride_id = r.id WHERE b.id = ?', [bookingId]);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (req.user.role !== 'admin' && req.user.id !== booking.passenger_id && req.user.id !== booking.driver_id) {
      return res.status(403).json({ error: 'Unauthorized: not a party to this booking' });
    }
    await disputeBooking(bookingId, req.user.id, reason);
    res.json({ message: 'Dispute filed successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Resolve Dispute (Admin Only)
app.post('/api/bookings/:id/resolve', authenticateToken, requireRole(['admin']), async (req, res) => {
  const bookingId = req.params.id;
  const { resolution, notes } = req.body;

  if (!resolution) {
    return res.status(400).json({ error: 'Resolution is required' });
  }

  try {
    await resolveDispute(bookingId, resolution, notes);
    res.json({ message: 'Dispute resolved successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== DASHBOARD & PROFILE DATA ====================

// Passenger Dashboard Info
app.get('/api/dashboards/passenger', authenticateToken, requireRole(['passenger', 'admin']), async (req, res) => {
  try {
    const bookings = await dbAll(
      `SELECT b.*, r.origin, r.destination, r.departure_time, r.car_model, r.car_plate, u.name as driver_name, u.phone as driver_phone
       FROM bookings b
       JOIN rides r ON b.ride_id = r.id
       JOIN users u ON r.driver_id = u.id
       WHERE b.passenger_id = ?
       ORDER BY r.departure_time DESC`,
      [req.user.id]
    );

    // Get deposit states for each booking
    const updatedBookings = await Promise.all(bookings.map(async (bk) => {
      const deposit = await dbGet(
        'SELECT * FROM deposits WHERE booking_id = ? AND user_id = ?',
        [bk.id, req.user.id]
      );
      return { ...bk, deposit };
    }));

    res.json({ bookings: updatedBookings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Driver Dashboard Info
app.get('/api/dashboards/driver', authenticateToken, requireRole(['driver', 'admin']), async (req, res) => {
  try {
    // 1. Get driver's published rides
    const rides = await dbAll(
      'SELECT * FROM rides WHERE driver_id = ? ORDER BY departure_time DESC',
      [req.user.id]
    );

    // 2. Get bookings on those rides
    const bookings = await dbAll(
      `SELECT b.*, r.origin, r.destination, r.departure_time, u.name as passenger_name, u.phone as passenger_phone
       FROM bookings b
       JOIN rides r ON b.ride_id = r.id
       JOIN users u ON b.passenger_id = u.id
       WHERE r.driver_id = ?
       ORDER BY r.departure_time DESC`,
      [req.user.id]
    );

    // Attach driver's deposit details for each booking
    const updatedBookings = await Promise.all(bookings.map(async (bk) => {
      const deposit = await dbGet(
        'SELECT * FROM deposits WHERE booking_id = ? AND user_id = ?',
        [bk.id, req.user.id]
      );
      return { ...bk, deposit };
    }));

    // Calculate earnings summary
    const completedBookings = bookings.filter(b => b.status === 'completed');
    const totalEarnings = completedBookings.reduce((sum, b) => sum + b.total_amount, 0);

    // Escrow: total locked deposits
    const activeDeposits = await dbAll(
      `SELECT d.* FROM deposits d
       JOIN bookings b ON d.booking_id = b.id
       WHERE d.user_id = ? AND d.status = 'held' AND b.status = 'confirmed'`,
      [req.user.id]
    );
    const inEscrow = activeDeposits.reduce((sum, d) => sum + d.amount, 0);

    res.json({ rides, bookings: updatedBookings, totalEarnings, inEscrow });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Basic Admin Panel Info
app.get('/api/admin/disputes', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const disputes = await dbAll(
      `SELECT b.*, r.origin, r.destination, r.departure_time, 
              u_pass.name as passenger_name, u_pass.email as passenger_email,
              u_drv.name as driver_name, u_drv.email as driver_email
       FROM bookings b
       JOIN rides r ON b.ride_id = r.id
       JOIN users u_pass ON b.passenger_id = u_pass.id
       JOIN users u_drv ON r.driver_id = u_drv.id
       WHERE b.status = 'disputed'
       ORDER BY b.created_at DESC`
    );

    // Attach deposit logs / audit history for disputes
    const disputesWithHistory = await Promise.all(disputes.map(async (disp) => {
      const deposits = await dbAll('SELECT * FROM deposits WHERE booking_id = ?', [disp.id]);
      
      const historyLogs = await Promise.all(deposits.map(async (d) => {
        const logs = await dbAll('SELECT * FROM deposit_status_history WHERE deposit_id = ? ORDER BY timestamp DESC', [d.id]);
        return { depositId: d.id, userId: d.user_id, amount: d.amount, currentStatus: d.status, logs };
      }));

      return { ...disp, deposits: historyLogs };
    }));

    res.json(disputesWithHistory);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== DRIVER VERIFICATION ROUTES ====================

// Submit driver verification documents
app.post('/api/driver/verify', authenticateToken, requireRole(['driver', 'admin']), async (req, res) => {
  const { license_number, vehicle_plate, vehicle_model, document_name } = req.body;

  if (!license_number || !vehicle_plate || !vehicle_model || !document_name) {
    return res.status(400).json({ error: 'Missing license_number, vehicle_plate, vehicle_model, or document_name' });
  }

  try {
    // Check if there is already a pending verification
    const existingPending = await dbGet(
      "SELECT id FROM driver_verifications WHERE user_id = ? AND status = 'pending'",
      [req.user.id]
    );

    if (existingPending) {
      return res.status(400).json({ error: 'You already have a pending verification request.' });
    }

    const result = await dbRun(
      "INSERT INTO driver_verifications (user_id, license_number, vehicle_plate, vehicle_model, document_name, status) VALUES (?, ?, ?, ?, ?, 'pending')",
      [req.user.id, license_number, vehicle_plate, vehicle_model, document_name]
    );

    res.status(201).json({ id: result.id, message: 'Documents submitted successfully. Status: PENDING' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Check verification status
app.get('/api/driver/verification-status', authenticateToken, requireRole(['driver', 'admin']), async (req, res) => {
  try {
    const status = await dbGet(
      'SELECT * FROM driver_verifications WHERE user_id = ? ORDER BY submitted_at DESC LIMIT 1',
      [req.user.id]
    );
    res.json(status || { message: 'No verification request submitted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin list driver verification requests
app.get('/api/admin/verifications', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const requests = await dbAll(
      `SELECT dv.*, u.name as driver_name, u.email as driver_email, u.phone as driver_phone
       FROM driver_verifications dv
       JOIN users u ON dv.user_id = u.id
       ORDER BY dv.submitted_at DESC`
    );
    res.json(requests);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin resolve driver verification request
app.post('/api/admin/verifications/:id/resolve', authenticateToken, requireRole(['admin']), async (req, res) => {
  const { id } = req.params;
  const { status, notes } = req.body;

  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status. Must be approved or rejected.' });
  }

  try {
    const request = await dbGet('SELECT * FROM driver_verifications WHERE id = ?', [id]);
    if (!request) {
      return res.status(404).json({ error: 'Verification request not found.' });
    }

    // Update request
    await dbRun(
      'UPDATE driver_verifications SET status = ?, reviewed_at = CURRENT_TIMESTAMP, notes = ? WHERE id = ?',
      [status, notes || null, id]
    );

    // Update user status
    const verifiedFlag = status === 'approved' ? 1 : 0;
    await dbRun('UPDATE users SET verified = ? WHERE id = ?', [verifiedFlag, request.user_id]);

    // Send In-app / simulator notification
    const title = status === 'approved' ? 'Driver Verification Approved' : 'Driver Verification Rejected';
    const message = status === 'approved' 
      ? 'Congratulations! Your driving documents have been approved. You are now a verified driver.'
      : `Your driver verification request was rejected. Reason: ${notes || 'No reason specified'}`;
    
    // Import and call notification directly (we imported it, wait, in server.js we can use our import or create notifications)
    await dbRun('INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)', [request.user_id, title, message]);

    res.json({ message: `Verification request ${status} successfully.` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Notifications
app.get('/api/notifications', authenticateToken, async (req, res) => {
  try {
    const notifications = await dbAll(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
      [req.user.id]
    );
    res.json(notifications);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/notifications/read', authenticateToken, async (req, res) => {
  try {
    await dbRun('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [req.user.id]);
    res.json({ message: 'Notifications marked as read' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Serve static assets from React frontend build
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use(express.static(path.join(__dirname, '../frontend/dist')));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
});

// Start Express Server (skip listen when running as a Vercel Serverless Function)
let server = null;
if (!process.env.VERCEL) {
  server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

export default app;
export { server };
