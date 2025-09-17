import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Switch } from './ui/switch';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from './ui/alert-dialog';
import { ArrowLeft, Upload, X, Image, Settings, Trash2 } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { CategoryManagementModal } from './CategoryManagementModal';
import { translateCategory } from '../utils/translation';

// Safe environment variable access with fallbacks
const getEnvVar = (key: string, fallback: string) => {
  // For this environment, we'll just use the fallback values
  // This ensures the app works regardless of environment variable setup
  return fallback;
};

interface MenuCreationPageProps {
  store: any;
  walletAddress: string;
  accessToken: string;
  onBack: () => void;
  onSuccess: () => void;
  editingMenu?: any; // Optional menu data for editing mode
}

export function MenuCreationPage({ store, walletAddress, accessToken, onBack, onSuccess, editingMenu }: MenuCreationPageProps) {
  // Initialize form data with comprehensive mapping from editingMenu
  const [formData, setFormData] = useState({
    name: editingMenu?.name || '',
    price: editingMenu?.price?.toString() || '',
    description: editingMenu?.description || '',
    category: editingMenu?.category || '',
    stock: (editingMenu?.stock !== undefined && editingMenu?.stock !== null) 
      ? editingMenu.stock.toString() 
      : (editingMenu?.stockQuantity !== undefined && editingMenu?.stockQuantity !== null)
        ? editingMenu.stockQuantity.toString()
        : '',
    soldOut: editingMenu?.soldOut !== undefined 
      ? editingMenu.soldOut 
      : editingMenu?.isSoldOut !== undefined 
        ? editingMenu.isSoldOut 
        : false,
    order: editingMenu?.order !== undefined 
      ? editingMenu.order.toString() 
      : editingMenu?.displayOrder !== undefined 
        ? editingMenu.displayOrder.toString() 
        : '0',
    imageUrl: editingMenu?.imageUrl || '',
  });
  const [loading, setLoading] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>(editingMenu?.imageUrl || '');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [translatedCategories, setTranslatedCategories] = useState<Record<string, string>>({});
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isEditMode = !!editingMenu;

  // Update form data when editingMenu changes (for proper data loading)
  useEffect(() => {
    if (editingMenu && isEditMode) {
      console.log('Updating form data for editing menu:', editingMenu);
      
      setFormData({
        name: editingMenu.name || '',
        price: editingMenu.price?.toString() || '',
        description: editingMenu.description || '',
        category: editingMenu.category || '',
        stock: (editingMenu.stock !== undefined && editingMenu.stock !== null) 
          ? editingMenu.stock.toString() 
          : (editingMenu.stockQuantity !== undefined && editingMenu.stockQuantity !== null)
            ? editingMenu.stockQuantity.toString()
            : '',
        soldOut: editingMenu.soldOut !== undefined 
          ? editingMenu.soldOut 
          : editingMenu.isSoldOut !== undefined 
            ? editingMenu.isSoldOut 
            : false,
        order: editingMenu.order !== undefined 
          ? editingMenu.order.toString() 
          : editingMenu.displayOrder !== undefined 
            ? editingMenu.displayOrder.toString() 
            : '0',
        imageUrl: editingMenu.imageUrl || '',
      });
      
      // Set image preview if exists
      if (editingMenu.imageUrl) {
        setImagePreview(editingMenu.imageUrl);
      }
    }
  }, [editingMenu, isEditMode]);

  useEffect(() => {
    console.log('MenuCreationPage loaded with store:', store);
    console.log('Store storeId:', store?.storeId);
    
    if (editingMenu) {
      console.log('Editing menu data:', editingMenu);
      console.log('IsEditMode:', isEditMode);
    }
    
    fetchCategories();
  }, []);

  // Translate categories when categories change
  useEffect(() => {
    const translateCategoriesAsync = async () => {
      if (categories.length > 0) {
        const translations: Record<string, string> = {};
        
        for (const category of categories) {
          try {
            const translated = await translateCategory(category.name);
            translations[category.name] = translated;
          } catch (error) {
            console.error('Translation error for category:', category.name, error);
            translations[category.name] = category.name; // Fallback to original
          }
        }
        
        setTranslatedCategories(translations);
      }
    };

    translateCategoriesAsync();
  }, [categories]);

  // Additional useEffect to ensure the category is properly set after categories are loaded
  useEffect(() => {
    if (editingMenu && categories.length > 0) {
      // Try to find category by name first (most common case)
      let categoryName = editingMenu.category;
      
      // If no category name, try to find by categoryId
      if (!categoryName && editingMenu.categoryId) {
        const categoryById = categories.find(cat => cat.id === editingMenu.categoryId || cat.categoryId === editingMenu.categoryId);
        if (categoryById) {
          categoryName = categoryById.name;
        }
      }
      
      if (categoryName) {
        const categoryExists = categories.find(cat => cat.name === categoryName);
        if (categoryExists && formData.category !== categoryName) {
          console.log('Setting category for editing menu:', categoryName);
          setFormData(prev => ({ ...prev, category: categoryName }));
        }
      } else {
        console.log('No category found for editing menu. EditingMenu category info:', {
          category: editingMenu.category,
          categoryId: editingMenu.categoryId
        });
      }
    }
  }, [categories, editingMenu]);

  const fetchCategories = async () => {
    try {
      const response = await fetch(`${getEnvVar('VITE_SUPABASE_URL', 'https://lftzulzxztwzpmwwswoy.supabase.co')}/functions/v1/boss-get-menu-categories?storeId=${store.storeId}`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setCategories(data || []);
      } else {
        console.log('No categories found:', await response.text());
        setCategories([]);
      }
    } catch (error) {
      console.error('Fetch categories error:', error);
      setCategories([]);
    }
  };

  const handleInputChange = (field: string, value: string | boolean | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast.error('Please select a valid image file.');
        return;
      }

      // Validate file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image size must be less than 5MB.');
        return;
      }

      setImageFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleImageRemove = () => {
    setImageFile(null);
    setImagePreview('');
    setFormData(prev => ({ ...prev, imageUrl: '' }));
  };

  const uploadImage = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('uploadType', 'menu');
    formData.append('storeId', store.storeId);

    const response = await fetch(`${getEnvVar('VITE_SUPABASE_URL', 'https://lftzulzxztwzpmwwswoy.supabase.co')}/functions/v1/make-server-7492577a`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
      body: formData,
    });

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Failed to upload image');
    }

    return data.imageUrl;
  };

  const handleDelete = async () => {
    if (!editingMenu || !isEditMode) {
      toast.error('Cannot delete menu item.');
      return;
    }

    setDeleting(true);
    try {
      const response = await fetch(`${getEnvVar('VITE_SUPABASE_URL', 'https://lftzulzxztwzpmwwswoy.supabase.co')}/functions/v1/boss-delete-menu?storeId=${store.storeId}&menuId=${editingMenu.menuId || editingMenu.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (response.ok) {
        toast.success('Menu item deleted successfully!');
        onSuccess();
      } else {
        const errorText = await response.text();
        toast.error(errorText || 'Failed to delete menu item.');
      }
    } catch (error) {
      console.error('Menu deletion error:', error);
      toast.error('Failed to delete menu item.');
    } finally {
      setDeleting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.price) {
      toast.error('Please fill in all required fields.');
      return;
    }

    if (!formData.category) {
      toast.error('Please select a category. Create a category first if none exist.');
      return;
    }

    const price = parseFloat(formData.price);
    if (isNaN(price) || price <= 0) {
      toast.error('Please enter a valid price.');
      return;
    }

    setLoading(true);
    try {
      let imageUrl = formData.imageUrl;

      // Upload image if a new file is selected
      if (imageFile) {
        setUploadingImage(true);
        try {
          imageUrl = await uploadImage(imageFile);
          toast.success('Image uploaded successfully!');
        } catch (error: any) {
          console.error('Image upload error:', error);
          toast.error(error.message || 'Failed to upload image.');
          setUploadingImage(false);
          setLoading(false);
          return;
        } finally {
          setUploadingImage(false);
        }
      }

      // Find the selected category to get its ID
      const selectedCategory = categories.find(cat => cat.name === formData.category);
      
      const menuData = {
        storeId: store.storeId,
        categoryId: selectedCategory?.id || null,
        name: formData.name,
        description: formData.description,
        price: price,
        imageUrl: imageUrl,
        displayOrder: parseInt(formData.order) || 0,
        stockQuantity: formData.stock ? parseInt(formData.stock) : null,
        isSoldOut: formData.soldOut,
        isActive: true,
      };

      const baseUrl = getEnvVar('VITE_SUPABASE_URL', 'https://lftzulzxztwzpmwwswoy.supabase.co');
      
      let url, method;
      if (isEditMode) {
        url = `${baseUrl}/functions/v1/boss-update-menu`;
        method = 'PATCH';
        menuData.menuId = editingMenu.menuId || editingMenu.id;
      } else {
        url = `${baseUrl}/functions/v1/boss-create-menu`;
        method = 'POST';
      }

      const response = await fetch(url, {
        method: method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify(menuData),
      });

      const data = await response.json();
      
      if (response.ok) {
        toast.success(isEditMode ? 'Menu item updated successfully!' : 'Menu item created successfully!');
        onSuccess();
      } else {
        toast.error(data.error || `Failed to ${isEditMode ? 'update' : 'create'} menu item.`);
      }
    } catch (error) {
      console.error('Menu creation error:', error);
      toast.error('Failed to create menu item.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-cyan-50">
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
            <h1 className="text-xl font-semibold text-gray-900">
              {isEditMode ? 'Edit Menu Item' : 'Add Menu Item'}
            </h1>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
          <CardHeader>
            <CardTitle className="text-gray-900">
              {isEditMode ? 'Edit Menu Item' : 'Add New Menu Item'}
            </CardTitle>
            <p className="text-sm text-purple-600">
              {isEditMode ? `Update menu item for ${store?.name}` : `Create a new menu item for ${store?.name}`}
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-gray-700">Menu Name *</Label>
                <Input
                  id="name"
                  placeholder="Enter menu item name"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  className="h-12 bg-white/80 border border-purple-200/50 focus:border-purple-300 rounded-xl"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="category" className="text-gray-700">Category *</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowCategoryModal(true)}
                    className="text-purple-600 hover:text-purple-700 hover:bg-purple-50 p-1 h-8"
                  >
                    <Settings className="w-4 h-4 mr-1" />
                    <span className="text-xs">Manage</span>
                  </Button>
                </div>
                {categories.length === 0 && (
                  <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg">
                    <p className="text-sm text-purple-700 mb-2">No categories available</p>
                    <p className="text-xs text-purple-600">You need to create at least one category before adding menu items.</p>
                  </div>
                )}
                <Select
                  value={formData.category}
                  onValueChange={(value) => handleInputChange('category', value)}
                >
                  <SelectTrigger className="h-12 bg-white/80 border border-purple-200/50 focus:border-purple-300 rounded-xl !border-purple-200/50 focus-visible:!border-purple-300">
                    <SelectValue placeholder={categories.length > 0 ? "Select a category" : "Create a category first"} />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.length === 0 ? (
                      <div className="px-2 py-3 text-center">
                        <p className="text-sm text-gray-500 mb-2">No categories available</p>
                        <p className="text-xs text-gray-400">Create your first category using the Manage button</p>
                      </div>
                    ) : (
                      categories.map((category) => (
                        <SelectItem key={category.id} value={category.name}>
                          {translatedCategories[category.name] || category.name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="price" className="text-gray-700">Price *</Label>
                <Input
                  id="price"
                  type="number"
                  placeholder="Enter price"
                  value={formData.price}
                  onChange={(e) => handleInputChange('price', e.target.value)}
                  className="h-12 bg-white/80 border border-purple-200/50 focus:border-purple-300 rounded-xl"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description" className="text-gray-700">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Enter menu item description"
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  className="min-h-[100px] resize-none bg-white/80 border border-purple-200/50 focus:border-purple-300 rounded-xl"
                />
              </div>

              {/* Image Upload Section */}
              <div className="space-y-3">
                <Label className="text-gray-700">Menu Item Image</Label>
                <div className="border-2 border-dashed border-purple-200/50 rounded-xl p-4 sm:p-5 text-center hover:border-purple-300/70 transition-all duration-200 bg-gradient-to-br from-purple-50/20 to-cyan-50/20">
                  {!imagePreview ? (
                    <div className="space-y-3">
                      <div className="w-12 h-12 sm:w-14 sm:h-14 mx-auto bg-gradient-to-br from-purple-100 to-cyan-100 rounded-xl flex items-center justify-center">
                        <Image className="w-6 h-6 sm:w-7 sm:h-7 text-purple-500" />
                      </div>
                      <div>
                        <p className="text-sm sm:text-base text-gray-900">Upload Menu Image</p>
                        <p className="text-xs sm:text-sm text-gray-500">PNG, JPG up to 5MB</p>
                      </div>
                      <label htmlFor="image-upload" className="cursor-pointer">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="border-purple-200 text-purple-700 hover:bg-purple-50 rounded-lg text-sm px-4 py-2"
                          asChild
                        >
                          <span>
                            <Upload className="w-4 h-4 mr-2" />
                            Choose Image
                          </span>
                        </Button>
                      </label>
                      <input
                        id="image-upload"
                        type="file"
                        accept="image/*"
                        onChange={handleImageSelect}
                        className="hidden"
                      />
                    </div>
                  ) : (
                    <div className="flex flex-col items-center space-y-4">
                      <div className="relative">
                        <img
                          src={imagePreview}
                          alt="Menu item preview"
                          className="w-20 h-20 sm:w-24 sm:h-24 object-cover rounded-xl shadow-md border-2 border-white"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={handleImageRemove}
                          className="absolute -top-2 -right-2 w-6 h-6 sm:w-7 sm:h-7 rounded-full p-0 shadow-lg text-xs flex items-center justify-center"
                        >
                          ×
                        </Button>
                      </div>
                      <div className="space-y-2">
                        <label htmlFor="image-upload-replace" className="cursor-pointer">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="border-purple-200 text-purple-700 hover:bg-purple-50 rounded-lg text-sm px-4 py-2"
                            asChild
                          >
                            <span>
                              <Upload className="w-4 h-4 mr-2" />
                              Change Image
                            </span>
                          </Button>
                        </label>
                        <input
                          id="image-upload-replace"
                          type="file"
                          accept="image/*"
                          onChange={handleImageSelect}
                          className="hidden"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="stock" className="text-gray-700">Stock Quantity</Label>
                  <Input
                    id="stock"
                    type="number"
                    placeholder="Stock quantity (optional)"
                    value={formData.stock}
                    onChange={(e) => handleInputChange('stock', e.target.value)}
                    className="h-12 bg-white/80 border border-purple-200/50 focus:border-purple-300 rounded-xl"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="order" className="text-gray-700">Display Order</Label>
                  <Input
                    id="order"
                    type="number"
                    placeholder="0"
                    value={formData.order}
                    onChange={(e) => handleInputChange('order', e.target.value)}
                    className="h-12 bg-white/80 border border-purple-200/50 focus:border-purple-300 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-gradient-to-r from-purple-50 to-cyan-50 rounded-xl border border-purple-100/50">
                <div>
                  <Label htmlFor="soldOut" className="text-base font-medium text-gray-700">
                    Sold Out Status
                  </Label>
                  <p className="text-sm text-purple-600">Mark this menu item as sold out</p>
                </div>
                <Switch
                  id="soldOut"
                  checked={formData.soldOut}
                  onCheckedChange={(checked) => handleInputChange('soldOut', checked)}
                />
              </div>

              <div className="pt-4">
                {isEditMode ? (
                  // Edit mode - show both Update and Delete buttons
                  <div className="flex gap-3">
                    <Button
                      type="submit"
                      className="flex-1 h-12 bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white rounded-xl shadow-lg transform transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                      disabled={loading || uploadingImage || categories.length === 0 || deleting}
                    >
                      {uploadingImage 
                        ? 'Uploading Image...' 
                        : loading 
                          ? 'Updating...' 
                          : 'Update Menu Item'
                      }
                    </Button>
                    
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          type="button"
                          className="flex-1 h-12 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-xl shadow-lg transform transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                          disabled={loading || uploadingImage || deleting}
                        >
                          {deleting ? (
                            <>
                              <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                              Deleting...
                            </>
                          ) : (
                            <>
                              Delete Menu Item
                            </>
                          )}
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="bg-white border border-red-200">
                        <AlertDialogHeader>
                          <AlertDialogTitle className="text-red-600">Delete Menu Item</AlertDialogTitle>
                          <AlertDialogDescription className="text-gray-600">
                            Are you sure you want to delete "{editingMenu?.name}"? This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel className="border-gray-200 text-gray-600 hover:bg-gray-50">
                            Cancel
                          </AlertDialogCancel>
                          <AlertDialogAction 
                            onClick={handleDelete}
                            className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                ) : (
                  // Create mode - show only Create button
                  <Button
                    type="submit"
                    className="w-full h-12 bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white rounded-xl shadow-lg transform transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                    disabled={loading || uploadingImage || categories.length === 0}
                  >
                    {categories.length === 0 
                      ? 'Create a category first' 
                      : uploadingImage 
                        ? 'Uploading Image...' 
                        : loading 
                          ? 'Creating...' 
                          : 'Create Menu Item'
                    }
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Category Management Modal */}
      <CategoryManagementModal
        isOpen={showCategoryModal}
        onClose={() => setShowCategoryModal(false)}
        storeId={store.storeId}
        accessToken={accessToken}
        onCategoriesUpdate={fetchCategories}
      />
    </div>
  );
}