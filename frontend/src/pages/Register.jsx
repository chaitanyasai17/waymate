import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import WayMateLogo from '../components/WayMateLogo';
import { AlertCircle } from 'lucide-react';

export default function Register() {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('passenger');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await register(name, email, phone, password, role);
      if (user.role === 'driver') {
        navigate('/driver-dashboard');
      } else {
        navigate('/passenger-dashboard');
      }
    } catch (err) {
      setError(err.message || 'Failed to register');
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
              One account for rides built on commitment
            </h2>
            <ul className="mt-8 space-y-3 text-[14px] text-[#a8a296]">
              <li className="border-t border-white/10 pt-3">50% mutual deposit holds both sides</li>
              <li className="border-t border-white/10 pt-3">Full refund 24 hours or more before departure</li>
              <li className="border-t border-white/10 pt-3">Admin review on every opened dispute</li>
            </ul>
          </div>
          <p className="font-mono text-[12px] text-[#78716c]">
            Free to register
          </p>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-8 sm:p-12 space-y-6">
          <div>
            <h1 className="font-display text-[32px] font-normal tracking-[-0.02em] text-[#1b1917]">
              Create account
            </h1>
            <p className="mt-1.5 text-[14px] text-[#57534e]">
              Already registered?{' '}
              <Link to="/login" className="text-[#164e3b] font-medium hover:underline">
                Sign in
              </Link>
            </p>
          </div>

          {error && (
            <div className="bg-[#fbf1f1] border border-[#e6baba] p-3.5 rounded-lg flex items-start gap-2.5 text-[#7a1810] animate-fade-in">
              <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" strokeWidth={1.5} />
              <span className="text-[13px] font-medium">{error}</span>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[13px] font-medium text-[#57534e] block mb-1.5">Full name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg border border-[#1b1917]/12 bg-[#f6f4ef] focus:bg-white focus:border-[#164e3b] text-[14px] text-[#1b1917]"
                  placeholder="Full name"
                />
              </div>

              <div>
                <label className="text-[13px] font-medium text-[#57534e] block mb-1.5">Phone number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg border border-[#1b1917]/12 bg-[#f6f4ef] focus:bg-white focus:border-[#164e3b] text-[14px] text-[#1b1917]"
                  placeholder="+91 98765 43210"
                />
              </div>
            </div>

            <div>
              <label className="text-[13px] font-medium text-[#57534e] block mb-1.5">Email address</label>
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
              <label className="text-[13px] font-medium text-[#57534e] block mb-1.5">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg border border-[#1b1917]/12 bg-[#f6f4ef] focus:bg-white focus:border-[#164e3b] text-[14px] text-[#1b1917]"
                placeholder="Create password"
              />
            </div>

            <div>
              <label className="text-[13px] font-medium text-[#57534e] block mb-1.5">Account type</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg border border-[#1b1917]/12 bg-[#f6f4ef] focus:bg-white focus:border-[#164e3b] text-[14px] text-[#1b1917] cursor-pointer"
              >
                <option value="passenger">Passenger — book rides</option>
                <option value="driver">Driver — publish rides</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-lg bg-[#164e3b] hover:bg-[#113d2e] text-white text-[14px] font-medium press disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Creating account...' : 'Create account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
