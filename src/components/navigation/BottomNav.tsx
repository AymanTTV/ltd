// src/components/navigation/BottomNav.tsx
import React from 'react';
import { Link, useLocation } from 'react-router-dom';

interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
}

interface BottomNavProps {
  navigation: NavItem[];
  unreadChatCount?: number;
}

const BottomNav: React.FC<BottomNavProps> = ({ navigation, unreadChatCount = 0 }) => {
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t shadow-md flex justify-around py-2 lg:hidden">
      {navigation.map(item => {
        const Icon = item.icon;
        const isActive = location.pathname === item.href;

        return (
          <Link
            key={item.name}
            to={item.href}
            className={`flex flex-col items-center text-xs ${
              isActive ? 'text-primary' : 'text-gray-500'
            }`}
          >
            <Icon className="w-5 h-5" />
            <span className="mt-0.5">
              {item.name}
              {item.name === 'Chat' && unreadChatCount > 0 && (
                <span className="ml-1 text-red-600 font-bold">•</span>
              )}
            </span>
          </Link>
        );
      })}
    </nav>
  );
};

export default BottomNav;
