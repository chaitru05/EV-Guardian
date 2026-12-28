import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Zap, ShieldCheck, ArrowRight, Lock, Mail, Activity, Sparkles } from 'lucide-react';

export const LoginView = ({ onNavigate }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('engineer@evguardian.ai');
  const [password, setPassword] = useState('••••••••••••');
  const [showForgotModal, setShowForgotModal] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    login(email, password);
    onNavigate('home');
  };

  const handleQuickDemo = (roleEmail) => {
    login(roleEmail, 'demo1234');
    onNavigate('home');
  };

  return (
    <div className="min-h-screen bg-ev-bg flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-ev-light mb-4">
            <Zap className="w-7 h-7 text-ev-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-ev-text">
            EV Guardian
          </h1>
          <p className="text-sm text-ev-primary font-semibold mt-1">
            Electric Vehicle Health Monitoring
          </p>
          <p className="text-xs text-ev-muted mt-1.5 max-w-xs mx-auto">
            Sign in to monitor battery health, driving range, and early fault predictions.
          </p>
        </div>

        <div className="rounded-2xl bg-white shadow-ev-elevated border border-ev-border/70 p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ev-text mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ev-muted absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="engineer@evguardian.ai"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-ev-bg border border-ev-border text-ev-text text-sm focus:outline-none focus:border-ev-primary transition-colors"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-ev-text">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(true)}
                  className="text-xs text-ev-primary hover:text-ev-dark transition-colors font-medium"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-ev-muted absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-ev-bg border border-ev-border text-ev-text text-sm focus:outline-none focus:border-ev-primary transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl bg-ev-primary hover:bg-ev-primaryHover text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 mt-2"
            >
              <span>Sign In to EV Guardian</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-ev-border">
            <span className="block text-center text-xs text-ev-muted mb-3">
              Instant Demo Access
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleQuickDemo('fleet.engineer@evguardian.ai')}
                className="p-2.5 rounded-xl bg-ev-bg hover:bg-ev-light text-ev-text text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-ev-primary" />
                <span>Fleet Engineer</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo('ev.owner@evguardian.ai')}
                className="p-2.5 rounded-xl bg-ev-bg hover:bg-ev-light text-ev-text text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Activity className="w-3.5 h-3.5 text-ev-primary" />
                <span>EV Owner</span>
              </button>
            </div>
          </div>

          <div className="mt-6 text-center text-xs text-ev-muted">
            Don't have an EV Guardian account?{' '}
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="text-ev-primary hover:text-ev-dark font-semibold underline underline-offset-4 ml-1"
            >
              Create Account
            </button>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center gap-3 text-xs text-ev-muted">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-ev-primary" /> EV Health Platform
          </span>
        </div>
      </div>

      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]">
          <div className="rounded-2xl bg-white p-6 max-w-sm w-full border border-ev-border shadow-ev-elevated">
            <h3 className="text-base font-bold text-ev-text mb-2">Reset Password</h3>
            <p className="text-xs text-ev-muted mb-4">
              Enter your email to receive a password reset link for your vehicle account.
            </p>
            <input
              type="email"
              defaultValue={email}
              className="w-full px-3 py-2 rounded-xl bg-ev-bg border border-ev-border text-ev-text text-xs mb-4"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowForgotModal(false)}
                className="px-3.5 py-2 rounded-xl bg-ev-bg text-ev-muted text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  alert('Reset link sent to ' + email);
                  setShowForgotModal(false);
                }}
                className="px-4 py-2 rounded-xl bg-ev-primary text-white text-xs font-semibold"
              >
                Send Link
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
