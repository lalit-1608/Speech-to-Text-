import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, RotateCw, CheckCircle2, AlertCircle } from 'lucide-react';

function Login() {
  const [loginInfo, setLoginInfo] = useState({ email: '', password: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });

  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setLoginInfo((prev) => ({ ...prev, [name]: value }));
    setStatus({ type: '', message: '' });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    const { email, password } = loginInfo;
    if (!email || !password) {
      setIsSubmitting(false);
      return setStatus({ type: 'error', message: 'Email and password are required.' });
    }

    try {
      const res = await fetch("http://localhost:8080/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginInfo)
      });

      const data = await res.json();
      const { success, message, jwtToken, name, error } = data;

      if (success && jwtToken) {
        // ✅ Store JWT token for authenticated pages
        localStorage.setItem('jwtToken', jwtToken);
        localStorage.setItem('loggedInUser', name);

        setStatus({ type: 'success', message: message || 'Login successful! Redirecting…' });

        setTimeout(() => navigate('/Home'), 1200);
      } else {
        const msg = error?.details ? error.details[0].message : message;
        setStatus({ type: 'error', message: msg || 'Invalid email or password.' });
      }
    } catch (err) {
      setStatus({ type: 'error', message: err.message || 'Server unreachable. Try again later.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-lime-50 flex items-center justify-center p-4">
      <div className="bg-white border border-gray-200 shadow-2xl rounded-2xl p-8 w-full max-w-md transition-all duration-500 hover:shadow-emerald-200">
        
        <div className="flex flex-col items-center mb-6">
          <LogIn className="w-10 h-10 text-emerald-600 mb-2 animate-pulse" />
          <h1 className="text-3xl font-extrabold text-emerald-700">Welcome Back</h1>
          <p className="text-gray-500 text-sm mt-1">Log in to continue to your dashboard</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          {/* Email Input */}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              name="email"
              placeholder="your@email.com"
              value={loginInfo.email}
              onChange={handleChange}
              disabled={isSubmitting}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
              required
            />
          </div>

          {/* Password Input */}
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <input
              type="password"
              name="password"
              placeholder="••••••••"
              value={loginInfo.password}
              onChange={handleChange}
              disabled={isSubmitting}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
              required
            />
          </div>

          {/* Status Message */}
          {status.message && (
            <div
              className={`flex items-center text-sm p-2 rounded-lg ${
                status.type === 'error'
                  ? 'bg-red-50 text-red-600 border border-red-200'
                  : 'bg-emerald-50 text-emerald-600 border border-emerald-200'
              }`}
            >
              {status.type === 'error' ? (
                <AlertCircle className="w-5 h-5 mr-2" />
              ) : (
                <CheckCircle2 className="w-5 h-5 mr-2" />
              )}
              {status.message}
            </div>
          )}

          {/* Login Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full flex items-center justify-center py-3 px-4 font-semibold text-lg text-white bg-gradient-to-r from-emerald-500 to-lime-400 rounded-lg hover:from-emerald-600 hover:to-lime-500 active:scale-[0.98] shadow-md transition duration-300 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <RotateCw className="w-5 h-5 mr-2 animate-spin" /> Logging In…
              </>
            ) : (
              "Log In"
            )}
          </button>

          {/* Signup Link */}
          <p className="text-center text-gray-600 text-sm mt-2">
            Don’t have an account?{' '}
            <Link to="/signup" className="text-emerald-600 font-semibold hover:text-emerald-700">
              Sign up
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default Login;
