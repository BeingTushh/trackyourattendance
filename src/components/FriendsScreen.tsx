




import React, { useState, useEffect, useCallback } from 'react';
import type { User } from '@supabase/gotrue-js';
import type { PublicProfile, Friend, FriendRequest, SentRequest, AppData, AttendanceReport } from '../types';
import { dataService } from '../services/dataService';
import { LoadingSpinner, UsersIcon, UserPlusIcon, CheckIcon, XMarkIcon, UserIcon, BellIcon, EllipsisVerticalIcon } from './icons/Icons';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';
import { useDebounce } from '../hooks/useDebounce';
import FriendRequestsModal from './FriendRequestsModal';
import { AnimatePresence, motion } from 'framer-motion';
import ConfirmationModal from './ui/ConfirmationModal';
import FriendDetailView from './FriendDetailView';
import FriendDetailViewLoader from './FriendDetailViewLoader';
import FriendDetailModal from './FriendDetailModal';
import { attendanceService } from '../services/attendanceService';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from './ui/DropdownMenu';

const FriendListItem: React.FC<{
    friend: Friend;
    onRemoveFriend: () => void;
    onViewDetails: () => void;
}> = ({ friend, onRemoveFriend, onViewDetails }) => {
    const [menuOpen, setMenuOpen] = useState(false);
    
    return (
        <div className="flex flex-row items-center justify-between p-3 bg-background rounded-lg gap-4 transition-all">
            <div className="flex items-center gap-3 flex-1">
                <div className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center shrink-0">
                    <UserIcon className="h-6 w-6 text-secondary-foreground" />
                </div>
                <div className="flex-1">
                    <span className="font-medium text-foreground">{friend.username}</span>
                </div>
            </div>
            <div className="flex items-center gap-2">
                <button onClick={onViewDetails} className="px-3 py-1 w-16 text-xs rounded-md bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors">
                    View
                </button>
                <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
                    <DropdownMenuTrigger asChild>
                        <button className="p-2 rounded-full text-muted-foreground hover:bg-accent transition-colors">
                            <EllipsisVerticalIcon className="h-5 w-5"/>
                        </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                        <DropdownMenuItem destructive onClick={onRemoveFriend}>
                            <XMarkIcon className="h-4 w-4 mr-2" />
                            Remove Friend
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </div>
    );
};

interface FriendsScreenProps {
    user: User;
}

type FriendDetails = { app_data: AppData; report: AttendanceReport };

const FriendsScreen: React.FC<FriendsScreenProps> = ({ user }) => {
    const [profile, setProfile] = useState<PublicProfile | null>(null);
    const [friends, setFriends] = useState<Friend[]>([]);
    const [receivedRequests, setReceivedRequests] = useState<FriendRequest[]>([]);
    const [sentRequests, setSentRequests] = useState<SentRequest[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    
    // State for lazy loading
    const [friendDetailsCache, setFriendDetailsCache] = useState<Record<string, FriendDetails | null>>({});
    const [loadingFriendId, setLoadingFriendId] = useState<string | null>(null);
    const [selectedFriendId, setSelectedFriendId] = useState<string | null>(null);
    
    const [isRequestsModalOpen, setIsRequestsModalOpen] = useState(false);
    const [confirmRemoveState, setConfirmRemoveState] = useState<{
        isOpen: boolean;
        friendshipId: string | null;
        friendName: string | null;
    }>({ isOpen: false, friendshipId: null, friendName: null });
    
    const fetchBaseData = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const [userProfile, { friends, receivedRequests, sentRequests }] = await Promise.all([
                dataService.getProfile(user.id),
                dataService.getFriendsAndRequests(user.id)
            ]);
            setProfile(userProfile);
            setFriends(friends);
            setReceivedRequests(receivedRequests);
            setSentRequests(sentRequests);
        } catch (e: any) {
            setError(e.message);
        } finally {
            setIsLoading(false);
        }
    }, [user.id]);

    useEffect(() => {
        fetchBaseData();
    }, [fetchBaseData]);

    const handleViewFriendDetails = async (friendId: string) => {
        // If we already have the data, just show modal
        if (friendDetailsCache[friendId] !== undefined) {
            setSelectedFriendId(friendId);
            return;
        }
        
        // Otherwise, load the data first
        setLoadingFriendId(friendId);
        
        try {
            const appData = await dataService.fetchFriendDetails(friendId);
            if (appData) {
                const report = attendanceService.generateReport(
                    appData.timetable,
                    appData.startDate,
                    appData.customHolidays,
                    appData.attendanceRecords,
                    appData.deletedDefaultHolidays,
                    appData.settings.attendance.includeHolidays,
                    appData.settings.attendance.targetPercentage
                );
                setFriendDetailsCache(prev => ({ ...prev, [friendId]: { app_data: appData, report } }));
                setSelectedFriendId(friendId);
            } else {
                // Cache null if user has no data, to avoid re-fetching
                setFriendDetailsCache(prev => ({ ...prev, [friendId]: null }));
                setSelectedFriendId(friendId);
            }
        } catch (e: any) {
            setError(`Failed to load details for this friend: ${e.message}`);
        } finally {
            setLoadingFriendId(null);
        }
    };

    const handleFriendAction = async (action: () => Promise<void>) => {
        try {
            await action();
            fetchBaseData(); // Refresh all friend data after an action
        } catch (e: any) {
            setError(e.message);
        }
    }
    
    const handleAcceptRequest = (friendshipId: string) => handleFriendAction(() => dataService.updateFriendshipStatus(friendshipId, 'accepted'));
    const handleDeclineRequest = (friendshipId: string) => handleFriendAction(() => dataService.deleteFriendship(friendshipId));
    const handleRemoveFriend = (friendshipId: string) => handleFriendAction(() => dataService.deleteFriendship(friendshipId));
    const handleCancelRequest = (friendshipId: string) => handleFriendAction(() => dataService.deleteFriendship(friendshipId));

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-full">
                <LoadingSpinner className="h-10 w-10 text-primary" />
            </div>
        );
    }

    if (error) {
        return <div className="text-destructive text-center">{error}</div>;
    }

    if (!profile?.username) {
        return (
            <div className="max-w-md mx-auto mt-10 text-center">
                 <Card>
                    <CardHeader>
                        <CardTitle>Set Your Username</CardTitle>
                        <CardDescription>To use the Friends feature, please set a unique username in the <span className="font-semibold text-foreground">Settings</span> page.</CardDescription>
                    </CardHeader>
                </Card>
            </div>
        )
    }

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            <SearchAndAddFriends 
                user={user} 
                friends={friends} 
                receivedRequests={receivedRequests} 
                sentRequests={sentRequests} 
                onFriendAction={fetchBaseData}
                onOpenRequestsModal={() => setIsRequestsModalOpen(true)}
                requestsCount={receivedRequests.length + sentRequests.length}
            />

            <Card>
                <CardHeader>
                    <CardTitle>My Friends ({friends.length})</CardTitle>
                </CardHeader>
                <CardContent>
                    {friends.length > 0 ? (
                         <ul className="space-y-2">
                            {friends.map(friend => {
                                const isLoadingDetails = loadingFriendId === friend.id;
                                const details = friendDetailsCache[friend.id];
                                return (
                                    <li key={friend.id}>
                                        <FriendListItem
                                            friend={friend}
                                            onRemoveFriend={() => setConfirmRemoveState({
                                                isOpen: true,
                                                friendshipId: friend.friendship_id,
                                                friendName: friend.username
                                            })}
                                            onViewDetails={() => handleViewFriendDetails(friend.id)}
                                        />
                                    </li>
                                );
                            })}
                        </ul>
                    ) : (
                        <p className="text-muted-foreground text-center py-4">You haven't added any friends yet. Use the search above to find them!</p>
                    )}
                </CardContent>
            </Card>

            <AnimatePresence>
                {isRequestsModalOpen && (
                    <FriendRequestsModal
                        received={receivedRequests}
                        sent={sentRequests}
                        onAccept={handleAcceptRequest}
                        onDecline={handleDeclineRequest}
                        onCancel={handleCancelRequest}
                        onClose={() => setIsRequestsModalOpen(false)}
                    />
                )}
                
                {selectedFriendId && friendDetailsCache[selectedFriendId] && (
                    <FriendDetailModal
                        friend={{ 
                            ...friends.find(f => f.id === selectedFriendId)!, 
                            ...friendDetailsCache[selectedFriendId]! 
                        }}
                        onClose={() => setSelectedFriendId(null)}
                    />
                )}
                
                {selectedFriendId && friendDetailsCache[selectedFriendId] === null && (
                    <FriendDetailModal
                        friend={{ 
                            ...friends.find(f => f.id === selectedFriendId)!,
                            app_data: null,
                            report: null
                        }}
                        onClose={() => setSelectedFriendId(null)}
                    />
                )}
            </AnimatePresence>
            <ConfirmationModal
                isOpen={confirmRemoveState.isOpen}
                onClose={() => setConfirmRemoveState({ isOpen: false, friendshipId: null, friendName: null })}
                onConfirm={() => {
                    if (confirmRemoveState.friendshipId) {
                        handleRemoveFriend(confirmRemoveState.friendshipId);
                    }
                }}
                title="Remove Friend"
                message={`Are you sure you want to remove ${confirmRemoveState.friendName || 'this friend'}? This action cannot be undone.`}
                confirmText="Yes, Remove"
                cancelText="Cancel"
            />
        </div>
    );
};


const SearchAndAddFriends: React.FC<{ 
    user: User, 
    friends: Friend[], 
    receivedRequests: FriendRequest[], 
    sentRequests: SentRequest[], 
    onFriendAction: () => void,
    onOpenRequestsModal: () => void,
    requestsCount: number
}> = ({ 
    user, 
    friends, 
    receivedRequests, 
    sentRequests, 
    onFriendAction,
    onOpenRequestsModal,
    requestsCount
}) => {
    const [query, setQuery] = useState('');
    const debouncedQuery = useDebounce(query, 300);
    const [results, setResults] = useState<PublicProfile[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [requestStatus, setRequestStatus] = useState<{[key: string]: 'sent' | 'error' | null}>({});

    useEffect(() => {
        if (!debouncedQuery) {
            setResults([]);
            return;
        }
        setLoading(true);
        setError('');
        dataService.searchUsers(debouncedQuery, user.id)
            .then(setResults)
            .catch(e => setError(e.message))
            .finally(() => setLoading(false));
    }, [debouncedQuery, user.id]);

    const handleAddFriend = async (targetUserId: string) => {
        setRequestStatus(prev => ({ ...prev, [targetUserId]: null }));
        try {
            await dataService.sendFriendRequest(user.id, targetUserId);
            setRequestStatus(prev => ({ ...prev, [targetUserId]: 'sent' }));
            setTimeout(onFriendAction, 500);
        } catch(e: any) {
            setRequestStatus(prev => ({ ...prev, [targetUserId]: 'error' }));
        }
    }
    
    const friendIds = new Set(friends.map(f => f.id));
    const receivedRequestIds = new Set(receivedRequests.map(r => r.user.id));
    const sentRequestIds = new Set(sentRequests.map(r => r.user.id));

    return (
        <div>
            <div className="flex items-center justify-between gap-3">
                <div className="flex-grow relative">
                    <input
                        type="text"
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        placeholder="Search for classmates by username..."
                        className="focusable-input w-full px-4 py-3 bg-input border border-border rounded-lg text-lg"
                    />
                </div>
                <button 
                    onClick={onOpenRequestsModal} 
                    className="p-2 rounded-full text-primary hover:bg-primary/10 transition-colors relative shrink-0"
                    aria-label="Friend requests"
                >
                    <BellIcon className="h-6 w-6" />
                    {requestsCount > 0 && (
                        <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-xs rounded-full h-5 w-5 flex items-center justify-center">
                            {requestsCount}
                        </span>
                    )}
                </button>
            </div>
            {loading && <div className="py-4 text-center"><LoadingSpinner className="h-6 w-6 text-primary mx-auto"/></div>}
            {error && <p className="text-destructive text-sm mt-2">{error}</p>}
            {results.length > 0 && !loading && (
                <ul className="space-y-2 mt-4 bg-muted/20 p-4 rounded-lg">
                    {results.map(profile => {
                        const isFriend = friendIds.has(profile.id);
                        const hasReceivedRequest = receivedRequestIds.has(profile.id);
                        const hasSentRequest = sentRequestIds.has(profile.id);
                        const sentStatus = requestStatus[profile.id];
                        
                        let buttonText: React.ReactNode = <><UserPlusIcon className="h-4 w-4"/> Add Friend</>;
                        let isDisabled = false;

                        if (isFriend) { buttonText = 'Already Friends'; isDisabled = true; }
                        else if (hasReceivedRequest) { buttonText = 'Request Pending'; isDisabled = true; }
                        else if (hasSentRequest || sentStatus === 'sent') { buttonText = <><CheckIcon className="h-4 w-4"/> Request Sent</>; isDisabled = true; }

                        return (
                            <li key={profile.id} className="flex items-center justify-between p-2 bg-background rounded-md">
                                <div className="flex items-center gap-3">
                                    <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center">
                                        <UserIcon className="h-5 w-5 text-secondary-foreground" />
                                    </div>
                                    <span className="font-medium">{profile.username}</span>
                                </div>
                                <button 
                                    onClick={() => handleAddFriend(profile.id)} 
                                    disabled={isDisabled}
                                    className="px-3 py-1 text-xs rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed flex items-center gap-2"
                                >
                                    {buttonText}
                                </button>
                            </li>
                        )
                    })}
                </ul>
            )}
        </div>
    );
};

export default FriendsScreen;