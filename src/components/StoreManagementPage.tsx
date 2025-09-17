import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { ArrowLeft, Plus, QrCode, ShoppingBag, Receipt, Pencil, Trash, Store } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { QRCodeGeneratorModal } from './QRCodeGeneratorModal';
import { translateCategory } from '../utils/translation';

// Safe environment variable access with fallbacks
const getEnvVar = (key: string, fallback: string) => {
  // For this environment, we'll just use the fallback values
  // This ensures the app works regardless of environment variable setup
  return fallback;
};

interface StoreManagementPageProps {
  store: any;
  walletAddress: string;
  accessToken: string;
  onBack: () => void;
  onCreateMenu: () => void;
  onEditMenu: (menu: any) => void;
  onViewOrders: () => void;
}

export function StoreManagementPage({ store, walletAddress, accessToken, onBack, onCreateMenu, onEditMenu, onViewOrders }: StoreManagementPageProps) {
  const [menus, setMenus] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showQRModal, setShowQRModal] = useState(false);
  const [translatedCategories, setTranslatedCategories] = useState<Record<string, string>>({});

  useEffect(() => {
    if (store) {
      fetchMenus();
    }
  }, [store]);

  // Translate categories when menus change
  useEffect(() => {
    const translateCategoriesAsync = async () => {
      if (menus.length > 0) {
        const categories = [...new Set(menus.map(menu => menu.category || 'Other'))];
        const translations: Record<string, string> = {};
        
        for (const category of categories) {
          try {
            const translated = await translateCategory(category);
            translations[category] = translated;
          } catch (error) {
            console.error('Translation error for category:', category, error);
            translations[category] = category; // Fallback to original
          }
        }
        
        setTranslatedCategories(translations);
      }
    };

    translateCategoriesAsync();
  }, [menus]);

  const fetchMenus = async () => {
    try {
      const response = await fetch(`${getEnvVar('VITE_SUPABASE_URL', 'https://lftzulzxztwzpmwwswoy.supabase.co')}/functions/v1/boss-get-menu-list?storeId=${store.storeId}`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setMenus(data.menus || []);
      } else {
        console.log('Failed to load menu information:', await response.text());
        setMenus([]);
      }
    } catch (error) {
      console.error('Fetch menus error:', error);
      toast.error('Failed to load menu information');
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return '$' + new Intl.NumberFormat('en-US').format(price);
  };

  const groupMenusByCategory = (menus: any[]) => {
    const grouped = menus.reduce((acc, menu) => {
      const category = menu.categoryName || menu.category || 'Other';
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push(menu);
      return acc;
    }, {});

    // Sort menus within each category by display order or creation date
    Object.keys(grouped).forEach(category => {
      grouped[category].sort((a: any, b: any) => {
        // Sort by displayOrder first, then by name
        if (a.displayOrder !== undefined && b.displayOrder !== undefined) {
          return a.displayOrder - b.displayOrder;
        }
        return a.name.localeCompare(b.name);
      });
    });

    return grouped;
  };

  const handleDeleteMenu = async (menuId: string, menuName: string) => {
    if (!window.confirm(`Are you sure you want to delete "${menuName}"?`)) {
      return;
    }

    try {
      const response = await fetch(`${getEnvVar('VITE_SUPABASE_URL', 'https://lftzulzxztwzpmwwswoy.supabase.co')}/functions/v1/boss-delete-menu?storeId=${store.storeId}&menuId=${menuId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      const data = await response.json();
      
      if (response.ok) {
        toast.success('Menu item deleted successfully!');
        fetchMenus(); // Refresh the menu list
      } else {
        toast.error(data.error || 'Failed to delete menu item');
      }
    } catch (error) {
      console.error('Delete menu error:', error);
      toast.error('Failed to delete menu item');
    }
  };

  if (!store) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-cyan-50 flex items-center justify-center">
        <p className="text-purple-700">Loading store information...</p>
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
              <Button
                variant="ghost"
                size="sm"
                onClick={onBack}
                className="p-2 hover:bg-purple-50"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">{store.storeName || store.name}</h1>
                <p className="text-sm text-purple-600">Store Management</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Store Info Card */}
      <div className="p-4">
        <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50 mb-4">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-semibold text-lg text-gray-900">{store.storeName || store.name}</h2>
                <p className="text-gray-600 text-sm">{store.addressName || store.address}</p>
                <p className="text-gray-600 text-sm">{store.phoneNumber || store.phone}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowQRModal(true)}
                className="flex items-center space-x-2 border-purple-200 text-purple-600 hover:bg-purple-50"
              >
                <QrCode className="w-4 h-4" />
                <span>QR Code</span>
              </Button>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Button
                onClick={onViewOrders}
                className="h-12 bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white rounded-xl flex items-center justify-center space-x-2 shadow-lg transform transition-all duration-200 hover:scale-105"
              >
                <Receipt className="w-5 h-5" />
                <span>Orders</span>
              </Button>
              <Button
                onClick={onCreateMenu}
                className="h-12 bg-gradient-to-r from-green-400 to-emerald-500 hover:from-green-500 hover:to-emerald-600 text-white rounded-xl flex items-center justify-center space-x-2 shadow-lg transform transition-all duration-200 hover:scale-105"
              >
                <Plus className="w-5 h-5" />
                <span>Add Menu</span>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Menu Management */}
        <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center space-x-2 text-gray-900">
                <ShoppingBag className="w-5 h-5 text-purple-600" />
                <span>Menu Management</span>
              </CardTitle>
              <Badge variant="secondary" className="bg-purple-100 text-purple-700">{menus.length} items</Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500 mx-auto mb-2"></div>
                <p className="text-purple-700">Loading menus...</p>
              </div>
            ) : menus.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-12 h-12 bg-gradient-to-r from-purple-200 to-cyan-200 rounded-xl mx-auto mb-3 flex items-center justify-center shadow-lg">
                  <ShoppingBag className="w-6 h-6 text-purple-600" />
                </div>
                <h3 className="font-medium text-gray-900 mb-1">No menus registered</h3>
                <p className="text-gray-600 text-sm mb-4">Create your first menu item!</p>
                <Button
                  onClick={onCreateMenu}
                  className="bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white px-4 py-2 rounded-xl shadow-lg"
                >
                  Add Menu Item
                </Button>
              </div>
            ) : (
              <div className="space-y-6">
                {Object.entries(groupMenusByCategory(menus)).map(([category, categoryMenus]) => (
                  <div key={category}>
                    <h3 className="font-medium text-gray-900 mb-3 px-2">{translatedCategories[category] || category}</h3>
                    <div className="space-y-2">
                      {(categoryMenus as any[]).map((menu) => (
                        <div
                          key={menu.id}
                          className="cursor-pointer transition-all duration-200 transform hover:scale-[1.02] hover:shadow-md bg-white/50 hover:bg-white/70 backdrop-blur-sm rounded-xl border border-purple-100/30 p-3 active:scale-[0.98]"
                          onClick={() => onEditMenu(menu)}
                        >
                          <div className="flex items-center space-x-4">
                            <div className="w-16 h-16 bg-gradient-to-r from-purple-200 to-cyan-200 rounded-xl flex items-center justify-center shadow-lg overflow-hidden relative">
                              {menu.imageUrl ? (
                                <img 
                                  src={menu.imageUrl} 
                                  alt={menu.name}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    const target = e.target as HTMLImageElement;
                                    target.style.display = 'none';
                                    const fallback = target.nextElementSibling as HTMLElement;
                                    if (fallback) fallback.classList.remove('hidden');
                                  }}
                                />
                              ) : null}
                              <span className={`text-2xl ${menu.imageUrl ? 'hidden' : 'block'}`}>🍽️</span>
                            </div>
                            <div className="flex-1">
                              <h4 className="font-medium text-gray-900">{menu.name}</h4>
                              <p className="text-sm text-gray-600 mb-1">{menu.description}</p>
                              <div className="flex items-center space-x-2">
                                <span className="font-semibold text-purple-600">{formatPrice(menu.price)}</span>
                                {menu.soldOut && (
                                  <Badge variant="destructive" className="text-xs">Sold Out</Badge>
                                )}
                              </div>
                            </div>
                            <div className="text-gray-400 text-lg">
                              ›
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* QR Code Generation Modal */}
      <QRCodeGeneratorModal
        isOpen={showQRModal}
        onClose={() => setShowQRModal(false)}
        store={store}
      />
    </div>
  );
}