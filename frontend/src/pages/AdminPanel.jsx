import React, { useState, useEffect, useCallback } from 'react';
import { useAuth, API_URL } from '../context/AuthContext';
import { ShieldAlert, CheckCircle, Scale, MessageSquare, X } from 'lucide-react';

export default function AdminPanel() {
  const { token, fetchNotifications } = useAuth();
  
  const [activeTab, setActiveTab] = useState('disputes'); // 'disputes' or 'verifications'
  const [disputes, setDisputes] = useState([]);
  const [verifications, setVerifications] = useState([]);
  const [loading, setLoading] = useState(true);

  // Resolution modal / form state - Disputes
  const [selectedDispute, setSelectedDispute] = useState(null);
  const [resolution, setResolution] = useState('refund_both');
  const [notes, setNotes] = useState('');
  
  // Resolution modal / form state - Verifications
  const [selectedVerification, setSelectedVerification] = useState(null);
  const [verificationNotes, setVerificationNotes] = useState('');
  const [verificationStatus, setVerificationStatus] = useState('approved');

  const [actionLoading, setActionLoading] = useState(false);

  const fetchDisputes = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/admin/disputes`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setDisputes(data);
      }
    } catch (err) {
      console.error(err);
    }
  }, [token]);

  const fetchVerifications = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/admin/verifications`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setVerifications(data);
      }
    } catch (err) {
      console.error(err);
    }
  }, [token]);

  const loadData = useCallback(async () => {
    setLoading(true);
    await Promise.all([fetchDisputes(), fetchVerifications()]);
    setLoading(false);
  }, [fetchDisputes, fetchVerifications]);

  useEffect(() => {
    if (token) {
      loadData();
    }
  }, [token, loadData]);

  const handleResolveSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await fetch(`${API_URL}/bookings/${selectedDispute.id}/resolve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ resolution, notes })
      });

      if (res.ok) {
        setSelectedDispute(null);
        setNotes('');
        setResolution('refund_both');
        loadData();
        fetchNotifications();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to resolve dispute');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleResolveVerificationSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await fetch(`${API_URL}/admin/verifications/${selectedVerification.id}/resolve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: verificationStatus, notes: verificationNotes })
      });

      if (res.ok) {
        setSelectedVerification(null);
        setVerificationNotes('');
        setVerificationStatus('approved');
        loadData();
        fetchNotifications();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to resolve verification request');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="bg-[#f6f4ef] min-h-screen py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-display text-[32px] font-normal tracking-[-0.02em] text-[#1b1917] flex items-center gap-2.5">
            <Scale className="h-6 w-6 text-[#57534e]" strokeWidth={1.5} />
            <span>Admin review</span>
          </h1>
          <p className="text-[#57534e] text-[14px] mt-1">Review active booking disputes and driver verification requests.</p>
        </div>

        {/* Tab Buttons */}
        <div className="flex border-b border-slate-200 mb-8">
          <button
            onClick={() => setActiveTab('disputes')}
            className={`py-3 px-6 font-bold text-sm border-b-2 transition ${
              activeTab === 'disputes' ? 'border-emerald-500 text-emerald-600' : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            Escrow Disputes ({disputes.length})
          </button>
          <button
            onClick={() => setActiveTab('verifications')}
            className={`py-3 px-6 font-bold text-sm border-b-2 transition ${
              activeTab === 'verifications' ? 'border-emerald-500 text-emerald-600' : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            Driver Verifications ({verifications.length})
          </button>
        </div>

        {loading ? (
          <div className="bg-white p-12 rounded-3xl border border-slate-100 text-center animate-pulse h-60" />
        ) : activeTab === 'disputes' ? (
          // DISPUTES TAB
          disputes.length === 0 ? (
            <div className="bg-white p-12 rounded-3xl border border-slate-100 text-center shadow-sm text-slate-400">
              <CheckCircle className="h-12 w-12 text-emerald-500 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-slate-700">All caught up!</h3>
              <p className="mt-2 text-sm">There are no active booking disputes in the system.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {disputes.map((disp) => {
                const departDate = new Date(disp.departure_time);
                return (
                  <div key={disp.id} className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm flex flex-col gap-6">
                    
                    {/* Title & Users Details */}
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-100 pb-4 gap-4">
                      <div>
                        <span className="bg-rose-50 text-rose-600 border border-rose-100 px-3 py-1 rounded-full text-xs font-bold uppercase">
                          Disputed Booking #{disp.id}
                        </span>
                        <h3 className="font-extrabold text-slate-800 text-xl mt-2">
                          {disp.origin} → {disp.destination}
                        </h3>
                        <p className="text-xs text-slate-400 mt-1">
                          Departure: {departDate.toLocaleString()} | Total Fare: ₹{disp.total_amount} (Deposit: ₹{disp.deposit_amount})
                        </p>
                      </div>

                      <button
                        onClick={() => setSelectedDispute(disp)}
                        className="px-5 py-2.5 bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-xl text-xs shadow-sm hover:shadow transition"
                      >
                        Resolve Dispute
                      </button>
                    </div>

                    {/* Party Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Passenger (Claimant)</p>
                        <p className="font-bold text-slate-800 mt-1">{disp.passenger_name}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{disp.passenger_email}</p>
                      </div>
                      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Driver (Respondent)</p>
                        <p className="font-bold text-slate-800 mt-1">{disp.driver_name}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{disp.driver_email}</p>
                      </div>
                    </div>

                    {/* Deposit Audit Traces */}
                    <div className="space-y-4">
                      <h4 className="font-bold text-slate-700 text-sm">Deposit Status Audit Logs</h4>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {disp.deposits.map((dep, idx) => (
                          <div key={idx} className="border border-slate-100 rounded-2xl p-4 space-y-3">
                            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                              <span className="text-xs font-bold text-slate-500">
                                {dep.userId === disp.passenger_id ? 'Passenger Deposit' : 'Driver Deposit'} (₹{dep.amount})
                              </span>
                              <span className="text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded">
                                {dep.currentStatus.toUpperCase()}
                              </span>
                            </div>

                            {/* Trace history items */}
                            <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                              {dep.logs.length === 0 ? (
                                <p className="text-xs text-slate-400">No logs recorded</p>
                              ) : (
                                dep.logs.map((log) => (
                                  <div key={log.id} className="text-xs border-l-2 border-slate-200 pl-2 py-0.5">
                                    <p className="font-semibold text-slate-700">
                                      {log.old_status || 'INIT'} → {log.new_status}
                                    </p>
                                    <p className="text-slate-400 italic text-[10px] mt-0.5">"{log.reason}"</p>
                                    <span className="text-[9px] text-slate-400 font-mono block mt-0.5">
                                      {new Date(log.timestamp).toLocaleString()}
                                    </span>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>
          )
        ) : (
          // DRIVER VERIFICATIONS TAB
          verifications.length === 0 ? (
            <div className="bg-white p-12 rounded-3xl border border-slate-100 text-center shadow-sm text-slate-400">
              <CheckCircle className="h-12 w-12 text-emerald-500 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-slate-700">All caught up!</h3>
              <p className="mt-2 text-sm">There are no driver verification requests.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {verifications.map((req) => (
                <div key={req.id} className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm flex flex-col gap-6 animate-in fade-in-50 duration-150">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-100 pb-4 gap-4">
                    <div>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase border ${
                        req.status === 'pending' ? 'bg-amber-50 text-amber-700 border-amber-100' :
                        req.status === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-rose-50 text-rose-700 border-rose-100'
                      }`}>
                        {req.status}
                      </span>
                      <h3 className="font-extrabold text-slate-800 text-xl mt-2">
                        {req.driver_name}
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">
                        Submitted: {new Date(req.submitted_at).toLocaleString()}
                      </p>
                    </div>

                    {req.status === 'pending' && (
                      <div className="flex space-x-2">
                        <button
                          onClick={() => {
                            setSelectedVerification(req);
                            setVerificationStatus('approved');
                          }}
                          className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl text-xs transition shadow-sm"
                        >
                          Approve Driver
                        </button>
                        <button
                          onClick={() => {
                            setSelectedVerification(req);
                            setVerificationStatus('rejected');
                          }}
                          className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-xl text-xs transition shadow-sm"
                        >
                          Reject Request
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Driver Contact</p>
                      <p className="font-bold text-slate-800 mt-1">{req.driver_email}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{req.driver_phone || 'No phone registered'}</p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Driving License Number</p>
                      <p className="font-bold text-slate-800 mt-1 font-mono">{req.license_number}</p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Vehicle Model / Name</p>
                      <p className="font-bold text-slate-800 mt-1">{req.vehicle_model}</p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Vehicle Plate Number</p>
                      <p className="font-bold text-slate-800 mt-1 font-mono">{req.vehicle_plate}</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 text-xs text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <MessageSquare className="h-4 w-4 text-slate-400" />
                    <span>Submitted Document Name: <code className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 font-semibold">{req.document_name}</code></span>
                  </div>

                  {req.notes && (
                    <div className="text-xs bg-slate-50 p-3 rounded-xl border border-slate-100 text-slate-600">
                      <span className="font-bold">Review Verdict Notes:</span> "{req.notes}"
                      {req.reviewed_at && <span className="block text-[10px] text-slate-400 mt-1">Reviewed on: {new Date(req.reviewed_at).toLocaleString()}</span>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )
        )}

        {/* Dispute Resolution Adjudicate Modal */}
        {selectedDispute && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative border border-slate-100 animate-modal-in">
              <button 
                onClick={() => setSelectedDispute(null)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 focus:outline-none"
              >
                <X className="h-6 w-6" />
              </button>

              <h3 className="font-extrabold text-slate-800 text-xl mb-4 flex items-center space-x-2">
                <ShieldAlert className="h-6 w-6 text-rose-500" />
                <span>Adjudicate Escrow Booking #{selectedDispute.id}</span>
              </h3>

              <div className="bg-slate-50 p-4 rounded-2xl text-xs space-y-2 mb-6 border border-slate-100">
                <div className="flex justify-between">
                  <span className="text-slate-400">Route:</span>
                  <span className="font-bold text-slate-700">{selectedDispute.origin} → {selectedDispute.destination}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Escrow Value:</span>
                  <span className="font-bold text-slate-700">₹{selectedDispute.deposit_amount * 2} (₹{selectedDispute.deposit_amount} each)</span>
                </div>
              </div>

              <form onSubmit={handleResolveSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Adjudication Resolution</label>
                  <select
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500 bg-slate-50 text-sm font-semibold"
                  >
                    <option value="refund_both">Refund Both Parties (Zero penalties)</option>
                    <option value="forfeit_passenger">Forfeit Passenger Deposit (Driver receives ₹{selectedDispute.deposit_amount * 2})</option>
                    <option value="forfeit_driver">Forfeit Driver Deposit (Passenger receives ₹{selectedDispute.deposit_amount * 2})</option>
                    <option value="apply_payment">Apply Fare (Passenger deposit applied to fare, driver refunded deposit)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Adjudication Notes (Recorded in Audit Log)</label>
                  <textarea
                    required
                    rows="4"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Provide explicit reasons for this decision..."
                    className="w-full p-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500 bg-slate-50 text-sm text-slate-800"
                  />
                </div>

                <div className="flex gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedDispute(null)}
                    className="w-1/2 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl text-sm transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="w-1/2 py-3 bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-xl text-sm shadow-sm transition disabled:opacity-50"
                  >
                    {actionLoading ? 'Saving Adjudication...' : 'Confirm Resolution'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Verification Resolution Modal */}
        {selectedVerification && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative border border-slate-100 animate-modal-in">
              <button 
                onClick={() => setSelectedVerification(null)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 focus:outline-none"
              >
                <X className="h-6 w-6" />
              </button>

              <h3 className="font-extrabold text-slate-800 text-xl mb-4">
                {verificationStatus === 'approved' ? 'Approve Driver Request' : 'Reject Driver Request'}
              </h3>

              <div className="bg-slate-50 p-4 rounded-2xl text-xs space-y-2 mb-6 border border-slate-100">
                <div className="flex justify-between">
                  <span className="text-slate-400">Driver:</span>
                  <span className="font-bold text-slate-700">{selectedVerification.driver_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">License:</span>
                  <span className="font-bold text-slate-700 font-mono">{selectedVerification.license_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Vehicle:</span>
                  <span className="font-bold text-slate-700">{selectedVerification.vehicle_model} ({selectedVerification.vehicle_plate})</span>
                </div>
              </div>

              <form onSubmit={handleResolveVerificationSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Status Verdict Notes</label>
                  <textarea
                    rows="3"
                    value={verificationNotes}
                    onChange={(e) => setVerificationNotes(e.target.value)}
                    placeholder="Enter review notes (e.g. Approved successfully, documents are matching; or License number invalid)..."
                    className="w-full p-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-sm text-slate-800"
                  />
                </div>

                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={() => setSelectedVerification(null)}
                    className="w-1/2 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl text-sm transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className={`w-1/2 py-3 text-white font-bold rounded-xl text-sm shadow-sm transition disabled:opacity-50 ${
                      verificationStatus === 'approved' ? 'bg-emerald-500 hover:bg-emerald-600' : 'bg-rose-500 hover:bg-rose-600'
                    }`}
                  >
                    {actionLoading ? 'Saving...' : 'Confirm'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
