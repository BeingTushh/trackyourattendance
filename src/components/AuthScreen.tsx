import React, { useState, useEffect, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { LoadingSpinner, CheckCircleIcon, XMarkIcon, AtSymbolIcon, UserIcon, KeyIcon, EyeIcon, EyeOffIcon, CheckIcon } from './icons/Icons';
import { LeafIcon } from './AppSidebar';
import { useDebounce } from '../hooks/useDebounce';
import { dataService } from '../services/dataService';
import { motion, AnimatePresence } from 'framer-motion';
import { PWD_REQUIREMENTS } from '../constants';

const AuthScreen: React.FC = () => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [isNewUser, setIsNewUser] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');

  const passwordStrength = useMemo(() => {
    return PWD_REQUIREMENTS.map(req => ({ ...req, met: req.regex.test(password) }));
  }, [password]);

  const passwordStrengthScore = useMemo(() => {
    return passwordStrength.filter(req => req.met).length;
  }, [passwordStrength]);

  const isPasswordStrongEnough = useMemo(() => passwordStrengthScore === PWD_REQUIREMENTS.length, [passwordStrengthScore]);

  // Username validation function - will be called only when the Sign Up button is clicked
  // Server-side validation only - no client-side username checking
  const checkUsername = async (usernameToCheck: string) => {
    if (!usernameToCheck) {
      return false;
    }
    
    const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
    if (!usernameRegex.test(usernameToCheck)) {
      return false;
    }
    
    try {
      const available = await dataService.checkUsernameAvailability(usernameToCheck);
      return available;
    } catch (error) {
      return false;
    }
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured) {
        setError("Authentication is not configured.");
        return;
    }
    
    setError('');
    setMessage('');
    
    if (isNewUser) {
        // Validate password strength
        if (!isPasswordStrongEnough) {
            setError("Your password does not meet all the requirements.");
            return;
        }
        
        // Basic format validation for username
        const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
        if (!usernameRegex.test(username)) {
            setError("Username must be 3-20 characters, letters, numbers, or underscores only.");
            return;
        }
    }
    
    setLoading(true);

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
            setError("Invalid username or password.");
        } else if (e.message.includes("already be registered")) {
            setError("A user with this email is already registered. Please sign in.");
        } else if (e.message.includes("Password should be at least 6 characters")) {
            setError("Password must be at least 8 characters long and meet the requirements.");
        } else if (e.message.includes("duplicate key value violates unique constraint")) {
            setUsernameStatus('taken');
            setError("username is already taken");
        } else {
            setError("Could not complete signup. Please try again.");
        }
    } finally {
        setLoading(false);
    }
  };
  
  const UsernameStatusIndicator = () => {
      if (usernameStatus === 'checking') return <LoadingSpinner className="h-4 w-4 text-muted-foreground"/>;
      if (usernameStatus === 'available') return <CheckCircleIcon className="h-5 w-5 text-green-500" />;
      if (usernameStatus === 'taken' || usernameStatus === 'invalid') return <XMarkIcon className="h-5 w-5 text-destructive" />;
      return null;
  }
  
  const getUsernameMessage = () => {
    if (usernameStatus === 'taken') return <p className="text-xs text-destructive mt-1 h-5 flex items-center">Username is already taken.</p>;
    if (usernameStatus === 'invalid') return <p className="text-xs text-destructive mt-1 h-5 flex items-center">3-20 characters, letters, numbers, or underscores only.</p>;
    return <div className="mt-1 h-5"></div>; // Placeholder for layout stability
  }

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
      setUsernameStatus('idle');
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
                    <div>
                        <div className="relative">
                            <div className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground">
                                {isNewUser ? <AtSymbolIcon/> : <UserIcon/>}
                            </div>
                            <input
                                id="identifier"
                                type={isNewUser ? "email" : "text"}
                                placeholder={isNewUser ? "your@email.com" : "Email or Username"}
                                value={identifier}
                                onChange={(e) => setIdentifier(e.target.value)}
                                required
                                className="focusable-input block w-full pl-10 pr-3 py-2 bg-background border border-input rounded-md shadow-sm placeholder-muted-foreground focus:outline-none sm:text-sm"
                            />
                        </div>
                        {isNewUser && <div className="mt-1 h-5" />}
                    </div>
                    
                    {/* Username Field Group */}
                    {isNewUser && (
                         <div>
                            <div className="relative">
                                <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground"/>
                                <input
                                    id="username"
                                    type="text"
                                    placeholder="Choose a username"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    required
                                    className="focusable-input block w-full pl-10 pr-3 py-2 bg-background border border-input rounded-md shadow-sm placeholder-muted-foreground focus:outline-none sm:text-sm"
                                />
                            </div>
                            {usernameStatus === 'taken' && <p className="text-xs text-destructive mt-1 h-5 flex items-center">Username is already taken.</p>}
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
                        disabled={loading || !isSupabaseConfigured || (isNewUser && (!isPasswordStrongEnough || usernameStatus !== 'available'))}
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
            {error && <p className="mt-4 text-sm text-center text-destructive">{error}</p>}
        </div>
      </div>
      <footer className="text-center p-4 text-xs text-muted-foreground mt-8">
          <p>Attendance Tracker | Built with React & Supabase</p>
      </footer>
    </div>
  );
};

export default AuthScreen;