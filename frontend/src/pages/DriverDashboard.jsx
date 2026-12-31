import React, { useState, useEffect, useCallback } from 'react';
import { useAuth, API_URL } from '../context/AuthContext';
import { Plus, Car, ShieldAlert, AlertCircle, ShieldCheck, XCircle, CreditCard, Check } from 'lucide-react';

export default function DriverDashboard() {
  const { user, token, fetchNotifications } = useAuth();
  
  const [rides, setRides] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [totalEarnings, setTotalEarnings] = useState(0);
  const [inEscrow, setInEscrow] = useState(0);
  const [loading, setLoading] = useState(true);

  // Modals state
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [activePaymentBooking, setActivePaymentBooking] = useState(null);
  const [activeCancelBooking, setActiveCancelBooking] = useState(null);

  // Form states - Publish Ride
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [departureTime, setDepartureTime] = useState('');
  const [seatsAvailable, setSeatsAvailable] = useState(4);
  const [pricePerSeat, setPricePerSeat] = useState('');
  const [carModel, setCarModel] = useState('');
  const [carPlate, setCarPlate] = useState('');
  
  // Form states - Payment & Cancel
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCVC, setCardCVC] = useState('');
  const [cancelReason, setCancelReason] = useState('changed my mind');

  const [actionLoading, setActionLoading] = useState(false);

  // Verification states
  const [verification, setVerification] = useState(null);
  const [licenseNumber, setLicenseNumber] = useState('');
  const [vehiclePlateVerify, setVehiclePlateVerify] = useState('');
  const [vehicleModelVerify, setVehicleModelVerify] = useState('');
  const [docName, setDocName] = useState('Driver_License_and_RC.pdf');
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);

  const fetchVerificationStatus = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/driver/verification-status`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setVerification(data.id ? data : null);
      }
    } catch (err) {
      console.error(err);
    }
  }, [token]);

  const fetchDriverData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/dashboards/driver`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setRides(data.rides);
        setBookings(data.bookings);
        setTotalEarnings(data.totalEarnings);
        setInEscrow(data.inEscrow);
      }
      await fetchVerificationStatus();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [token, fetchVerificationStatus]);

  useEffect(() => {
    if (token) {
      fetchDriverData();
    }
  }, [token, fetchDriverData]);

  const handlePublishRideSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await fetch(`${API_URL}/rides`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          origin,
          destination,
          departure_time: departureTime,
          seats_available: parseInt(seatsAvailable, 10),
          price_per_seat: parseFloat(pricePerSeat),
          car_model: carModel,
          car_plate: carPlate
        })
      });

      if (res.ok) {
        setPublishModalOpen(false);
        // Clear form
        setOrigin('');
        setDestination('');
        setDepartureTime('');
        setPricePerSeat('');
        setCarModel('');
        setCarPlate('');
        fetchDriverData();
        fetchNotifications();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to publish ride');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await fetch(`${API_URL}/driver/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          license_number: licenseNumber,
          vehicle_plate: vehiclePlateVerify,
          vehicle_model: vehicleModelVerify,
          document_name: docName
        })
      });

      if (res.ok) {
        setVerifyModalOpen(false);
        setLicenseNumber('');
        setVehiclePlateVerify('');
        setVehicleModelVerify('');
        fetchDriverData();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to submit verification');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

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
        fetchDriverData();
        fetchNotifications();
      } else {
        const data = await res.json();
        alert(data.error || 'Payment failed');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCompleteBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to mark this ride as complete? Both deposits will be resolved.')) return;
    try {
      const res = await fetch(`${API_URL}/bookings/${bookingId}/complete`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        fetchDriverData();
        fetchNotifications();
      } else {
        const data = await res.json();
        alert(data.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handlePassengerNoShow = async (bookingId) => {
    if (!window.confirm('Mark this passenger as a no-show? Their deposit will be forfeited to you as compensation.')) return;
    try {
      const res = await fetch(`${API_URL}/bookings/${bookingId}/no-show`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        fetchDriverData();
        fetchNotifications();
      } else {
        const data = await res.json();
        alert(data.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCancelBookingSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await fetch(`${API_URL}/bookings/${activeCancelBooking.id}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ reason: cancelReason })
      });

      if (res.ok) {
        setActiveCancelBooking(null);
        fetchDriverData();
        fetchNotifications();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to cancel');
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
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <div>
            <h1 className="font-display text-[32px] font-normal tracking-[-0.02em] text-[#1b1917]">Driver dashboard</h1>
            <p className="text-[#57534e] text-[14px] mt-1">Manage published listings, bookings, and escrow deposits.</p>
          </div>
          <button
            onClick={() => setPublishModalOpen(true)}
            className="inline-flex items-center gap-1.5 h-10 px-4 bg-[#164e3b] hover:bg-[#113d2e] text-white font-medium rounded-lg text-[14px] press cursor-pointer"
          >
            <Plus className="h-4 w-4" strokeWidth={1.5} />
            <span>Publish a ride</span>
          </button>
        </div>

        {/* Driver Verification Status Banner */}
        <div className="mb-8">
          {user?.verified === 1 || (verification && verification.status === 'approved') ? (
            <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-3xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="flex items-center space-x-3 text-emerald-800">
                <ShieldCheck className="h-6 w-6 text-emerald-500 flex-shrink-0" />
                <div>
                  <p className="font-bold text-sm">Verified Driver Profile</p>
                  <p className="text-xs text-emerald-600 mt-0.5">Your documents have been approved. Passengers see a "Verified Driver" badge on your rides.</p>
                </div>
              </div>
            </div>
          ) : verification && verification.status === 'pending' ? (
            <div className="bg-amber-50 border border-amber-200 p-4 rounded-3xl flex items-start space-x-3 text-amber-800">
              <AlertCircle className="h-6 w-6 text-amber-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-sm">Verification Status: Pending Review</p>
                <p className="text-xs text-amber-600 mt-1">
                  Our admin team is validating your driving license (<strong>{verification.license_number}</strong>), vehicle model (<strong>{verification.vehicle_model}</strong>), and plate (<strong>{verification.vehicle_plate}</strong>). Document: <code className="bg-amber-100/50 px-1 rounded">{verification.document_name}</code>
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-rose-50 border border-rose-200 p-5 rounded-3xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="flex items-start space-x-3 text-rose-800">
                <ShieldAlert className="h-6 w-6 text-rose-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-sm">Driver Profile Unverified</p>
                  <p className="text-xs text-rose-600 mt-1">
                    {verification && verification.status === 'rejected' 
                      ? `Your verification request was rejected. Reason: "${verification.notes || 'No reason specified'}". Please resubmit correct details.` 
                      : 'You must submit your driving license and registration papers to offer verified trips and attract more passengers.'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setVerifyModalOpen(true)}
                className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-xl text-xs shadow-sm transition"
              >
                Submit Verification Documents
              </button>
            </div>
          )}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
          <div className="surface-card p-6 rounded-xl">
            <p className="text-[12px] font-medium text-[#78716c]">Total earnings</p>
            <p className="font-mono-num text-[28px] font-medium text-[#1b1917] mt-1">₹{totalEarnings}</p>
          </div>

          <div className="surface-card p-6 rounded-xl">
            <p className="text-[12px] font-medium text-[#78716c]">Deposits in escrow</p>
            <p className="font-mono-num text-[28px] font-medium text-[#1b1917] mt-1">₹{inEscrow}</p>
          </div>
        </div>

        {/* Bookings Section */}
        <div className="mb-10">
          <h2 className="text-xl font-bold text-slate-800 mb-6">Passenger Booking Requests</h2>
          {loading ? (
            <div className="bg-white h-44 rounded-3xl border border-slate-100 animate-pulse" />
          ) : bookings.length === 0 ? (
            <div className="bg-white p-8 rounded-3xl border border-slate-100 text-center text-slate-400 text-sm shadow-sm">
              No passengers have booked your rides yet.
            </div>
          ) : (
            <div className="space-y-4">
              {bookings.map((bk) => {
                const departDate = new Date(bk.departure_time);
                return (
                  <div key={bk.id} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase border ${
                          bk.status === 'confirmed' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                          bk.status === 'pending_deposits' ? 'bg-amber-50 text-amber-700 border-amber-100' : 'bg-slate-50 text-slate-500 border-slate-200'
                        }`}>
                          {bk.status.replaceAll('_', ' ').toUpperCase()}
                        </span>
                        <span className="text-slate-400 text-xs">Booking #{bk.id}</span>
                      </div>
                      <p className="font-extrabold text-slate-800 text-lg">{bk.origin} → {bk.destination}</p>
                      <p className="text-slate-500 text-xs">
                        Passenger: <span className="font-semibold text-slate-700">{bk.passenger_name}</span> | Phone: {bk.passenger_phone || 'None'}
                      </p>
                      <p className="text-slate-400 text-[11px]">
                        Departure: {departDate.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </p>
                      
                      {bk.deposit && (
                        <div className="inline-flex items-center space-x-1.5 text-[10px] bg-slate-50 px-2 py-1 rounded-lg border border-slate-100 text-slate-500 font-semibold mt-1">
                          <span>Your Deposit: ₹{bk.deposit.amount}</span>
                          <span>•</span>
                          <span className={`${bk.deposit.status === 'held' ? 'text-amber-600' : 'text-slate-400'}`}>Status: {bk.deposit.status.toUpperCase()}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 w-full md:w-auto">
                      {bk.status === 'pending_deposits' && (
                        <button
                          onClick={() => setActivePaymentBooking(bk)}
                          className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-xs shadow-sm transition"
                        >
                          Pay Security Deposit
                        </button>
                      )}

                      {bk.status === 'confirmed' && (
                        <>
                          <button
                            onClick={() => handleCompleteBooking(bk.id)}
                            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl text-xs shadow-sm transition flex items-center space-x-1"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>Complete Trip</span>
                          </button>
                          <button
                            onClick={() => handlePassengerNoShow(bk.id)}
                            className="px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-600 font-bold rounded-xl text-xs transition"
                          >
                            No-Show
                          </button>
                          <button
                            onClick={() => setActiveCancelBooking(bk)}
                            className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold rounded-xl text-xs transition"
                          >
                            Cancel Ride
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Rides List */}
        <div>
          <h2 className="text-xl font-bold text-slate-800 mb-6">My Published Rides</h2>
          {loading ? (
            <div className="bg-white h-44 rounded-3xl border border-slate-100 animate-pulse" />
          ) : rides.length === 0 ? (
            <div className="bg-white p-8 rounded-3xl border border-slate-100 text-center text-slate-400 text-sm shadow-sm">
              You haven't published any rides yet. Use "Publish a Ride" to start.
            </div>
          ) : (
            <div className="space-y-4">
              {rides.map((ride) => {
                const departDate = new Date(ride.departure_time);
                return (
                  <div key={ride.id} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex justify-between items-center">
                    <div>
                      <p className="font-extrabold text-slate-800 text-lg">{ride.origin} → {ride.destination}</p>
                      <p className="text-slate-400 text-xs mt-1">
                        Departure: {departDate.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </p>
                      <p className="text-slate-400 text-xs">
                        Seats Left: {ride.seats_available} | Price: ₹{ride.price_per_seat} per seat
                      </p>
                    </div>
                    {ride.car_model && (
                      <div className="text-right hidden sm:block">
                        <span className="bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 block">
                          {ride.car_model}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* MODAL 1: Publish Ride Modal */}
        {publishModalOpen && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative border border-slate-100 max-h-[90vh] overflow-y-auto animate-modal-in">
              <button 
                onClick={() => setPublishModalOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 focus:outline-none"
              >
                <XCircle className="h-6 w-6" />
              </button>

              <div className="flex items-center space-x-3 mb-6">
                <div className="h-10 w-10 bg-emerald-50 text-emerald-500 rounded-xl flex items-center justify-center">
                  <Car className="h-6 w-6" />
                </div>
                <h3 className="font-bold text-slate-800 text-lg">Publish a Ride</h3>
              </div>

              <form onSubmit={handlePublishRideSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Leaving From</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Mumbai"
                      value={origin}
                      onChange={(e) => setOrigin(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Going To</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Pune"
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Departure Time</label>
                    <input
                      type="datetime-local"
                      required
                      value={departureTime}
                      onChange={(e) => setDepartureTime(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Price Per Seat (₹)</label>
                    <input
                      type="number"
                      required
                      placeholder="e.g. 400"
                      value={pricePerSeat}
                      onChange={(e) => setPricePerSeat(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="col-span-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Seats Available</label>
                    <select
                      value={seatsAvailable}
                      onChange={(e) => setSeatsAvailable(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-sm font-semibold"
                    >
                      {[1,2,3,4,5,6].map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Car Model</label>
                    <input
                      type="text"
                      placeholder="e.g. Maruti Suzuki Swift"
                      value={carModel}
                      onChange={(e) => setCarModel(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Car Plate Number</label>
                  <input
                    type="text"
                    placeholder="e.g. MH 12 AB 1234"
                    value={carPlate}
                    onChange={(e) => setCarPlate(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-sm font-mono"
                  />
                </div>

                <div className="bg-emerald-50 text-emerald-800 text-[11px] p-3.5 rounded-xl flex items-start space-x-2 border border-emerald-100">
                  <AlertCircle className="h-4.5 w-4.5 flex-shrink-0 mt-0.5 text-emerald-500" />
                  <span>
                    Publishing is free. When a passenger books your ride, you must authorize a 50% deposit (escrow) to guarantee commitment to the route.
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={actionLoading}
                  className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-2xl shadow-md transition disabled:opacity-50 text-sm"
                >
                  {actionLoading ? 'Publishing...' : 'Publish Ride'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 2: Pay Driver Deposit */}
        {activePaymentBooking && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative border border-slate-100 animate-modal-in">
              <button 
                onClick={() => setActivePaymentBooking(null)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
              >
                <XCircle className="h-6 w-6" />
              </button>

              <div className="flex items-center space-x-3 mb-6">
                <div className="h-10 w-10 bg-emerald-50 text-emerald-500 rounded-xl flex items-center justify-center">
                  <CreditCard className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-lg">Driver Commitment Deposit</h3>
                  <p className="text-xs text-slate-400">Escrow Authorization (Test Mode)</p>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl mb-6 space-y-2 text-sm border border-slate-100">
                <div className="flex justify-between text-slate-500">
                  <span>Passenger Fare:</span>
                  <span className="font-semibold text-slate-700">₹{activePaymentBooking.total_amount}</span>
                </div>
                <div className="flex justify-between text-emerald-600 font-bold">
                  <span>Your Deposit (50%):</span>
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

                <div className="bg-amber-50 text-amber-800 text-[11px] p-3 rounded-xl flex items-start space-x-2">
                  <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                  <span>
                    Your deposit is held securely. Once both you and the passenger pay, the trip is locked. Deposits are released upon completion.
                  </span>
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

        {/* MODAL 3: Cancel Ride Modal */}
        {activeCancelBooking && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative border border-slate-100">
              <button 
                onClick={() => setActiveCancelBooking(null)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 focus:outline-none"
              >
                <XCircle className="h-6 w-6" />
              </button>

              <h3 className="font-extrabold text-slate-800 text-xl mb-4">Cancel Ride Booking</h3>

              {checkCancellationRefund(activeCancelBooking.departure_time) ? (
                <div className="bg-sky-50 text-sky-800 p-4 rounded-2xl text-sm mb-6 border border-sky-100">
                  <p className="font-bold">Refund Status: Eligible</p>
                  <p className="mt-1 text-xs">Since departure is more than 24 hours away, both your and the passenger's deposits will be <strong>fully refunded</strong> without penalty.</p>
                </div>
              ) : (
                <div className="space-y-4 mb-6">
                  <div className="bg-rose-50 text-rose-800 p-4 rounded-2xl text-sm border border-rose-100">
                    <p className="font-bold flex items-center space-x-1">
                      <ShieldAlert className="h-4 w-4" />
                      <span>Late Cancellation Policy</span>
                    </p>
                    <p className="mt-1 text-xs">
                      Departure is within 24 hours. If you cancel without a valid emergency (vehicle breakdown or medical), your <strong>₹{activeCancelBooking.deposit_amount} deposit will be forfeited</strong> and paid to the passenger.
                    </p>
                  </div>
                  
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Reason for Cancellation</label>
                    <select
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-sm font-semibold"
                    >
                      <option value="vehicle issue">Vehicle Breakdown (Valid Emergency)</option>
                      <option value="medical emergency">Medical Emergency (Valid Emergency)</option>
                      <option value="severe weather">Severe Weather (Valid Emergency)</option>
                      <option value="changed my mind">Changed my mind (Invalid Reason - Penalty Appled)</option>
                      <option value="conflict in schedule">Conflict in schedule (Invalid Reason - Penalty Applied)</option>
                    </select>
                  </div>
                </div>
              )}

              <p className="text-slate-500 text-sm mb-6">Confirm cancellation of this ride booking?</p>

              <form onSubmit={handleCancelBookingSubmit} className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setActiveCancelBooking(null)}
                  className="w-1/2 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl text-sm transition"
                >
                  Keep Booking
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="w-1/2 py-3 bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-xl text-sm shadow-sm transition disabled:opacity-50"
                >
                  {actionLoading ? 'Processing...' : 'Confirm Cancel'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 4: Submit Verification Documents Modal */}
        {verifyModalOpen && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative border border-slate-100 animate-modal-in">
              <button 
                onClick={() => setVerifyModalOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 focus:outline-none"
              >
                <XCircle className="h-6 w-6" />
              </button>

              <div className="flex items-center space-x-3 mb-6">
                <div className="h-10 w-10 bg-rose-50 text-rose-500 rounded-xl flex items-center justify-center">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-lg">Driver Verification</h3>
                  <p className="text-xs text-slate-400">Submit documents for admin review</p>
                </div>
              </div>

              <form onSubmit={handleVerifySubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Driving License Number</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. DL-1234567890123"
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-sm"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Vehicle Model / Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Maruti Suzuki Swift"
                    value={vehicleModelVerify}
                    onChange={(e) => setVehicleModelVerify(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-sm"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Vehicle Plate Number (For Rides)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MH 12 AB 1234"
                    value={vehiclePlateVerify}
                    onChange={(e) => setVehiclePlateVerify(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-sm"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Mock Document Upload</label>
                  <div className="flex items-center space-x-2">
                    <select
                      value={docName}
                      onChange={(e) => setDocName(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold"
                    >
                      <option value="Driving_License_and_RC.pdf">Driving_License_and_RC.pdf</option>
                      <option value="ID_Card_and_Insurance.pdf">ID_Card_and_Insurance.pdf</option>
                      <option value="Govt_Verification_Paper.pdf">Govt_Verification_Paper.pdf</option>
                    </select>
                  </div>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl text-[11px] text-slate-400 leading-relaxed border border-slate-100">
                  By clicking submit, you authorize WayMate's support staff to review your license details. Review typically takes less than 24 hours.
                </div>

                <button
                  type="submit"
                  disabled={actionLoading}
                  className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-2xl shadow-md transition disabled:opacity-50 text-sm"
                >
                  {actionLoading ? 'Submitting...' : 'Submit Verification'}
                </button>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
