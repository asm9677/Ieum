import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Badge } from './ui/badge';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { translateCategory } from '../utils/translation';

// Safe environment variable access with fallbacks
const getEnvVar = (key: string, fallback: string) => {
  // For this environment, we'll just use the fallback values
  // This ensures the app works regardless of environment variable setup
  return fallback;
};

interface CategoryManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  storeId: string;
  accessToken: string;
  onCategoriesUpdate: () => void;
}

export function CategoryManagementModal({ 
  isOpen, 
  onClose, 
  storeId, 
  accessToken, 
  onCategoriesUpdate 
}: CategoryManagementModalProps) {
  const [categories, setCategories] = useState<any[]>([]);
  const [translatedCategories, setTranslatedCategories] = useState<Record<string, string>>({});
  const [newCategoryName, setNewCategoryName] = useState('');
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (isOpen) {
      console.log('CategoryManagementModal opened with storeId:', storeId);
      fetchCategories();
    }
  }, [isOpen]);

  // Translate categories when categories change
  useEffect(() => {
    const translateCategoriesAsync = async () => {
      if (categories.length > 0) {
        const translations: Record<string, string> = {};
        
        for (const category of categories) {
          try {
            const categoryName = category.categoryName || category.name;
            const categoryKey = category.categoryId || category.id;
            const translated = await translateCategory(categoryName);
            translations[categoryKey] = translated;
          } catch (error) {
            const categoryName = category.categoryName || category.name;
            const categoryKey = category.categoryId || category.id;
            console.error('Translation error for category:', categoryName, error);
            translations[categoryKey] = categoryName; // Fallback to original
          }
        }
        
        setTranslatedCategories(translations);
      }
    };

    translateCategoriesAsync();
  }, [categories]);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      // Use new boss API endpoint for fetching categories
      const response = await fetch(`${getEnvVar('VITE_SUPABASE_URL', 'https://lftzulzxztwzpmwwswoy.supabase.co')}/functions/v1/boss-get-menu-categories?storeId=${storeId}`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setCategories(data || []);
      } else {
        console.log('Failed to load categories:', await response.text());
        setCategories([]);
        toast.error('Failed to load categories');
      }
    } catch (error) {
      console.error('Fetch categories error:', error);
      toast.error('Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newCategoryName.trim()) {
      toast.error('Please enter a category name');
      return;
    }

    if (!storeId) {
      toast.error('Store ID is missing. Please try refreshing the page.');
      console.error('Missing storeId:', storeId);
      return;
    }

    setCreating(true);
    try {
      const categoryData = { 
        storeId: storeId,
        name: newCategoryName.trim(),
        displayOrder: categories.length + 1,
        isActive: true
      };

      console.log('Creating category with data:', categoryData);

      // Use new boss API endpoint for creating categories
      const response = await fetch(`${getEnvVar('VITE_SUPABASE_URL', 'https://lftzulzxztwzpmwwswoy.supabase.co')}/functions/v1/boss-create-menu-category`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify(categoryData),
      });

      if (response.ok) {
        toast.success('Category created successfully!');
        setNewCategoryName('');
        fetchCategories();
        onCategoriesUpdate();
      } else {
        const errorText = await response.text();
        console.log('Create category failed:', errorText);
        toast.error('Failed to create category');
      }
    } catch (error) {
      console.error('Create category error:', error);
      toast.error('Failed to create category');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteCategory = async (categoryId: string, categoryName: string) => {
    if (!window.confirm(`Are you sure you want to delete "${categoryName}"?`)) {
      return;
    }

    try {
      // Use new boss API endpoint for updating categories (soft delete)
      const response = await fetch(`${getEnvVar('VITE_SUPABASE_URL', 'https://lftzulzxztwzpmwwswoy.supabase.co')}/functions/v1/boss-update-menu-category`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ 
          storeId: storeId,
          categoryId: categoryId,
          isActive: false
        }),
      });

      if (response.ok) {
        toast.success('Category deleted successfully!');
        fetchCategories();
        onCategoriesUpdate();
      } else {
        const errorText = await response.text();
        console.log('Delete category failed:', errorText);
        toast.error('Failed to delete category');
      }
    } catch (error) {
      console.error('Delete category error:', error);
      toast.error('Failed to delete category');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2 text-gray-900">
            <span>Manage Categories</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Create New Category */}
          <form onSubmit={handleCreateCategory} className="space-y-3">
            <div className="flex space-x-2">
              <Input
                placeholder="Enter category name"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                className="toss-input flex-1 h-10"
                disabled={creating}
              />
              <Button
                type="submit"
                size="sm"
                className="toss-button h-10 px-3"
                disabled={creating}
              >
                {creating ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                ) : (
                  <Plus className="w-4 h-4" />
                )}
              </Button>
            </div>
          </form>

          {/* Categories List */}
          <div className="max-h-60 overflow-y-auto">
            <div className="space-y-2">
              {loading ? (
                <div className="text-center py-4">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 mx-auto mb-2" style={{ borderBottomColor: '#0064FF' }}></div>
                  <p className="text-sm" style={{ color: '#0064FF' }}>Loading categories...</p>
                </div>
              ) : categories.length === 0 ? (
                <div className="text-center py-6">
                  <p className="text-gray-500 text-sm">No categories yet</p>
                  <p className="text-gray-400 text-xs mt-1">Create your first category above</p>
                </div>
              ) : (
                categories.map((category) => (
                  <div
                    key={category.categoryId || category.id}
                    className="toss-card flex items-center justify-between p-3"
                  >
                    <div className="flex items-center space-x-2">
                      <Badge variant="secondary" className="bg-blue-50 border-blue-200" style={{ color: '#0064FF' }}>
                        {translatedCategories[category.categoryId || category.id] || category.categoryName || category.name}
                      </Badge>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteCategory(category.categoryId || category.id, category.categoryName || category.name)}
                      className="text-red-500 hover:text-red-600 hover:bg-red-50 p-1 h-8 w-8"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Info */}
          <div className="pt-3 border-t border-gray-200">
            <p className="text-xs text-gray-500">
              Create custom categories to organize your menu items. You can delete categories that are not being used by any menu items.
            </p>
          </div>

          {/* Close Button */}
          <div className="flex justify-end pt-2">
            <Button
              variant="outline"
              onClick={onClose}
              className="toss-button-secondary"
            >
              Done
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}