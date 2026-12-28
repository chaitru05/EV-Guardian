import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Zap, ArrowRight, User, Mail, Lock } from 'lucide-react';

export const RegisterView = ({ onNavigate }) => {
  const { register } = useAuth();
  const [formData, setFormData] = useState({
    fullName: 'Anish Sharma',
    email: 'anish@cleanmobility.org',
    password: 'password123',
    confirmPassword: 'password123'
  });
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    register(formData);
    onNavigate('vehicle-setup');
  };

  return (
    <div className="min-h-screen bg-ev-bg flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-ev-light mb-4">
            <Zap className="w-7 h-7 text-ev-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-ev-text">
            Create Account
          </h1>
          <p className="text-sm text-ev-primary font-semibold mt-1">
            Register EV Guardian Account
          </p>
        </div>

        <div className="rounded-2xl bg-white shadow-ev-elevated border border-ev-border/70 p-6 sm:p-8">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-[#FEE2E2] text-xs text-[#991B1B] font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ev-text mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-ev-muted absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="Anish Sharma"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-ev-bg border border-ev-border text-ev-text text-sm focus:outline-none focus:border-ev-primary transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ev-text mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ev-muted absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="anish@example.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-ev-bg border border-ev-border text-ev-text text-sm focus:outline-none focus:border-ev-primary transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ev-text mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-ev-muted absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-ev-bg border border-ev-border text-ev-text text-sm focus:outline-none focus:border-ev-primary transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ev-text mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-ev-muted absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-ev-bg border border-ev-border text-ev-text text-sm focus:outline-none focus:border-ev-primary transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl bg-ev-primary hover:bg-ev-primaryHover text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 mt-2"
            >
              <span>Create Account & Setup Vehicle</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-ev-muted">
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="text-ev-primary hover:text-ev-dark font-semibold underline underline-offset-4 ml-1"
            >
              Log In
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
