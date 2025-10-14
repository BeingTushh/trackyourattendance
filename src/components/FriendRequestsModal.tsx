



import React, { useEffect, useRef } from 'react';
import type { FriendRequest, SentRequest } from '../types';
import { XMarkIcon, BellIcon, UserIcon, CheckIcon } from './icons/Icons';
import { motion } from 'framer-motion';

interface FriendRequestsModalProps {
    onClose: () => void;
    received: FriendRequest[];
    sent: SentRequest[];
    onAccept: (id: string) => void;
    onDecline: (id: string) => void;
    onCancel: (id: string) => void;
}

const FriendRequestsModal: React.FC<FriendRequestsModalProps> = ({
    onClose,
    received,
    sent,
    onAccept,
    onDecline,
    onCancel,
}) => {
    const modalRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [onClose]);

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur z-50 flex items-center justify-center p-4"
            onClick={onClose}
        >
            <motion.div
                ref={modalRef}
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                className="bg-card text-card-foreground rounded-lg shadow-2xl p-6 sm:p-8 w-full max-w-lg flex flex-col"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-bold flex items-center gap-3">
                        <BellIcon className="h-6 w-6 text-primary"/>
                        Friend Requests
                    </h3>
                    <button onClick={onClose} className="p-2 -mr-2 rounded-full text-muted-foreground hover:bg-accent">
                        <XMarkIcon className="h-5 w-5" />
                    </button>
                </div>
                
                <div className="flex-grow overflow-y-auto max-h-[70vh] pr-4 -mr-4 space-y-6">
                    {received.length > 0 && (
                        <div>
                            <h4 className="text-lg font-semibold text-foreground mb-3 sticky top-0 bg-card py-2 -my-2">Received Requests ({received.length})</h4>
                            <ul className="space-y-2 mt-2">
                                {received.map(req => (
                                    <li key={req.friendship_id} className="flex items-center justify-between p-2 bg-background/50 rounded-md">
                                        <div className="flex items-center gap-3">
                                            <div className="h-9 w-9 rounded-full bg-secondary flex items-center justify-center shrink-0">
                                                <UserIcon className="h-5 w-5 text-secondary-foreground" />
                                            </div>
                                            <span className="font-medium text-sm">{req.user.username}</span>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <button onClick={() => onAccept(req.friendship_id)} className="p-2 rounded-full text-chart-2 hover:bg-chart-2/10 transition-colors" aria-label={`Accept friend request from ${req.user.username}`}>
                                                <CheckIcon className="h-5 w-5"/>
                                            </button>
                                            <button onClick={() => onDecline(req.friendship_id)} className="p-2 rounded-full text-destructive hover:bg-destructive/10 transition-colors" aria-label={`Decline friend request from ${req.user.username}`}>
                                                <XMarkIcon className="h-5 w-5"/>
                                            </button>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {sent.length > 0 && (
                         <div>
                            <h4 className="text-lg font-semibold text-foreground mb-3 sticky top-0 bg-card py-2 -my-2">Sent Requests ({sent.length})</h4>
                            <ul className="space-y-2 mt-2">
                               {sent.map(req => (
                                    <li key={req.friendship_id} className="flex items-center justify-between p-2 bg-background/50 rounded-md">
                                        <div className="flex items-center gap-3">
                                            <div className="h-9 w-9 rounded-full bg-secondary flex items-center justify-center shrink-0">
                                                <UserIcon className="h-5 w-5 text-secondary-foreground" />
                                            </div>
                                            <span className="font-medium text-sm">{req.user.username}</span>
                                        </div>
                                        <button onClick={() => onCancel(req.friendship_id)} className="px-3 py-1 text-xs rounded-md bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors">
                                            Cancel
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {received.length === 0 && sent.length === 0 && (
                        <p className="text-center text-muted-foreground py-10">No pending friend requests.</p>
                    )}
                </div>
            </motion.div>
        </motion.div>
    );
};

export default FriendRequestsModal;