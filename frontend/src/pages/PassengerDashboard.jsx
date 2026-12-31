import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth, API_URL } from '../context/AuthContext';
import { Shield, XCircle, CreditCard, Clock, AlertCircle } from 'lucide-react';

export default function PassengerDashboard() {
  const { token, fetchNotifications } = useAuth();
  const [searchParams] = useSearchParams();
  const highlightBookingId = searchParams.get('bookingId');
  const payNowTrigger = searchParams.get('payNow');

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal / overlay states
  const [activePaymentBooking, setActivePaymentBooking] = useState(null);
  const [activeCancelBooking, setActiveCancelBooking] = useState(null);
  const [activeDisputeBooking, setActiveDisputeBooking] = useState(null);
  const [activeTrackingBooking, setActiveTrackingBooking] = useState(null);

  // Form input states
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCVC, setCardCVC] = useState('');
  const [disputeReason, setDisputeReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchPassengerData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/dashboards/passenger`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setBookings(data.bookings);

        // Auto trigger payment modal if bookingId is in query params
        if (highlightBookingId && payNowTrigger) {
          const matched = data.bookings.find(b => b.id === parseInt(highlightBookingId, 10));
          if (matched && matched.status === 'pending_deposits') {
            setActivePaymentBooking(matched);
          }
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [token, highlightBookingId, payNowTrigger]);

  useEffect(() => {
    if (token) {
      fetchPassengerData();
    }
  }, [token, fetchPassengerData]);

  const handlePayDepositSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await fetch(`${API_URL}/bookings/${activePaymentBooking.id}/pay-deposit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          payment_intent_id: `pi_mock_${Math.random().toString(36).substring(7)}`
        })
      });

      if (res.ok) {
        setActivePaymentBooking(null);
        setCardNumber('');
        setCardExpiry('');
        setCardCVC('');
        fetchPassengerData();
        fetchNotifications();
      } else {
        const data = await res.json();
        alert(data.error || 'Payment failed');
      }
    } catch (err) {
      console.error(err);
      alert('Network error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelBookingSubmit = async () => {
    setActionLoading(true);
    try {
      const res = await fetch(`${API_URL}/bookings/${activeCancelBooking.id}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (res.ok) {
        setActiveCancelBooking(null);
        fetchPassengerData();
        fetchNotifications();
      } else {
        const data = await res.json();
        alert(data.error || 'Cancellation failed');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDisputeBookingSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await fetch(`${API_URL}/bookings/${activeDisputeBooking.id}/dispute`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ reason: disputeReason })
      });

      if (res.ok) {
        setActiveDisputeBooking(null);
        setDisputeReason('');
        fetchPassengerData();
        fetchNotifications();
      } else {
        const data = await res.json();
        alert(data.error || 'Dispute submission failed');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const checkCancellationRefund = (departureTime) => {
    const departure = new Date(departureTime);
    const now = new Date();
    const diffHours = (departure - now) / (1000 * 60 * 60);
    return diffHours > 24;
  };

  return (
    <div className="bg-[#f6f4ef] min-h-screen py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <div>
            <h1 className="font-display text-[32px] font-normal tracking-[-0.02em] text-[#1b1917]">My rides</h1>
            <p className="text-[#57534e] text-[14px] mt-1">Track upcoming bookings, escrow deposits, and refunds.</p>
          </div>
        </div>

        {loading ? (
          <div className="bg-white p-12 rounded-3xl border border-slate-100 text-center animate-pulse h-60" />
        ) : bookings.length === 0 ? (
          <div className="bg-white p-12 rounded-3xl border border-slate-100 text-center shadow-sm">
            <Clock className="h-12 w-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-700">No rides booked yet</h3>
            <p className="text-slate-400 mt-2 text-sm">
              You haven't booked any rides. Check the home page to find your next commute.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {bookings.map((bk) => {
              const departDate = new Date(bk.departure_time);
              
              // Status formatting helper
              const getStatusBadge = (status) => {
                if (status === 'confirmed') return 'bg-emerald-50 text-emerald-700 border-emerald-100';
                if (status === 'pending_deposits') return 'bg-amber-50 text-amber-700 border-amber-100';
                if (status === 'completed') return 'bg-slate-100 text-slate-700 border-slate-200';
                if (status === 'disputed') return 'bg-rose-50 text-rose-700 border-rose-100';
                return 'bg-slate-100 text-slate-500 border-slate-200';
              };

              return (
                <div 
                  key={bk.id}
                  className={`bg-white rounded-3xl border border-slate-100 p-6 shadow-sm hover:shadow-md transition flex flex-col md:flex-row justify-between gap-6 ${highlightBookingId && parseInt(highlightBookingId, 10) === bk.id ? 'ring-2 ring-emerald-500 ring-offset-2' : ''}`}
                >
                  <div className="flex-1 space-y-4">
                    {/* Header */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getStatusBadge(bk.status)}`}>
                        {bk.status.replaceAll('_', ' ').toUpperCase()}
                      </span>
                      <span className="text-slate-400 text-xs font-medium">Booking #{bk.id}</span>
                    </div>

                    {/* Route Details */}
                    <div>
                      <h3 className="font-extrabold text-slate-800 text-lg sm:text-xl">
                        {bk.origin} → {bk.destination}
                      </h3>
                      <p className="text-slate-500 text-sm mt-1">
                        Departure: <span className="font-semibold text-slate-700">{departDate.toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                      </p>
                      <p className="text-slate-400 text-xs mt-1">
                        Driver: <span className="font-semibold text-slate-600">{bk.driver_name}</span> {bk.driver_phone ? `(${bk.driver_phone})` : ''}
                      </p>
                    </div>

                    {/* Deposits Detail Box */}
                    {bk.deposit && (
                      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex flex-wrap justify-between items-center gap-4">
                        <div>
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Escrow Security Deposit</p>
                          <p className="text-sm font-bold text-slate-700 mt-1">₹{bk.deposit.amount} <span className="text-xs text-slate-400 font-normal">(50% of ₹{bk.total_amount})</span></p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Deposit Status</p>
                          <span className={`text-xs font-bold block mt-1 ${
                            bk.deposit.status === 'held' ? 'text-amber-600' :
                            bk.deposit.status === 'applied_to_payment' ? 'text-emerald-600' :
                            bk.deposit.status === 'refunded' ? 'text-sky-600' : 'text-rose-600'
                          }`}>
                            {bk.deposit.status.replace(/_/g, ' ').toUpperCase()}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions column */}
                  <div className="flex md:flex-col items-stretch md:items-end justify-center md:justify-between border-t md:border-t-0 border-slate-100 pt-4 md:pt-0 md:pl-6 md:border-l gap-3 min-w-[150px]">
                    <div className="text-left md:text-right hidden md:block">
                      <p className="text-xs text-slate-400">Total Price</p>
                      <p className="text-2xl font-black text-slate-800">₹{bk.total_amount}</p>
                    </div>

                    <div className="flex flex-wrap md:flex-col gap-2 w-full">
                      {bk.status === 'pending_deposits' && (
                        <>
                          <button
                            onClick={() => setActivePaymentBooking(bk)}
                            className="w-full flex items-center justify-center space-x-1.5 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl text-xs shadow-sm hover:shadow transition"
                          >
                            <CreditCard className="h-4 w-4" />
                            <span>Pay Deposit</span>
                          </button>
                          <button
                            onClick={() => setActiveCancelBooking(bk)}
                            className="w-full px-4 py-2.5 bg-rose-550 hover:bg-rose-100 text-rose-600 font-bold rounded-xl text-xs transition border border-rose-100"
                          >
                            Cancel Booking
                          </button>
                        </>
                      )}

                      {bk.status === 'confirmed' && (
                        <>
                          <button
                            onClick={() => setActiveTrackingBooking(bk)}
                            className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#164e3b] hover:bg-[#113d2e] text-white font-medium rounded-lg text-[13px] press cursor-pointer"
                          >
                            <span>Track live ride</span>
                          </button>
                          <button
                            onClick={() => setActiveCancelBooking(bk)}
                            className="w-full px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold rounded-xl text-xs transition cursor-pointer"
                          >
                            Cancel Booking
                          </button>
                          <button
                            onClick={() => setActiveDisputeBooking(bk)}
                            className="w-full px-4 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-500 font-bold rounded-xl text-xs transition cursor-pointer"
                          >
                            Open Dispute
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* MODAL 1: Mock Stripe Credit Card Payment Overlay */}
        {activePaymentBooking && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative border border-slate-100 animate-modal-in">
              <button 
                onClick={() => setActivePaymentBooking(null)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 focus:outline-none"
              >
                <XCircle className="h-6 w-6" />
              </button>
              
              <div className="flex items-center space-x-3 mb-6">
                <div className="h-10 w-10 bg-emerald-50 text-emerald-500 rounded-xl flex items-center justify-center">
                  <CreditCard className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-lg">Stripe Security Deposit</h3>
                  <p className="text-xs text-slate-400">Escrow Payment (Test Mode)</p>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl mb-6 space-y-2 text-sm border border-slate-100">
                <div className="flex justify-between text-slate-500">
                  <span>Ride Fare:</span>
                  <span className="font-semibold text-slate-700">₹{activePaymentBooking.total_amount}</span>
                </div>
                <div className="flex justify-between text-emerald-600 font-bold">
                  <span>Sec. Deposit (50%):</span>
                  <span>₹{activePaymentBooking.deposit_amount}</span>
                </div>
              </div>

              <form onSubmit={handlePayDepositSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Card Number</label>
                  <input
                    type="text"
                    required
                    placeholder="4242 4242 4242 4242"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-sm font-mono"
                  />
                </div>
                
                <div className="flex gap-4">
                  <div className="w-1/2">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Expiry</label>
                    <input
                      type="text"
                      required
                      placeholder="MM/YY"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-sm font-mono"
                    />
                  </div>
                  <div className="w-1/2">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">CVC</label>
                    <input
                      type="text"
                      required
                      placeholder="123"
                      value={cardCVC}
                      onChange={(e) => setCardCVC(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="bg-amber-50 text-amber-800 text-xs p-3 rounded-xl flex items-start space-x-2">
                  <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                  <span>Your deposit is held securely in escrow. Cancel penalty-free up to 24 hours prior to trip.</span>
                </div>

                <button
                  type="submit"
                  disabled={actionLoading}
                  className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-2xl shadow-md transition disabled:opacity-50 text-sm"
                >
                  {actionLoading ? 'Processing...' : `Authorize ₹${activePaymentBooking.deposit_amount} Deposit`}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 2: Cancel Booking Overlay */}
        {activeCancelBooking && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative border border-slate-100 animate-modal-in">
              <button 
                onClick={() => setActiveCancelBooking(null)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 focus:outline-none"
              >
                <XCircle className="h-6 w-6" />
              </button>

              <h3 className="font-extrabold text-slate-800 text-xl mb-4">Confirm Cancellation</h3>

              {activeCancelBooking.status === 'pending_deposits' ? (
                <div className="bg-emerald-50 text-emerald-800 p-4 rounded-2xl text-sm mb-6 border border-emerald-100">
                  <p className="font-bold">Cancellation: Free</p>
                  <p className="mt-1 text-xs">Since you haven't paid the deposit yet, this booking request can be cancelled instantly without any penalty.</p>
                </div>
              ) : checkCancellationRefund(activeCancelBooking.departure_time) ? (
                <div className="bg-sky-50 text-sky-800 p-4 rounded-2xl text-sm mb-6 border border-sky-100">
                  <p className="font-bold">Refund Status: Eligible</p>
                  <p className="mt-1 text-xs">Since you are cancelling more than 24 hours in advance, your deposit of ₹{activeCancelBooking.deposit_amount} will be <strong>fully refunded</strong> to your card.</p>
                </div>
              ) : (
                <div className="bg-rose-50 text-rose-800 p-4 rounded-2xl text-sm mb-6 border border-rose-100">
                  <p className="font-bold flex items-center space-x-1">
                    <Shield className="h-4 w-4" />
                    <span>Refund Penalty Warning</span>
                  </p>
                  <p className="mt-1 text-xs">You are cancelling within 24 hours of departure. Your deposit of <strong>₹{activeCancelBooking.deposit_amount} will be forfeited</strong> and paid to the driver as compensation.</p>
                </div>
              )}

              <p className="text-slate-500 text-sm mb-6">Are you sure you want to cancel this booking?</p>

              <div className="flex gap-4">
                <button
                  onClick={() => setActiveCancelBooking(null)}
                  className="w-1/2 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl text-sm transition"
                >
                  Keep Booking
                </button>
                <button
                  onClick={handleCancelBookingSubmit}
                  disabled={actionLoading}
                  className="w-1/2 py-3 bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-xl text-sm shadow-sm transition disabled:opacity-50"
                >
                  {actionLoading ? 'Processing...' : 'Yes, Cancel'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL 3: Dispute Booking Overlay */}
        {activeDisputeBooking && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative border border-slate-100 animate-modal-in">
              <button 
                onClick={() => setActiveDisputeBooking(null)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
              >
                <XCircle className="h-6 w-6" />
              </button>

              <h3 className="font-extrabold text-slate-800 text-xl mb-4">Open Dispute</h3>
              <p className="text-slate-500 text-xs mb-6">
                Filing a dispute locks the security deposits in escrow. An admin will review details and resolve the case.
              </p>

              <form onSubmit={handleDisputeBookingSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Reason for Dispute</label>
                  <textarea
                    required
                    rows="4"
                    value={disputeReason}
                    onChange={(e) => setDisputeReason(e.target.value)}
                    placeholder="Describe exactly what happened (e.g. driver didn't show up, driver was reckless, driver changed drop-off)..."
                    className="w-full p-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-sm text-slate-800"
                  />
                </div>

                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={() => setActiveDisputeBooking(null)}
                    className="w-1/2 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl text-sm transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="w-1/2 py-3 bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-xl text-sm shadow-sm transition disabled:opacity-50"
                  >
                    {actionLoading ? 'Submitting...' : 'Submit Dispute'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 4: Live Location Tracking Simulator Overlay */}
        {activeTrackingBooking && (
          <LiveTrackingModal 
            booking={activeTrackingBooking}
            onClose={() => setActiveTrackingBooking(null)}
          />
        )}

      </div>
    </div>
  );
}

// Interactive Live Trip Tracking Modal Subcomponent
function LiveTrackingModal({ booking, onClose }) {
  const [progress, setProgress] = useState(0);
  const [isTrackingActive, setIsTrackingActive] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const [currentSpeed, setCurrentSpeed] = useState(72);

  useEffect(() => {
    let interval;
    if (isTrackingActive && progress < 100) {
      interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            return 100;
          }
          return Math.min(100, prev + (1.2 * speedMultiplier));
        });
        setCurrentSpeed(68 + Math.floor(Math.random() * 15));
      }, 1000);
    } else if (!isTrackingActive) {
      setCurrentSpeed(0);
    }
    return () => clearInterval(interval);
  }, [isTrackingActive, progress, speedMultiplier]);

  // Coordinates along curvy SVG path
  const startX = 40;
  const endX = 440;
  const currentX = startX + (progress / 100) * (endX - startX);
  const currentY = 100 + Math.sin((progress / 100) * Math.PI * 3) * 20;

  // Support both flat booking fields returned by /api/dashboards/passenger and nested ride objects
  const rideOrigin = booking.origin || booking.ride?.origin || 'Origin';
  const rideDestination = booking.destination || booking.ride?.destination || 'Destination';
  const rideDriverName = booking.driver_name || booking.ride?.driver_name || 'Assigned Driver';
  const rideCarModel = booking.car_model || booking.ride?.car_model || 'Verified Sedan';
  const rideCarPlate = booking.car_plate || booking.ride?.car_plate || 'Registered Vehicle';

  // Landmarks calculation based on route progress
  const getLandmark = () => {
    if (progress === 0) return `Starting journey from ${rideOrigin}`;
    if (progress < 25) return `Passing ${rideOrigin} Expressway toll plaza`;
    if (progress < 50) return "Cruising on national highway bypass";
    if (progress < 75) return "Approaching driver rest-stop and fueling station";
    if (progress < 100) return `Entering ${rideDestination} city limits`;
    return `Successfully arrived at destination: ${rideDestination}!`;
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 border border-slate-100 shadow-2xl relative animate-modal-in">
        <button 
          onClick={onClose}
          className="absolute right-6 top-6 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-full transition cursor-pointer"
        >
          <XCircle className="h-6 w-6" />
        </button>

        <div className="text-left space-y-6">
          <div className="flex items-center space-x-2">
            <span className="relative flex h-3.5 w-3.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500"></span>
            </span>
            <h3 className="font-display text-2xl font-extrabold text-sky-500">Live Trip Tracking</h3>
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex flex-wrap justify-between items-center gap-4 text-sm">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Driver</p>
              <p className="font-extrabold text-slate-700 mt-0.5">{rideDriverName}</p>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Vehicle Model</p>
              <p className="font-extrabold text-slate-700 mt-0.5">{rideCarModel}</p>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Plate Number</p>
              <span className="bg-slate-200 text-slate-800 px-2.5 py-1 rounded text-[10px] font-bold tracking-wider block mt-0.5 font-mono">
                {rideCarPlate}
              </span>
            </div>
          </div>

          {/* SVG Map Section */}
          <div className="relative">
            <svg className="w-full h-48 bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-inner" viewBox="0 0 480 200">
              <path d="M -10 150 L 500 150" stroke="#1e293b" strokeWidth="1" strokeDasharray="4,4" />
              <path d="M -10 50 L 500 50" stroke="#1e293b" strokeWidth="1" strokeDasharray="4,4" />

              {/* Winding Highway Road */}
              <path 
                d="M 40 100 Q 140 40, 240 100 T 440 100" 
                stroke="#334155" 
                strokeWidth="14" 
                strokeLinecap="round" 
                fill="none" 
              />
              <path 
                d="M 40 100 Q 140 40, 240 100 T 440 100" 
                stroke="#e2e8f0" 
                strokeWidth="1.5" 
                strokeDasharray="6,8"
                strokeLinecap="round" 
                fill="none" 
              />

              {/* Travel Path Green Glow */}
              <path 
                d="M 40 100 Q 140 40, 240 100 T 440 100" 
                stroke="#14b8a6" 
                strokeWidth="4" 
                strokeLinecap="round" 
                strokeDasharray="480"
                strokeDashoffset={480 - (progress / 100) * 480}
                fill="none" 
                className="transition-all duration-300"
              />

              {/* Start Pin */}
              <g transform="translate(40, 100)">
                <circle r="5" fill="#14b8a6" />
                <circle r="12" fill="#14b8a6" className="animate-ping opacity-25" />
              </g>

              {/* End Pin */}
              <g transform="translate(440, 100)">
                <circle r="5" fill="#f59e0b" />
              </g>

              {/* Moving Car */}
              <g transform={`translate(${currentX}, ${currentY})`} className="transition-all duration-300">
                <rect x="-14" y="-9" width="28" height="18" rx="4" fill="#0d9488" stroke="#ffffff" strokeWidth="1.5" />
                {/* Windshield */}
                <rect x="5" y="-6" width="5" height="12" rx="1.5" fill="#5eead4" />
                {/* Tail lights */}
                <rect x="-13" y="-8" width="1.5" height="3" fill="#ef4444" />
                <rect x="-13" y="5" width="1.5" height="3" fill="#ef4444" />
              </g>
            </svg>

            {/* Labels overlay */}
            <div className="absolute left-4 top-2 text-[10px] text-slate-300 font-bold bg-slate-900/70 px-2.5 py-1 rounded-full">
              Route: {rideOrigin} → {rideDestination}
            </div>
          </div>

          {/* Stats & Landmark Indicator */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-left">
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Current Speed</p>
              <p className="text-xl font-extrabold text-slate-800 mt-1">
                {isTrackingActive && progress < 100 ? `${currentSpeed} km/h` : '0 km/h'}
              </p>
            </div>
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-left">
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Estimated Time (ETA)</p>
              <p className="text-xl font-extrabold text-slate-800 mt-1">
                {progress === 100 ? 'Arrived' : `${Math.ceil((100 - progress) * 1.8)} mins remaining`}
              </p>
            </div>
          </div>

          <div className="bg-emerald-50 text-emerald-800 p-4 rounded-2xl border border-emerald-100 flex items-center space-x-3 text-sm">
            <span className="relative flex h-2.5 w-2.5 flex-shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="font-extrabold">{getLandmark()}</span>
          </div>

          {/* Controller controls for testing/demo */}
          <div className="flex flex-wrap justify-between items-center pt-2 gap-3">
            <div className="flex items-center space-x-2">
              <button 
                onClick={() => setIsTrackingActive(!isTrackingActive)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  isTrackingActive 
                    ? 'bg-amber-100 text-amber-700 hover:bg-amber-200' 
                    : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                }`}
              >
                {isTrackingActive ? 'Pause simulation' : 'Resume ride'}
              </button>
              <button 
                onClick={() => setSpeedMultiplier(prev => prev === 1 ? 4 : 1)}
                className="px-4 py-2 bg-[#efece6] text-[#1b1917] hover:bg-[#e4e0d8] rounded-lg text-[12px] font-medium press cursor-pointer"
              >
                {speedMultiplier > 1 ? 'Normal speed' : 'Fast forward'}
              </button>
            </div>
            <div className="text-xs text-slate-450 font-bold">
              Trip Progress: {Math.floor(progress)}%
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
