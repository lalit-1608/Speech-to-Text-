import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { RotateCw } from 'lucide-react';

function Signup() {
  const [signupInfo, setSignupInfo] = useState({ name: '', email: '', password: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });

  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setSignupInfo(prev => ({ ...prev, [name]: value }));
    setStatus({ type: '', message: '' });
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    const { name, email, password } = signupInfo;
    if (!name || !email || !password) {
      setIsSubmitting(false);
      return setStatus({ type: 'error', message: 'All fields are required.' });
    }

    try {
      const res = await fetch("http://localhost:8080/api/v1/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(signupInfo)
      });

      const data = await res.json();
      const { success, message, jwtToken } = data;

      if (success && jwtToken) {
        localStorage.setItem('jwtToken', jwtToken);
        localStorage.setItem('loggedInUser', name);
        setStatus({ type: 'success', message: message || 'Signup successful! Redirecting…' });
        setTimeout(() => navigate('/home'), 1200);
      } else {
        // Existing user
        setStatus({ type: 'error', message: message || 'User already exists. Redirecting to login…' });
        setTimeout(() => navigate('/login'), 1500);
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
        <h1 className="text-3xl font-extrabold text-emerald-700 text-center mb-4">Sign Up</h1>

        {status.message && (
          <div className={`flex items-center text-sm p-2 rounded-lg mb-4 ${
            status.type === 'error'
              ? 'bg-red-50 text-red-600 border border-red-200'
              : 'bg-emerald-50 text-emerald-600 border border-emerald-200'
          }`}>
            {status.type === 'error' ? '⚠️' : '✅'} {status.message}
          </div>
        )}

        <form onSubmit={handleSignup} className="space-y-5">
          <input
            type="text"
            name="name"
            placeholder="Name"
            value={signupInfo.name}
            onChange={handleChange}
            disabled={isSubmitting}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
            required
          />
          <input
            type="email"
            name="email"
            placeholder="Email"
            value={signupInfo.email}
            onChange={handleChange}
            disabled={isSubmitting}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
            required
          />
          <input
            type="password"
            name="password"
            placeholder="Password"
            value={signupInfo.password}
            onChange={handleChange}
            disabled={isSubmitting}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
            required
          />

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full flex items-center justify-center py-3 px-4 font-semibold text-lg text-white bg-gradient-to-r from-emerald-500 to-lime-400 rounded-lg hover:from-emerald-600 hover:to-lime-500 active:scale-[0.98] shadow-md transition duration-300 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <RotateCw className="w-5 h-5 mr-2 animate-spin" /> Signing Up…
              </>
            ) : (
              "Sign Up"
            )}
          </button>

          <p className="text-center text-gray-600 text-sm mt-2">
            Already have an account?{' '}
            <Link to="/login" className="text-emerald-600 font-semibold hover:text-emerald-700">
              Login
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default Signup;
