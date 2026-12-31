import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { API_URL } from '../context/AuthContext';
import { RouteLine } from '../components/Reveal';
import { Search, Calendar, ArrowLeftRight, ArrowRight, ShieldCheck } from 'lucide-react';

export default function SearchResults() {
  const [searchParams, setSearchParams] = useSearchParams();
  const originParam = searchParams.get('origin') || '';
  const destParam = searchParams.get('destination') || '';
  const dateParam = searchParams.get('date') || '';
  const seatsParam = searchParams.get('seats') || '1';

  const [origin, setOrigin] = useState(originParam);
  const [destination, setDestination] = useState(destParam);
  const [date, setDate] = useState(dateParam);
  const [seats, setSeats] = useState(seatsParam);

  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [timeOfDay, setTimeOfDay] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchRides = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (originParam) params.append('origin', originParam);
      if (destParam) params.append('destination', destParam);
      if (dateParam) params.append('date', dateParam);
      if (seatsParam) params.append('seats', seatsParam);
      if (minPrice) params.append('minPrice', minPrice);
      if (maxPrice) params.append('maxPrice', maxPrice);
      if (timeOfDay) params.append('timeOfDay', timeOfDay);
      if (verifiedOnly) params.append('verifiedOnly', 'true');

      const res = await fetch(`${API_URL}/rides?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setRides(data);
      }
    } catch (err) {
      console.error('Error searching rides:', err);
    } finally {
      setLoading(false);
    }
  }, [originParam, destParam, dateParam, seatsParam, minPrice, maxPrice, timeOfDay, verifiedOnly]);

  useEffect(() => {
    fetchRides();
  }, [fetchRides]);

  useEffect(() => {
    setOrigin(originParam);
    setDestination(destParam);
    setDate(dateParam);
    setSeats(seatsParam);
  }, [originParam, destParam, dateParam, seatsParam]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const newParams = {};
    if (origin) newParams.origin = origin;
    if (destination) newParams.destination = destination;
    if (date) newParams.date = date;
    if (seats) newParams.seats = seats;
    setSearchParams(newParams);
  };

  return (
    <div className="bg-[#f6f4ef] min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Search Bar */}
        <form
          onSubmit={handleSearchSubmit}
          className="surface-card p-4 rounded-2xl mb-8 grid grid-cols-1 md:grid-cols-12 gap-3 items-end animate-enter"
        >
          <div className="md:col-span-3">
            <label className="text-[12px] font-medium text-[#57534e] block mb-1">Leaving from</label>
            <input
              type="text"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-[#f6f4ef] border border-[#1b1917]/10 focus:bg-white focus:border-[#164e3b] text-[14px]"
              placeholder="City"
            />
          </div>

          <div className="hidden md:flex md:col-span-1 justify-center">
            <button
              type="button"
              onClick={() => {
                setOrigin(destination);
                setDestination(origin);
              }}
              className="h-10 w-10 rounded-lg bg-[#f6f4ef] hover:bg-[#efece6] border border-[#1b1917]/10 flex items-center justify-center text-[#57534e] press cursor-pointer"
              title="Swap cities"
              aria-label="Swap cities"
            >
              <ArrowLeftRight className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>

          <div className="md:col-span-3">
            <label className="text-[12px] font-medium text-[#57534e] block mb-1">Going to</label>
            <input
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-[#f6f4ef] border border-[#1b1917]/10 focus:bg-white focus:border-[#164e3b] text-[14px]"
              placeholder="City"
            />
          </div>

          <div className="md:col-span-2">
            <label className="text-[12px] font-medium text-[#57534e] block mb-1">Date</label>
            <div className="relative">
              <Calendar className="h-4 w-4 text-[#78716c] absolute left-3 top-3 pointer-events-none" strokeWidth={1.5} />
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-10 pl-9 pr-2 rounded-lg bg-[#f6f4ef] border border-[#1b1917]/10 focus:bg-white focus:border-[#164e3b] text-[13px]"
              />
            </div>
          </div>

          <div className="md:col-span-1">
            <label className="text-[12px] font-medium text-[#57534e] block mb-1">Seats</label>
            <input
              type="number"
              min="1"
              max="10"
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              className="w-full h-10 px-2.5 rounded-lg bg-[#f6f4ef] border border-[#1b1917]/10 focus:bg-white focus:border-[#164e3b] text-[14px] font-mono-num"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full h-10 rounded-lg bg-[#164e3b] hover:bg-[#113d2e] text-white text-[14px] font-medium inline-flex items-center justify-center gap-2 press cursor-pointer"
            >
              <Search className="h-4 w-4" strokeWidth={1.5} />
              <span>Search</span>
            </button>
          </div>
        </form>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Quiet Filter Sidebar */}
          <aside className="lg:col-span-3 surface-card rounded-xl p-5 h-fit lg:sticky lg:top-24 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#1b1917]/8">
              <span className="text-[14px] font-medium text-[#1b1917]">Filters</span>
              {(minPrice || maxPrice || timeOfDay || verifiedOnly) && (
                <button
                  onClick={() => {
                    setMinPrice('');
                    setMaxPrice('');
                    setTimeOfDay('');
                    setVerifiedOnly(false);
                  }}
                  className="text-[12px] font-medium text-[#b42318] hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            <div>
              <label className="text-[12px] font-medium text-[#57534e] block mb-2">Price range (₹)</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  className="w-1/2 h-9 px-2.5 rounded-lg bg-[#f6f4ef] border border-[#1b1917]/10 text-[13px] font-mono-num"
                />
                <input
                  type="number"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-1/2 h-9 px-2.5 rounded-lg bg-[#f6f4ef] border border-[#1b1917]/10 text-[13px] font-mono-num"
                />
              </div>
            </div>

            <div>
              <label className="text-[12px] font-medium text-[#57534e] block mb-2">Departure window</label>
              <div className="space-y-2 text-[13px] text-[#57534e]">
                {[
                  { value: 'morning', label: 'Morning (06:00 – 12:00)' },
                  { value: 'afternoon', label: 'Afternoon (12:00 – 17:00)' },
                  { value: 'evening', label: 'Evening (17:00 – 22:00)' },
                  { value: 'night', label: 'Night (22:00 – 06:00)' },
                ].map((time) => (
                  <label key={time.value} className="flex items-center gap-2.5 cursor-pointer hover:text-[#1b1917]">
                    <input
                      type="radio"
                      name="timeOfDay"
                      checked={timeOfDay === time.value}
                      onChange={() => setTimeOfDay(time.value)}
                      className="accent-[#164e3b] h-3.5 w-3.5"
                    />
                    <span>{time.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[#1b1917]/8">
              <label className="flex items-center gap-2.5 cursor-pointer text-[13px] text-[#1b1917] font-medium">
                <input
                  type="checkbox"
                  checked={verifiedOnly}
                  onChange={(e) => setVerifiedOnly(e.target.checked)}
                  className="accent-[#164e3b] h-3.5 w-3.5"
                />
                <span>Verified drivers only</span>
              </label>
            </div>
          </aside>

          {/* Timetable Results */}
          <div className="lg:col-span-9">
            <div className="flex items-center justify-between mb-5">
              <h1 className="font-display text-[28px] font-normal tracking-[-0.015em] text-[#1b1917]">
                {loading ? 'Searching rides' : `${rides.length} upcoming ride${rides.length === 1 ? '' : 's'}`}
              </h1>
              {(originParam || destParam) && (
                <button
                  onClick={() => setSearchParams({})}
                  className="text-[13px] font-medium text-[#164e3b] hover:underline cursor-pointer"
                >
                  Show all routes
                </button>
              )}
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-28 rounded-xl skeleton-shimmer border border-[#1b1917]/6" />
                ))}
              </div>
            ) : rides.length === 0 ? (
              <div className="surface-card p-12 rounded-xl text-center">
                <h3 className="text-[16px] font-medium text-[#1b1917]">No matching rides</h3>
                <p className="text-[14px] text-[#57534e] mt-1.5 max-w-sm mx-auto">
                  Adjust the date or clear filters to see other departures.
                </p>
              </div>
            ) : (
              <div className="surface-card rounded-xl divide-y divide-[#1b1917]/8 overflow-hidden animate-enter">
                {rides.map((ride) => {
                  const departTime = new Date(ride.departure_time);
                  return (
                    <div
                      key={ride.id}
                      className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 hover:bg-[#faf9f6] transition-colors"
                    >
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="font-mono-num text-[15px] font-medium text-[#1b1917]">
                            {departTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          <span className="text-[#1b1917] font-medium text-[16px]">{ride.origin}</span>
                          <RouteLine compact />
                          <span className="text-[#1b1917] font-medium text-[16px]">{ride.destination}</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#57534e]">
                          <span className="font-mono-num text-[12px] text-[#78716c]">
                            {departTime.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                          </span>
                          {ride.car_model && <span>{ride.car_model}</span>}
                          <span className="font-mono-num text-[12px] text-[#78716c]">
                            {ride.seats_available} seat{ride.seats_available === 1 ? '' : 's'} left
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-[13px] text-[#57534e]">
                          <span className="h-6 w-6 rounded bg-[#efece6] text-[#1b1917] text-[11px] font-medium flex items-center justify-center">
                            {ride.driver_name.charAt(0)}
                          </span>
                          <span className="font-medium text-[#1b1917]">{ride.driver_name}</span>
                          {ride.driver_verified === 1 && (
                            <span className="inline-flex items-center gap-1 text-[12px] text-[#164e3b]">
                              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                              <span>Verified</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 pt-3 sm:pt-0 border-t sm:border-t-0 border-[#1b1917]/8 flex-shrink-0">
                        <div className="sm:text-right">
                          <p className="font-mono-num text-[22px] font-medium text-[#1b1917] leading-none">
                            ₹{ride.price_per_seat}
                          </p>
                          <p className="font-mono-num text-[11px] text-[#78716c] mt-1">
                            ₹{ride.price_per_seat * 0.5} deposit
                          </p>
                        </div>

                        <Link
                          to={`/rides/${ride.id}`}
                          className="h-9 px-4 inline-flex items-center gap-1.5 rounded-lg bg-[#164e3b] hover:bg-[#113d2e] text-white text-[13px] font-medium press"
                        >
                          <span>View</span>
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
