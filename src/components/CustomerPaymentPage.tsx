import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { 
  Scan, 
  Store, 
  ShoppingCart, 
  CreditCard, 
  Users, 
  User, 
  CheckCircle,
  Camera,
  Hash
} from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { BottomMenu } from './BottomMenu';
import { createClient } from '@supabase/supabase-js';
import { projectId, publicAnonKey } from '../utils/supabase/info';
import billageLogo from 'figma:asset/c2734cd31b2cb311610cb5bbe8b5328a31ab4bf1.png';
import QRCode from 'qrcode';
import jsQR from 'jsqr';

const supabase = createClient(
  `https://${projectId}.supabase.co`,
  publicAnonKey
);

interface CustomerPaymentPageProps {
  walletAddress: string;
  accessToken: string;
  customerData: any;
  onBack: () => void;
  onPaymentComplete: () => void;
  onNavigate: (page: string, data?: any) => void;
  onUpdateCart: (cart: any[]) => void;
}

export function CustomerPaymentPage({ 
  walletAddress, 
  accessToken, 
  customerData, 
  onBack, 
  onPaymentComplete, 
  onNavigate,
  onUpdateCart 
}: CustomerPaymentPageProps) {
  const [qrInput, setQrInput] = useState('');
  const [storeCode, setStoreCode] = useState('');
  const [showCamera, setShowCamera] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recentStores, setRecentStores] = useState<any[]>([]);
  
  // Payment states
  const [paymentMethod, setPaymentMethod] = useState<'solo' | 'split' | null>(null);
  const [splitType, setSplitType] = useState<'equal' | 'item' | null>(null);
  const [splitCount, setSplitCount] = useState('');
  const [splitQR, setSplitQR] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [paymentComplete, setPaymentComplete] = useState(false);

  useEffect(() => {
    loadRecentStores();
  }, []);

  const formatPrice = (price: number) => {
    return '$' + new Intl.NumberFormat('en-US').format(price);
  };

  const getTotalCartItems = () => {
    return customerData.cart?.reduce((total: number, item: any) => total + item.quantity, 0) || 0;
  };

  // LocalStorage functions for recent stores
  const loadRecentStores = () => {
    try {
      const stored = localStorage.getItem('recentStores');
      if (stored) {
        const recentData = JSON.parse(stored);
        // Sort by lastVisited descending and take top 10
        const sortedStores = recentData
          .sort((a: any, b: any) => new Date(b.lastVisited).getTime() - new Date(a.lastVisited).getTime())
          .slice(0, 10);
        setRecentStores(sortedStores);
      }
    } catch (error) {
      console.error('Load recent stores error:', error);
    }
  };

  const saveStoreVisit = (store: any) => {
    try {
      const stored = localStorage.getItem('recentStores');
      let recentData = stored ? JSON.parse(stored) : [];

      // Remove existing entry for this store if it exists
      recentData = recentData.filter((item: any) => item.fullKey !== store.fullKey);

      // Add current store to the beginning
      const newVisit = {
        fullKey: store.fullKey,
        id: store.id,
        name: store.name,
        description: store.description,
        lastVisited: new Date().toISOString()
      };

      recentData.unshift(newVisit);

      // Keep only last 20 visits (more than we show to have a buffer)
      recentData = recentData.slice(0, 20);

      localStorage.setItem('recentStores', JSON.stringify(recentData));
      
      // Update state immediately
      const sortedStores = recentData
        .sort((a: any, b: any) => new Date(b.lastVisited).getTime() - new Date(a.lastVisited).getTime())
        .slice(0, 10);
      setRecentStores(sortedStores);
    } catch (error) {
      console.error('Save store visit error:', error);
    }
  };

  const fetchStoreInfo = async (storeKey: string) => {
    try {
      console.log('Fetching store info for key:', storeKey);
      
      const { data: storeData, error } = await supabase
        .from('kv_store_7492577a')
        .select('key, value')
        .eq('key', storeKey);

      console.log('Store query result:', { data: storeData, error });

      if (error) {
        console.error('Supabase query error:', error);
        return null;
      }

      if (!storeData || storeData.length === 0) {
        console.log('No store found with key:', storeKey);
        return null;
      }

      const storeRecord = storeData[0];
      const store = storeRecord.value;
      const storeId = storeRecord.key.split(':')[1];
      
      const storeInfo = {
        id: storeId,
        fullKey: storeRecord.key,
        name: store.name || 'Unnamed Store',
        description: store.description || 'No description available',
        address: store.address || '',
        phone: store.phone || '',
        active: store.active !== false
      };

      console.log('Store info parsed:', storeInfo);
      return storeInfo;
    } catch (error) {
      console.error('Fetch store info error:', error);
      return null;
    }
  };

  const getCartTotal = () => {
    return customerData.cart?.reduce((total: number, item: any) => total + (item.price * item.quantity), 0) || 0;
  };

  const getOrderTotal = () => {
    return customerData.order?.total || 0;
  };

  // Store access functions
  const handleQRScan = async () => {
    if (!qrInput.trim()) {
      toast.error('Please enter a QR code URL');
      return;
    }

    setLoading(true);
    try {
      const input = qrInput.trim();
      console.log('Processing QR input:', input);

      // Try to parse as URL with more flexible parsing
      try {
        let url: URL;
        let params: URLSearchParams;
        
        // Check if URL has proper query string format
        if (input.includes('?')) {
          url = new URL(input);
          params = new URLSearchParams(url.search);
        } else if (input.includes('/store=') || input.includes('&table=')) {
          // Handle malformed URLs that use / instead of ?
          const baseUrl = input.split('/store=')[0];
          const queryString = input.split('/store=')[1];
          if (queryString) {
            url = new URL(baseUrl);
            params = new URLSearchParams('store=' + queryString);
          } else {
            throw new Error('Invalid URL format');
          }
        } else {
          throw new Error('URL does not contain store parameters');
        }
        
        console.log('Parsed URL:', url);
        console.log('URL search params:', params.toString());
        
        console.log('All params:', Array.from(params.entries()));
        
        const urlStoreId = params.get('store');
        const urlTableId = params.get('table');
        
        console.log('Extracted params:', { store: urlStoreId, table: urlTableId });

        if (!urlStoreId || !urlTableId) {
          console.log('Missing parameters - store:', urlStoreId, 'table:', urlTableId);
          toast.error('Invalid QR code. Missing store or table information.');
          return;
        }

        console.log('Attempting to fetch store info for:', urlStoreId);
        
        // Fetch store info and save visit record
        const storeInfo = await fetchStoreInfo(urlStoreId);
        console.log('Store info result:', storeInfo);
        
        if (storeInfo && storeInfo.active) {
          saveStoreVisit(storeInfo);
          console.log('Navigating to customer-menu with:', { storeId: urlStoreId, tableId: urlTableId });
          onNavigate('customer-menu', { storeId: urlStoreId, tableId: urlTableId });
        } else {
          toast.error('Store not found or inactive.');
        }
      } catch (urlError) {
        console.error('URL parsing error:', urlError);
        
        // Try to extract store and table IDs using regex as fallback
        const storeMatch = input.match(/store[=:]([^&\s]+)/);
        const tableMatch = input.match(/table[=:]([^&\s]+)/);
        
        if (storeMatch && tableMatch) {
          const urlStoreId = storeMatch[1];
          const urlTableId = tableMatch[1];
          
          console.log('Regex extracted params:', { store: urlStoreId, table: urlTableId });
          
          try {
            const storeInfo = await fetchStoreInfo(urlStoreId);
            if (storeInfo && storeInfo.active) {
              saveStoreVisit(storeInfo);
              onNavigate('customer-menu', { storeId: urlStoreId, tableId: urlTableId });
            } else {
              toast.error('Store not found or inactive.');
            }
          } catch (error) {
            toast.error('Failed to access store.');
          }
        } else {
          toast.error('Invalid QR code URL format. Please enter a valid URL with store and table parameters.');
        }
      }
    } catch (error) {
      console.error('QR scan error:', error);
      toast.error('Failed to process QR code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleStoreCodeAccess = async () => {
    if (!storeCode.trim()) {
      toast.error('Please enter a store code');
      return;
    }

    setLoading(true);
    try {
      const input = storeCode.trim();
      let storeId: string;
      const tableId: string = '1'; // Default table ID

      // Check if input already has store: prefix or is a complete key
      if (input.startsWith('store:')) {
        storeId = input;
      } else {
        // Try different key patterns
        const possibleKeys = [
          `store:${input}`, // Simple UUID
          input // Direct input as is
        ];

        // Try to find the store with any of the possible key patterns
        let storeInfo = null;
        let foundKey = null;

        for (const key of possibleKeys) {
          console.log('Trying key:', key);
          storeInfo = await fetchStoreInfo(key);
          if (storeInfo) {
            foundKey = key;
            break;
          }
        }

        if (!storeInfo) {
          // Try searching for stores that contain the input UUID
          try {
            const { data: allStores, error } = await supabase
              .from('kv_store_7492577a')
              .select('key, value')
              .like('key', `store:${input}%`);

            console.log('Search results:', { data: allStores, error });

            if (allStores && allStores.length > 0) {
              const storeRecord = allStores[0];
              const store = storeRecord.value;
              const storeUuid = storeRecord.key.split(':')[1];
              
              storeInfo = {
                id: storeUuid,
                fullKey: storeRecord.key,
                name: store.name || 'Unnamed Store',
                description: store.description || 'No description available',
                address: store.address || '',
                phone: store.phone || '',
                active: store.active !== false
              };
              foundKey = storeRecord.key;
            }
          } catch (searchError) {
            console.error('Store search error:', searchError);
          }
        }

        if (!storeInfo) {
          toast.error('Store not found. Please check the store code.');
          return;
        }

        storeId = foundKey!;
      }
      
      // If we didn't find it above, try direct lookup
      if (!storeId.startsWith('store:')) {
        const storeInfo = await fetchStoreInfo(storeId);
        if (!storeInfo) {
          toast.error('Store not found. Please check the store code.');
          return;
        }
        if (!storeInfo.active) {
          toast.error('Store is currently inactive.');
          return;
        }
        
        // Save visit record
        saveStoreVisit(storeInfo);
        
        onNavigate('customer-menu', { storeId, tableId });
        return;
      }
      
      // Final verification for store: prefixed keys
      const storeInfo = await fetchStoreInfo(storeId);
      if (!storeInfo) {
        toast.error('Store not found. Please check the store code.');
        return;
      }
      if (!storeInfo.active) {
        toast.error('Store is currently inactive.');
        return;
      }
      
      // Save visit record
      saveStoreVisit(storeInfo);
      
      onNavigate('customer-menu', { storeId, tableId });
    } catch (error) {
      console.error('Store code access error:', error);
      toast.error('Failed to access store. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCameraAccess = async () => {
    // Create hidden input element with camera capture for QR scanning
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.capture = 'environment'; // Use back camera for QR scanning
    
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        if (!file.type.startsWith('image/')) {
          toast.error('Please select a valid image file');
          return;
        }
        
        if (file.size > 10 * 1024 * 1024) { // 10MB limit
          toast.error('File size must be less than 10MB');
          return;
        }
        
        try {
          // Read the image file
          const imageUrl = URL.createObjectURL(file);
          const img = new Image();
          
          img.onload = () => {
            try {
              // Create canvas to draw the image
              const canvas = document.createElement('canvas');
              const ctx = canvas.getContext('2d');
              
              if (!ctx) {
                toast.error('Failed to process image');
                return;
              }
              
              // Set canvas size to image size
              canvas.width = img.width;
              canvas.height = img.height;
              
              // Draw image on canvas
              ctx.drawImage(img, 0, 0);
              
              // Get image data
              const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              
              // Scan for QR code
              const qrCode = jsQR(imageData.data, imageData.width, imageData.height);
              
              if (qrCode) {
                // QR code found! Set the URL in the input field
                setQrInput(qrCode.data);
                toast.success('QR code detected and URL extracted!');
                
                // Auto-process the QR code if it looks like a valid URL
                if (qrCode.data.startsWith('http://') || qrCode.data.startsWith('https://')) {
                  setTimeout(() => {
                    handleQRScan();
                  }, 1000); // Give user time to see the success message
                }
              } else {
                toast.error('No QR code found in the image. Please try again with a clearer photo.');
              }
              
              // Clean up
              URL.revokeObjectURL(imageUrl);
            } catch (error) {
              console.error('QR code processing error:', error);
              toast.error('Failed to process QR code. Please try again.');
              URL.revokeObjectURL(imageUrl);
            }
          };
          
          img.onerror = () => {
            toast.error('Failed to load image. Please try again.');
            URL.revokeObjectURL(imageUrl);
          };
          
          img.src = imageUrl;
          
        } catch (error) {
          console.error('File processing error:', error);
          toast.error('Failed to process image file');
        }
      }
    };
    
    // Trigger the camera/file picker
    input.click();
  };

  // Payment functions
  const getSplitAmount = () => {
    const count = parseInt(splitCount) || 1;
    return Math.ceil(getOrderTotal() / count);
  };

  const generateSplitQR = async () => {
    if (!splitCount || parseInt(splitCount) <= 1) {
      toast.error('Please enter a valid number of people (2 or more)');
      return;
    }

    try {
      const splitData = {
        orderId: `order_${Date.now()}`,
        storeId: customerData.storeId,
        tableId: customerData.tableId,
        splitType,
        totalAmount: getOrderTotal(),
        splitCount: parseInt(splitCount),
        amountPerPerson: getSplitAmount()
      };

      const splitUrl = `${window.location.origin}/split-payment?data=${encodeURIComponent(JSON.stringify(splitData))}`;
      
      const qrDataUrl = await QRCode.toDataURL(splitUrl, {
        width: 300,
        margin: 2,
        color: {
          dark: '#8B5CF6',
          light: '#FFFFFF'
        }
      });

      setSplitQR(qrDataUrl);
      
      toast.success('Split payment QR code generated!');
    } catch (error) {
      console.error('QR generation error:', error);
      toast.error('Failed to generate QR code');
    }
  };

  const handleSoloPayment = async () => {
    setProcessing(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      setPaymentComplete(true);
      toast.success('Payment completed successfully!');
      
      setTimeout(() => {
        onPaymentComplete();
        setPaymentComplete(false);
        setPaymentMethod(null);
        setSplitType(null);
        setSplitCount('');
        setSplitQR(null);
      }, 2000);
    } catch (error) {
      console.error('Payment error:', error);
      toast.error('Payment failed. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const handleSplitPayment = async () => {
    setProcessing(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      setPaymentComplete(true);
      toast.success('Split payment completed successfully!');
      
      setTimeout(() => {
        onPaymentComplete();
        setPaymentComplete(false);
        setPaymentMethod(null);
        setSplitType(null);
        setSplitCount('');
        setSplitQR(null);
      }, 2000);
    } catch (error) {
      console.error('Split payment error:', error);
      toast.error('Split payment failed. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  if (paymentComplete) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-cyan-50 flex items-center justify-center p-4">
        <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50 max-w-md w-full">
          <CardContent className="p-8 text-center">
            <div className="w-20 h-20 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full mx-auto mb-6 flex items-center justify-center">
              <CheckCircle className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-2xl font-semibold text-gray-900 mb-2">Payment Successful!</h2>
            <p className="text-purple-600 mb-4">Your order has been sent to the kitchen</p>
            <p className="text-sm text-gray-600 mb-6">Amount: {formatPrice(getOrderTotal())}</p>
            <div className="space-y-2 text-sm text-gray-500">
              <p>• Your order is being prepared</p>
              <p>• Receipt will be available shortly</p>
              <p>• Thank you for dining with us!</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-cyan-50 pb-20">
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
                <h1 className="text-xl font-semibold text-gray-900">Billage Pay</h1>
                <p className="text-sm text-purple-600">Your Web3 dining companion</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-400 rounded-full"></div>
              <span className="text-sm text-purple-600">Customer</span>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {/* Current Cart Status */}
        {getTotalCartItems() > 0 && (
          <Card className="border-0 bg-gradient-to-r from-orange-50 to-amber-50 shadow-lg rounded-2xl border border-orange-200/50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-orange-500 to-amber-500 rounded-xl flex items-center justify-center">
                    <ShoppingCart className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Active Cart</h3>
                    <p className="text-sm text-orange-600">{getTotalCartItems()} items • {formatPrice(getCartTotal())}</p>
                  </div>
                </div>
                <Button
                  onClick={() => onNavigate('customer-cart')}
                  size="sm"
                  className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-lg"
                >
                  Review
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* QR Code Scanner */}
        <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
          <CardContent className="p-6">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-gradient-to-r from-purple-100 to-cyan-100 rounded-2xl mx-auto flex items-center justify-center">
                <Scan className="w-8 h-8 text-purple-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Scan Table QR Code</h3>
                <p className="text-sm text-purple-600 mb-4">Scan QR code from your table to access the menu</p>
              </div>
              
              <div className="space-y-3">
                <Input
                  placeholder="Or paste QR code URL here..."
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                  className="h-12 bg-white/80 border-purple-200 focus:border-purple-300 rounded-xl"
                />
                <div className="flex space-x-3">
                  <Button
                    onClick={handleCameraAccess}
                    variant="outline"
                    className="flex-1 h-12 border-purple-200 text-purple-600 hover:bg-purple-50 rounded-xl"
                  >
                    <Camera className="w-5 h-5 mr-2" />
                    Scan QR
                  </Button>
                  <Button
                    onClick={handleQRScan}
                    disabled={loading}
                    className="flex-1 h-12 bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white rounded-xl shadow-lg transform transition-all duration-200 hover:scale-105"
                  >
                    {loading ? 'Processing...' : 'Access'}
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Store Code Input */}
        <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
          <CardContent className="p-6">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-gradient-to-r from-green-100 to-emerald-100 rounded-2xl mx-auto flex items-center justify-center">
                <Hash className="w-8 h-8 text-green-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Enter Store Code</h3>
                <p className="text-sm text-green-600 mb-4">Have a store code? Enter the UUID to access the menu</p>
                <p className="text-xs text-gray-500 mb-2">Example: 17f6f265-7ddd-4984-a666-b42a4dfde034</p>
              </div>
              
              <div className="space-y-3">
                <Input
                  placeholder="Enter store code (e.g., 17f6f265-7ddd-4984-a666-b42a4dfde034)"
                  value={storeCode}
                  onChange={(e) => setStoreCode(e.target.value)}
                  className="h-12 bg-white/80 border-green-200 focus:border-green-300 rounded-xl"
                />
                <Button
                  onClick={handleStoreCodeAccess}
                  disabled={loading}
                  className="w-full h-12 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white rounded-xl shadow-lg transform transition-all duration-200 hover:scale-105"
                >
                  {loading ? 'Processing...' : 'Access Store'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Stores */}
        {recentStores.length > 0 && (
          <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2 text-gray-900">
                <Store className="w-5 h-5 text-purple-600" />
                <span>Recent Stores</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 overflow-visible">
              <div className="max-h-64 overflow-y-auto px-1 -mx-1">
                {recentStores.map((store, index) => (
                  <div 
                    key={store.fullKey}
                    className="flex items-center space-x-3 p-3 mb-3 bg-white/50 rounded-xl border border-purple-100/30 cursor-pointer hover:shadow-lg hover:shadow-purple-200/30 transition-all duration-200 hover:-translate-y-0.5"
                    onClick={async () => {
                      setLoading(true);
                      try {
                        // Verify store still exists before navigating
                        const storeInfo = await fetchStoreInfo(store.fullKey);
                        if (storeInfo && storeInfo.active) {
                          // Update visit time
                          saveStoreVisit(storeInfo);
                          
                          onNavigate('customer-menu', {
                            storeId: store.fullKey,
                            tableId: '1'
                          });
                        } else {
                          toast.error('Store is no longer available.');
                          // Remove from recent stores if inactive
                          const updated = recentStores.filter(s => s.fullKey !== store.fullKey);
                          setRecentStores(updated);
                          localStorage.setItem('recentStores', JSON.stringify(updated));
                        }
                      } catch (error) {
                        console.error('Store access error:', error);
                        toast.error('Failed to access store.');
                      } finally {
                        setLoading(false);
                      }
                    }}
                  >
                    <div className="w-10 h-10 bg-gradient-to-r from-purple-100 to-cyan-100 rounded-lg flex items-center justify-center">
                      <Store className="w-5 h-5 text-purple-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <h4 className="font-medium text-gray-900 truncate flex-1">{store.name}</h4>
                      </div>
                      <p className="text-sm text-purple-600 truncate">{store.description || 'No description'}</p>
                      <p className="text-xs text-gray-500">
                        Visited {new Date(store.lastVisited).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex flex-col items-end space-y-1">
                      {index === 0 && (
                        <Badge className="bg-purple-100 text-purple-700 border-purple-200 text-xs">Latest</Badge>
                      )}
                      <Badge className="bg-green-100 text-green-700 border-green-200">Open</Badge>
                    </div>
                  </div>
                ))}
              </div>
              
              {recentStores.length === 0 && (
                <div className="text-center py-8">
                  <Store className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-500 text-sm">No recently visited stores</p>
                  <p className="text-gray-400 text-xs">Use the QR scanner above to visit your first store</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Empty state when no recent stores */}
        {recentStores.length === 0 && (
          <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2 text-gray-900">
                <Store className="w-5 h-5 text-purple-600" />
                <span>Recently Visited Stores</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <Store className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-500 text-sm">No recent stores</p>
                <p className="text-gray-400 text-xs">Use QR scanner to visit stores</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Payment Section - Only show if there's an order to pay */}
        {customerData.order && (
          <div className="space-y-6" id="payment-section">
            <Card className="border-0 bg-gradient-to-r from-green-50 to-emerald-50 shadow-lg rounded-2xl border border-green-200/50">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 text-gray-900">
                  <CreditCard className="w-5 h-5 text-green-600" />
                  <span>Payment Required</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <p className="text-2xl font-bold text-green-600">{formatPrice(getOrderTotal())}</p>
                  <p className="text-sm text-gray-600">Total Amount Due</p>
                </div>

                {!paymentMethod ? (
                  <div className="space-y-3">
                    <Button
                      onClick={() => setPaymentMethod('solo')}
                      className="w-full h-12 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white rounded-xl"
                    >
                      <User className="w-5 h-5 mr-2" />
                      Pay Full Amount
                    </Button>
                    <Button
                      onClick={() => setPaymentMethod('split')}
                      variant="outline"
                      className="w-full h-12 border-green-200 text-green-600 hover:bg-green-50 rounded-xl"
                    >
                      <Users className="w-5 h-5 mr-2" />
                      Split Payment
                    </Button>
                  </div>
                ) : paymentMethod === 'solo' ? (
                  <div className="space-y-4">
                    <div className="text-center p-4 bg-green-100 rounded-xl">
                      <p className="text-green-800 font-medium">Solo Payment</p>
                      <p className="text-green-600">You will pay the full amount</p>
                    </div>
                    <div className="flex space-x-3">
                      <Button
                        onClick={() => setPaymentMethod(null)}
                        variant="outline"
                        className="flex-1 border-gray-200 text-gray-600 hover:bg-gray-50"
                      >
                        Back
                      </Button>
                      <Button
                        onClick={handleSoloPayment}
                        disabled={processing}
                        className="flex-1 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white"
                      >
                        {processing ? 'Processing...' : 'Pay Now'}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {!splitType ? (
                      <div className="space-y-3">
                        <p className="text-center text-gray-700 font-medium">How would you like to split?</p>
                        <Button
                          onClick={() => setSplitType('equal')}
                          variant="outline"
                          className="w-full h-12 border-green-200 text-green-600 hover:bg-green-50 rounded-xl"
                        >
                          Split Equally
                        </Button>
                        <Button
                          onClick={() => setSplitType('item')}
                          variant="outline"
                          className="w-full h-12 border-green-200 text-green-600 hover:bg-green-50 rounded-xl"
                        >
                          Split by Items
                        </Button>
                        <Button
                          onClick={() => setPaymentMethod(null)}
                          variant="ghost"
                          className="w-full text-gray-500"
                        >
                          Back
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="text-center p-4 bg-green-100 rounded-xl">
                          <p className="text-green-800 font-medium">
                            {splitType === 'equal' ? 'Equal Split' : 'Item Split'}
                          </p>
                          <p className="text-green-600">
                            {splitType === 'equal' 
                              ? 'Everyone pays the same amount' 
                              : 'Pay for specific items'}
                          </p>
                        </div>

                        <div>
                          <label htmlFor="splitCount" className="text-gray-700">Number of People</label>
                          <Input
                            id="splitCount"
                            type="number"
                            placeholder="Enter number of people"
                            value={splitCount}
                            onChange={(e) => setSplitCount(e.target.value)}
                            className="h-12 bg-white/80 border-green-200 focus:border-green-300 rounded-xl mt-2"
                            min="2"
                          />
                          {splitCount && parseInt(splitCount) > 1 && (
                            <p className="text-sm text-green-600 mt-1">
                              Each person pays: {formatPrice(getSplitAmount())}
                            </p>
                          )}
                        </div>

                        {splitQR ? (
                          <div className="text-center space-y-4">
                            <div className="bg-white p-4 rounded-xl border border-green-200">
                              <img src={splitQR} alt="Split Payment QR" className="mx-auto w-48 h-48" />
                            </div>
                            <div className="space-y-2">
                              <p className="text-sm text-gray-600">Share this QR code with others</p>
                              <Button
                                onClick={handleSplitPayment}
                                disabled={processing}
                                className="w-full bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white"
                              >
                                {processing ? 'Processing...' : 'Complete My Payment'}
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex space-x-3">
                            <Button
                              onClick={() => setSplitType(null)}
                              variant="outline"
                              className="flex-1 border-gray-200 text-gray-600 hover:bg-gray-50"
                            >
                              Back
                            </Button>
                            <Button
                              onClick={generateSplitQR}
                              className="flex-1 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white"
                            >
                              Generate QR
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Bottom Menu */}
      <BottomMenu 
        currentPage="customer-payment"
        onNavigate={onNavigate}
        cartItemCount={getTotalCartItems()}
      />
    </div>
  );
}