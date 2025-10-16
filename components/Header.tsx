import React, { useEffect, useRef, useState } from 'react';
import type { View, User } from '../types';
import { Sun, Moon, Calendar, StickyNote, Settings as SettingsIcon, LogOut, CheckSquare } from 'lucide-react';

interface HeaderProps {
  currentView: View;
  setCurrentView: (view: View) => void;
  toggleTheme: () => void;
  theme: 'light' | 'dark';
  user: User | null;
  onLogin: (response: any) => void;
  onLogout: () => void;
  isGapiReady: boolean;
}

const Header: React.FC<HeaderProps> = ({ currentView, setCurrentView, toggleTheme, theme, user, onLogin, onLogout, isGapiReady }) => {
  const navItems: { view: View; label: string; icon: React.ReactNode }[] = [
    { view: 'timetable', label: 'Timetable', icon: <Calendar size={20} /> },
    { view: 'attendance', label: 'Attendance', icon: <CheckSquare size={20} /> },
    { view: 'notes', label: 'Notes', icon: <StickyNote size={20} /> },
    { view: 'settings', label: 'Settings', icon: <SettingsIcon size={20} /> },
  ];
  const loginButtonRef = useRef<HTMLDivElement>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  useEffect(() => {
    if (isGapiReady && !user && loginButtonRef.current) {
      if (window.google && window.google.accounts) {
        const clientId = process.env.GOOGLE_CLIENT_ID;
        if (!clientId) {
            console.error("Google Client ID is not available. Sign-in button will not be rendered.");
            return;
        }

        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: onLogin,
        });
        window.google.accounts.id.renderButton(
          loginButtonRef.current,
          { theme: "outline", size: "large", type: "standard" }
        );
        window.google.accounts.id.prompt();
      }
    }
  }, [isGapiReady, user, onLogin]);


  return (
    <header className="bg-white dark:bg-gray-800 shadow-md sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <h1 className="text-2xl font-bold text-primary-600 dark:text-primary-400">TimeMate</h1>
          </div>
          <nav className="hidden md:flex space-x-4">
            {navItems.map(item => (
              <button
                key={item.view}
                onClick={() => setCurrentView(item.view)}
                className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  currentView === item.view
                    ? 'bg-primary-100 text-primary-700 dark:bg-primary-900 dark:text-primary-200'
                    : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
          <div className="flex items-center space-x-3">
             <button
              onClick={toggleTheme}
              className="p-2 rounded-full text-gray-500 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 focus:outline-none"
              aria-label="Toggle theme"
            >
              {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
            </button>
            <div className="relative">
              {user ? (
                  <div>
                    <button onClick={() => setIsDropdownOpen(!isDropdownOpen)} className="flex items-center space-x-2">
                        <img src={user.imageUrl} alt={user.name} className="w-8 h-8 rounded-full" />
                    </button>
                    {isDropdownOpen && (
                        <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-700 rounded-md shadow-lg py-1 z-20">
                            <div className="px-4 py-2 text-sm text-gray-700 dark:text-gray-200">
                                <p className="font-semibold">{user.name}</p>
                                <p className="truncate">{user.email}</p>
                            </div>
                            <div className="border-t border-gray-100 dark:border-gray-600"></div>
                            <button onClick={() => { onLogout(); setIsDropdownOpen(false); }} className="w-full text-left flex items-center space-x-2 px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600">
                                <LogOut size={16} />
                                <span>Logout</span>
                            </button>
                        </div>
                    )}
                  </div>
              ) : (
                <div ref={loginButtonRef}></div>
              )}
            </div>
          </div>
        </div>
      </div>
      {/* Mobile Navigation */}
      <nav className="md:hidden bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 fixed bottom-0 left-0 right-0 z-20 flex justify-around pb-1">
        {navItems.map(item => (
          <button
            key={item.view}
            onClick={() => setCurrentView(item.view)}
            className={`flex flex-col items-center justify-center w-full py-2 text-xs font-medium transition-colors ${
              currentView === item.view
                ? 'text-primary-600 dark:text-primary-400'
                : 'text-gray-500 dark:text-gray-400'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </header>
  );
};

export default Header;