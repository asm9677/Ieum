import React, { useState, useEffect, useRef } from 'react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { ArrowLeft, ShoppingCart, Plus, Minus, Search, Share2 } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { BottomMenu } from './BottomMenu';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { translateCategory } from '../utils/translation';

interface CustomerMenuPageProps {
  walletAddress: string;
  accessToken: string;
  customerData: any;
  onBack: () => void;
  onAddToCart: (cart: any[]) => void;
  onGoToCart: () => void;
  onNavigate?: (page: string) => void;
  supabase?: any; // Accept supabase client as prop
}

export function CustomerMenuPage({ walletAddress, accessToken, customerData, onBack, onAddToCart, onGoToCart, onNavigate, supabase }: CustomerMenuPageProps) {
  const [store, setStore] = useState<any>(null);
  const [menus, setMenus] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<any[]>(customerData.cart || []);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [translatedCategories, setTranslatedCategories] = useState<Record<string, string>>({});
  const categoryRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  useEffect(() => {
    if (customerData.storeId) {
      fetchStoreAndMenus();
    }
  }, [customerData.storeId]);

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

  // Sync local cart with customerData.cart when returning from cart page
  useEffect(() => {
    setCart(customerData.cart || []);
  }, [customerData.cart]);

  const fetchStoreAndMenus = async () => {
    try {
      setLoading(true);
      
      const storeId = customerData.storeId;
      console.log('Fetching menus for store:', storeId);
      
      // Use new API endpoint to get menus by store
      const baseUrl = `https://lftzulzxztwzpmwwswoy.supabase.co/functions/v1`;
      const response = await fetch(`${baseUrl}/get-menus-by-store?store_id=${encodeURIComponent(storeId)}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        if (response.status === 404) {
          // Store not found - navigate to store not found page
          console.log('Store not found, navigating to store-not-found page');
          if (onNavigate) {
            onNavigate('store-not-found');
          }
          return;
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      console.log('API response:', result);

      if (!result.success) {
        // Check if this is a store not found error
        if (result.message && (
          result.message.toLowerCase().includes('store not found') ||
          result.message.toLowerCase().includes('not found') ||
          result.message.toLowerCase().includes('does not exist')
        )) {
          console.log('Store not found in API response, navigating to store-not-found page');
          if (onNavigate) {
            onNavigate('store-not-found');
          }
          return;
        }
        throw new Error(result.message || 'Failed to fetch menus');
      }

      // Check if we have any categories and menus
      if (!result.data.categories || result.data.categories.length === 0) {
        console.log('No categories found for store, navigating to store-not-found page');
        if (onNavigate) {
          onNavigate('store-not-found');
        }
        return;
      }

      // Extract store info from first category if available
      const firstCategory = result.data.categories[0];
      if (firstCategory.menus && firstCategory.menus.length > 0) {
        // Set basic store info (we can enhance this with a separate store info API if needed)
        setStore({ 
          name: 'Restaurant', // Default name, could be fetched separately
          id: storeId 
        });
      } else {
        // No menus available - treat as store not found
        console.log('No menus found for store, navigating to store-not-found page');
        if (onNavigate) {
          onNavigate('store-not-found');
        }
        return;
      }

      // Transform menu data from API response to match current component format
      const transformedMenus: any[] = [];
      
      result.data.categories.forEach((categoryData: any) => {
        const categoryName = categoryData.category.name;
        
        categoryData.menus.forEach((menu: any) => {
          transformedMenus.push({
            id: menu.id,
            name: menu.name,
            price: menu.price,
            description: menu.description || '',
            category: categoryName,
            imageUrl: menu.image_url || null,
            soldOut: menu.is_sold_out || false,
            stock: menu.stock_quantity || null
          });
        });
      });

      // Filter available menus (not sold out)
      const availableMenus = transformedMenus.filter(menu => !menu.soldOut);
      setMenus(availableMenus);

    } catch (error: any) {
      console.error('Fetch error:', error);
      
      // Check if this is a network or other error that we should handle with store not found
      if (error.message && (
        error.message.includes('fetch') ||
        error.message.includes('network') ||
        error.message.includes('Failed to fetch') ||
        error.message.includes('HTTP error! status: 5')
      )) {
        // Server error or network issue - show store not found page
        console.log('Network/server error, navigating to store-not-found page');
        if (onNavigate) {
          onNavigate('store-not-found');
        }
        return;
      }
      
      // For other errors, still show store not found page instead of toast
      console.log('General error, navigating to store-not-found page');
      if (onNavigate) {
        onNavigate('store-not-found');
      }
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return '$' + new Intl.NumberFormat('en-US').format(price);
  };

  const groupMenusByCategory = (menus: any[]) => {
    const grouped = menus.reduce((acc, menu) => {
      const category = menu.category || 'Other';
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push(menu);
      return acc;
    }, {});

    return grouped;
  };

  const getCartItemQuantity = (menuId: string) => {
    // Calculate total quantity for this menuId across all cart items
    return cart
      .filter(item => item.menuId === menuId)
      .reduce((total, item) => total + item.quantity, 0);
  };

  const addToCart = (menu: any) => {
    const existingItem = cart.find(item => item.menuId === menu.id);
    let newCart;

    if (existingItem) {
      // Remove all instances of this item first, then add one with updated quantity
      const filteredCart = cart.filter(item => item.menuId !== menu.id);
      newCart = [...filteredCart, {
        menuId: menu.id,
        name: menu.name,
        price: menu.price,
        quantity: existingItem.quantity + 1,
        storeId: customerData.storeId,
        tableId: customerData.tableId,
        imageUrl: menu.imageUrl || null
      }];
    } else {
      newCart = [...cart, {
        menuId: menu.id,
        name: menu.name,
        price: menu.price,
        quantity: 1,
        storeId: customerData.storeId,
        tableId: customerData.tableId,
        imageUrl: menu.imageUrl || null
      }];
    }

    setCart(newCart);
    // Also update the parent customerData immediately
    onAddToCart(newCart);
  };

  const removeFromCart = (menuId: string) => {
    const existingItem = cart.find(item => item.menuId === menuId);
    if (!existingItem) return;

    let newCart;
    if (existingItem.quantity > 1) {
      // Remove all instances first, then add one with decreased quantity
      const filteredCart = cart.filter(item => item.menuId !== menuId);
      newCart = [...filteredCart, {
        ...existingItem,
        quantity: existingItem.quantity - 1
      }];
    } else {
      newCart = cart.filter(item => item.menuId !== menuId);
    }

    setCart(newCart);
    // Also update the parent customerData immediately
    onAddToCart(newCart);
  };

  const getTotalCartItems = () => {
    return cart.reduce((total, item) => total + item.quantity, 0);
  };

  const scrollToCategory = (category: string) => {
    setSelectedCategory(category);
  };

  // Get filtered menus based on selected category
  const getFilteredMenus = () => {
    let filteredMenus = menus;
    
    // Filter by category if selected
    if (selectedCategory !== null) {
      filteredMenus = filteredMenus.filter(menu => (menu.category || 'Other') === selectedCategory);
    }
    
    // Filter by search query if provided
    if (searchQuery.trim()) {
      filteredMenus = filteredMenus.filter(menu => 
        menu.name.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
        menu.description.toLowerCase().includes(searchQuery.trim().toLowerCase())
      );
    }
    
    return filteredMenus;
  };

  const getCategories = () => {
    return [...new Set(menus.map(menu => menu.category || 'Other'))];
  };

  // Detect user's operating system and browser
  const detectOS = () => {
    const userAgent = navigator.userAgent.toLowerCase();
    
    if (/iphone|ipad|ipod/.test(userAgent)) {
      return 'ios';
    } else if (/android/.test(userAgent)) {
      return 'android';
    } else if (/macintosh|mac os x/.test(userAgent)) {
      return 'macos';
    } else if (/windows/.test(userAgent)) {
      return 'windows';
    } else {
      return 'unknown';
    }
  };

  // Check if Web Share API is properly supported
  const isWebShareSupported = () => {
    // Check for Web Share API support
    if (!navigator.share) {
      return false;
    }
    
    // Check if running in secure context (required for Web Share API)
    if (!window.isSecureContext) {
      console.warn('Web Share API requires secure context (HTTPS)');
      return false;
    }
    
    return true;
  };

  const handleShare = async () => {
    const shareUrl = generateShareURL();
    const shareText = `Check out the menu at ${store?.name}! 🍽️`;
    const os = detectOS();
    
    // Only proceed if Web Share API is supported
    if (!isWebShareSupported()) {
      console.log('Web Share API not supported on this device');
      return;
    }

    try {
      let shareData;
      
      // Android Chrome specific optimization for better Sharesheet experience
      if (os === 'android') {
        // For Android, provide more detailed share data for better app recognition
        shareData = {
          title: `${store?.name} - Digital Menu`,
          text: `${shareText}\n\nOrder online: ${shareUrl}`,
          url: shareUrl,
        };
      } else {
        // For iOS and other platforms
        shareData = {
          title: `${store?.name} - Digital Menu`,
          text: shareText,
          url: shareUrl,
        };
      }
      
      // Check if the data can be shared (if canShare is available)
      if (navigator.canShare && !navigator.canShare(shareData)) {
        console.log('Share data cannot be shared on this device');
        return;
      }
      
      // Use Web Share API for native sharing (iOS Share Sheet / Android Sharesheet)
      await navigator.share(shareData);
      
      console.log('Successfully shared via native share sheet on', os);
    } catch (error: any) {
      if (error.name !== 'AbortError') {
        console.log('Native share failed on', os, ':', error);
      } else {
        console.log('User cancelled native sharing on', os);
      }
    }
  };

  // Generate sharing URL for the store
  const generateShareURL = () => {
    const baseUrl = window.location.origin; // Use current domain instead of hardcoded example.com
    const storeId = customerData.storeId; // Use the store ID from customerData
    return `${baseUrl}?store=${storeId}&table=${customerData.tableId || '1'}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-cyan-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-purple-700">Loading menu...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white pb-20">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="px-4 py-3">
          <div className="flex items-center justify-between">
            {!showSearch ? (
              <>
                <div className="flex items-center space-x-3">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={onBack}
                    className="p-2 hover:bg-gray-50"
                  >
                    <ArrowLeft className="w-6 h-6 text-gray-700" />
                  </Button>
                  <h1 className="text-lg font-semibold text-gray-900">{store?.name}</h1>
                </div>
                <div className="flex items-center space-x-2">
                  {isWebShareSupported() && (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="p-2"
                      onClick={handleShare}
                    >
                      <Share2 className="w-5 h-5 text-gray-700" />
                    </Button>
                  )}
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="p-2"
                    onClick={() => setShowSearch(true)}
                  >
                    <Search className="w-5 h-5 text-gray-700" />
                  </Button>
                  {getTotalCartItems() > 0 && (
                    <Button
                      onClick={onGoToCart}
                      className="relative bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white rounded-xl p-2"
                    >
                      <ShoppingCart className="w-5 h-5" />
                    </Button>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center space-x-3 flex-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowSearch(false);
                    setSearchQuery('');
                  }}
                  className="p-2 hover:bg-gray-50"
                >
                  <ArrowLeft className="w-6 h-6 text-gray-700" />
                </Button>
                <div className="flex-1 relative">
                  <input
                    type="text"
                    placeholder="Search menu items..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full h-10 px-4 pr-10 bg-gray-100 border-0 rounded-full text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white"
                    autoFocus
                  />
                  {searchQuery && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-1 top-1/2 transform -translate-y-1/2 p-1 h-8 w-8 hover:bg-gray-200 rounded-full"
                    >
                      ×
                    </Button>
                  )}
                </div>
                {getTotalCartItems() > 0 && (
                  <Button
                    onClick={onGoToCart}
                    className="relative bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white rounded-xl p-2"
                  >
                    <ShoppingCart className="w-5 h-5" />
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      {!showSearch && (
        <div className="bg-white border-b border-gray-100 sticky top-[64px] z-10">
          <div className="px-4 py-3">
            <div className="flex space-x-2 overflow-x-auto scrollbar-hide">
              <Button
                variant={selectedCategory === null ? "default" : "ghost"}
                size="sm"
                onClick={() => setSelectedCategory(null)}
                className={`whitespace-nowrap rounded-full px-4 py-2 ${
                  selectedCategory === null 
                    ? 'bg-black text-white hover:bg-gray-800' 
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <Search className="w-4 h-4 mr-2" />
                All Menu
              </Button>
              {getCategories().map((category) => (
                <Button
                  key={category}
                  variant={selectedCategory === category ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setSelectedCategory(category)}
                  className={`whitespace-nowrap rounded-full px-4 py-2 ${
                    selectedCategory === category
                      ? 'bg-black text-white hover:bg-gray-800'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {translatedCategories[category] || category}
                </Button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Menu Items */}
      <div className="px-4 py-6">
        <div className="space-y-8">
          {showSearch || selectedCategory !== null ? (
            // Show filtered menus when searching or a specific category is selected
            <div className="space-y-6">
              {showSearch && (
                <div className="mb-4">
                  <h2 className="text-xl font-semibold text-gray-900">
                    {searchQuery ? `Search results for "${searchQuery}"` : 'Search Menu'}
                  </h2>
                  <div className="w-full h-px bg-gray-200 mt-2"></div>
                </div>
              )}
              
              {!showSearch && selectedCategory && (
                <div className="mb-4">
                  <h2 className="text-xl font-semibold text-gray-900">{translatedCategories[selectedCategory] || selectedCategory}</h2>
                  <div className="w-full h-px bg-gray-200 mt-2"></div>
                </div>
              )}
              
              {getFilteredMenus().map((menu, index) => (
                <div
                  key={menu.id}
                  className="flex items-start justify-between bg-white"
                >
                  {/* Menu Info */}
                  <div className="flex items-start space-x-4 flex-1">
                    <div className="flex flex-col space-y-2 flex-1">
                      <h3 className="text-lg font-semibold text-gray-900">{menu.name}</h3>
                      <p className="text-sm text-gray-600 line-clamp-2">{menu.description}</p>
                      <div className="pt-1">
                        <span className="text-lg font-semibold text-gray-900">{formatPrice(menu.price)}</span>
                        {menu.soldOut && (
                          <Badge variant="destructive" className="ml-2 text-xs">Sold Out</Badge>
                        )}
                      </div>
                    </div>
                    
                    {/* Menu Image and Add Button */}
                    <div className="relative">
                      <div className="w-24 h-24 rounded-xl overflow-hidden bg-gray-100">
                        {menu.imageUrl ? (
                          <ImageWithFallback 
                            src={menu.imageUrl} 
                            alt={menu.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-400">
                            <span className="text-2xl">🍽️</span>
                          </div>
                        )}
                      </div>
                      
                      {/* Add Button */}
                      <div className="absolute -bottom-2 -right-2">
                        {getCartItemQuantity(menu.id) > 0 ? (
                          <div className="flex items-center bg-white rounded-full border shadow-md">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeFromCart(menu.id)}
                              className="w-8 h-8 p-0 rounded-full hover:bg-gray-50"
                            >
                              <Minus className="w-4 h-4" />
                            </Button>
                            <span className="px-2 text-sm font-medium">
                              {getCartItemQuantity(menu.id)}
                            </span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => addToCart(menu)}
                              disabled={menu.soldOut}
                              className="w-8 h-8 p-0 rounded-full hover:bg-gray-50"
                            >
                              <Plus className="w-4 h-4" />
                            </Button>
                          </div>
                        ) : (
                          <Button
                            onClick={() => addToCart(menu)}
                            disabled={menu.soldOut}
                            size="sm"
                            className="w-8 h-8 p-0 rounded-full bg-white border shadow-md hover:bg-gray-50"
                            variant="ghost"
                          >
                            <Plus className="w-4 h-4 text-gray-700" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              
              {getFilteredMenus().length === 0 && (
                <div className="text-center py-8">
                  <div className="w-12 h-12 bg-gradient-to-r from-purple-200 to-cyan-200 rounded-xl mx-auto mb-3 flex items-center justify-center">
                    <span className="text-2xl">🍽️</span>
                  </div>
                  <h3 className="font-medium text-gray-900 mb-1">
                    {showSearch ? 'No menu items found' : 'No items in this category'}
                  </h3>
                  <p className="text-gray-600 text-sm">
                    {showSearch ? 'Try searching with different keywords' : 'Try selecting a different category'}
                  </p>
                </div>
              )}
            </div>
          ) : (
            // Show all menus grouped by category when "All Menu" is selected and not searching
            Object.entries(groupMenusByCategory(menus)).map(([category, categoryMenus], categoryIndex) => (
              <div 
                key={category} 
                ref={el => categoryRefs.current[category] = el}
                className="scroll-mt-32"
              >
                {/* Category Title */}
                <div className="mb-4">
                  <h2 className="text-xl font-semibold text-gray-900">{translatedCategories[category] || category}</h2>
                  <div className="w-full h-px bg-gray-200 mt-2"></div>
                </div>
                
                <div className="space-y-6">
                  {(categoryMenus as any[]).map((menu, index) => (
                    <div
                      key={menu.id}
                      className="flex items-start justify-between bg-white"
                    >
                      {/* Menu Info */}
                      <div className="flex items-start space-x-4 flex-1">
                        <div className="flex flex-col space-y-2 flex-1">
                          <h3 className="text-lg font-semibold text-gray-900">{menu.name}</h3>
                          <p className="text-sm text-gray-600 line-clamp-2">{menu.description}</p>
                          <div className="pt-1">
                            <span className="text-lg font-semibold text-gray-900">{formatPrice(menu.price)}</span>
                            {menu.soldOut && (
                              <Badge variant="destructive" className="ml-2 text-xs">Sold Out</Badge>
                            )}
                          </div>
                        </div>
                        
                        {/* Menu Image and Add Button */}
                        <div className="relative">
                          <div className="w-24 h-24 rounded-xl overflow-hidden bg-gray-100">
                            {menu.imageUrl ? (
                              <ImageWithFallback 
                                src={menu.imageUrl} 
                                alt={menu.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-gray-400">
                                <span className="text-2xl">🍽️</span>
                              </div>
                            )}
                          </div>
                          
                          {/* Add Button */}
                          <div className="absolute -bottom-2 -right-2">
                            {getCartItemQuantity(menu.id) > 0 ? (
                              <div className="flex items-center bg-white rounded-full border shadow-md">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => removeFromCart(menu.id)}
                                  className="w-8 h-8 p-0 rounded-full hover:bg-gray-50"
                                >
                                  <Minus className="w-4 h-4" />
                                </Button>
                                <span className="px-2 text-sm font-medium">
                                  {getCartItemQuantity(menu.id)}
                                </span>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => addToCart(menu)}
                                  disabled={menu.soldOut}
                                  className="w-8 h-8 p-0 rounded-full hover:bg-gray-50"
                                >
                                  <Plus className="w-4 h-4" />
                                </Button>
                              </div>
                            ) : (
                              <Button
                                onClick={() => addToCart(menu)}
                                disabled={menu.soldOut}
                                size="sm"
                                className="w-8 h-8 p-0 rounded-full bg-white border shadow-md hover:bg-gray-50"
                                variant="ghost"
                              >
                                <Plus className="w-4 h-4 text-gray-700" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Floating Cart Button - Above Bottom Menu */}
      {getTotalCartItems() > 0 && (
        <div className="fixed bottom-20 left-4 right-4 z-20">
          <Button
            onClick={onGoToCart}
            className="w-full h-14 bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white rounded-2xl shadow-xl flex items-center justify-center space-x-3 border-2 border-white"
          >
            <div className="flex items-center space-x-3">
              <ShoppingCart className="w-6 h-6" />
              <div className="flex flex-col items-start">
                <span className="font-semibold">View Cart</span>
                <span className="text-sm opacity-90">{getTotalCartItems()} item{getTotalCartItems() !== 1 ? 's' : ''} added</span>
              </div>
            </div>
            <div className="ml-auto">
              <span className="text-lg font-bold">
                ${new Intl.NumberFormat('en-US').format(
                  cart.reduce((total, item) => total + (item.price * item.quantity), 0)
                )}
              </span>
            </div>
          </Button>
        </div>
      )}

      {/* Bottom Menu */}
      <BottomMenu 
        currentPage="customer-menu"
        onNavigate={(page: string) => {
          if (page === 'customer-main') {
            onBack();
          } else if (page === 'customer-cart') {
            onGoToCart();
          } else if (onNavigate) {
            onNavigate(page);
          }
        }}
        cartItemCount={getTotalCartItems()}
      />
    </div>
  );
}