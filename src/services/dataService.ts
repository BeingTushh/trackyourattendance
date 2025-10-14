
import { supabase } from '../lib/supabaseClient';
import type { AppData, AppDataSerializable, CustomHoliday, SettingsData, Friend, FriendRequest, PublicProfile, SentRequest, Json, Database } from '../types';
import { attendanceService } from './attendanceService';

const defaultSettings: SettingsData = {
  theme: 'dark',
  notifications: {
    enabled: false,
    time: '17:00',
  },
  attendance: {
    targetPercentage: 75,
    includeHolidays: true,
    lowAttendanceWarning: {
      enabled: true,
      percentage: 80,
    }
  }
};

const parseLoadedData = (jsonData: AppDataSerializable | null): AppData | null => {
  try {
    if (jsonData === null) {
      return null;
    }

    if (!jsonData.timetable || !jsonData.startDate || !jsonData.endDate) {
      return null;
    }
    
    const customHolidays: CustomHoliday[] = (jsonData.customHolidays || []).map((h) => {
      return { name: h.name, date: new Date(h.date) };
    });

    // Deep merge settings to ensure all nested properties from defaults are present
    const loadedSettings: SettingsData = {
      ...defaultSettings,
      ...(jsonData.settings || {}),
      notifications: {
        ...defaultSettings.notifications,
        ...(jsonData.settings?.notifications || {}),
      },
      attendance: {
        ...defaultSettings.attendance,
        ...(jsonData.settings?.attendance || {}),
        lowAttendanceWarning: {
          ...defaultSettings.attendance.lowAttendanceWarning,
          ...(jsonData.settings?.attendance?.lowAttendanceWarning || {}),
        }
      },
    };
    
    return {
        timetable: jsonData.timetable,
        startDate: new Date(jsonData.startDate),
        endDate: new Date(jsonData.endDate),
        customHolidays,
        attendanceRecords: jsonData.attendanceRecords || [],
        deletedDefaultHolidays: jsonData.deletedDefaultHolidays || [],
        settings: loadedSettings,
    };
  } catch (error) {
    console.error('Error parsing loaded data:', error);
    return null;
  }
};


const fetchData = async (userId: string): Promise<AppData | null> => {
    const { data, error } = await supabase
        .from('profiles')
        .select('app_data')
        .eq('id', userId)
        .single();

    if (error && error.code !== 'PGRST116') throw new Error(error.message);
    if (data?.app_data) return parseLoadedData(data.app_data as AppDataSerializable | null);
    return null;
};

const saveData = async (userId: string, appData: AppData): Promise<void> => {
    const dataToStore: AppDataSerializable = {
      timetable: appData.timetable,
      startDate: appData.startDate.toISOString(),
      endDate: appData.endDate.toISOString(),
      customHolidays: appData.customHolidays.map(h => ({ name: h.name, date: h.date.toISOString() })),
      attendanceRecords: appData.attendanceRecords,
      deletedDefaultHolidays: appData.deletedDefaultHolidays,
      settings: appData.settings,
    };

    const { error } = await supabase.from('profiles').update({
        app_data: dataToStore,
        updated_at: new Date().toISOString()
    }).eq('id', userId);

    if (error) throw new Error(error.message);
};

const clearData = async (userId: string): Promise<void> => {
     const { error } = await supabase.from('profiles').update({
        app_data: null, 
        updated_at: new Date().toISOString()
     }).eq('id', userId);
     if (error) throw new Error(error.message);
};

// --- Friends Feature Functions ---

const getProfile = async (userId: string): Promise<PublicProfile | null> => {
    const { data, error } = await supabase
        .from('profiles')
        .select('id, username')
        .eq('id', userId)
        .single();
    if (error && error.code !== 'PGRST116') throw new Error(error.message);
    return data;
}

const updateUsername = async (userId: string, username: string): Promise<void> => {
    const { error } = await supabase
        .from('profiles')
        .update({ 
            username, 
            updated_at: new Date().toISOString() 
        })
        .eq('id', userId);
        
    if (error) throw new Error(error.message);
}

const searchUsers = async (query: string, currentUserId: string): Promise<PublicProfile[]> => {
    const { data, error } = await supabase
        .from('profiles')
        .select('id, username')
        .ilike('username', `${query}%`)
        .not('id', 'eq', currentUserId)
        .limit(10);
    if (error) throw new Error(error.message);
    return data?.filter(p => p.username) ?? [];
}

/*
IMPORTANT: This update requires a change to your Supabase database function for performance.
Please run the SQL query below in your Supabase project's SQL Editor to apply the change.

-- COPY THE SQL BELOW AND RUN IT IN YOUR SUPABASE PROJECT'S SQL EDITOR --

CREATE OR REPLACE FUNCTION get_my_friends_and_requests()
RETURNS TABLE(
  friendship_id uuid,
  friend_id uuid,
  friend_username text,
  status text,
  type text,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    f.id as friendship_id,
    p.id as friend_id,
    p.username as friend_username,
    f.status::text,
    CASE
      WHEN f.status = 'accepted' THEN 'friend'::text
      WHEN f.user_one_id = auth.uid() AND f.status = 'pending' THEN 'sent_request'::text
      ELSE 'received_request'::text
    END as type,
    f.created_at
  FROM friendships f
  JOIN profiles p ON p.id = (
    CASE
      WHEN f.user_one_id = auth.uid() THEN f.user_two_id
      ELSE f.user_one_id
    END
  )
  WHERE auth.uid() = f.user_one_id OR auth.uid() = f.user_two_id;
END;
$$;
*/
const getFriendsAndRequests = async (userId: string): Promise<{ friends: Friend[], receivedRequests: FriendRequest[], sentRequests: SentRequest[] }> => {
    const { data, error } = await supabase.rpc('get_my_friends_and_requests');
    if (error) throw new Error(error.message);

    const friends: Friend[] = [];
    const receivedRequests: FriendRequest[] = [];
    const sentRequests: SentRequest[] = [];

    if (!data) return { friends, receivedRequests, sentRequests };

    const rpcData = data as unknown as Database['public']['Functions']['get_my_friends_and_requests']['Returns'];

    for (const item of rpcData) {
        const profile: PublicProfile = { id: item.friend_id, username: item.friend_username };
        switch(item.type) {
            case 'friend':
                friends.push({ ...profile, friendship_id: item.friendship_id });
                break;
            case 'received_request':
                receivedRequests.push({ friendship_id: item.friendship_id, user: profile, created_at: item.created_at });
                break;
            case 'sent_request':
                sentRequests.push({ friendship_id: item.friendship_id, user: profile, created_at: item.created_at });
                break;
        }
    }
    return { friends, receivedRequests, sentRequests };
}

const fetchFriendDetails = async (friendId: string): Promise<AppData | null> => {
    const { data, error } = await supabase
        .from('profiles')
        .select('app_data')
        .eq('id', friendId)
        .single();
    if (error && error.code !== 'PGRST116') throw new Error(error.message);
    if (data?.app_data) return parseLoadedData(data.app_data as AppDataSerializable | null);
    return null;
};


const sendFriendRequest = async (fromUserId: string, toUserId: string): Promise<void> => {
    const { error } = await supabase.from('friendships').insert({
        user_one_id: fromUserId,
        user_two_id: toUserId,
        status: 'pending'
    });
    if (error) throw new Error(error.message);
}

const updateFriendshipStatus = async (friendshipId: string, status: 'accepted' | 'blocked'): Promise<void> => {
    const { error } = await supabase
        .from('friendships')
        .update({ status })
        .eq('id', friendshipId);
    if (error) throw new Error(error.message);
}

const deleteFriendship = async (friendshipId: string): Promise<void> => {
    const { error } = await supabase
        .from('friendships')
        .delete()
        .eq('id', friendshipId);
    if (error) throw new Error(error.message);
}

const checkUsernameAvailability = async (username: string): Promise<boolean> => {
    const { data, error } = await supabase
        .from('profiles')
        .select('username')
        .eq('username', username)
        .single();
    
    if (error && error.code === 'PGRST116') { // 'PGRST116' means no rows found, which is good.
        return true;
    }
    if (error) {
        throw error;
    }
    // If data is not null, a profile was found, so the name is taken.
    return !data;
};

const userExists = async (email: string): Promise<boolean> => {
    const { data, error } = await supabase.rpc('user_exists', {
        email_to_check: email
    });

    if (error) {
        console.error("Error checking user existence:", error.message);
        throw new Error(error.message);
    }

    if (typeof data !== 'boolean') {
        const errorMessage = "Received an invalid response from the server.";
        console.error(errorMessage, data);
        throw new Error(errorMessage);
    }

    return data;
};

const getEmailFromUsername = async (username: string): Promise<string | null> => {
    const { data, error } = await supabase.rpc('get_email_from_username', { p_username: username });
    
    if (error) {
        console.error("Error fetching email for username:", error.message);
        return null;
    }

    return data;
};


export const dataService = {
  fetchData,
  saveData,
  clearData,
  parseLoadedData,
  // Auth & Profile
  getProfile,
  updateUsername,
  checkUsernameAvailability,
  userExists,
  getEmailFromUsername,
  // Friends
  searchUsers,
  getFriendsAndRequests,
  sendFriendRequest,
  updateFriendshipStatus,
  deleteFriendship,
  fetchFriendDetails,
};
