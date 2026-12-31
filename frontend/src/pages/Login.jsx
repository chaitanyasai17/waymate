import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import WayMateLogo from '../components/WayMateLogo';
import { AlertCircle } from 'lucide-react';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      if (user.role === 'driver') {
        navigate('/driver-dashboard');
      } else if (user.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/passenger-dashboard');
      }
    } catch (err) {
      setError(err.message || 'Failed to sign in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] bg-[#f6f4ef] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl w-full surface-card rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 animate-enter">
        {/* Left Calm Dark Anchor Panel */}
        <div className="lg:col-span-5 bg-[#171513] text-[#f6f4ef] p-8 sm:p-10 hidden lg:flex flex-col justify-between">
          <div>
            <WayMateLogo variant="dark" size="md" />
            <h2 className="font-display text-[32px] font-normal mt-10 leading-[1.15] tracking-[-0.02em]">
              Pick up where your last trip left off
            </h2>
            <p className="text-[14px] text-[#a8a296] mt-4 leading-relaxed">
              View confirmed bookings, deposit statuses, driver verifications, and notifications in one place.
            </p>
          </div>
          <p className="font-mono text-[12px] text-[#78716c]">
            50% mutual escrow · 24h+ free cancel
          </p>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-8 sm:p-12 space-y-6 flex flex-col justify-center">
          <div>
            <h1 className="font-display text-[32px] font-normal tracking-[-0.02em] text-[#1b1917]">
              Sign in
            </h1>
            <p className="mt-1.5 text-[14px] text-[#57534e]">
              Use your registered email and password to continue.
            </p>
          </div>

          {error && (
            <div className="bg-[#fbf1f1] border border-[#e6baba] p-3.5 rounded-lg flex items-start gap-2.5 text-[#7a1810] animate-fade-in">
              <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" strokeWidth={1.5} />
              <span className="text-[13px] font-medium">{error}</span>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="text-[13px] font-medium text-[#57534e] block mb-1.5">
                Email address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg border border-[#1b1917]/12 bg-[#f6f4ef] focus:bg-white focus:border-[#164e3b] text-[14px] text-[#1b1917]"
                placeholder="name@example.com"
              />
            </div>

            <div>
              <label className="text-[13px] font-medium text-[#57534e] block mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg border border-[#1b1917]/12 bg-[#f6f4ef] focus:bg-white focus:border-[#164e3b] text-[14px] text-[#1b1917]"
                placeholder="Enter password"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-lg bg-[#164e3b] hover:bg-[#113d2e] text-white text-[14px] font-medium press disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="pt-5 border-t border-[#1b1917]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-[13px] text-[#57534e]">
              New to WayMate? Register as a passenger or driver.
            </p>
            <Link
              to="/register"
              className="h-9 px-4 inline-flex items-center justify-center rounded-lg bg-[#efece6] hover:bg-[#e4e0d8] border border-[#1b1917]/10 text-[#1b1917] text-[13px] font-medium press whitespace-nowrap"
            >
              Create account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
