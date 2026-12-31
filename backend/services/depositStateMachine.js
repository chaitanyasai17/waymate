import { dbGet, dbRun, dbAll } from '../database.js';
import { capturePaymentIntent, refundPaymentIntent, transferCompensation } from './stripeService.js';
import { sendNotification } from './notificationService.js';

// Helper to record history log
export const recordHistory = async (depositId, oldStatus, newStatus, reason) => {
  await dbRun(
    'INSERT INTO deposit_status_history (deposit_id, old_status, new_status, reason) VALUES (?, ?, ?, ?)',
    [depositId, oldStatus, newStatus, reason]
  );
};

// Update deposit status
const updateDepositStatus = async (depositId, newStatus, reason) => {
  const deposit = await dbGet('SELECT status FROM deposits WHERE id = ?', [depositId]);
  const oldStatus = deposit ? deposit.status : null;
  
  await dbRun(
    'UPDATE deposits SET status = ?, resolved_at = CURRENT_TIMESTAMP WHERE id = ?',
    [newStatus, depositId]
  );
  await recordHistory(depositId, oldStatus, newStatus, reason);
};

// 1. Confirm Deposit Payment (when Stripe returns success)
export const confirmDepositPayment = async (bookingId, userId, stripePaymentIntentId) => {
  // Find deposit
  const deposit = await dbGet(
    'SELECT * FROM deposits WHERE booking_id = ? AND user_id = ?',
    [bookingId, userId]
  );

  if (!deposit) {
    throw new Error(`Deposit entry not found for booking ${bookingId} and user ${userId}`);
  }

  // Update status to 'held'
  await dbRun(
    'UPDATE deposits SET status = "held", stripe_payment_intent_id = ? WHERE id = ?',
    [stripePaymentIntentId, deposit.id]
  );
  await recordHistory(deposit.id, deposit.status, 'held', 'Deposit payment authorized and held in escrow');

  // Check if both passenger and driver deposits are paid
  const booking = await dbGet('SELECT * FROM bookings WHERE id = ?', [bookingId]);
  const ride = await dbGet('SELECT * FROM rides WHERE id = ?', [booking.ride_id]);
  
  const allDeposits = await dbAll('SELECT * FROM deposits WHERE booking_id = ?', [bookingId]);
  const passengerDeposit = allDeposits.find(d => d.user_id === booking.passenger_id);
  const driverDeposit = allDeposits.find(d => d.user_id === ride.driver_id);

  if (passengerDeposit && passengerDeposit.status === 'held' &&
      driverDeposit && driverDeposit.status === 'held') {
    // Both deposits are locked, booking is now confirmed
    await dbRun('UPDATE bookings SET status = "confirmed" WHERE id = ?', [bookingId]);
    
    // Notify passenger and driver
    await sendNotification(
      booking.passenger_id,
      'Booking Confirmed',
      `Your booking for ride from ${ride.origin} to ${ride.destination} is confirmed. Deposit of ₹${booking.deposit_amount} is held.`
    );
    await sendNotification(
      ride.driver_id,
      'New Passenger Booked',
      `A passenger has booked your ride from ${ride.origin} to ${ride.destination}. Your security deposit of ₹${booking.deposit_amount} is locked.`
    );
  }
};

// 2. Normal Completion
export const completeBooking = async (bookingId) => {
  const booking = await dbGet('SELECT * FROM bookings WHERE id = ?', [bookingId]);
  if (!booking) throw new Error('Booking not found');
  if (booking.status !== 'confirmed') throw new Error('Only confirmed bookings can be completed');

  const ride = await dbGet('SELECT * FROM rides WHERE id = ?', [booking.ride_id]);
  const allDeposits = await dbAll('SELECT * FROM deposits WHERE booking_id = ?', [bookingId]);
  
  const passengerDeposit = allDeposits.find(d => d.user_id === booking.passenger_id);
  const driverDeposit = allDeposits.find(d => d.user_id === ride.driver_id);

  // Apply passenger deposit to payment
  if (passengerDeposit) {
    await capturePaymentIntent(passengerDeposit.stripe_payment_intent_id);
    await updateDepositStatus(passengerDeposit.id, 'applied_to_payment', 'Ride completed successfully. Deposit applied to final fare.');
  }

  // Refund driver deposit back
  if (driverDeposit) {
    await refundPaymentIntent(driverDeposit.stripe_payment_intent_id);
    await updateDepositStatus(driverDeposit.id, 'refunded', 'Ride completed successfully. Driver security deposit released.');
  }

  // Update Booking Status
  await dbRun('UPDATE bookings SET status = "completed" WHERE id = ?', [bookingId]);

  // Send notifications
  await sendNotification(
    booking.passenger_id,
    'Ride Completed',
    `Your ride from ${ride.origin} to ${ride.destination} has been marked complete. ₹${booking.deposit_amount} deposit was applied to your payment.`
  );
  await sendNotification(
    ride.driver_id,
    'Ride Completed',
    `Your ride from ${ride.origin} to ${ride.destination} is complete. Your ₹${booking.deposit_amount} deposit is released.`
  );
};

// 3. Passenger No-Show
export const processPassengerNoShow = async (bookingId) => {
  const booking = await dbGet('SELECT * FROM bookings WHERE id = ?', [bookingId]);
  if (!booking) throw new Error('Booking not found');
  if (booking.status !== 'confirmed') throw new Error('Booking is not confirmed');

  const ride = await dbGet('SELECT * FROM rides WHERE id = ?', [booking.ride_id]);
  const allDeposits = await dbAll('SELECT * FROM deposits WHERE booking_id = ?', [bookingId]);
  
  const passengerDeposit = allDeposits.find(d => d.user_id === booking.passenger_id);
  const driverDeposit = allDeposits.find(d => d.user_id === ride.driver_id);

  // Forfeit passenger deposit
  if (passengerDeposit) {
    await capturePaymentIntent(passengerDeposit.stripe_payment_intent_id);
    await updateDepositStatus(passengerDeposit.id, 'forfeited', 'Passenger no-show. Deposit forfeited.');
    // Transfer compensation to driver
    await transferCompensation(passengerDeposit.stripe_payment_intent_id, `acct_driver_${ride.driver_id}`);
  }

  // Refund driver deposit
  if (driverDeposit) {
    await refundPaymentIntent(driverDeposit.stripe_payment_intent_id);
    await updateDepositStatus(driverDeposit.id, 'refunded', 'Passenger no-show. Driver security deposit released.');
  }

  // Mark booking completed (closed with penalty)
  await dbRun('UPDATE bookings SET status = "completed" WHERE id = ?', [bookingId]);

  // Send notifications
  await sendNotification(
    booking.passenger_id,
    'No-Show Penalty',
    `You were marked as a No-Show for the ride to ${ride.destination}. Your deposit of ₹${booking.deposit_amount} has been forfeited.`
  );
  await sendNotification(
    ride.driver_id,
    'Passenger No-Show Compensation',
    `A passenger did not show up. You will receive their deposit of ₹${booking.deposit_amount} as compensation, and your own deposit is released.`
  );
};

// 4. Cancel Ride / Booking
export const cancelBooking = async (bookingId, cancellerId, reason = 'No reason given') => {
  const booking = await dbGet('SELECT * FROM bookings WHERE id = ?', [bookingId]);
  if (!booking) throw new Error('Booking not found');

  const ride = await dbGet('SELECT * FROM rides WHERE id = ?', [booking.ride_id]);

  if (booking.status === 'pending_deposits') {
    const cancelStatus = cancellerId === booking.passenger_id ? 'cancelled_by_passenger' : 'cancelled_by_driver';
    // Delete deposits, restore seats, and update booking status
    await dbRun('DELETE FROM deposits WHERE booking_id = ?', [bookingId]);
    await dbRun('UPDATE bookings SET status = ? WHERE id = ?', [cancelStatus, bookingId]);
    await dbRun('UPDATE rides SET seats_available = seats_available + ? WHERE id = ?', [booking.seats_booked || 1, booking.ride_id]);
    
    // Notify the other party
    if (cancellerId === booking.passenger_id) {
      await sendNotification(
        ride.driver_id,
        'Booking Request Cancelled',
        `A passenger cancelled their booking request for your ride from ${ride.origin} to ${ride.destination} before paying deposit.`
      );
    } else {
      await sendNotification(
        booking.passenger_id,
        'Booking Request Cancelled by Driver',
        `The driver cancelled your booking request for ${ride.origin} to ${ride.destination} before deposit completion.`
      );
    }
    return;
  }

  if (booking.status !== 'confirmed') throw new Error('Booking is not confirmed');

  const allDeposits = await dbAll('SELECT * FROM deposits WHERE booking_id = ?', [bookingId]);
  
  const passengerDeposit = allDeposits.find(d => d.user_id === booking.passenger_id);
  const driverDeposit = allDeposits.find(d => d.user_id === ride.driver_id);

  // Check cancellation timing
  const departureTime = new Date(ride.departure_time);
  const currentTime = new Date();
  const diffHours = (departureTime - currentTime) / (1000 * 60 * 60);
  const isWithin24Hours = diffHours <= 24;

  const isPassenger = (cancellerId === booking.passenger_id);

  if (isPassenger) {
    // Passenger cancelled
    if (isWithin24Hours) {
      // Penalty: passenger deposit forfeited to driver
      if (passengerDeposit) {
        await capturePaymentIntent(passengerDeposit.stripe_payment_intent_id);
        await updateDepositStatus(passengerDeposit.id, 'forfeited', 'Cancelled within 24 hours. Deposit forfeited.');
        await transferCompensation(passengerDeposit.stripe_payment_intent_id, `acct_driver_${ride.driver_id}`);
      }
      if (driverDeposit) {
        await refundPaymentIntent(driverDeposit.stripe_payment_intent_id);
        await updateDepositStatus(driverDeposit.id, 'refunded', 'Passenger cancelled. Driver deposit released.');
      }
      await dbRun('UPDATE bookings SET status = "cancelled_by_passenger" WHERE id = ?', [bookingId]);
      
      await sendNotification(
        booking.passenger_id,
        'Booking Cancelled (Late)',
        `Your cancellation was within 24h. Your deposit of ₹${booking.deposit_amount} was forfeited.`
      );
      await sendNotification(
        ride.driver_id,
        'Booking Cancelled (Compensation)',
        `Passenger cancelled within 24h. You receive ₹${booking.deposit_amount} as compensation, and your deposit is refunded.`
      );
    } else {
      // Out of 24h window: both deposits refunded
      if (passengerDeposit) {
        await refundPaymentIntent(passengerDeposit.stripe_payment_intent_id);
        await updateDepositStatus(passengerDeposit.id, 'refunded', 'Cancelled more than 24 hours in advance. Refunded.');
      }
      if (driverDeposit) {
        await refundPaymentIntent(driverDeposit.stripe_payment_intent_id);
        await updateDepositStatus(driverDeposit.id, 'refunded', 'Passenger cancelled. Refunded.');
      }
      await dbRun('UPDATE bookings SET status = "cancelled_by_passenger" WHERE id = ?', [bookingId]);

      await sendNotification(
        booking.passenger_id,
        'Booking Cancelled (Refunded)',
        `Your cancellation was successful. Your deposit of ₹${booking.deposit_amount} has been refunded.`
      );
      await sendNotification(
        ride.driver_id,
        'Booking Cancelled by Passenger',
        `Passenger cancelled the booking. Your deposit of ₹${booking.deposit_amount} is released.`
      );
    }
  } else {
    // Driver cancelled
    const validReasons = ['vehicle issue', 'medical emergency', 'severe weather'];
    const isValidCancel = validReasons.includes(reason.toLowerCase());

    if (isWithin24Hours && !isValidCancel) {
      // Driver forfeits deposit to passenger as compensation. Passenger gets their own deposit refunded + driver's deposit.
      if (driverDeposit) {
        await capturePaymentIntent(driverDeposit.stripe_payment_intent_id);
        await updateDepositStatus(driverDeposit.id, 'forfeited', `Cancelled within 24h without valid reason: "${reason}". Deposit forfeited.`);
        await transferCompensation(driverDeposit.stripe_payment_intent_id, `acct_passenger_${booking.passenger_id}`);
      }
      if (passengerDeposit) {
        await refundPaymentIntent(passengerDeposit.stripe_payment_intent_id);
        await updateDepositStatus(passengerDeposit.id, 'refunded', `Driver cancelled late. Passenger deposit refunded.`);
      }
      await dbRun('UPDATE bookings SET status = "cancelled_by_driver" WHERE id = ?', [bookingId]);

      await sendNotification(
        ride.driver_id,
        'Booking Cancelled (Forfeited)',
        `You cancelled late without a valid emergency reason. Your deposit of ₹${booking.deposit_amount} was forfeited as passenger compensation.`
      );
      await sendNotification(
        booking.passenger_id,
        'Driver Cancelled (Compensation)',
        `Driver cancelled late. You are refunded ₹${booking.deposit_amount} and credited an additional ₹${booking.deposit_amount} driver deposit as compensation.`
      );
    } else {
      // Safe cancellation (out of window or valid reason): both refunded
      if (passengerDeposit) {
        await refundPaymentIntent(passengerDeposit.stripe_payment_intent_id);
        await updateDepositStatus(passengerDeposit.id, 'refunded', `Driver cancelled. Refunded. Reason: "${reason}"`);
      }
      if (driverDeposit) {
        await refundPaymentIntent(driverDeposit.stripe_payment_intent_id);
        await updateDepositStatus(driverDeposit.id, 'refunded', `Cancelled. Refunded. Reason: "${reason}"`);
      }
      await dbRun('UPDATE bookings SET status = "cancelled_by_driver" WHERE id = ?', [bookingId]);

      await sendNotification(
        ride.driver_id,
        'Ride Cancelled',
        `Your cancellation was processed. Your deposit of ₹${booking.deposit_amount} is refunded.`
      );
      await sendNotification(
        booking.passenger_id,
        'Ride Cancelled by Driver',
        `Driver cancelled the ride. Reason: "${reason}". Your deposit of ₹${booking.deposit_amount} is refunded.`
      );
    }
  }

  // Restore cancelled seats to ride availability
  await dbRun('UPDATE rides SET seats_available = seats_available + ? WHERE id = ?', [booking.seats_booked || 1, booking.ride_id]);
};

// 5. Dispute Booking
export const disputeBooking = async (bookingId, disputerId, reason) => {
  const booking = await dbGet('SELECT * FROM bookings WHERE id = ?', [bookingId]);
  if (!booking) throw new Error('Booking not found');
  if (booking.status !== 'confirmed') throw new Error('Only confirmed bookings can be disputed');

  await dbRun('UPDATE bookings SET status = "disputed" WHERE id = ?', [bookingId]);

  // Find deposits
  const allDeposits = await dbAll('SELECT * FROM deposits WHERE booking_id = ?', [bookingId]);
  for (const dep of allDeposits) {
    await recordHistory(dep.id, dep.status, dep.status, `Dispute opened by user ${disputerId}: ${reason}`);
  }

  // Notify Admin & users
  const ride = await dbGet('SELECT * FROM rides WHERE id = ?', [booking.ride_id]);
  await sendNotification(
    booking.passenger_id,
    'Dispute Opened',
    `A dispute has been opened for the ride from ${ride.origin} to ${ride.destination}. The escrow deposits are held pending review.`
  );
  await sendNotification(
    ride.driver_id,
    'Dispute Opened',
    `A dispute has been opened for your ride to ${ride.destination}. The escrow deposits are held pending review.`
  );
};

// 6. Resolve Dispute (Admin Action)
export const resolveDispute = async (bookingId, resolution, notes = 'Dispute resolved by Admin') => {
  const booking = await dbGet('SELECT * FROM bookings WHERE id = ?', [bookingId]);
  if (!booking) throw new Error('Booking not found');
  if (booking.status !== 'disputed') throw new Error('Booking is not disputed');

  const ride = await dbGet('SELECT * FROM rides WHERE id = ?', [booking.ride_id]);
  const allDeposits = await dbAll('SELECT * FROM deposits WHERE booking_id = ?', [bookingId]);
  
  const passengerDeposit = allDeposits.find(d => d.user_id === booking.passenger_id);
  const driverDeposit = allDeposits.find(d => d.user_id === ride.driver_id);

  if (resolution === 'refund_both') {
    // Both deposits refunded
    if (passengerDeposit) {
      await refundPaymentIntent(passengerDeposit.stripe_payment_intent_id);
      await updateDepositStatus(passengerDeposit.id, 'refunded', `Dispute resolution: refund both. ${notes}`);
    }
    if (driverDeposit) {
      await refundPaymentIntent(driverDeposit.stripe_payment_intent_id);
      await updateDepositStatus(driverDeposit.id, 'refunded', `Dispute resolution: refund both. ${notes}`);
    }
    await dbRun('UPDATE bookings SET status = "cancelled_by_passenger" WHERE id = ?', [bookingId]);
  } 
  else if (resolution === 'forfeit_passenger') {
    // Passenger deposit forfeited to driver, driver refunded
    if (passengerDeposit) {
      await capturePaymentIntent(passengerDeposit.stripe_payment_intent_id);
      await updateDepositStatus(passengerDeposit.id, 'forfeited', `Dispute resolution: Passenger fault. ${notes}`);
      await transferCompensation(passengerDeposit.stripe_payment_intent_id, `acct_driver_${ride.driver_id}`);
    }
    if (driverDeposit) {
      await refundPaymentIntent(driverDeposit.stripe_payment_intent_id);
      await updateDepositStatus(driverDeposit.id, 'refunded', `Dispute resolution: Driver deposit released. ${notes}`);
    }
    await dbRun('UPDATE bookings SET status = "completed" WHERE id = ?', [bookingId]);
  }
  else if (resolution === 'forfeit_driver') {
    // Driver deposit forfeited to passenger, passenger refunded
    if (driverDeposit) {
      await capturePaymentIntent(driverDeposit.stripe_payment_intent_id);
      await updateDepositStatus(driverDeposit.id, 'forfeited', `Dispute resolution: Driver fault. ${notes}`);
      await transferCompensation(driverDeposit.stripe_payment_intent_id, `acct_passenger_${booking.passenger_id}`);
    }
    if (passengerDeposit) {
      await refundPaymentIntent(passengerDeposit.stripe_payment_intent_id);
      await updateDepositStatus(passengerDeposit.id, 'refunded', `Dispute resolution: Passenger deposit refunded. ${notes}`);
    }
    await dbRun('UPDATE bookings SET status = "cancelled_by_driver" WHERE id = ?', [bookingId]);
  }
  else if (resolution === 'apply_payment') {
    // Normal completion
    if (passengerDeposit) {
      await capturePaymentIntent(passengerDeposit.stripe_payment_intent_id);
      await updateDepositStatus(passengerDeposit.id, 'applied_to_payment', `Dispute resolution: Complete ride. ${notes}`);
    }
    if (driverDeposit) {
      await refundPaymentIntent(driverDeposit.stripe_payment_intent_id);
      await updateDepositStatus(driverDeposit.id, 'refunded', `Dispute resolution: Complete ride. ${notes}`);
    }
    await dbRun('UPDATE bookings SET status = "completed" WHERE id = ?', [bookingId]);
  }
  else {
    throw new Error(`Unknown resolution: ${resolution}`);
  }

  // Notify both parties
  await sendNotification(
    booking.passenger_id,
    'Dispute Resolved',
    `The dispute for your ride to ${ride.destination} has been resolved. Resolution: ${resolution.replace('_', ' ')}. Notes: ${notes}`
  );
  await sendNotification(
    ride.driver_id,
    'Dispute Resolved',
    `The dispute for your ride to ${ride.destination} has been resolved. Resolution: ${resolution.replace('_', ' ')}. Notes: ${notes}`
  );
};
