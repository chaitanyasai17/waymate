import { dbGet, dbRun, initDb, closeDb } from '../database.js';
import {
  confirmDepositPayment,
  completeBooking,
  processPassengerNoShow,
  cancelBooking,
  disputeBooking,
  resolveDispute
} from '../services/depositStateMachine.js';

// Setup fresh tables in isolated in-memory test database
beforeAll(async () => {
  await initDb();
});

afterAll(async () => {
  await closeDb();
});

describe('Deposit State Machine Logic Tests', () => {
  let driverId, passengerId, rideId, bookingId;

  beforeEach(async () => {
    // Clear dynamic tables in isolated test DB
    await dbRun('DELETE FROM notifications');
    await dbRun('DELETE FROM deposit_status_history');
    await dbRun('DELETE FROM deposits');
    await dbRun('DELETE FROM bookings');
    await dbRun('DELETE FROM rides');
    await dbRun('DELETE FROM users');

    // Create fresh driver, passenger
    const drvResult = await dbRun(
      'INSERT INTO users (name, email, role, password_hash, verified) VALUES (?, ?, ?, ?, ?)',
      ['Test Driver', 'tdriver@test.com', 'driver', 'hash', 1]
    );
    driverId = drvResult.id;

    const passResult = await dbRun(
      'INSERT INTO users (name, email, role, password_hash, verified) VALUES (?, ?, ?, ?, ?)',
      ['Test Passenger', 'tpassenger@test.com', 'passenger', 'hash', 1]
    );
    passengerId = passResult.id;

    // Create a ride departing in 48 hours (standard future ride)
    const departure = new Date();
    departure.setDate(departure.getDate() + 2);

    const rideResult = await dbRun(
      `INSERT INTO rides (driver_id, origin, destination, departure_time, seats_available, price_per_seat, car_model, car_plate)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [driverId, 'A', 'B', departure.toISOString(), 4, 1000, 'Test Car', 'PLATE123']
    );
    rideId = rideResult.id;

    // Create booking
    const bookingResult = await dbRun(
      `INSERT INTO bookings (ride_id, passenger_id, status, total_amount, deposit_amount, seats_booked)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [rideId, passengerId, 'pending_deposits', 1000, 500, 1]
    );
    bookingId = bookingResult.id;

    // Create deposit entries
    await dbRun(
      'INSERT INTO deposits (booking_id, user_id, amount, status) VALUES (?, ?, ?, ?)',
      [bookingId, passengerId, 500, 'held']
    );
    await dbRun(
      'INSERT INTO deposits (booking_id, user_id, amount, status) VALUES (?, ?, ?, ?)',
      [bookingId, driverId, 500, 'held']
    );
  });

  test('confirmDepositPayment transitions booking to confirmed when both deposits are held', async () => {
    // Both deposits were inserted as 'held', but booking status is 'pending_deposits'
    // Let's call confirmDepositPayment on one of them to trigger state checking
    await confirmDepositPayment(bookingId, passengerId, 'pi_test_123');

    const booking = await dbGet('SELECT status FROM bookings WHERE id = ?', [bookingId]);
    expect(booking.status).toBe('confirmed');

    // Check notifications were added
    const passNotif = await dbGet('SELECT * FROM notifications WHERE user_id = ?', [passengerId]);
    expect(passNotif).toBeDefined();
    expect(passNotif.title).toContain('Booking Confirmed');
  });

  test('completeBooking sets passenger deposit to applied_to_payment and driver deposit to refunded', async () => {
    // First confirm booking
    await dbRun('UPDATE bookings SET status = "confirmed" WHERE id = ?', [bookingId]);

    await completeBooking(bookingId);

    const booking = await dbGet('SELECT status FROM bookings WHERE id = ?', [bookingId]);
    expect(booking.status).toBe('completed');

    const passDeposit = await dbGet('SELECT status FROM deposits WHERE booking_id = ? AND user_id = ?', [bookingId, passengerId]);
    expect(passDeposit.status).toBe('applied_to_payment');

    const drvDeposit = await dbGet('SELECT status FROM deposits WHERE booking_id = ? AND user_id = ?', [bookingId, driverId]);
    expect(drvDeposit.status).toBe('refunded');
  });

  test('processPassengerNoShow forfeits passenger deposit and refunds driver', async () => {
    await dbRun('UPDATE bookings SET status = "confirmed" WHERE id = ?', [bookingId]);

    await processPassengerNoShow(bookingId);

    const booking = await dbGet('SELECT status FROM bookings WHERE id = ?', [bookingId]);
    expect(booking.status).toBe('completed');

    const passDeposit = await dbGet('SELECT status FROM deposits WHERE booking_id = ? AND user_id = ?', [bookingId, passengerId]);
    expect(passDeposit.status).toBe('forfeited');

    const drvDeposit = await dbGet('SELECT status FROM deposits WHERE booking_id = ? AND user_id = ?', [bookingId, driverId]);
    expect(drvDeposit.status).toBe('refunded');
  });

  test('cancelBooking by passenger >24h refunds both deposits', async () => {
    await dbRun('UPDATE bookings SET status = "confirmed" WHERE id = ?', [bookingId]);

    // Ride departs in 48h, so cancel should refund both (out of 24h window)
    await cancelBooking(bookingId, passengerId, 'Change of plans');

    const booking = await dbGet('SELECT status FROM bookings WHERE id = ?', [bookingId]);
    expect(booking.status).toBe('cancelled_by_passenger');

    const passDeposit = await dbGet('SELECT status FROM deposits WHERE booking_id = ? AND user_id = ?', [bookingId, passengerId]);
    expect(passDeposit.status).toBe('refunded');

    const drvDeposit = await dbGet('SELECT status FROM deposits WHERE booking_id = ? AND user_id = ?', [bookingId, driverId]);
    expect(drvDeposit.status).toBe('refunded');
  });

  test('cancelBooking by passenger <=24h forfeits passenger deposit and refunds driver', async () => {
    await dbRun('UPDATE bookings SET status = "confirmed" WHERE id = ?', [bookingId]);

    // Update ride departure time to be in 12 hours (within 24h window)
    const newDeparture = new Date();
    newDeparture.setHours(newDeparture.getHours() + 12);
    await dbRun('UPDATE rides SET departure_time = ? WHERE id = ?', [newDeparture.toISOString(), rideId]);

    await cancelBooking(bookingId, passengerId, 'Forgot I had work');

    const booking = await dbGet('SELECT status FROM bookings WHERE id = ?', [bookingId]);
    expect(booking.status).toBe('cancelled_by_passenger');

    const passDeposit = await dbGet('SELECT status FROM deposits WHERE booking_id = ? AND user_id = ?', [bookingId, passengerId]);
    expect(passDeposit.status).toBe('forfeited');

    const drvDeposit = await dbGet('SELECT status FROM deposits WHERE booking_id = ? AND user_id = ?', [bookingId, driverId]);
    expect(drvDeposit.status).toBe('refunded');
  });

  test('cancelBooking by driver <=24h with valid reason refunds both', async () => {
    await dbRun('UPDATE bookings SET status = "confirmed" WHERE id = ?', [bookingId]);

    // Within 24h
    const newDeparture = new Date();
    newDeparture.setHours(newDeparture.getHours() + 5);
    await dbRun('UPDATE rides SET departure_time = ? WHERE id = ?', [newDeparture.toISOString(), rideId]);

    // Valid reason: "vehicle issue"
    await cancelBooking(bookingId, driverId, 'vehicle issue');

    const booking = await dbGet('SELECT status FROM bookings WHERE id = ?', [bookingId]);
    expect(booking.status).toBe('cancelled_by_driver');

    const passDeposit = await dbGet('SELECT status FROM deposits WHERE booking_id = ? AND user_id = ?', [bookingId, passengerId]);
    expect(passDeposit.status).toBe('refunded');

    const drvDeposit = await dbGet('SELECT status FROM deposits WHERE booking_id = ? AND user_id = ?', [bookingId, driverId]);
    expect(drvDeposit.status).toBe('refunded');
  });

  test('cancelBooking by driver <=24h with invalid reason forfeits driver deposit and refunds passenger', async () => {
    await dbRun('UPDATE bookings SET status = "confirmed" WHERE id = ?', [bookingId]);

    // Within 24h
    const newDeparture = new Date();
    newDeparture.setHours(newDeparture.getHours() + 5);
    await dbRun('UPDATE rides SET departure_time = ? WHERE id = ?', [newDeparture.toISOString(), rideId]);

    // Invalid reason: "change of plans"
    await cancelBooking(bookingId, driverId, 'change of plans');

    const booking = await dbGet('SELECT status FROM bookings WHERE id = ?', [bookingId]);
    expect(booking.status).toBe('cancelled_by_driver');

    const passDeposit = await dbGet('SELECT status FROM deposits WHERE booking_id = ? AND user_id = ?', [bookingId, passengerId]);
    expect(passDeposit.status).toBe('refunded');

    const drvDeposit = await dbGet('SELECT status FROM deposits WHERE booking_id = ? AND user_id = ?', [bookingId, driverId]);
    expect(drvDeposit.status).toBe('forfeited');
  });

  test('disputeBooking sets booking status to disputed and resolves correctly via admin', async () => {
    await dbRun('UPDATE bookings SET status = "confirmed" WHERE id = ?', [bookingId]);

    await disputeBooking(bookingId, passengerId, 'Driver did not complete full route');

    let booking = await dbGet('SELECT status FROM bookings WHERE id = ?', [bookingId]);
    expect(booking.status).toBe('disputed');

    // Admin resolves dispute: forfeit driver (e.g. driver at fault)
    await resolveDispute(bookingId, 'forfeit_driver', 'Verified passenger was dropped off midway');

    booking = await dbGet('SELECT status FROM bookings WHERE id = ?', [bookingId]);
    expect(booking.status).toBe('cancelled_by_driver'); // Resolves to cancelled by driver outcome (passenger compensated)

    const passDeposit = await dbGet('SELECT status FROM deposits WHERE booking_id = ? AND user_id = ?', [bookingId, passengerId]);
    expect(passDeposit.status).toBe('refunded');

    const drvDeposit = await dbGet('SELECT status FROM deposits WHERE booking_id = ? AND user_id = ?', [bookingId, driverId]);
    expect(drvDeposit.status).toBe('forfeited');
  });
});
