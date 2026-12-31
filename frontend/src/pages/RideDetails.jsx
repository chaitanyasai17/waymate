import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth, API_URL } from '../context/AuthContext';
import { ArrowLeft, ShieldCheck, Car, AlertTriangle, Share, Check } from 'lucide-react';

export default function RideDetails() {
  const { id } = useParams();
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const [ride, setRide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [seatsToBook, setSeatsToBook] = useState(1);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleShareClick = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => {
    const fetchRideDetail = async () => {
      try {
        const res = await fetch(`${API_URL}/rides/${id}`);
        if (res.ok) {
          const data = await res.json();
          setRide(data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchRideDetail();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f6f4ef] flex items-center justify-center">
        <div className="h-5 w-5 rounded-full border-2 border-[#164e3b]/20 border-t-[#164e3b] animate-spin" />
      </div>
    );
  }

  if (!ride) {
    return (
      <div className="min-h-screen bg-[#f6f4ef] flex flex-col items-center justify-center p-4">
        <AlertTriangle className="h-6 w-6 text-[#b42318] mb-3" strokeWidth={1.5} />
        <h2 className="font-display text-2xl text-[#1b1917]">Ride not found</h2>
        <Link to="/search" className="mt-3 text-[14px] text-[#164e3b] font-medium hover:underline">
          Browse rides
        </Link>
      </div>
    );
  }

  const baseFare = ride.price_per_seat * seatsToBook;
  const depositAmount = baseFare * 0.5;

  const handleBookClick = async () => {
    if (!token) {
      navigate('/login');
      return;
    }

    setBookingLoading(true);
    try {
      const res = await fetch(`${API_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ride_id: ride.id,
          seats_booked: seatsToBook,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Failed to initialize booking');
      } else {
        navigate(`/passenger-dashboard?bookingId=${data.bookingId}&payNow=true`);
      }
    } catch (err) {
      console.error(err);
      alert('Error creating booking');
    } finally {
      setBookingLoading(false);
    }
  };

  const departTime = new Date(ride.departure_time);

  return (
    <div className="bg-[#f6f4ef] min-h-screen py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-[#57534e] hover:text-[#1b1917] transition-colors mb-6 text-[13px] font-medium cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
          <span>Back to rides</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-6 animate-enter">
            {/* Route Card */}
            <div className="surface-card rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between border-b border-[#1b1917]/8 pb-4">
                <p className="font-mono-num text-[13px] text-[#57534e]">
                  {departTime.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                </p>
                <p className="font-mono-num text-[13px] text-[#1b1917]">
                  {departTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>

              <div className="relative pl-6 border-l border-[#1b1917]/15 ml-2 space-y-8 py-1">
                <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-[#164e3b] bg-white" />
                <div>
                  <p className="text-[12px] text-[#78716c]">Leaving from</p>
                  <p className="font-display text-[28px] font-normal text-[#1b1917] leading-tight">{ride.origin}</p>
                </div>

                <span className="absolute -left-[5px] bottom-1.5 h-2.5 w-2.5 rounded-full bg-[#164e3b]" />
                <div>
                  <p className="text-[12px] text-[#78716c]">Going to</p>
                  <p className="font-display text-[28px] font-normal text-[#1b1917] leading-tight">{ride.destination}</p>
                </div>
              </div>
            </div>

            {/* Driver & Vehicle */}
            <div className="surface-card rounded-2xl p-6 sm:p-8 space-y-5">
              <h2 className="text-[15px] font-medium text-[#1b1917] border-b border-[#1b1917]/8 pb-3">
                Driver and vehicle
              </h2>

              <div className="flex items-center gap-4">
                <div className="h-11 w-11 rounded-lg bg-[#efece6] text-[#1b1917] flex items-center justify-center font-medium text-[16px]">
                  {ride.driver_name.charAt(0)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-[16px] font-medium text-[#1b1917]">{ride.driver_name}</p>
                    {ride.driver_verified === 1 && (
                      <span className="inline-flex items-center gap-1 text-[12px] text-[#164e3b]">
                        <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span>Verified</span>
                      </span>
                    )}
                  </div>
                  <p className="text-[13px] text-[#78716c]">WayMate driver</p>
                </div>
              </div>

              {ride.car_model && (
                <div className="flex items-center gap-3 surface-raised px-4 py-3 rounded-lg">
                  <Car className="h-4 w-4 text-[#57534e]" strokeWidth={1.5} />
                  <span className="text-[14px] font-medium text-[#1b1917]">{ride.car_model}</span>
                  <span className="font-mono-num text-[12px] text-[#78716c] ml-auto">
                    {ride.car_plate || 'Unlisted'}
                  </span>
                </div>
              )}
            </div>

            {/* Escrow Agreement */}
            <div className="bg-[#fbf5ea] border border-[#e6cb94] rounded-2xl p-6 space-y-2.5">
              <h3 className="text-[14px] font-medium text-[#5c2a0d]">Escrow deposit terms</h3>
              <ul className="text-[13px] text-[#78350f] space-y-1.5 leading-relaxed">
                <li>No-show compensation: if the driver misses pickup, their ₹{depositAmount} deposit goes to you. If you miss pickup, yours goes to the driver.</li>
                <li>Free cancellation: both deposits refund in full when cancelled 24 hours or more before departure.</li>
                <li>Mutual lock: both passenger and driver must fund matching deposits before the trip confirms.</li>
              </ul>
            </div>
          </div>

          {/* Booking Card */}
          <div className="lg:col-span-4 animate-enter" style={{ animationDelay: '60ms' }}>
            <div className="sticky top-24 surface-card rounded-2xl p-6 space-y-5">
              <div>
                <p className="text-[12px] text-[#78716c]">Price per seat</p>
                <p className="font-mono-num text-[32px] font-medium text-[#1b1917] leading-tight mt-0.5">
                  ₹{ride.price_per_seat}
                </p>
              </div>

              <div>
                <label className="text-[12px] font-medium text-[#57534e] block mb-1.5">Seats</label>
                <select
                  value={seatsToBook}
                  onChange={(e) => setSeatsToBook(parseInt(e.target.value, 10))}
                  className="w-full h-10 px-3 rounded-lg bg-[#f6f4ef] border border-[#1b1917]/10 text-[14px] font-mono-num cursor-pointer"
                >
                  {[...Array(Math.max(ride.seats_available, 0)).keys()].map((i) => (
                    <option key={i + 1} value={i + 1}>
                      {i + 1} seat{i > 0 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="border-t border-[#1b1917]/8 pt-4 space-y-2 text-[13px]">
                <div className="flex justify-between text-[#57534e]">
                  <span>Fare ({seatsToBook} seat{seatsToBook > 1 ? 's' : ''})</span>
                  <span className="font-mono-num text-[#1b1917]">₹{baseFare}</span>
                </div>
                <div className="flex justify-between text-[#164e3b]">
                  <span>Escrow deposit (50%)</span>
                  <span className="font-mono-num font-medium">₹{depositAmount}</span>
                </div>
                <div className="flex justify-between pt-2.5 border-t border-[#1b1917]/8 text-[14px] font-medium text-[#1b1917]">
                  <span>Total trip fare</span>
                  <span className="font-mono-num">₹{baseFare}</span>
                </div>
              </div>

              <p className="text-[12px] text-[#78716c] leading-relaxed">
                Authorize ₹{depositAmount} now to hold your seat. The remaining ₹{depositAmount} settles on completion.
              </p>

              {user && user.id === ride.driver_id ? (
                <div className="text-center text-[13px] font-medium text-[#7a1810] bg-[#fbf1f1] border border-[#e6baba] p-3 rounded-lg">
                  You are the driver of this ride
                </div>
              ) : ride.seats_available === 0 ? (
                <div className="text-center text-[13px] text-[#57534e] bg-[#efece6] p-3 rounded-lg">
                  This ride is full
                </div>
              ) : (
                <button
                  onClick={handleBookClick}
                  disabled={bookingLoading}
                  className="w-full h-11 rounded-lg bg-[#164e3b] hover:bg-[#113d2e] text-white text-[14px] font-medium press disabled:opacity-50 cursor-pointer"
                >
                  {bookingLoading ? 'Processing...' : 'Book with escrow'}
                </button>
              )}

              <button
                onClick={handleShareClick}
                className="w-full h-9 rounded-lg bg-[#f6f4ef] hover:bg-[#efece6] border border-[#1b1917]/10 text-[#57534e] text-[13px] font-medium inline-flex items-center justify-center gap-2 press cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#164e3b]" strokeWidth={1.5} />
                    <span className="text-[#164e3b]">Link copied</span>
                  </>
                ) : (
                  <>
                    <Share className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Share ride link</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
