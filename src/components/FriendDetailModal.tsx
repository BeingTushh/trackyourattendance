import React, { useRef, useEffect } from 'react';
import type { EnrichedFriend } from '../types';
import { motion } from 'framer-motion';
import { XMarkIcon, UserIcon } from './icons/Icons';
import FriendDetailView from './FriendDetailView';

interface FriendDetailModalProps {
    friend: EnrichedFriend;
    onClose: () => void;
}

const FriendDetailModal: React.FC<FriendDetailModalProps> = ({ friend, onClose }) => {
    const modalRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        // Add no-scroll class to body when modal is open
        document.body.classList.add('overflow-hidden');
        document.addEventListener('keydown', handleKeyDown);
        
        return () => {
            // Remove no-scroll class when modal is closed
            document.body.classList.remove('overflow-hidden');
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [onClose]);

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 sm:p-6"
            onClick={onClose}
        >
            <motion.div
                ref={modalRef}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="bg-card text-card-foreground rounded-lg shadow-2xl w-full max-w-3xl flex flex-col"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex justify-between items-center p-4 sm:p-6">
                    <h3 className="text-xl font-bold flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center shrink-0">
                            <UserIcon className="h-5 w-5 text-secondary-foreground" />
                        </div>
                        {friend.username}'s Attendance
                    </h3>
                    <button 
                        onClick={onClose} 
                        className="p-2 rounded-full text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                        aria-label="Close modal"
                    >
                        <XMarkIcon className="h-5 w-5" />
                    </button>
                </div>
                
                <div className="flex-grow overflow-y-auto max-h-[70vh] p-4 sm:p-6">
                    {friend.app_data ? (
                        <FriendDetailView friend={friend} />
                    ) : (
                        <div className="text-center py-12 text-muted-foreground">
                            <p>This user has not set up their attendance tracker yet.</p>
                        </div>
                    )}
                </div>
            </motion.div>
        </motion.div>
    );
};

export default FriendDetailModal;