import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Search,
  Calendar,
  ArrowLeftRight,
  ArrowRight,
  ChevronDown,
  Lock,
  Check,
  ShieldCheck,
} from 'lucide-react';
import { Reveal, RouteLine } from '../components/Reveal';

export default function LandingPage() {
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState('');
  const [seats, setSeats] = useState(1);
  const [activeScenario, setActiveScenario] = useState('completed');
  const [openFaq, setOpenFaq] = useState(0);
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (origin) params.append('origin', origin);
    if (destination) params.append('destination', destination);
    if (date) params.append('date', date);
    if (seats) params.append('seats', seats);
    navigate(`/search?${params.toString()}`);
  };

  const handleSwap = () => {
    setOrigin(destination);
    setDestination(origin);
  };

  const popularRoutes = [
    { from: 'Mumbai', to: 'Pune', code: 'BOM — PNQ', duration: '3h 00m', price: 400 },
    { from: 'Delhi', to: 'Jaipur', code: 'DEL — JAI', duration: '5h 00m', price: 600 },
    { from: 'Bangalore', to: 'Mysore', code: 'BLR — MYQ', duration: '2h 30m', price: 300 },
    { from: 'Pune', to: 'Mumbai', code: 'PNQ — BOM', duration: '3h 00m', price: 450 },
  ];

  const steps = [
    {
      num: '01',
      icon: Search,
      title: 'Pick your route and seat',
      desc: 'Filter upcoming highway trips by city, departure window, price, and verified driver status.',
    },
    {
      num: '02',
      icon: Lock,
      title: 'Both sides lock 50%',
      desc: 'Passenger and driver place matching deposits in escrow before a booking moves to confirmed.',
    },
    {
      num: '03',
      icon: Check,
      title: 'Arrive and settle automatically',
      desc: 'When the ride completes, your deposit applies to the fare and the driver deposit releases.',
    },
  ];

  const scenarios = {
    completed: {
      label: 'Trip completed',
      code: 'REF-0412 · RESOLVED',
      summary:
        'The passenger deposit applies directly toward the ₹400 fare. The driver deposit is returned in full.',
      passengerAction: 'Applied to fare',
      passengerAmount: '₹200 → Driver',
      passengerTone: 'text-[#164e3b]',
      driverAction: 'Deposit released',
      driverAmount: '₹200 refunded',
      driverTone: 'text-[#164e3b]',
    },
    noshow: {
      label: 'Passenger no-show',
      code: 'REF-0412 · FORFEIT',
      summary:
        'The passenger deposit compensates the driver for fuel and the empty seat. The driver deposit is refunded.',
      passengerAction: 'Forfeited to driver',
      passengerAmount: '−₹200 penalty',
      passengerTone: 'text-[#b42318]',
      driverAction: 'Compensated + released',
      driverAmount: '+₹200 / ₹200 back',
      driverTone: 'text-[#164e3b]',
    },
    latecancel: {
      label: 'Late driver cancel',
      code: 'REF-0412 · COMPENSATED',
      summary:
        'Without an emergency reason within 24 hours, the driver deposit transfers to the passenger alongside a full refund.',
      passengerAction: 'Refunded + compensated',
      passengerAmount: '₹200 back / +₹200',
      passengerTone: 'text-[#164e3b]',
      driverAction: 'Forfeited to passenger',
      driverAmount: '−₹200 penalty',
      driverTone: 'text-[#b42318]',
    },
  };

  const active = scenarios[activeScenario];

  const faqs = [
    {
      q: 'Why does WayMate require a deposit from both sides?',
      a: 'Most cancellations happen because neither party has anything at stake. Locking a 50% deposit from both passenger and driver keeps confirmed seats reliable for everyone on the route.',
    },
    {
      q: 'What happens if a driver cancels inside 24 hours?',
      a: 'If the driver cancels within 24 hours without a valid emergency (vehicle issue, medical emergency, or severe weather), their deposit is forfeited to you and your own deposit is refunded in full.',
    },
    {
      q: 'Can I cancel without losing my deposit?',
      a: 'Yes. Cancel more than 24 hours before departure and both deposits are refunded with no fee.',
    },
    {
      q: 'What if something goes wrong during a trip?',
      a: 'Either party can open a dispute on a confirmed booking. Both deposits remain frozen in escrow while an admin reviews the deposit audit trail and resolves the case.',
    },
  ];

  return (
    <div className="bg-[#f6f4ef] text-[#1b1917]">
      {/* ==================== HERO (ASYYMETRIC SPLIT, WARM PAPER) ==================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-16 sm:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Calm Left Column */}
          <div className="lg:col-span-6 space-y-6 animate-enter">
            <h1 className="font-display text-[40px] sm:text-[56px] lg:text-[64px] font-normal leading-[1.04] tracking-[-0.025em] text-[#1b1917]">
              Intercity rides where both sides show up
            </h1>
            <p className="text-[17px] sm:text-[18px] leading-[1.55] text-[#57534e] max-w-[30rem]">
              Share highway trips across India with a mutual 50% escrow deposit. Drivers stop losing fuel to no-shows, and passengers stop getting stranded.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <Link
                to="/search"
                className="h-11 px-5 inline-flex items-center gap-2 rounded-lg bg-[#164e3b] hover:bg-[#113d2e] text-white text-[14px] font-medium press"
              >
                <span>Browse rides</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Link>
              <Link
                to="/register"
                className="h-11 px-5 inline-flex items-center rounded-lg bg-[#efece6] hover:bg-[#e4e0d8] border border-[#1b1917]/10 text-[#1b1917] text-[14px] font-medium press"
              >
                Create account
              </Link>
            </div>
          </div>

          {/* Right Sunlit Photograph (zero floating pills, clean framing) */}
          <div className="lg:col-span-6 animate-enter" style={{ animationDelay: '80ms' }}>
            <div className="rounded-2xl overflow-hidden border border-[#1b1917]/10 bg-[#efece6] shadow-[0_12px_32px_rgba(27,25,23,0.06)]">
              <img
                src="/images/hero_carpool.png"
                alt="Driver and passenger sharing an intercity highway trip in morning sunlight"
                className="w-full h-[300px] sm:h-[380px] object-cover object-center"
              />
            </div>
          </div>
        </div>

        {/* Real Search Ticket Bar (Nested Radius: outer 16px, padding 16px, inner controls 8px) */}
        <form
          onSubmit={handleSearch}
          className="mt-10 sm:mt-12 surface-card rounded-2xl p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end animate-enter"
          style={{ animationDelay: '140ms' }}
        >
          <div className="md:col-span-3">
            <label className="text-[12px] font-medium text-[#57534e] block mb-1.5">Leaving from</label>
            <input
              type="text"
              placeholder="Mumbai"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              className="w-full h-11 px-3 rounded-lg bg-[#f6f4ef] border border-[#1b1917]/10 focus:bg-white focus:border-[#164e3b] text-[14px] text-[#1b1917] placeholder:text-[#78716c]"
            />
          </div>

          <div className="hidden md:flex md:col-span-1 justify-center">
            <button
              type="button"
              onClick={handleSwap}
              title="Swap origin and destination"
              aria-label="Swap origin and destination"
              className="h-11 w-11 rounded-lg bg-[#f6f4ef] hover:bg-[#efece6] border border-[#1b1917]/10 flex items-center justify-center text-[#57534e] hover:text-[#1b1917] press cursor-pointer"
            >
              <ArrowLeftRight className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>

          <div className="md:col-span-3">
            <label className="text-[12px] font-medium text-[#57534e] block mb-1.5">Going to</label>
            <input
              type="text"
              placeholder="Pune"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="w-full h-11 px-3 rounded-lg bg-[#f6f4ef] border border-[#1b1917]/10 focus:bg-white focus:border-[#164e3b] text-[14px] text-[#1b1917] placeholder:text-[#78716c]"
            />
          </div>

          <div className="md:col-span-2">
            <label className="text-[12px] font-medium text-[#57534e] block mb-1.5">Date</label>
            <div className="relative">
              <Calendar className="h-4 w-4 text-[#78716c] absolute left-3 top-3.5 pointer-events-none" strokeWidth={1.5} />
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-11 pl-9 pr-2 rounded-lg bg-[#f6f4ef] border border-[#1b1917]/10 focus:bg-white focus:border-[#164e3b] text-[14px] text-[#1b1917]"
              />
            </div>
          </div>

          <div className="md:col-span-1">
            <label className="text-[12px] font-medium text-[#57534e] block mb-1.5">Seats</label>
            <select
              value={seats}
              onChange={(e) => setSeats(parseInt(e.target.value, 10))}
              className="w-full h-11 px-2.5 rounded-lg bg-[#f6f4ef] border border-[#1b1917]/10 focus:bg-white focus:border-[#164e3b] text-[14px] font-mono-num text-[#1b1917] cursor-pointer"
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full h-11 px-4 rounded-lg bg-[#164e3b] hover:bg-[#113d2e] text-white text-[14px] font-medium inline-flex items-center justify-center gap-2 press cursor-pointer"
            >
              <Search className="h-4 w-4" strokeWidth={1.5} />
              <span>Search</span>
            </button>
          </div>
        </form>
      </section>

      {/* ==================== FACT STRIP (ONLY VERIFIABLE PRODUCT RULES) ==================== */}
      <section className="border-y border-[#1b1917]/10 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            { fig: '50%', label: 'Mutual escrow deposit per booking' },
            { fig: '24h+', label: 'Free cancellation window' },
            { fig: '₹0', label: 'Extra fee to publish empty seats' },
            { fig: 'Audit log', label: 'Manual review on every dispute' },
          ].map((item) => (
            <div key={item.label} className="space-y-1">
              <p className="font-mono-num text-[24px] font-medium text-[#1b1917] tracking-[-0.01em]">{item.fig}</p>
              <p className="text-[13px] text-[#57534e]">{item.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ==================== HOW IT WORKS ==================== */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24">
        <Reveal>
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-[32px] sm:text-[40px] font-normal tracking-[-0.02em] leading-[1.12] text-[#1b1917]">
              How a booking locks in
            </h2>
            <p className="text-[15px] text-[#57534e] mt-3">
              Every ride follows the same deposit lifecycle from seat selection to drop-off.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 border-t border-[#1b1917]/10">
          {steps.map(({ num, icon: Icon, title, desc }, i) => (
            <Reveal key={num} delay={i * 50}>
              <div
                className={`py-8 md:py-10 ${
                  i > 0 ? 'md:pl-8 md:border-l border-t md:border-t-0 border-[#1b1917]/10' : ''
                } md:pr-8`}
              >
                <div className="flex items-center justify-between mb-6">
                  <span className="font-mono-num text-[12px] text-[#78716c]">{num}</span>
                  <Icon className="h-4 w-4 text-[#57534e]" strokeWidth={1.5} />
                </div>
                <h3 className="text-[18px] font-medium text-[#1b1917] mb-2">{title}</h3>
                <p className="text-[14px] leading-[1.6] text-[#57534e]">{desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ==================== ESCROW SETTLEMENT LEDGER (SIGNATURE MOMENT) ==================== */}
      <section id="escrow" className="border-y border-[#1b1917]/10 bg-[#efece6]/55 py-20 sm:py-24">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div className="max-w-lg">
                <h2 className="font-display text-[32px] sm:text-[40px] font-normal tracking-[-0.02em] leading-[1.12] text-[#1b1917]">
                  Escrow settlement ledger
                </h2>
                <p className="text-[15px] text-[#57534e] mt-3">
                  Select an outcome to see how a ₹400 Mumbai to Pune booking resolves both ₹200 deposits.
                </p>
              </div>

              {/* Quiet segmented control */}
              <div className="inline-flex bg-[#e6e2da] p-1 rounded-lg border border-[#1b1917]/8 self-start md:self-auto">
                {Object.entries(scenarios).map(([key, item]) => (
                  <button
                    key={key}
                    onClick={() => setActiveScenario(key)}
                    className={`px-3 py-1.5 rounded-md text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      activeScenario === key
                        ? 'bg-white text-[#1b1917] shadow-[0_1px_2px_rgba(27,25,23,0.06)]'
                        : 'text-[#57534e] hover:text-[#1b1917]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </Reveal>

          <Reveal delay={60}>
            <div className="surface-card rounded-2xl overflow-hidden">
              {/* Ledger Header */}
              <div className="px-6 py-4 bg-[#faf9f6] border-b border-[#1b1917]/8 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="font-medium text-[14px] text-[#1b1917]">Mumbai</span>
                  <RouteLine />
                  <span className="font-medium text-[14px] text-[#1b1917]">Pune</span>
                </div>
                <span className="font-mono-num text-[12px] text-[#78716c]">{active.code}</span>
              </div>

              {/* Ledger Rows */}
              <div key={activeScenario} className="divide-y divide-[#1b1917]/8 animate-fade-in">
                <div className="px-6 py-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  <div className="sm:col-span-4">
                    <p className="text-[14px] font-medium text-[#1b1917]">Passenger deposit</p>
                    <p className="text-[12px] text-[#78716c] font-mono-num">Amit Kumar · ₹200 held</p>
                  </div>
                  <div className="sm:col-span-4 text-[13px] text-[#57534e]">{active.passengerAction}</div>
                  <div className={`sm:col-span-4 sm:text-right font-mono-num text-[14px] font-medium ${active.passengerTone}`}>
                    {active.passengerAmount}
                  </div>
                </div>

                <div className="px-6 py-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  <div className="sm:col-span-4">
                    <p className="text-[14px] font-medium text-[#1b1917]">Driver deposit</p>
                    <p className="text-[12px] text-[#78716c] font-mono-num">Rahul Sharma · ₹200 held</p>
                  </div>
                  <div className="sm:col-span-4 text-[13px] text-[#57534e]">{active.driverAction}</div>
                  <div className={`sm:col-span-4 sm:text-right font-mono-num text-[14px] font-medium ${active.driverTone}`}>
                    {active.driverAmount}
                  </div>
                </div>
              </div>

              {/* Ledger Note */}
              <div className="px-6 py-4 bg-[#faf9f6] border-t border-[#1b1917]/8 flex items-start gap-3">
                <ShieldCheck className="h-4 w-4 text-[#b45309] flex-shrink-0 mt-0.5" strokeWidth={1.5} />
                <p className="text-[13px] text-[#57534e] leading-relaxed">{active.summary}</p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ==================== POPULAR ROUTES TIMETABLE ==================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24">
        <Reveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="font-display text-[32px] sm:text-[40px] font-normal tracking-[-0.02em] leading-[1.12] text-[#1b1917]">
                Active highway corridors
              </h2>
              <p className="text-[15px] text-[#57534e] mt-2">
                Select any corridor to view upcoming departures and seats.
              </p>
            </div>
            <Link
              to="/search"
              className="text-[14px] font-medium text-[#164e3b] hover:underline inline-flex items-center gap-1.5"
            >
              <span>All upcoming rides</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </Link>
          </div>
        </Reveal>

        <Reveal delay={60}>
          <div className="surface-card rounded-2xl divide-y divide-[#1b1917]/8 overflow-hidden">
            {popularRoutes.map((route) => (
              <button
                key={`${route.from}-${route.to}`}
                onClick={() => navigate(`/search?origin=${route.from}&destination=${route.to}`)}
                className="w-full px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left hover:bg-[#faf9f6] transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="font-mono-num text-[12px] text-[#78716c] w-24 flex-shrink-0">
                    {route.code}
                  </span>
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-[16px] font-medium text-[#1b1917]">{route.from}</span>
                    <RouteLine />
                    <span className="text-[16px] font-medium text-[#1b1917]">{route.to}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-8">
                  <span className="font-mono-num text-[13px] text-[#78716c]">{route.duration}</span>
                  <span className="font-mono-num text-[16px] font-medium text-[#1b1917] w-16 text-right">
                    ₹{route.price}
                  </span>
                  <ArrowRight
                    className="h-4 w-4 text-[#78716c] group-hover:text-[#164e3b] transition-colors"
                    strokeWidth={1.5}
                  />
                </div>
              </button>
            ))}
          </div>
        </Reveal>
      </section>

      {/* ==================== EDITORIAL SPLIT: ALERTS & DRIVERS ==================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 sm:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border-t border-[#1b1917]/10 pt-20">
          <Reveal className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border border-[#1b1917]/10 bg-[#efece6]">
              <img
                src="/images/driver_fueling.png"
                alt="Driver preparing a car before an intercity highway departure"
                className="w-full h-[280px] sm:h-[340px] object-cover"
              />
            </div>
          </Reveal>

          <Reveal delay={60} className="lg:col-span-6 lg:pl-8 space-y-5">
            <h2 className="font-display text-[32px] sm:text-[38px] font-normal tracking-[-0.02em] leading-[1.15] text-[#1b1917]">
              Cover fuel costs without empty seats
            </h2>
            <p className="text-[15px] leading-[1.65] text-[#57534e] max-w-lg">
              Publish your departure time, car model, and seat price in under a minute. Every confirmed passenger locks a matching deposit, so if they skip pickup you still recover the fare share.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/driver-dashboard"
                className="h-10 px-5 inline-flex items-center rounded-lg bg-[#164e3b] hover:bg-[#113d2e] text-white text-[14px] font-medium press"
              >
                Publish a ride
              </Link>
              <Link
                to="/search"
                className="h-10 px-5 inline-flex items-center rounded-lg bg-[#efece6] hover:bg-[#e4e0d8] border border-[#1b1917]/10 text-[#1b1917] text-[14px] font-medium press"
              >
                Find a seat
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ==================== FAQ (QUIET HAIRLINE ROWS) ==================== */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
        <Reveal>
          <h2 className="font-display text-[32px] sm:text-[38px] font-normal tracking-[-0.02em] text-[#1b1917] mb-8">
            Common questions
          </h2>
        </Reveal>

        <div className="border-t border-[#1b1917]/10 divide-y divide-[#1b1917]/10">
          {faqs.map((faq, i) => {
            const isOpen = openFaq === i;
            return (
              <div key={faq.q}>
                <button
                  onClick={() => setOpenFaq(isOpen ? null : i)}
                  className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer group"
                >
                  <span className="text-[16px] font-medium text-[#1b1917] group-hover:text-[#164e3b] transition-colors">
                    {faq.q}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#78716c] flex-shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#1b1917]' : ''
                    }`}
                    strokeWidth={1.5}
                  />
                </button>
                <div className={`accordion-content ${isOpen ? 'is-open' : ''}`}>
                  <div className="accordion-inner">
                    <p className="pb-5 text-[14px] leading-[1.65] text-[#57534e] max-w-2xl">
                      {faq.a}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ==================== QUIET DARK CTA BAND ==================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="rounded-2xl bg-[#171513] text-[#f6f4ef] px-8 sm:px-14 py-12 sm:py-16 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="max-w-lg space-y-2">
            <h2 className="font-display text-[32px] sm:text-[40px] font-normal leading-[1.12] tracking-[-0.02em]">
              Plan your next highway trip
            </h2>
            <p className="text-[15px] text-[#a8a296]">
              Book an open seat or share empty space in your car.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/search"
              className="h-11 px-5 inline-flex items-center rounded-lg bg-[#f6f4ef] hover:bg-white text-[#1b1917] text-[14px] font-medium press"
            >
              Find a ride
            </Link>
            <Link
              to="/register"
              className="h-11 px-5 inline-flex items-center rounded-lg border border-white/20 hover:bg-white/10 text-[#f6f4ef] text-[14px] font-medium press"
            >
              Create account
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
