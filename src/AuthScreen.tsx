import React, { useState, useEffect, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from './lib/supabaseClient';
import { LoadingSpinner, CheckCircleIcon, XMarkIcon, AtSymbolIcon, UserIcon, KeyIcon, EyeIcon, EyeOffIcon, CheckIcon } from './components/icons/Icons';
import { LeafIcon } from './components/AppSidebar';
import { useDebounce } from './hooks/useDebounce';
import { dataService } from './services/dataService';
import { motion, AnimatePresence } from 'framer-motion';
import { PWD_REQUIREMENTS } from './constants';

const AuthScreen: React.FC = () => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [isNewUser, setIsNewUser] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [usernameError, setUsernameError] = useState('');
  const [identifierError, setIdentifierError] = useState('');

  const passwordStrength = useMemo(() => {
    return PWD_REQUIREMENTS.map(req => ({ ...req, met: req.regex.test(password) }));
  }, [password]);

  const passwordStrengthScore = useMemo(() => {
    return passwordStrength.filter(req => req.met).length;
  }, [passwordStrength]);

  const isPasswordStrongEnough = useMemo(() => passwordStrengthScore === PWD_REQUIREMENTS.length, [passwordStrengthScore]);
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured) {
        setError("Authentication is not configured.");
        return;
    }
    
    setError('');
    setMessage('');
    setUsernameError('');
    setIdentifierError('');
    
    if (isNewUser) {
        // Validate password strength
        if (!isPasswordStrongEnough) {
            setError("Your password does not meet all the requirements.");
            return;
        }
        
        // Validate username format
        const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
        if (!usernameRegex.test(username)) {
            setUsernameError("Username must be 3-20 characters, letters, numbers, or underscores only.");
            setError("Username must be 3-20 characters, letters, numbers, or underscores only.");
            return;
        }
        
        // Check username availability on submit
        setLoading(true);
        try {
            const available = await dataService.checkUsernameAvailability(username.trim());
            if (!available) {
                setUsernameError("This username is already taken. Please choose another one.");
                setError("This username is already taken. Please choose another one.");
                setLoading(false);
                return;
            }
        } catch (err) {
            setUsernameError("Failed to check username availability. Please try again.");
            setError("Failed to check username availability. Please try again.");
            setLoading(false);
            return;
        }
    } else {
        setLoading(true);
    }

    try {
        if (isNewUser) {
            // Sign Up
            const { data, error: signUpError } = await supabase.auth.signUp({
                email: identifier,
                password,
                options: {
                    data: {
                        username: username.trim() // Pass username to be used by DB trigger
                    }
                }
            });
            if (signUpError) throw signUpError;
            if (data.user) {
                // The database trigger now handles profile creation. No client-side call needed.
                setMessage('Account created! Please check your email to confirm your account and sign in.');
            } else {
                 throw new Error("Could not create user account.");
            }
        } else {
            // Sign In
            let finalEmail = identifier;
            const isEmailFormat = /\S+@\S+\.\S+/.test(identifier);

            if (!isEmailFormat) {
                const emailFromUsername = await dataService.getEmailFromUsername(identifier);
                if (emailFromUsername) {
                    finalEmail = emailFromUsername;
                } else {
                    throw new Error("Invalid username or password.");
                }
            }

            const { error: signInError } = await supabase.auth.signInWithPassword({
                email: finalEmail,
                password,
            });
            if (signInError) throw signInError;
            // On successful sign-in, the onAuthStateChange listener in App.tsx
            // will handle hiding this screen and showing the dashboard.
        }
    } catch (e: any) {
        if (e.message.includes("Invalid login credentials")) {
            setIdentifierError("Invalid username or password.");
        } else if (e.message.includes("already be registered")) {
            setIdentifierError("A user with this email is already registered. Please sign in.");
        } else if (e.message.includes("Password should be at least 6 characters")) {
            setError("Password must be at least 8 characters long and meet the requirements.");
        } else if (e.message.includes("duplicate key") || e.message.includes("unique constraint") || e.message.includes("Database error")) {
            setUsernameError("This username is already taken. Please choose a different username.");
        } else if (e.message.toLowerCase().includes("username")) {
            setUsernameError("This username is already taken. Please choose a different username.");
        } else {
            setError(e.message);
        }
    } finally {
        setLoading(false);
    }
  };
  

  const getStrengthBarColor = (score: number) => {
    if (score === 0) return "bg-border";
    if (score <= 1) return "bg-red-500";
    if (score <= 2) return "bg-orange-500";
    if (score <= 3) return "bg-yellow-500";
    if (score <= 4) return "bg-lime-500";
    return "bg-green-500";
  }
  
  const toggleAuthMode = () => {
      setIsNewUser(!isNewUser);
      setError('');
      setMessage('');
      setIdentifier('');
      setPassword('');
      setUsername('');
      setUsernameError('');
      setIdentifierError('');
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-background">
      <div className="max-w-sm w-full">
         <div className="mx-auto bg-gradient-to-b from-card to-muted/20 dark:from-card dark:to-black/20 text-card-foreground p-6 sm:p-8 rounded-xl shadow-lg">
            <div className="flex flex-col items-center justify-center mb-6">
                <LeafIcon className="h-10 w-10 text-primary mb-2" />
                <h2 className="text-2xl sm:text-3xl font-bold text-center">Attendance Tracker</h2>
            </div>
            <p className="text-center text-muted-foreground mb-6">
                {isNewUser ? 'Create your account to get started.' : 'Sign in to access your dashboard.'}
            </p>

            {message ? (
                 <p className="mt-4 text-sm text-center text-green-500 bg-green-500/10 p-3 rounded-md">{message}</p>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Email Field Group */}
                    <div className="relative group">
                        <motion.div 
                            className="relative"
                            animate={identifierError ? {
                                x: [0, -10, 10, -10, 10, 0],
                            } : {}}
                            transition={{ duration: 0.4 }}
                        >
                            <div className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground">
                                {isNewUser ? <AtSymbolIcon/> : <UserIcon/>}
                            </div>
                            <input
                                id="identifier"
                                type={isNewUser ? "email" : "text"}
                                placeholder={isNewUser ? "your@email.com" : "Email or Username"}
                                value={identifier}
                                onChange={(e) => {
                                    setIdentifier(e.target.value);
                                    setIdentifierError('');
                                }}
                                required
                                className={`focusable-input block w-full pl-10 pr-3 py-2 bg-background rounded-md shadow-sm placeholder-muted-foreground focus:outline-none sm:text-sm transition-colors ${
                                    identifierError 
                                        ? 'border-2 border-red-500 focus:border-red-500 focus:ring-red-500' 
                                        : 'border border-input'
                                }`}
                            />
                        </motion.div>
                        {identifierError && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="absolute left-0 top-full mt-1 z-10 px-3 py-2 bg-red-500 text-white text-xs rounded-md shadow-lg"
                            >
                                <div className="absolute -top-1 left-4 w-2 h-2 bg-red-500 transform rotate-45"></div>
                                {identifierError}
                            </motion.div>
                        )}
                    </div>
                    
                    {/* Username Field Group */}
                    {isNewUser && (
                         <div className="relative group">
                            <motion.div 
                                className="relative"
                                animate={usernameError ? {
                                    x: [0, -10, 10, -10, 10, 0],
                                } : {}}
                                transition={{ duration: 0.4 }}
                            >
                                <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground"/>
                                <input
                                    id="username"
                                    type="text"
                                    placeholder="Choose a username"
                                    value={username}
                                    onChange={(e) => {
                                        setUsername(e.target.value);
                                        setUsernameError('');
                                    }}
                                    required
                                    className={`focusable-input block w-full pl-10 pr-3 py-2 bg-background rounded-md shadow-sm placeholder-muted-foreground focus:outline-none sm:text-sm transition-colors ${
                                        usernameError 
                                            ? 'border-2 border-red-500 focus:border-red-500 focus:ring-red-500' 
                                            : 'border border-input'
                                    }`}
                                />
                            </motion.div>
                            {usernameError && (
                                <motion.div
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="absolute left-0 top-full mt-1 z-10 px-3 py-2 bg-red-500 text-white text-xs rounded-md shadow-lg"
                                >
                                    <div className="absolute -top-1 left-4 w-2 h-2 bg-red-500 transform rotate-45"></div>
                                    {usernameError}
                                </motion.div>
                            )}
                        </div>
                    )}

                    {/* Password Field Group */}
                    <div>
                        <div className="relative">
                            <KeyIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground"/>
                            <input
                                id="password"
                                type={isPasswordVisible ? 'text' : 'password'}
                                placeholder="Your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                className="focusable-input block w-full pl-10 pr-10 py-2 bg-background border border-input rounded-md shadow-sm placeholder-muted-foreground focus:outline-none sm:text-sm"
                            />
                            <button type="button" onClick={() => setIsPasswordVisible(!isPasswordVisible)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                               {isPasswordVisible ? <EyeOffIcon className="h-5 w-5"/> : <EyeIcon className="h-5 w-5"/>}
                            </button>
                        </div>

                        <AnimatePresence>
                            {isNewUser && password.length > 0 && (
                                <motion.div
                                    key="password-strength"
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    transition={{ duration: 0.3, ease: 'easeOut' }}
                                    className="overflow-hidden"
                                >
                                    <div className="mt-4">
                                        <div className="flex items-center gap-2 mb-2">
                                            <div className="h-1.5 flex-1 bg-muted rounded-full overflow-hidden">
                                                <div className={`h-full ${getStrengthBarColor(passwordStrengthScore)} transition-all duration-300`} style={{width: `${(passwordStrengthScore / PWD_REQUIREMENTS.length) * 100}%`}}></div>
                                            </div>
                                        </div>
                                        <ul className="space-y-1">
                                            {passwordStrength.map((req) => (
                                                <li key={req.text} className="flex items-center gap-2 text-xs">
                                                    {req.met ? <CheckIcon className="h-3 w-3 text-green-500"/> : <XMarkIcon className="h-3 w-3 text-muted-foreground" />}
                                                    <span className={req.met ? "text-muted-foreground" : "text-foreground"}>{req.text}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    <button
                        type="submit"
                        disabled={loading || !isSupabaseConfigured || (isNewUser && !isPasswordStrongEnough)}
                        className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-base font-medium text-primary-foreground bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed"
                    >
                        {loading ? <LoadingSpinner className="h-5 w-5"/> : (isNewUser ? 'Sign Up' : 'Sign In')}
                    </button>
                </form>
            )}
            <div className="text-center mt-4">
                <button onClick={toggleAuthMode} className="text-sm text-muted-foreground">
                    {isNewUser ? (
                        <>Already have an account? <span className="text-primary font-semibold hover:underline">Sign In</span></>
                    ) : (
                        <>Don't have an account? <span className="text-primary font-semibold hover:underline">Sign Up</span></>
                    )}
                </button>
            </div>
        </div>
      </div>
      <footer className="text-center p-4 text-xs text-muted-foreground mt-8">
          <p>Attendance Tracker | Built with React & Supabase</p>
      </footer>
    </div>
  );
};

export default AuthScreen;