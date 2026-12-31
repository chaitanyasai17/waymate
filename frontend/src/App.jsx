import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import WayMateLogo from './components/WayMateLogo';
import LandingPage from './pages/LandingPage';
import SearchResults from './pages/SearchResults';
import RideDetails from './pages/RideDetails';
import Login from './pages/Login';
import Register from './pages/Register';
import DriverDashboard from './pages/DriverDashboard';
import PassengerDashboard from './pages/PassengerDashboard';
import AdminPanel from './pages/AdminPanel';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f6f4ef] flex items-center justify-center">
        <div className="h-5 w-5 rounded-full border-2 border-[#164e3b]/20 border-t-[#164e3b] animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-[#f6f4ef] text-[#1b1917] flex flex-col">
        <Navbar />

        <main className="flex-1">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/search" element={<SearchResults />} />
            <Route path="/rides/:id" element={<RideDetails />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route
              path="/driver-dashboard"
              element={
                <ProtectedRoute allowedRoles={['driver', 'admin']}>
                  <DriverDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/passenger-dashboard"
              element={
                <ProtectedRoute allowedRoles={['passenger', 'admin']}>
                  <PassengerDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminPanel />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        {/* Quiet Editorial Footer */}
        <footer className="bg-[#171513] text-[#a8a296] border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
              <div className="md:col-span-5 space-y-4">
                <WayMateLogo variant="dark" size="md" />
                <p className="text-[14px] text-[#a8a296] leading-relaxed max-w-sm">
                  Intercity ride sharing across India backed by a mutual 50% escrow deposit so drivers and passengers commit to every trip.
                </p>
              </div>

              <div className="md:col-span-2 space-y-3">
                <h4 className="font-medium text-[#f6f4ef] text-[13px]">Explore</h4>
                <ul className="space-y-2 text-[14px]">
                  <li><Link to="/search" className="hover:text-[#f6f4ef] transition-colors">Find a ride</Link></li>
                  <li><Link to="/driver-dashboard" className="hover:text-[#f6f4ef] transition-colors">Offer a ride</Link></li>
                  <li><a href="/#how-it-works" className="hover:text-[#f6f4ef] transition-colors">How it works</a></li>
                  <li><a href="/#escrow" className="hover:text-[#f6f4ef] transition-colors">Escrow rules</a></li>
                </ul>
              </div>

              <div className="md:col-span-3 space-y-3">
                <h4 className="font-medium text-[#f6f4ef] text-[13px]">Popular corridors</h4>
                <ul className="space-y-2 text-[14px]">
                  <li><Link to="/search?origin=Mumbai&destination=Pune" className="hover:text-[#f6f4ef] transition-colors">Mumbai to Pune</Link></li>
                  <li><Link to="/search?origin=Delhi&destination=Jaipur" className="hover:text-[#f6f4ef] transition-colors">Delhi to Jaipur</Link></li>
                  <li><Link to="/search?origin=Bangalore&destination=Mysore" className="hover:text-[#f6f4ef] transition-colors">Bangalore to Mysore</Link></li>
                  <li><Link to="/search?origin=Pune&destination=Mumbai" className="hover:text-[#f6f4ef] transition-colors">Pune to Mumbai</Link></li>
                </ul>
              </div>

              <div className="md:col-span-2 space-y-3">
                <h4 className="font-medium text-[#f6f4ef] text-[13px]">Account</h4>
                <ul className="space-y-2 text-[14px]">
                  <li><Link to="/login" className="hover:text-[#f6f4ef] transition-colors">Log in</Link></li>
                  <li><Link to="/register" className="hover:text-[#f6f4ef] transition-colors">Create account</Link></li>
                  <li className="font-mono text-[12px] text-[#78716c] pt-1">support@waymate.app</li>
                </ul>
              </div>
            </div>

            <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-[12px] text-[#78716c]">
              <p>© {new Date().getFullYear()} WayMate</p>
              <p>UI refined with unslop by @heydamir (CC BY 4.0)</p>
            </div>
          </div>
        </footer>
      </div>
    </Router>
  );
}

export default App;
