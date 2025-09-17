import React from 'react';
import { Button } from './ui/button';
import { Home, CreditCard, User, ShoppingCart } from 'lucide-react';

interface BottomMenuProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  cartItemCount?: number;
}

export function BottomMenu({ currentPage, onNavigate, cartItemCount = 0 }: BottomMenuProps) {
  const menuItems = [
    {
      id: 'customer-payment',
      label: 'Pay',
      icon: CreditCard,
      badge: cartItemCount > 0 ? cartItemCount : null
    },
    {
      id: 'customer-profile',
      label: 'Profile',
      icon: User,
      badge: null
    }
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-purple-200/50 shadow-lg">
      <div className="flex items-center justify-center py-3 px-4 max-w-md mx-auto">
        <div className="flex items-center justify-around w-full max-w-xs">
          {menuItems.map((item) => {
            const IconComponent = item.icon;
            const isActive = currentPage === item.id;
            
            return (
              <Button
                key={item.id}
                variant="ghost"
                onClick={() => onNavigate(item.id)}
                className={`flex flex-col items-center justify-center space-y-1 h-14 w-20 rounded-none transition-all duration-200 relative border-b-2 ${
                  isActive 
                    ? 'border-b-purple-500 text-purple-600' 
                    : 'border-b-transparent text-gray-500 hover:text-purple-500'
                }`}
              >
                <div className="relative">
                  <IconComponent className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-2'}`} />
                  {item.badge && (
                    <div className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full min-w-[18px] h-[18px] flex items-center justify-center">
                      {item.badge > 99 ? '99+' : item.badge}
                    </div>
                  )}
                </div>
                <span className={`text-xs ${isActive ? 'font-semibold' : 'font-medium'}`}>{item.label}</span>
              </Button>
            );
          })}
        </div>
      </div>
    </div>
  );
}