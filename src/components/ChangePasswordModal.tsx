import React, { useState, useEffect, useMemo, useRef } from 'react';
import { supabase } from '../lib/supabaseClient';
import { XMarkIcon, KeyIcon, EyeIcon, EyeOffIcon, CheckIcon, LoadingSpinner } from './icons/Icons';
import { motion, AnimatePresence } from 'framer-motion';
import { PWD_REQUIREMENTS } from '../constants';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail: string;
}

const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ isOpen, onClose, userEmail }) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  
  const [isNewPasswordVisible, setIsNewPasswordVisible] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);

  const passwordStrength = useMemo(() => PWD_REQUIREMENTS.map(req => ({ ...req, met: req.regex.test(newPassword) })), [newPassword]);
  const passwordStrengthScore = useMemo(() => passwordStrength.filter(req => req.met).length, [passwordStrength]);
  const isPasswordStrongEnough = useMemo(() => passwordStrengthScore === PWD_REQUIREMENTS.length, [passwordStrengthScore]);

  useEffect(() => {
    if (isOpen) {
      // Reset state when modal opens
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setError('');
      setMessage('');
      setLoading(false);
      setIsNewPasswordVisible(false);
    }
  }, [isOpen]);
  
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    if (isOpen) {
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);
    }
    
    return () => {
        document.removeEventListener('mousedown', handleClickOutside);
        document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }
    if (!isPasswordStrongEnough) {
      setError("Your new password does not meet all the requirements.");
      return;
    }

    setLoading(true);

    const { data, error: invokeError } = await supabase.functions.invoke('update-password-secure', {
        body: { 
            currentPassword: currentPassword, 
            newPassword: newPassword,
            userEmail: userEmail,
        },
    });

    setLoading(false);

    if (invokeError) {
        // The specific error from the Edge Function is in the `context` property.
        const specificError = invokeError.context?.error || invokeError.message;

        if (specificError.includes("Incorrect current password")) {
          setError("The current password you entered is incorrect.");
        } else if (specificError.includes("non-2xx status code")) {
            // Provide a cleaner fallback message for generic network or server errors.
            setError("Failed to update password. Please try again later.");
        } else {
          setError(specificError);
        }
    } else if (data?.error) { // This handles 2xx responses with an error payload, just in case.
        setError(data.error);
    } else {
        setMessage('Password updated successfully!');
        setTimeout(() => {
            onClose();
        }, 2000);
    }
  };
  
  const getStrengthBarColor = (score: number) => {
    if (score === 0) return "bg-border";
    if (score <= 1) return "bg-red-500";
    if (score <= 2) return "bg-orange-500";
    if (score <= 3) return "bg-yellow-500";
    if (score <= 4) return "bg-lime-500";
    return "bg-green-500";
  };
  
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur z-50 flex items-center justify-center p-4"
      >
        <motion.div
            ref={modalRef}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="bg-card text-card-foreground rounded-lg shadow-2xl p-6 sm:p-8 w-full max-w-md"
        >
          <div className="flex justify-between items-start mb-4">
            <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                    <KeyIcon className="h-5 w-5 text-primary" />
                    Change Password
                </h3>
                <p className="text-sm text-muted-foreground">Update your password securely.</p>
            </div>
            <button onClick={onClose} className="p-2 -mr-2 rounded-full text-muted-foreground hover:bg-accent">
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label htmlFor="current-password" className="block text-sm font-medium text-muted-foreground">Current Password</label>
                <input id="current-password" type="password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} required className="focusable-input mt-1 block w-full px-3 py-2 bg-input border border-border rounded-md shadow-sm" />
            </div>
            
            <div>
                <label htmlFor="new-password" className="block text-sm font-medium text-muted-foreground">New Password</label>
                <div className="relative">
                    <input id="new-password" type={isNewPasswordVisible ? 'text' : 'password'} value={newPassword} onChange={e => setNewPassword(e.target.value)} required className="focusable-input mt-1 block w-full px-3 py-2 bg-input border border-border rounded-md shadow-sm" />
                    <button type="button" onClick={() => setIsNewPasswordVisible(!isNewPasswordVisible)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                        {isNewPasswordVisible ? <EyeOffIcon className="h-5 w-5"/> : <EyeIcon className="h-5 w-5"/>}
                    </button>
                </div>
            </div>

            <AnimatePresence>
                {newPassword.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                    >
                       <div className="flex items-center gap-2 mb-2">
                            <div className="h-1.5 flex-1 bg-muted rounded-full overflow-hidden">
                                <div className={`h-full ${getStrengthBarColor(passwordStrengthScore)} transition-all duration-300`} style={{width: `${(passwordStrengthScore / PWD_REQUIREMENTS.length) * 100}%`}}></div>
                            </div>
                        </div>
                        <ul className="space-y-1 text-xs text-muted-foreground">
                            {passwordStrength.map((req) => (
                                <li key={req.text} className={`flex items-center gap-2 ${req.met ? 'text-green-500' : ''}`}>
                                    {req.met ? <CheckIcon className="h-3 w-3"/> : <XMarkIcon className="h-3 w-3" />}
                                    <span>{req.text}</span>
                                </li>
                            ))}
                        </ul>
                    </motion.div>
                )}
            </AnimatePresence>

             <div>
                <label htmlFor="confirm-password" className="block text-sm font-medium text-muted-foreground">Confirm New Password</label>
                <input id="confirm-password" type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required className="focusable-input mt-1 block w-full px-3 py-2 bg-input border border-border rounded-md shadow-sm" />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}
            {message && <p className="text-sm text-green-500">{message}</p>}
            
            <div className="flex justify-end gap-3 pt-4">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-md text-sm font-medium bg-secondary text-secondary-foreground hover:bg-secondary/80">Cancel</button>
              <button type="submit" disabled={loading} className="px-4 py-2 rounded-md text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 w-36">
                  {loading ? <LoadingSpinner className="h-5 w-5 mx-auto"/> : 'Update Password'}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default ChangePasswordModal;