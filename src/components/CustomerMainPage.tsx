import React, { useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { ArrowLeft, Scan, Receipt, BarChart3, ShoppingCart, Store, Users, Hash } from 'lucide-react';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { toast } from 'sonner@2.0.3';
import { BottomMenu } from './BottomMenu';
import leumLogo from 'figma:asset/c2734cd31b2cb311610cb5bbe8b5328a31ab4bf1.png';

interface CustomerMainPageProps {
  walletAddress: string;
  accessToken: string;
  onBack: () => void;
  onNavigate: (page: string, data?: any) => void;
  customerData: any;
}

export function CustomerMainPage({ walletAddress, accessToken, onBack, onNavigate, customerData }: CustomerMainPageProps) {
  const [qrInput, setQrInput] = useState('');
  const [storeIdInput, setStoreIdInput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleQRScan = async () => {
    if (!qrInput.trim()) {
      toast.error('Please enter a QR code URL');
      return;
    }

    setLoading(true);
    try {
      // Parse QR code URL to extract store and table info
      const url = new URL(qrInput);
      const params = new URLSearchParams(url.search);
      const storeId = params.get('store');
      const tableId = params.get('table');

      if (!storeId || !tableId) {
        toast.error('Invalid QR code. Please scan a valid table QR code.');
        return;
      }

      // Navigate to menu page with store and table info
      onNavigate('customer-menu', {
        storeId,
        tableId
      });

    } catch (error) {
      console.error('QR scan error:', error);
      toast.error('Invalid QR code format');
    } finally {
      setLoading(false);
    }
  };

  const simulateQRScan = (storeId: string, tableId: string) => {
    onNavigate('customer-menu', { storeId, tableId });
  };

  const handleStoreIdAccess = async () => {
    if (!storeIdInput.trim()) {
      toast.error('Please enter a Store ID');
      return;
    }

    setLoading(true);
    try {
      // Simulate store validation
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Navigate to menu page with store ID and default table
      onNavigate('customer-menu', {
        storeId: storeIdInput.trim(),
        tableId: '1' // Default table for store ID access
      });
    } catch (error) {
      console.error('Store access error:', error);
      toast.error('Store not found. Please check the Store ID.');
    } finally {
      setLoading(false);
    }
  };

  const getTotalCartItems = () => {
    return customerData.cart?.reduce((total: number, item: any) => total + item.quantity, 0) || 0;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-cyan-50 pb-20">
      {/* Header */}
      <div className="bg-white/90 backdrop-blur-md border-b border-purple-200/30 sticky top-0 z-10 shadow-sm">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={onBack}
                className="p-2 hover:bg-purple-50"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <img 
                src={leumLogo} 
                alt="leum" 
                className="h-8 w-auto"
              />
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-400 rounded-full"></div>
              <span className="text-sm text-purple-600">Customer Mode</span>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-6">
        {/* Welcome Section */}
        <div className="text-center space-y-4">
          <div className="w-20 h-20 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-3xl mx-auto flex items-center justify-center shadow-lg">
            <Users className="w-10 h-10 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-gray-900 mb-2">Welcome to leum</h1>
            <p className="text-purple-600">Web3 dining experience</p>
          </div>
        </div>

        {/* QR Code Scanner */}
        <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
          <CardContent className="p-6">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-gradient-to-r from-purple-100 to-cyan-100 rounded-2xl mx-auto flex items-center justify-center">
                <Scan className="w-8 h-8 text-purple-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Scan Table QR Code</h3>
                <p className="text-sm text-purple-600 mb-4">Scan to view menu</p>
              </div>
              
              <div className="space-y-3">
                <Input
                  placeholder="Or paste QR code URL here..."
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                  className="h-12 bg-white/80 border-purple-200 focus:border-purple-300 rounded-xl"
                />
                <Button
                  onClick={handleQRScan}
                  disabled={loading}
                  className="w-full h-12 bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white rounded-xl shadow-lg transform transition-all duration-200 hover:scale-105"
                >
                  {loading ? 'Processing...' : 'Access Menu'}
                </Button>
              </div>

              {/* Demo QR Codes for Testing */}
              <div className="pt-4 border-t border-purple-100">
                <p className="text-xs text-gray-500 mb-3">Demo QR Codes for Testing:</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => simulateQRScan('demo-store-1', '1')}
                    className="text-xs border-purple-200 text-purple-600 hover:bg-purple-50"
                  >
                    Table 1
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => simulateQRScan('demo-store-1', '2')}
                    className="text-xs border-purple-200 text-purple-600 hover:bg-purple-50"
                  >
                    Table 2
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-4">
          <Card 
            className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50 cursor-pointer hover:shadow-xl transition-all duration-300 hover:scale-105"
            onClick={() => onNavigate('customer-receipt')}
          >
            <CardContent className="p-4 text-center">
              <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl mx-auto mb-3 flex items-center justify-center shadow-lg">
                <Receipt className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">Receipt</h3>
              <p className="text-xs text-purple-600">Upload & earn rewards</p>
            </CardContent>
          </Card>

          <Card 
            className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50 cursor-pointer hover:shadow-xl transition-all duration-300 hover:scale-105"
            onClick={() => onNavigate('customer-insight')}
          >
            <CardContent className="p-4 text-center">
              <div className="w-12 h-12 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-xl mx-auto mb-3 flex items-center justify-center shadow-lg">
                <BarChart3 className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">Insights</h3>
              <p className="text-xs text-purple-600">View spending analytics</p>
            </CardContent>
          </Card>
        </div>

        {/* Current Cart Status */}
        {customerData.cart && customerData.cart.length > 0 && (
          <Card className="border-0 bg-gradient-to-r from-orange-50 to-amber-50 shadow-lg rounded-2xl border border-orange-200/50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-orange-500 to-amber-500 rounded-xl flex items-center justify-center">
                    <ShoppingCart className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Cart Active</h3>
                    <p className="text-sm text-orange-600">{customerData.cart.length} items in cart</p>
                  </div>
                </div>
                <Button
                  onClick={() => onNavigate('customer-cart')}
                  size="sm"
                  className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-lg"
                >
                  View Cart
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Store ID Access */}
        <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
          <CardContent className="p-6">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-gradient-to-r from-orange-100 to-amber-100 rounded-2xl mx-auto flex items-center justify-center">
                <Hash className="w-8 h-8 text-orange-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Access by Store ID</h3>
                <p className="text-sm text-purple-600 mb-4">Enter the store ID to view menu directly</p>
              </div>
              
              <div className="space-y-3">
                <div>
                  <Label htmlFor="storeId" className="text-gray-700">Store ID</Label>
                  <Input
                    id="storeId"
                    placeholder="Enter store ID (e.g., demo-store-1)"
                    value={storeIdInput}
                    onChange={(e) => setStoreIdInput(e.target.value)}
                    className="h-12 bg-white/80 border-purple-200 focus:border-purple-300 rounded-xl mt-2"
                  />
                </div>
                <Button
                  onClick={handleStoreIdAccess}
                  disabled={loading}
                  className="w-full h-12 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-xl shadow-lg transform transition-all duration-200 hover:scale-105"
                >
                  {loading ? 'Accessing Store...' : 'Access Menu'}
                </Button>
              </div>

              {/* Demo Store IDs */}
              <div className="pt-4 border-t border-purple-100">
                <p className="text-xs text-gray-500 mb-3">Demo Store IDs for Testing:</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setStoreIdInput('demo-store-1')}
                    className="text-xs border-orange-200 text-orange-600 hover:bg-orange-50"
                  >
                    demo-store-1
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setStoreIdInput('cafe-main')}
                    className="text-xs border-orange-200 text-orange-600 hover:bg-orange-50"
                  >
                    cafe-main
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Features */}
        <div className="space-y-3">
          <h3 className="font-semibold text-gray-900 px-2">Features</h3>
          <div className="grid grid-cols-1 gap-3">
            <Card className="bg-white/50 backdrop-blur-sm border-purple-100/50">
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-lg flex items-center justify-center">
                    <Scan className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900">QR Code Ordering</h4>
                    <p className="text-sm text-purple-600">Contactless menu access</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white/50 backdrop-blur-sm border-purple-100/50">
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-lg flex items-center justify-center">
                    <Users className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900">Split Payments</h4>
                    <p className="text-sm text-purple-600">Pay with friends easily</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white/50 backdrop-blur-sm border-purple-100/50">
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-lg flex items-center justify-center">
                    <BarChart3 className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900">Spending Insights</h4>
                    <p className="text-sm text-purple-600">Track your dining habits</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Bottom Menu */}
        <BottomMenu 
          currentPage="customer-main"
          onNavigate={(page: string) => {
            if (page === 'customer-cart' && getTotalCartItems() === 0) {
              toast.info('Your cart is empty');
              return;
            }
            if (page === 'customer-payment' && !customerData.order) {
              toast.info('No active order to pay');
              return;
            }
            onNavigate(page);
          }}
          cartItemCount={getTotalCartItems()}
        />
      </div>
    </div>
  );
}