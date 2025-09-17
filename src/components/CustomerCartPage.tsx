import React, { useState, useMemo } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { ArrowLeft, ShoppingCart, Plus, Minus, CreditCard } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { BottomMenu } from './BottomMenu';
import { ImageWithFallback } from './figma/ImageWithFallback';

interface CustomerCartPageProps {
  walletAddress: string;
  accessToken: string;
  customerData: any;
  onBack: () => void;
  onUpdateCart: (cart: any[]) => void;
  onCheckout: (orderData: any) => void;
  onNavigate?: (page: string) => void;
}

export function CustomerCartPage({ walletAddress, accessToken, customerData, onBack, onUpdateCart, onCheckout, onNavigate }: CustomerCartPageProps) {
  const [cart, setCart] = useState<any[]>(customerData.cart || []);
  const [loading, setLoading] = useState(false);

  // Group cart items by menuId to consolidate duplicates
  const consolidatedCart = useMemo(() => {
    const grouped: { [key: string]: any } = {};
    
    cart.forEach(item => {
      if (grouped[item.menuId]) {
        grouped[item.menuId].quantity += item.quantity;
      } else {
        grouped[item.menuId] = { ...item };
      }
    });
    
    return Object.values(grouped);
  }, [cart]);

  const formatPrice = (price: number) => {
    return '$' + new Intl.NumberFormat('en-US').format(price);
  };

  const updateQuantity = (menuId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(menuId);
      return;
    }

    // Remove all instances of this menuId first, then add one with the new quantity
    const filteredCart = cart.filter(item => item.menuId !== menuId);
    const targetItem = cart.find(item => item.menuId === menuId);
    
    if (targetItem) {
      const newCart = [...filteredCart, { ...targetItem, quantity: newQuantity }];
      setCart(newCart);
      onUpdateCart(newCart);
    }
  };

  const removeFromCart = (menuId: string) => {
    const newCart = cart.filter(item => item.menuId !== menuId);
    setCart(newCart);
    onUpdateCart(newCart);
    toast.success('Item removed from cart');
  };

  const getSubtotal = () => {
    return consolidatedCart.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const getTotal = () => {
    return getSubtotal();
  };

  const getTotalCartItems = () => {
    return consolidatedCart.reduce((total, item) => total + item.quantity, 0);
  };

  const handleCheckout = () => {
    if (consolidatedCart.length === 0) {
      toast.error('Your cart is empty');
      return;
    }

    // Prepare order data without creating the order yet
    const orderData = {
      storeId: customerData.storeId,
      tableId: customerData.tableId,
      items: consolidatedCart.map(item => ({
        menu_id: item.menuId,
        menuId: item.menuId,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        imageUrl: item.imageUrl
      })),
      total: getTotal()
    };
    
    console.log('Proceeding to payment setup with cart data:', orderData);
    onCheckout(orderData);
    toast.success('Proceeding to payment setup...');
  };

  if (consolidatedCart.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-cyan-50 pb-20">
        {/* Header */}
        <div className="bg-white/90 backdrop-blur-md border-b border-purple-200/30 sticky top-0 z-10 shadow-sm">
          <div className="px-4 py-4">
            <div className="flex items-center space-x-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={onBack}
                className="p-2 hover:bg-purple-50"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <h1 className="text-xl font-semibold text-gray-900">Cart</h1>
            </div>
          </div>
        </div>

        {/* Empty Cart */}
        <div className="flex items-center justify-center min-h-[60vh] p-4">
          <div className="text-center space-y-4">
            <div className="w-20 h-20 bg-gradient-to-r from-purple-200 to-cyan-200 rounded-3xl mx-auto flex items-center justify-center shadow-lg">
              <ShoppingCart className="w-10 h-10 text-purple-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Your cart is empty</h3>
              <p className="text-purple-600 mb-6">Add some delicious items to get started!</p>
              <Button
                onClick={onBack}
                className="bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white px-6 py-3 rounded-xl shadow-lg"
              >
                Continue Shopping
              </Button>
            </div>
          </div>

          {/* Bottom Menu */}
          <BottomMenu 
            currentPage="customer-cart"
            onNavigate={(page: string) => {
              if (page === 'customer-main' && onNavigate) {
                onNavigate(page);
              } else if (page === 'customer-menu') {
                onBack();
              } else if (onNavigate) {
                onNavigate(page);
              }
            }}
            cartItemCount={getTotalCartItems()}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="px-4 py-3">
          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={onBack}
              className="p-2 hover:bg-gray-50"
            >
              <ArrowLeft className="w-6 h-6 text-gray-700" />
            </Button>
            <div>
              <h1 className="text-lg font-semibold text-gray-900">Cart</h1>
              <p className="text-sm text-purple-600">Table {customerData.tableId}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Cart Items */}
        <div className="space-y-4">
          {consolidatedCart.map((item) => (
            <div
              key={item.menuId}
              className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100"
            >
              <div className="flex items-center space-x-4">
                {/* Menu Image */}
                <div className="w-16 h-16 rounded-2xl overflow-hidden bg-gray-100 flex-shrink-0">
                  {item.imageUrl ? (
                    <ImageWithFallback 
                      src={item.imageUrl} 
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-r from-purple-200 to-cyan-200">
                      <span className="text-xl">🍽️</span>
                    </div>
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  {/* Item Info */}
                  <div className="mb-3">
                    <h3 className="font-semibold text-gray-900 text-lg">{item.name}</h3>
                    <p className="text-purple-600 font-semibold">{formatPrice(item.price)}</p>
                  </div>
                  
                  {/* Quantity Controls and Total */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center bg-gray-50 rounded-full p-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => updateQuantity(item.menuId, item.quantity - 1)}
                        className="w-8 h-8 p-0 rounded-full hover:bg-white text-purple-600"
                      >
                        <Minus className="w-4 h-4" />
                      </Button>
                      <span className="font-semibold text-gray-900 min-w-[40px] text-center text-lg">
                        {item.quantity}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => updateQuantity(item.menuId, item.quantity + 1)}
                        className="w-8 h-8 p-0 rounded-full hover:bg-white text-purple-600"
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900 text-lg">
                        {formatPrice(item.price * item.quantity)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <h3 className="font-semibold text-gray-900 mb-4">Order Summary</h3>
          <div className="space-y-3">
            <div className="flex justify-between text-lg font-semibold text-gray-900">
              <span>Total</span>
              <span className="text-purple-600">{formatPrice(getTotal())}</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3 pb-6">
          <Button
            onClick={handleCheckout}
            disabled={loading}
            className="w-full h-14 bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white rounded-2xl shadow-xl transform transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:scale-100"
          >
            {loading ? (
              <div className="flex items-center space-x-3">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                <span>Creating Order...</span>
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <CreditCard className="w-5 h-5" />
                <span>Proceed to Payment ({formatPrice(getTotal())})</span>
              </div>
            )}
          </Button>
          
          <Button
            onClick={onBack}
            variant="outline"
            className="w-full h-12 border-2 border-purple-200 text-purple-600 hover:bg-purple-50 hover:border-purple-300 rounded-2xl"
          >
            Continue Shopping
          </Button>
        </div>

        {/* Bottom Menu */}
        <BottomMenu 
          currentPage="customer-cart"
          onNavigate={(page: string) => {
            if (page === 'customer-main' && onNavigate) {
              onNavigate(page);
            } else if (page === 'customer-menu') {
              onBack();
            } else if (onNavigate) {
              onNavigate(page);
            }
          }}
          cartItemCount={getTotalCartItems()}
        />
      </div>
    </div>
  );
}