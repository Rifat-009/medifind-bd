import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export default function AuthPage() {
  const {
    language,
    isLiveSupabase,
    currentUser,
    signIn,
    signUp,
    signInPreview,
    resetPassword,
  } = useApp();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (currentUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">
          {language === 'bn' ? 'আপনি সাইন ইন করেছেন' : 'You are signed in'}
        </h1>
        <p className="text-sm text-slate-600">
          {currentUser.full_name} ({currentUser.email})
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link
            to="/dashboard"
            className="px-5 py-2.5 rounded-lg bg-[#0B63CE] text-white text-sm font-semibold hover:bg-[#094FA6]"
          >
            {language === 'bn' ? 'ড্যাশবোর্ডে যান' : 'Go to Dashboard'}
          </Link>
          {currentUser.role === 'admin' && (
            <Link
              to="/admin"
              className="px-5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50"
            >
              {language === 'bn' ? 'অ্যাডমিন প্যানেল' : 'Admin Console'}
            </Link>
          )}
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      if (mode === 'login') {
        const res = await signIn(email, password);
        if (res.error) setError(res.error);
        else navigate('/dashboard');
      } else if (mode === 'register') {
        const res = await signUp(email, password, fullName, phone);
        if (res.error) {
          setError(res.error);
        } else if (res.needsEmailVerification) {
          setMessage(
            language === 'bn'
              ? 'অ্যাকাউন্ট তৈরি হয়েছে। সাইন ইন করার আগে আপনার ইমেইল ভেরিফাই করুন।'
              : 'Account created. Check your email to verify your address before signing in.'
          );
        } else {
          navigate('/dashboard');
        }
      } else {
        const res = await resetPassword(email, isLiveSupabase ? undefined : password);
        if (res.error) {
          setError(res.error);
        } else {
          setMessage(
            res.message ??
              (language === 'bn' ? 'পাসওয়ার্ড আপডেট হয়েছে।' : 'Password reset requested.')
          );
          if (!isLiveSupabase) {
            setPassword('');
            setMode('login');
          }
        }
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-12">
      <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">
          {mode === 'login'
            ? language === 'bn'
              ? 'সাইন ইন করুন'
              : 'Sign in to MediFind BD'
            : mode === 'register'
            ? language === 'bn'
              ? 'নতুন অ্যাকাউন্ট খুলুন'
              : 'Create an account'
            : language === 'bn'
            ? 'পাসওয়ার্ড রিসেট করুন'
            : 'Reset password'}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {language === 'bn'
            ? 'পছন্দের হাসপাতাল সংরক্ষণ, ব্যক্তিগত রিমাইন্ডার ও সংশোধনী ট্র্যাক করতে অ্যাকাউন্ট ব্যবহার করুন।'
            : 'Save favourite facilities, manage personal reminders, and track your correction submissions.'}
        </p>

        {/* Mode Tabs */}
        <div className="mt-5 flex gap-1 p-1 bg-slate-100 rounded-lg">
          {(['login', 'register', 'reset'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setMode(tab);
                setError(null);
                setMessage(null);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors ${
                mode === tab
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab === 'login'
                ? language === 'bn'
                  ? 'লগ ইন'
                  : 'Sign in'
                : tab === 'register'
                ? language === 'bn'
                  ? 'নিবন্ধন'
                  : 'Register'
                : language === 'bn'
                ? 'রিসেট'
                : 'Reset'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {language === 'bn' ? 'পূর্ণ নাম' : 'Full name'}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={language === 'bn' ? 'যেমন: মো. রাফি আহমেদ' : 'e.g. Rafi Ahmed'}
                  autoComplete="name"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:border-[#0B63CE]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {language === 'bn' ? 'মোবাইল নম্বর (ঐচ্ছিক)' : 'Phone number (optional)'}
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+8801..."
                  autoComplete="tel"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:border-[#0B63CE]"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {language === 'bn' ? 'ইমেইল' : 'Email address'}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              autoComplete="email"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:border-[#0B63CE]"
            />
          </div>

          {(mode !== 'reset' || !isLiveSupabase) && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {mode === 'reset'
                  ? language === 'bn'
                    ? 'নতুন পাসওয়ার্ড'
                    : 'New password'
                  : language === 'bn'
                  ? 'পাসওয়ার্ড'
                  : 'Password'}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className="w-full h-10 pl-3 pr-10 rounded-lg border border-slate-300 text-sm focus:border-[#0B63CE]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {language === 'bn' ? 'কমপক্ষে ৬ অক্ষর।' : 'Minimum 6 characters.'}
              </p>
            </div>
          )}

          {error && <p className="text-xs font-medium text-[#C81E1E]">{error}</p>}
          {message && <p className="text-xs font-medium text-[#0F9D75]">{message}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full h-11 rounded-lg bg-[#0B63CE] hover:bg-[#094FA6] text-white text-sm font-semibold transition-colors disabled:opacity-60"
          >
            {busy
              ? language === 'bn'
                ? 'অপেক্ষা করুন...'
                : 'Please wait...'
              : mode === 'login'
              ? language === 'bn'
                ? 'সাইন ইন'
                : 'Sign in'
              : mode === 'register'
              ? language === 'bn'
                ? 'অ্যাকাউন্ট তৈরি করুন'
                : 'Create account'
              : isLiveSupabase
              ? language === 'bn'
                ? 'রিসেট লিংক পাঠান'
                : 'Send reset link'
              : language === 'bn'
              ? 'পাসওয়ার্ড আপডেট করুন'
              : 'Update password'}
          </button>
        </form>

        {/* Storage & Mode Transparency */}
        {!isLiveSupabase && (
          <div className="mt-8 pt-6 border-t border-slate-200 space-y-3">
            <div className="flex items-start gap-2.5 text-xs text-slate-600 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-[#0F9D75] shrink-0 mt-0.5" />
              <p>
                <strong className="text-slate-900">
                  {language === 'bn' ? 'ব্রাউজার অ্যাকাউন্ট মোড সক্রিয়:' : 'Browser Account Mode Active:'}
                </strong>{' '}
                {language === 'bn'
                  ? 'আপনার পাসওয়ার্ড সল্টেড SHA-256 হ্যাশ দিয়ে এই ব্রাউজারে নিরাপদে সংরক্ষিত থাকে। একাধিক ডিভাইসে ক্লাউড সিঙ্কের জন্য Supabase এনভায়রনমেন্ট ভ্যারিয়েবল যুক্ত করুন।'
                  : 'Register and sign in above right away — passwords are stored locally in this browser as salted SHA-256 hashes (never plain text). Connect Supabase environment variables anytime for cross-device cloud sync and email recovery.'}
              </p>
            </div>
            <p className="text-xs font-medium text-slate-500 pt-1">
              {language === 'bn'
                ? 'নিবন্ধন ছাড়াই দ্রুত প্রিভিউ:'
                : 'Or skip registration with quick guest access:'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  signInPreview('user', fullName || 'Guest Citizen');
                  navigate('/dashboard');
                }}
                className="h-10 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800"
              >
                {language === 'bn' ? 'গেস্ট নাগরিক অ্যাকাউন্ট' : 'Continue as Guest Citizen'}
              </button>
              <button
                type="button"
                onClick={() => {
                  signInPreview('admin', fullName || 'Preview Moderator');
                  navigate('/admin');
                }}
                className="h-10 rounded-lg border border-[#0B63CE] bg-[#EEF5FC] hover:bg-blue-100 text-xs font-semibold text-[#0B63CE]"
              >
                {language === 'bn' ? 'প্রিভিউ অ্যাডমিন কনসোল' : 'Open Preview Admin Console'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
