import React, { useState, useEffect, useCallback } from 'react';
import { User, Sun, Moon, Settings, Zap, Shield, Bell, RotateCw } from 'lucide-react'; 

// --- CONFIGURATION ---
const API_URL = 'http://localhost:8080/api/v1';

// Retrieve JWT token from localStorage
const getAuthToken = () => localStorage.getItem('jwtToken');

const apiClient = {
    fetchUserData: async () => {
        const token = getAuthToken();
        if (!token) throw new Error('Authentication token missing. Please log in.');

        try {
            const response = await fetch(`${API_URL}/profile`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.status === 401 || response.status === 403)
                throw new Error('Session expired or unauthorized access.');
            if (!response.ok) {
                const errorBody = await response.json().catch(() => ({ message: 'Server error' }));
                throw new Error(`Failed to fetch user data: ${errorBody.message}`);
            }

            return await response.json();
        } catch (error) {
            console.error("API Error fetching user data:", error);
            throw error;
        }
    },

    updatePreferences: async (prefs) => {
        const token = getAuthToken();
        if (!token) return false;

        try {
            const response = await fetch(`${API_URL}/profile/preferences`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(prefs)
            });
            if (!response.ok) throw new Error('Failed to save preferences');
            return true;
        } catch (error) {
            console.error("API Error saving preferences:", error);
            return false;
        }
    }
};

// --- Utility Functions ---
const getInitialMode = () => {
    if (typeof window !== 'undefined' && window.localStorage) {
        const storedPrefs = window.localStorage.getItem('theme');
        if (storedPrefs) return storedPrefs === 'dark';
        return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false; 
};

// Tailwind class helpers
const getClassNames = (color) => ({
    text: `text-${color}-600 dark:text-${color}-400`,
    bg: `bg-${color}-500 hover:bg-${color}-600`,
    ring: `ring-${color}-500`,
    border: `border-${color}-400 text-${color}-600`,
});
const colorMap = { emerald: 'bg-emerald-500 hover:ring-emerald-500 ring-emerald-500', blue: 'bg-blue-500 hover:ring-blue-500 ring-blue-500', purple: 'bg-purple-500 hover:ring-purple-500 ring-purple-500' };
const colorClasses = { emerald: getClassNames('emerald'), blue: getClassNames('blue'), purple: getClassNames('purple') };

const DarkModeToggle = ({ isDark, toggleDark }) => (
    <button
        onClick={toggleDark}
        className="flex items-center justify-center p-3 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-white hover:ring-2 hover:ring-emerald-500 transition duration-200 shadow-md"
        title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
    >
        {isDark ? <Sun className="w-6 h-6 text-yellow-400" /> : <Moon className="w-6 h-6 text-gray-700" />}
        <span className="ml-3 font-semibold hidden sm:inline">{isDark ? "Light Mode" : "Dark Mode"}</span>
    </button>
);

// --- Main Component ---
const ProfilePage = ({ isDark, toggleDark }) => {
    const [userData, setUserData] = useState(null);
    const [preferences, setPreferences] = useState(null); 
    const [isLoading, setIsLoading] = useState(true);
    const [fetchError, setFetchError] = useState(null);

    const defaultPreferences = { 
        accentColor: 'emerald', 
        notifications: { securityEmail: true, marketingPromo: false, inAppReminder: true }
    };

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            setFetchError(null);
            try {
                const data = await apiClient.fetchUserData();
                setUserData(data);
                setPreferences(data.preferences || defaultPreferences);
            } catch (error) {
                setFetchError(error.message);
                setUserData(null);
                setPreferences(defaultPreferences);
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, []);

    const handlePreferenceChange = useCallback(async (key, value) => {
        const currentPrefs = preferences || defaultPreferences;
        const newPrefs = { ...currentPrefs };
        if (key === 'accentColor') newPrefs.accentColor = value;
        else if (key in newPrefs.notifications) newPrefs.notifications[key] = value;

        setPreferences(newPrefs);
        const success = await apiClient.updatePreferences(newPrefs);
        if (!success) setFetchError("Failed to save preferences. Try refreshing.");
    }, [preferences]);

    useEffect(() => {
        if (preferences?.accentColor) console.log(`Applying theme color: ${preferences.accentColor}`);
    }, [preferences]);

    if (isLoading) {
        return (
            <div className="w-full max-w-4xl text-center dark:text-white p-10 bg-white dark:bg-gray-800 rounded-2xl shadow-xl">
                <RotateCw className="w-8 h-8 animate-spin text-emerald-500 mx-auto mb-4" />
                <p>Loading Profile Data...</p>
            </div>
        );
    }

    if (fetchError || !userData) {
        return (
            <div className="w-full max-w-xl text-center p-8 rounded-2xl shadow-xl bg-red-50 dark:bg-red-900 border border-red-400 dark:border-red-600 space-y-4">
                <Zap className="w-10 h-10 text-red-600 dark:text-red-300 mx-auto" />
                <h2 className="text-2xl font-bold text-red-800 dark:text-red-200">Access Denied</h2>
                <p className="text-red-700 dark:text-red-300">{fetchError || "Could not retrieve user data. Please log in."}</p>
                <div className="text-sm text-red-600 dark:text-red-400 pt-2 border-t border-red-200 dark:border-red-700">
                    *A valid JWT token must be sent with the request.*
                </div>
            </div>
        );
    }

    const accentColorClass = preferences.accentColor;
    const accentClasses = colorClasses[accentColorClass];

    return (
        <div className="w-full max-w-4xl bg-white dark:bg-gray-800 p-6 sm:p-8 rounded-2xl shadow-xl space-y-8 transition-colors duration-300">
            <h2 className={`text-3xl font-extrabold text-gray-800 dark:text-white flex items-center border-b pb-4 border-gray-200 dark:border-gray-700`}>
                <Settings className={`w-7 h-7 mr-3 ${accentClasses.text}`} /> User Settings & Profile
            </h2>

            {/* Profile Info */}
            <div className="space-y-4 p-4 border border-gray-200 dark:border-gray-700 rounded-xl">
                <h3 className="text-xl font-semibold text-gray-800 dark:text-white flex items-center">
                    <User className={`w-5 h-5 mr-2 ${accentClasses.text}`} /> Account Information
                </h3>
                <div className="space-y-2 text-gray-700 dark:text-gray-300">
                    <p><strong>Name:</strong> <span className="font-semibold">{userData.name}</span></p>
                    <p><strong>User ID:</strong> {userData._id}</p>
                    <p><strong>Email:</strong> {userData.email}</p>
                    <p><strong>Subscription Tier:</strong> {userData.subscriptionTier}</p>
                </div>

                {/* Usage Statistics */}
                <div className="flex justify-around text-center mt-4 pt-4 border-t dark:border-gray-700">
                    <div>
                        <p className="text-3xl font-bold text-gray-800 dark:text-white">{userData.recordingsCount || 0}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Total Recordings</p>
                    </div>
                    <div>
                        <p className={`text-3xl font-bold ${accentClasses.text}`}>{userData.minutesRemaining}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Time Remaining</p>
                    </div>
                </div>
            </div>

            {/* Appearance Settings */}
            <div className="space-y-4 p-4 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-900">
                <h3 className="text-xl font-semibold text-gray-800 dark:text-white flex items-center">
                    <Settings className={`w-5 h-5 mr-2 ${accentClasses.text}`} /> Appearance
                </h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm">Customize the look and feel of your application.</p>
                <DarkModeToggle isDark={isDark} toggleDark={toggleDark} />
                <div className="mt-6">
                    <h4 className="font-medium text-gray-700 dark:text-gray-300 mb-2">Accent Color</h4>
                    <div className="flex space-x-3">
                        {['emerald', 'blue', 'purple'].map(color => {
                            const classes = colorClasses[color];
                            const bgClass = colorMap[color].split(' ')[0];
                            return (
                                <button
                                    key={color}
                                    onClick={() => handlePreferenceChange('accentColor', color)}
                                    className={`w-8 h-8 rounded-full ${bgClass} ${preferences.accentColor === color
                                        ? `ring-2 ring-offset-2 ${classes.ring} dark:ring-offset-gray-800`
                                        : `hover:ring-2 hover:ring-offset-2 ${classes.ring} dark:hover:ring-offset-gray-800`
                                    }`}
                                    title={color.charAt(0).toUpperCase() + color.slice(1)}
                                />
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Notification Settings */}
            <div className="space-y-4 p-4 border border-gray-200 dark:border-gray-700 rounded-xl">
                <h3 className="text-xl font-semibold text-gray-800 dark:text-white flex items-center">
                    <Bell className={`w-5 h-5 mr-2 ${accentClasses.text}`} /> Notification Settings
                </h3>
                <div className="space-y-3">
                    {Object.entries(preferences.notifications).map(([key, value]) => (
                        <div key={key} className="flex items-center justify-between">
                            <label htmlFor={key} className="text-gray-700 dark:text-gray-300">{key.replace(/([A-Z])/g, ' $1')}</label>
                            <input
                                type="checkbox"
                                id={key}
                                checked={value}
                                onChange={e => handlePreferenceChange(key, e.target.checked)}
                                className={`h-4 w-4 ${accentClasses.text} rounded focus:ring-emerald-500`}
                            />
                        </div>
                    ))}
                </div>
            </div>

            {/* Security Log */}
            <div className="space-y-4 p-4 border border-gray-200 dark:border-gray-700 rounded-xl bg-red-50 dark:bg-gray-900/50">
                <h3 className="text-xl font-semibold text-gray-800 dark:text-white flex items-center">
                    <Shield className="w-5 h-5 mr-2 text-red-600" /> Security Log
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">Review your recent account activity.</p>
                <ul className="divide-y divide-gray-200 dark:divide-gray-700 text-sm">
                    {userData.activityLog.map((log, idx) => (
                        <li key={idx} className="flex justify-between py-2">
                            <span>{log.action}</span>
                            <span className="text-gray-500 dark:text-gray-400">{log.timestamp}</span>
                        </li>
                    ))}
                </ul>
                <button className="text-sm text-red-600 dark:text-red-400 font-semibold hover:underline">
                    Log out of all devices
                </button>
            </div>

            {/* Account Actions */}
            <div className="space-y-4 p-4 border border-gray-200 dark:border-gray-700 rounded-xl">
                <h3 className="text-xl font-semibold text-gray-800 dark:text-white flex items-center">
                    <Zap className={`w-5 h-5 mr-2 ${accentClasses.text}`} /> Account Actions
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <button className="py-2 px-4 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-800 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700 transition">Change Password</button>
                    <button className={`py-2 px-4 rounded-lg ${accentClasses.bg} text-white transition`}>Export Data</button>
                    <button className={`py-2 px-4 rounded-lg border ${accentClasses.border} hover:bg-${accentColorClass}-50 dark:hover:bg-gray-900 transition`}>Manage Subscription</button>
                </div>
            </div>

            {/* Footer */}
            <div className="text-sm text-gray-500 dark:text-gray-400 border-t pt-4 border-gray-200 dark:border-gray-700">
                <p>App Version: 1.2.0</p>
                <p>Backend API Status: <span className="text-emerald-500 font-semibold">Online</span></p>
            </div>
        </div>
    );
};

export { getInitialMode };
export default ProfilePage;
