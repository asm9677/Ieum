import React, { useState, useRef, useEffect } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { ArrowLeft, Upload, MapPin, Store, Image, Search, CheckCircle, Phone, Copy, Wallet, Loader2, X } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { translateCategory } from '../utils/translation';

// Safe environment variable access with fallbacks
const getEnvVar = (key: string, fallback: string) => {
  // For this environment, we'll just use the fallback values
  // This ensures the app works regardless of environment variable setup
  return fallback;
};

interface StoreRegistrationPageProps {
  walletAddress: string;
  accessToken: string;
  onBack: () => void;
  onSuccess: () => void;
}

export function StoreRegistrationPage({ walletAddress, accessToken, onBack, onSuccess }: StoreRegistrationPageProps) {
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    detailAddress: '',
    phone: '',
    businessNumber: '',
    walletAddress: walletAddress, // Default to current wallet address
    description: '',
    logo: null as File | null,
  });
  const [loading, setLoading] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoUrl, setLogoUrl] = useState<string>(''); // Store the uploaded logo URL
  const [logoUploading, setLogoUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [selectedStore, setSelectedStore] = useState<any>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [translatedCategories, setTranslatedCategories] = useState<Record<string, string>>({});

  // Update wallet address when it changes
  useEffect(() => {
    setFormData(prev => ({
      ...prev,
      walletAddress: walletAddress
    }));
  }, [walletAddress]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const copyWalletAddress = () => {
    navigator.clipboard.writeText(walletAddress);
    toast.success('Wallet address copied!');
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      toast.error('Please enter a search query');
      return;
    }
    
    setSearchLoading(true);
    
    try {
      const allResults: any[] = [];
      let page = 1;
      let isEnd = false;
      
      // Fetch all pages of results
      while (!isEnd && page <= 3) { // Kakao API allows max 3 pages
        const response = await fetch(
          `https://dapi.kakao.com/v2/local/search/keyword.json?query=${encodeURIComponent(searchQuery)}&size=15&page=${page}`,
          {
            headers: {
              'Authorization': 'KakaoAK a369473bc24ea32347492132249bb696'
            }
          }
        );
        
        if (!response.ok) {
          throw new Error('Search failed');
        }
        
        const data = await response.json();
        
        if (data.documents && data.documents.length > 0) {
          allResults.push(...data.documents);
        }
        
        // Check if this is the last page
        isEnd = data.meta?.is_end || false;
        page++;
      }
      
      if (allResults.length > 0) {
        setSearchResults(allResults);
        
        // Translate categories for all search results
        const categoryPromises = allResults.map(async (store) => {
          const category = store.category_group_name || store.category_name?.split(' > ')[0] || '일반';
          try {
            const translated = await translateCategory(category);
            return { original: category, translated };
          } catch (error) {
            return { original: category, translated: category };
          }
        });
        
        const categoryTranslations = await Promise.all(categoryPromises);
        const translationsMap = categoryTranslations.reduce((acc, { original, translated }) => {
          acc[original] = translated;
          return acc;
        }, {} as Record<string, string>);
        
        setTranslatedCategories(prev => ({ ...prev, ...translationsMap }));
        
        toast.success(`Found ${allResults.length} stores`);
      } else {
        setSearchResults([]);
        toast.info('No stores found');
      }
    } catch (error) {
      console.error('Search error:', error);
      toast.error('Search failed. Please try again.');
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleStoreSelect = (store: any) => {
    setSelectedStore(store);
    setSearchResults([]);
    setShowSearch(false);
    
    // Auto-fill form data
    setFormData(prev => ({
      ...prev,
      name: store.place_name || '',
      address: store.address_name || '',
      phone: store.phone || ''
    }));
    
    // Translate category for selected store if not already translated
    const category = store.category_group_name || store.category_name?.split(' > ')[0] || '일반';
    if (!translatedCategories[category]) {
      translateCategory(category).then(translated => {
        setTranslatedCategories(prev => ({
          ...prev,
          [category]: translated
        }));
      }).catch(() => {
        setTranslatedCategories(prev => ({
          ...prev,
          [category]: category
        }));
      });
    }
    
    toast.success('Store information loaded from Kakao Maps');
  };

  const toggleSearch = () => {
    setShowSearch(!showSearch);
    if (showSearch) {
      setSearchQuery('');
    }
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast.error('Please select a valid image file');
        return;
      }
      
      // Validate file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image size should be less than 5MB');
        return;
      }

      setFormData(prev => ({ ...prev, logo: file }));
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setLogoPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);

      // Upload to server immediately
      await uploadLogoToServer(file);
    }
  };

  const uploadLogoToServer = async (file: File) => {
    setLogoUploading(true);
    
    try {
      const formData = new FormData();
      formData.append('image', file);

      // Set upload type to distinguish between logo and menu image uploads
      formData.append('uploadType', 'logo');
      
      const response = await fetch(`${getEnvVar('VITE_SUPABASE_URL', 'https://lftzulzxztwzpmwwswoy.supabase.co')}/functions/v1/make-server-7492577a`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        setLogoUrl(data.imageUrl);
        toast.success('Logo uploaded successfully!');
      } else {
        toast.error(data.error || 'Failed to upload logo');
        console.error('Logo upload error:', data);
      }
    } catch (error) {
      console.error('Logo upload error:', error);
      toast.error('Failed to upload logo');
    } finally {
      setLogoUploading(false);
    }
  };

  const handleImageUpload = () => {
    if (logoUploading) return; // Prevent clicking during upload
    fileInputRef.current?.click();
  };

  const removeImage = () => {
    setFormData(prev => ({ ...prev, logo: null }));
    setLogoPreview(null);
    setLogoUrl(''); // Clear the uploaded URL as well
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.address || !formData.phone) {
      toast.error('Please fill in all required fields.');
      return;
    }

    setLoading(true);
    try {
      // Prepare data according to new API spec
      // DO NOT include userId - server will extract it from auth token
      const storeData = {
        storeName: formData.name,
        phoneNumber: formData.phone,
        businessNumber: formData.businessNumber,
        ownerName: '', // You might want to add this field to the form
        category: selectedStore?.category_group_name || selectedStore?.category_name?.split(' > ')[0] || 'General',
        description: formData.description,
        logoUrl: logoUrl || '', // Use uploaded logo URL instead of base64
        addressName: formData.address,
        roadAddressName: selectedStore?.road_address_name || formData.address,
        addressDetail: formData.detailAddress,
        kakaoPlaceId: selectedStore?.id || '',
        kakaoPlaceUrl: selectedStore?.place_url || '',
        kakaoCategoryName: selectedStore?.category_name || '',
        kakaoCategoryGroupCode: selectedStore?.category_group_code || '',
        kakaoCategoryGroupName: selectedStore?.category_group_name || '',
        latitude: selectedStore?.y ? parseFloat(selectedStore.y) : null,
        longitude: selectedStore?.x ? parseFloat(selectedStore.x) : null,
        walletAddress: formData.walletAddress,
      };

      const response = await fetch(`${getEnvVar('VITE_SUPABASE_URL', 'https://lftzulzxztwzpmwwswoy.supabase.co')}/functions/v1/boss-create-store`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify(storeData),
      });

      const data = await response.json();
      
      if (response.ok) {
        toast.success('Store registered successfully!');
        onSuccess();
      } else {
        toast.error(data.error || 'Failed to register store');
      }
    } catch (error) {
      console.error('Store registration error:', error);
      toast.error('Failed to register store');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen toss-gradient">
      {/* Header */}
      <div className="bg-white/90 backdrop-blur-md border-b border-gray-200/30 sticky top-0 z-10 shadow-sm">
        <div className="px-4 py-3">
          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={onBack}
              className="p-2 hover:bg-gray-50"
            >
              <ArrowLeft className="w-5 h-5 text-gray-700" />
            </Button>
            <h1 className="text-xl font-semibold text-gray-900">Register Store</h1>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="px-4 py-4 w-full max-w-2xl mx-auto space-y-4 pb-safe">
        {/* Find Your Store Section */}
        <Card className="toss-card">
          <CardHeader className="border-b border-gray-100 bg-gray-50/50 px-4 py-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <Search className="w-5 h-5 text-primary" />
                  <CardTitle className="text-lg text-gray-900">Find Your Store</CardTitle>
                </div>
                <p className="text-sm text-gray-600 mt-1">Search to automatically fill store information</p>
              </div>
              <div className="flex items-center">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={toggleSearch}
                  className="border-gray-200 text-primary hover:bg-gray-50 rounded-lg flex-shrink-0 text-sm px-3"
                >
                  {showSearch ? 'Hide' : 'Search'}
                </Button>
              </div>
            </div>
          </CardHeader>
          {showSearch && (
            <CardContent className="px-4 py-3">
              <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3 mb-3">
                <Input
                  placeholder="Search for stores, restaurants, cafes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="toss-input flex-1"
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  autoFocus
                />
                <Button
                  type="button"
                  onClick={handleSearch}
                  disabled={searchLoading}
                  className="toss-button px-6 text-sm"
                >
                  <Search className="w-4 h-4 mr-2" />
                  {searchLoading ? 'Searching...' : 'Search'}
                </Button>
              </div>

              {/* Loading State */}
              {searchLoading && (
                <div className="text-center py-4">
                  <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent mx-auto mb-3"></div>
                  <p className="text-gray-600 text-sm">Searching...</p>
                </div>
              )}

              {/* Search Results */}
              {!searchLoading && searchResults.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Store className="w-4 h-4 text-primary" />
                      <h4 className="text-base text-gray-900">Search Results</h4>
                    </div>
                    <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                      {searchResults.length} found
                    </span>
                  </div>
                  <div className="max-h-80 overflow-y-auto space-y-2">
                    {searchResults.map((store, index) => (
                      <div 
                        key={index} 
                        className="flex items-start justify-between p-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer"
                        onClick={() => handleStoreSelect(store)}
                      >
                        <div className="flex-1 min-w-0 pr-2">
                          <div className="space-y-1">
                            <h4 className="text-sm text-gray-900 line-clamp-2">{store.place_name}</h4>
                            
                            <p className="text-xs text-gray-600 flex items-start">
                              <MapPin className="w-3 h-3 flex-shrink-0 mr-1 mt-0.5" />
                              <span className="line-clamp-2">
                                {store.road_address_name || store.address_name}
                              </span>
                            </p>

                            {store.phone && (
                              <p className="text-xs text-gray-600 flex items-center">
                                <Phone className="w-3 h-3 flex-shrink-0 mr-1" />
                                <span>{store.phone}</span>
                              </p>
                            )}

                            <div className="flex items-center space-x-2">
                              <span className="px-2 py-1 bg-primary/10 text-primary text-xs rounded-full">
                                {translatedCategories[store.category_group_name || store.category_name?.split(' > ')[0] || '일반'] || store.category_group_name || store.category_name?.split(' > ')[0] || '일반'}
                              </span>
                              {store.distance && (
                                <span className="text-xs text-gray-500">
                                  {Math.round(parseFloat(store.distance))}m away
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        
                        <Button
                          type="button"
                          size="sm"
                          className="toss-button flex-shrink-0 text-xs px-3 py-1"
                        >
                          Select
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* No Results */}
              {!searchLoading && searchResults.length === 0 && searchQuery && (
                <div className="text-center py-4 text-gray-500">
                  <div className="w-12 h-12 bg-gray-100 rounded-lg mx-auto mb-3 flex items-center justify-center">
                    <Search className="w-6 h-6 text-gray-400" />
                  </div>
                  <p className="text-base text-gray-900">No results found</p>
                  <p className="text-sm text-gray-500">Try different search terms</p>
                </div>
              )}
            </CardContent>
          )}
        </Card>

        {selectedStore && (
          <Card className="border-0 bg-green-50 shadow-lg rounded-2xl border border-green-200">
            <CardContent className="px-4 py-3">
              <div className="flex items-start space-x-3">
                <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="w-5 h-5 text-white" />
                </div>
                <div className="space-y-2 flex-1 min-w-0">
                  <h3 className="text-lg text-green-800">Store Found</h3>
                  
                  <div className="space-y-1">
                    <div className="flex items-center flex-wrap gap-2">
                      <div className="flex items-center space-x-2">
                        <Store className="w-4 h-4 text-green-600" />
                        <span className="text-sm text-gray-800 break-words">{selectedStore.place_name}</span>
                      </div>
                      {selectedStore.category_name && (
                        <Badge variant="secondary" className="bg-green-100 text-green-700 hover:bg-green-200 text-xs">
                          {translatedCategories[selectedStore.category_group_name || selectedStore.category_name?.split(' > ')[0] || '일반'] || selectedStore.category_group_name || selectedStore.category_name?.split(' > ')[0] || '일반'}
                        </Badge>
                      )}
                    </div>
                    
                    <div className="flex items-start space-x-2">
                      <MapPin className="w-4 h-4 text-green-600 mt-0.5" />
                      <span className="text-sm text-gray-800 break-words">{selectedStore.address_name}</span>
                    </div>
                    
                    {selectedStore.phone && (
                      <div className="flex items-center space-x-2">
                        <Phone className="w-4 h-4 text-green-600" />
                        <span className="text-sm text-gray-800">{selectedStore.phone}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Card className="toss-card">
          <CardHeader className="border-b border-gray-100 bg-gray-50/50 px-4 py-4">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <Store className="w-5 h-5 text-primary" />
                  <CardTitle className="text-lg text-gray-900">Store Details</CardTitle>
                </div>
                <p className="text-sm text-gray-600 mt-1">Fill in the information needed to set up your store profile</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-4 py-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Two Column Layout - Store Name & Store Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-sm text-gray-700">Store Name * (Auto-filled)</Label>
                  <Input
                    id="name"
                    placeholder="Enter store name"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    className="toss-input bg-gray-50 text-gray-500 cursor-not-allowed"
                    disabled
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-sm text-gray-700">Store Number * (Auto-filled)</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="Enter store number"
                    value={formData.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                    className="toss-input bg-gray-50 text-gray-500 cursor-not-allowed"
                    disabled
                  />
                </div>
              </div>

              {/* Store Address Section */}
              {selectedStore ? (
                /* When store is selected - Two Column Layout: Store Address & Detail Address */
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="address" className="text-sm text-gray-700">Store Address * (Auto-filled)</Label>
                    <Input
                      id="address"
                      placeholder="Enter store address"
                      value={formData.address}
                      onChange={(e) => handleInputChange('address', e.target.value)}
                      className="toss-input bg-gray-50 text-gray-500 cursor-not-allowed"
                      disabled
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="detailAddress" className="text-sm text-gray-700">Detail Address</Label>
                    <Input
                      id="detailAddress"
                      placeholder="Enter additional address details"
                      value={formData.detailAddress}
                      onChange={(e) => handleInputChange('detailAddress', e.target.value)}
                      className="toss-input"
                    />
                  </div>
                </div>
              ) : (
                /* When no store selected - Full Width Store Address */
                <div className="space-y-2">
                  <Label htmlFor="address" className="text-sm text-gray-700">Store Address * (Auto-filled)</Label>
                  <Input
                    id="address"
                    placeholder="Enter store address"
                    value={formData.address}
                    onChange={(e) => handleInputChange('address', e.target.value)}
                    className="toss-input bg-gray-50 text-gray-500 cursor-not-allowed"
                    disabled
                  />
                </div>
              )}

              {/* Business Registration Number - Full Width */}
              <div className="space-y-2">
                <Label htmlFor="businessNumber" className="text-sm text-gray-700">Business Registration Number</Label>
                <Input
                  id="businessNumber"
                  placeholder="Enter business registration number"
                  value={formData.businessNumber}
                  onChange={(e) => handleInputChange('businessNumber', e.target.value)}
                  className="toss-input"
                />
              </div>

              {/* Payment Wallet Address - Full Width */}
              <div className="space-y-2">
                <Label htmlFor="walletAddress" className="text-sm text-gray-700 flex items-center space-x-2 flex-wrap">
                  <span>Payment Wallet Address</span>
                  <span className="text-xs text-green-600 bg-green-100 px-2 py-1 rounded-full">Connected</span>
                </Label>
                <div className="relative">
                  <Input
                    id="walletAddress"
                    placeholder="Connect your Phantom wallet"
                    value={formData.walletAddress}
                    onChange={(e) => handleInputChange('walletAddress', e.target.value)}
                    className="toss-input bg-green-50 border-green-200 pr-12"
                    readOnly
                    disabled={!!walletAddress}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={copyWalletAddress}
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 p-2 h-8 w-8 text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                    disabled={!walletAddress}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Store Description - Full Width */}
              <div className="space-y-2">
                <Label htmlFor="description" className="text-sm text-gray-700">Store Description</Label>
                <Textarea
                  id="description"
                  placeholder="Brief description of your store"
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  className="min-h-[100px] resize-none toss-input"
                />
              </div>

              {/* Store Logo Upload with Upload Status */}
              <div className="space-y-2">
                <Label className="text-sm text-gray-700 flex items-center space-x-2">
                  <span>Store Logo</span>
                  {logoUploading && (
                    <span className="text-xs text-blue-600 bg-blue-100 px-2 py-1 rounded-full flex items-center">
                      <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                      Uploading...
                    </span>
                  )}
                  {logoUrl && !logoUploading && (
                    <span className="text-xs text-green-600 bg-green-100 px-2 py-1 rounded-full flex items-center">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Uploaded
                    </span>
                  )}
                </Label>
                <div className="border-2 border-dashed border-gray-200 rounded-xl p-5 text-center hover:border-primary/50 transition-all duration-200 bg-gray-50/20">
                  {logoPreview ? (
                    <div className="flex flex-col items-center space-y-4">
                      <div className="relative">
                        <ImageWithFallback
                          src={logoPreview}
                          alt="Logo preview"
                          className="w-20 h-20 sm:w-24 sm:h-24 object-cover rounded-xl border border-gray-200"
                        />
                        {logoUploading && (
                          <div className="absolute inset-0 bg-black/30 rounded-xl flex items-center justify-center">
                            <Loader2 className="w-6 h-6 text-white animate-spin" />
                          </div>
                        )}
                      </div>
                      <div className="space-y-2">
                        <p className="text-sm text-gray-700">{formData.logo?.name}</p>
                        <div className="flex space-x-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleImageUpload}
                            disabled={logoUploading}
                            className="border-gray-200 text-gray-700 hover:bg-gray-50 text-xs px-3"
                          >
                            {logoUploading ? (
                              <>
                                <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                Uploading...
                              </>
                            ) : (
                              <>
                                <Upload className="w-3 h-3 mr-1" />
                                Change
                              </>
                            )}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={removeImage}
                            disabled={logoUploading}
                            className="border-red-200 text-red-600 hover:bg-red-50 text-xs px-3"
                          >
                            <X className="w-3 h-3 mr-1" />
                            Remove
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center space-y-3">
                      <div className="w-16 h-16 bg-gray-100 rounded-xl flex items-center justify-center">
                        <Image className="w-8 h-8 text-gray-400" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-gray-700">Upload Store Logo</p>
                        <p className="text-xs text-gray-500">PNG, JPG up to 5MB</p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleImageUpload}
                        disabled={logoUploading}
                        className="border-gray-200 text-gray-700 hover:bg-gray-50 text-sm px-4"
                      >
                        {logoUploading ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Uploading...
                          </>
                        ) : (
                          <>
                            <Upload className="w-4 h-4 mr-2" />
                            Choose File
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-4">
                <Button
                  type="submit"
                  disabled={loading || logoUploading}
                  className="w-full toss-button py-3"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Registering Store...
                    </>
                  ) : (
                    'Register Store'
                  )}
                </Button>
              </div>

              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
              />
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}