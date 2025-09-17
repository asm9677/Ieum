import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Plus, Store, Calendar, LogOut, Wallet, Copy } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import billageLogo from 'figma:asset/c2734cd31b2cb311610cb5bbe8b5328a31ab4bf1.png';

// Safe environment variable access with fallbacks
const getEnvVar = (key: string, fallback: string) => {
  // For this environment, we'll just use the fallback values
  // This ensures the app works regardless of environment variable setup
  return fallback;
};

interface StoreListPageProps {
  walletAddress: string;
  accessToken: string;
  onDisconnect: () => void;
  onStoreSelect: (store: any) => void;
  onCreateStore: () => void;
}

export function StoreListPage({ walletAddress, accessToken, onDisconnect, onStoreSelect, onCreateStore }: StoreListPageProps) {
  const [stores, setStores] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStores();
  }, []);

  const fetchStores = async () => {
    try {
      // Use new boss API endpoint
      const response = await fetch(`${getEnvVar('VITE_SUPABASE_URL', 'https://lftzulzxztwzpmwwswoy.supabase.co')}/functions/v1/boss-get-store-list`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setStores(data || []);
      } else {
        console.log('No stores found or error:', await response.text());
        setStores([]);
      }
    } catch (error) {
      console.error('Fetch stores error:', error);
      setStores([]);
    } finally {
      setLoading(false);
    }
  };

  const copyWalletAddress = () => {
    navigator.clipboard.writeText(walletAddress);
    toast.success('Wallet address copied!');
  };

  const truncateAddress = (address: string) => {
    return `${address.slice(0, 4)}...${address.slice(-4)}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ko-KR');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-cyan-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-purple-700">Loading store information...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-cyan-50">
      {/* Header */}
      <div className="bg-white/90 backdrop-blur-md border-b border-purple-200/30 sticky top-0 z-10 shadow-sm">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <img 
                src={billageLogo} 
                alt="billage" 
                className="h-8 w-auto"
              />
              <div>
                <h1 className="text-xl font-semibold text-gray-900">My Stores</h1>
                <div className="flex items-center space-x-2">
                  <div className="flex items-center space-x-1 text-sm text-purple-600">
                    <Wallet className="w-3 h-3" />
                    <span>{truncateAddress(walletAddress)}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={copyWalletAddress}
                    className="p-1 h-6 w-6 text-purple-400 hover:text-purple-600"
                  >
                    <Copy className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onDisconnect}
              className="text-gray-600 hover:text-gray-800 hover:bg-red-50"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Disconnect
            </Button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-4">
        {/* Create Store Button */}
        <Button
          onClick={onCreateStore}
          className="w-full h-14 bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white rounded-2xl flex items-center justify-center space-x-2 shadow-lg transform transition-all duration-200 hover:scale-105"
        >
          <Plus className="w-5 h-5" />
          <span>Register New Store</span>
        </Button>

        {/* Store List */}
        {stores.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gradient-to-r from-purple-200 to-cyan-200 rounded-3xl mx-auto mb-4 flex items-center justify-center shadow-lg">
              <Store className="w-8 h-8 text-purple-600" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No stores registered</h3>
            <p className="text-gray-600 mb-6">Register your first store!</p>
            <Button
              onClick={onCreateStore}
              className="bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white px-6 py-3 rounded-xl shadow-lg"
            >
              Register Store
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {stores.map((store) => (
              <Card
                key={store.storeId}
                className="border-0 bg-white/70 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer hover:scale-[1.02] rounded-2xl border border-purple-100/50"
                onClick={() => onStoreSelect(store)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg mb-1 text-gray-900">{store.storeName}</h3>
                      <p className="text-gray-600 text-sm mb-2">{store.addressName}</p>
                      <div className="flex items-center text-xs text-gray-500 mb-1">
                        <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded-full text-xs">
                          {store.category}
                        </span>
                      </div>
                      <p className="text-gray-500 text-xs">{store.phoneNumber}</p>
                    </div>
                    <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-2xl flex items-center justify-center shadow-lg">
                      <Store className="w-6 h-6 text-white" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}