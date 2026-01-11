import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { motion } from 'framer-motion';

export const LoginPage: React.FC = () => {
  const { login, signup, loading, error } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoginMode, setIsLoginMode] = useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isLoginMode) {
        await login(email, password);
      } else {
        await signup(email, password);
      }
    } catch (err) {
      // Error is already handled by useAuth and set in the context
      console.error("Authentication failed:", err);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#020617] text-slate-200">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="glass-morphism p-8 rounded-lg shadow-xl w-full max-w-md border border-white/10"
      >
        <h2 className="text-2xl font-bold text-[#00FF41] neon-text mb-6 text-center">
          EcoEcho Ranger Portal
        </h2>
        <p className="text-white/70 text-sm text-center mb-6">
          {isLoginMode ? "Login to access the Forest Command Center." : "Create your Ranger account."}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-white/60 text-sm font-bold mb-2" htmlFor="email">
              Email
            </label>
            <input
              type="email"
              id="email"
              className="shadow appearance-none border border-white/10 rounded w-full py-2 px-3 bg-gray-800 text-white leading-tight focus:outline-none focus:shadow-outline focus:ring-1 focus:ring-[#00FF41]/50"
              placeholder="ranger@eco.echo"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-white/60 text-sm font-bold mb-2" htmlFor="password">
              Password
            </label>
            <input
              type="password"
              id="password"
              className="shadow appearance-none border border-white/10 rounded w-full py-2 px-3 bg-gray-800 text-white leading-tight focus:outline-none focus:shadow-outline focus:ring-1 focus:ring-[#00FF41]/50"
              placeholder="********"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-red-400 text-xs italic text-center"
            >
              {error}
            </motion.p>
          )}

          <div className="flex flex-col gap-3 pt-4">
            <button
              type="submit"
              className="bg-[#00FF41]/20 hover:bg-[#00FF41]/30 text-[#00FF41] font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline transition-all disabled:opacity-50 disabled:cursor-not-allowed border border-[#00FF41]/40"
              disabled={loading}
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-[#00FF41]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Processing...
                </span>
              ) : isLoginMode ? "Login" : "Sign Up"}
            </button>

            <button
              type="button"
              onClick={() => setIsLoginMode(!isLoginMode)}
              className="text-white/50 text-xs hover:text-white transition-colors underline"
            >
              {isLoginMode ? "Need an account? Sign Up" : "Already have an account? Login"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};