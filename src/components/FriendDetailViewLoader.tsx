
import React from 'react';
import { motion } from 'framer-motion';

const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
    <div className={`bg-muted/50 rounded-md animate-pulse ${className}`} />
);

const FriendDetailViewLoader: React.FC = () => {
    return (
        <motion.div
            key="friend-detail-loader"
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: 'auto', marginTop: '-0.5rem' }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="pb-4"
            aria-label="Loading friend details..."
        >
            <div className="bg-background/50 p-4 rounded-b-lg space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-muted/30 p-4 rounded-xl space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-8 w-1/2" />
                        <Skeleton className="h-3 w-full" />
                    </div>
                     <div className="bg-muted/30 p-4 rounded-xl space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-8 w-1/2" />
                        <Skeleton className="h-3 w-full" />
                    </div>
                     <div className="bg-muted/30 p-4 rounded-xl space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-8 w-1/2" />
                        <Skeleton className="h-3 w-full" />
                    </div>
                     <div className="bg-muted/30 p-4 rounded-xl space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-8 w-1/2" />
                        <Skeleton className="h-3 w-full" />
                    </div>
                </div>
                <div>
                  <Skeleton className="h-5 w-1/3 mb-2" />
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="flex flex-col items-center justify-center p-2 bg-muted/30 rounded-md space-y-2 h-16">
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-3 w-3/4" />
                      </div>
                    ))}
                  </div>
                </div>
            </div>
        </motion.div>
    );
};

export default FriendDetailViewLoader;
