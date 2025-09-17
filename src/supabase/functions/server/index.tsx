import { Hono } from 'npm:hono';
import { cors } from 'npm:hono/cors';
import { logger } from 'npm:hono/logger';
import { createClient } from 'npm:@supabase/supabase-js@2';
import * as kv from './kv_store.tsx';

const app = new Hono();

// Add CORS and logging middleware
app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
}));

app.use('*', logger(console.log));

// Create Supabase client with service role key for admin operations
const supabase = createClient(
  Deno.env.get('SUPABASE_URL') || '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
);

// Authentication middleware
const requireAuth = async (c: any, next: any) => {
  const authHeader = c.req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ error: 'Unauthorized: Missing or invalid authorization header' }, 401);
  }

  const token = authHeader.slice(7);
  
  try {
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      console.log('Auth error:', error);
      return c.json({ error: 'Unauthorized: Invalid token' }, 401);
    }

    // Store user info in context
    c.set('userId', user.id);
    c.set('user', user);
    
    return next();
  } catch (error) {
    console.log('Auth verification error:', error);
    return c.json({ error: 'Unauthorized: Token verification failed' }, 401);
  }
};

// ===== IMAGE UPLOAD ENDPOINT =====
app.post("/", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const body = await c.req.formData();
    const image = body.get('image') as File;
    const uploadType = body.get('uploadType') as string; // 'menu' or 'logo'
    const storeId = body.get('storeId') as string;

    if (!image) {
      return c.json({ error: 'No image file provided' }, 400);
    }

    if (!uploadType) {
      return c.json({ error: 'Upload type is required' }, 400);
    }

    // For store logo uploads, storeId is not required and not verified
    if (uploadType === 'menu') {
      if (!storeId) {
        return c.json({ error: 'Store ID is required for menu image uploads' }, 400);
      }
      
      // Verify store ownership for menu image uploads
      const store = await kv.get(storeId);
      if (!store || store.userId !== userId) {
        return c.json({ error: 'Store not found or access denied' }, 404);
      }
    }

    // Validate file type
    if (!image.type.startsWith('image/')) {
      return c.json({ error: 'File must be an image' }, 400);
    }

    // Validate file size (5MB limit)
    if (image.size > 5 * 1024 * 1024) {
      return c.json({ error: 'Image size must be less than 5MB' }, 400);
    }

    // Create bucket name based on upload type
    const bucketName = uploadType === 'logo' 
      ? `make-7492577a-store-logos` 
      : `make-7492577a-menu-images`;

    // Ensure bucket exists
    const { data: buckets } = await supabase.storage.listBuckets();
    const bucketExists = buckets?.some(bucket => bucket.name === bucketName);
    
    if (!bucketExists) {
      const { error: bucketError } = await supabase.storage.createBucket(bucketName, {
        public: false,
        fileSizeLimit: 5242880, // 5MB
        allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
      });
      
      if (bucketError) {
        console.error('Bucket creation error:', bucketError);
        return c.json({ error: 'Failed to create storage bucket' }, 500);
      }
    }

    // Generate unique filename
    const fileExtension = image.name.split('.').pop() || 'jpg';
    const fileName = uploadType === 'logo'
      ? `${userId}/${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExtension}`
      : `${storeId}/${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExtension}`;

    // Convert File to ArrayBuffer
    const arrayBuffer = await image.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);

    // Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(fileName, uint8Array, {
        contentType: image.type,
        upsert: false
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      return c.json({ error: 'Failed to upload image' }, 500);
    }

    // Generate signed URL (valid for 1 year)
    const { data: signedUrlData, error: signedUrlError } = await supabase.storage
      .from(bucketName)
      .createSignedUrl(fileName, 31536000); // 1 year

    if (signedUrlError) {
      console.error('Signed URL error:', signedUrlError);
      return c.json({ error: 'Failed to generate image URL' }, 500);
    }

    return c.json({ 
      imageUrl: signedUrlData.signedUrl,
      fileName: fileName,
      bucketName: bucketName
    });

  } catch (error) {
    console.error('Image upload error:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// ===== STORE ENDPOINTS =====

// 1.1. Store Registration
app.post("/boss-create-store", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const body = await c.req.json();

    // Generate store ID
    const storeId = crypto.randomUUID();
    const now = new Date().toISOString();

    const storeData = {
      storeId,
      userId,
      storeName: body.storeName,
      phoneNumber: body.phoneNumber,
      businessNumber: body.businessNumber,
      ownerName: body.ownerName,
      category: body.category,
      description: body.description || '',
      logoUrl: body.logoUrl || '',
      addressName: body.addressName,
      roadAddressName: body.roadAddressName || body.addressName,
      addressDetail: body.addressDetail || '',
      kakaoPlaceId: body.kakaoPlaceId || '',
      kakaoPlaceUrl: body.kakaoPlaceUrl || '',
      kakaoCategoryName: body.kakaoCategoryName || '',
      kakaoCategoryGroupCode: body.kakaoCategoryGroupCode || '',
      kakaoCategoryGroupName: body.kakaoCategoryGroupName || '',
      latitude: body.latitude || 0,
      longitude: body.longitude || 0,
      walletAddress: body.walletAddress || '',
      createdAt: now,
      updatedAt: now,
      isActive: true
    };

    await kv.set(storeId, storeData);

    return c.json(storeData, 201);
  } catch (error) {
    console.error('Store creation error:', error);
    return c.json({ error: 'Failed to create store' }, 500);
  }
});

// 1.2. Store List
app.get("/boss-get-store-list", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const page = parseInt(c.req.query('page') || '1');
    const size = parseInt(c.req.query('size') || '10');

    // Get all stores for the user
    const userStores = await kv.getByPrefix(`store_${userId}`);
    const allStores = await kv.getByPrefix('');
    
    // Filter stores by userId
    const stores = allStores.filter((store: any) => 
      store && store.userId === userId && store.isActive !== false
    );

    // Pagination
    const startIndex = (page - 1) * size;
    const endIndex = startIndex + size;
    const paginatedStores = stores.slice(startIndex, endIndex);

    // Format response
    const storeList = paginatedStores.map((store: any) => ({
      storeId: store.storeId,
      storeName: store.storeName,
      category: store.category,
      addressName: store.addressName,
      phoneNumber: store.phoneNumber,
      walletAddress: store.walletAddress
    }));

    return c.json(storeList);
  } catch (error) {
    console.error('Store list error:', error);
    return c.json({ error: 'Failed to get store list' }, 500);
  }
});

// 1.3. Store Details
app.get("/boss-get-store-details", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const storeId = c.req.query('id');

    if (!storeId) {
      return c.json({ error: 'Store ID is required' }, 400);
    }

    const store = await kv.get(storeId);
    
    if (!store || store.userId !== userId) {
      return c.json({ error: 'Store not found or access denied' }, 404);
    }

    return c.json(store);
  } catch (error) {
    console.error('Store details error:', error);
    return c.json({ error: 'Failed to get store details' }, 500);
  }
});

// ===== MENU CATEGORY ENDPOINTS =====

// 2.1. Create Menu Category
app.post("/boss-create-menu-category", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const body = await c.req.json();
    const { storeId, name, displayOrder, isActive } = body;

    // Verify store ownership
    const store = await kv.get(storeId);
    if (!store || store.userId !== userId) {
      return c.json({ error: 'Store not found or access denied' }, 404);
    }

    const categoryId = crypto.randomUUID();
    const now = new Date().toISOString();

    const categoryData = {
      id: categoryId,
      storeId,
      name,
      displayOrder: displayOrder || 0,
      isActive: isActive !== false,
      createdAt: now,
      updatedAt: now
    };

    await kv.set(`category_${categoryId}`, categoryData);

    return c.json(categoryData, 201);
  } catch (error) {
    console.error('Category creation error:', error);
    return c.json({ error: 'Failed to create category' }, 500);
  }
});

// 2.2. Get Menu Categories
app.get("/boss-get-menu-categories", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const storeId = c.req.query('storeId');

    if (!storeId) {
      return c.json({ error: 'Store ID is required' }, 400);
    }

    // Verify store ownership
    const store = await kv.get(storeId);
    if (!store || store.userId !== userId) {
      return c.json({ error: 'Store not found or access denied' }, 404);
    }

    // Get all categories
    const allCategories = await kv.getByPrefix('category_');
    
    // Filter by store and active status
    const categories = allCategories
      .filter((cat: any) => cat && cat.storeId === storeId && cat.isActive !== false)
      .sort((a: any, b: any) => (a.displayOrder || 0) - (b.displayOrder || 0));

    return c.json(categories);
  } catch (error) {
    console.error('Category list error:', error);
    return c.json({ error: 'Failed to get categories' }, 500);
  }
});

// 2.3. Update Menu Category
app.patch("/boss-update-menu-category", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const body = await c.req.json();
    const { storeId, categoryId, name, displayOrder, isActive } = body;

    // Verify store ownership
    const store = await kv.get(storeId);
    if (!store || store.userId !== userId) {
      return c.json({ error: 'Store not found or access denied' }, 404);
    }

    // Get existing category
    const category = await kv.get(`category_${categoryId}`);
    if (!category || category.storeId !== storeId) {
      return c.json({ error: 'Category not found' }, 404);
    }

    // Update category
    const updatedCategory = {
      ...category,
      name: name !== undefined ? name : category.name,
      displayOrder: displayOrder !== undefined ? displayOrder : category.displayOrder,
      isActive: isActive !== undefined ? isActive : category.isActive,
      updatedAt: new Date().toISOString()
    };

    await kv.set(`category_${categoryId}`, updatedCategory);

    return c.json(updatedCategory);
  } catch (error) {
    console.error('Category update error:', error);
    return c.json({ error: 'Failed to update category' }, 500);
  }
});

// ===== MENU ENDPOINTS =====

// 3.1. Create Menu
app.post("/boss-create-menu", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const body = await c.req.json();
    const { storeId, categoryId, name, description, price, imageUrl, displayOrder, stockQuantity, isSoldOut, isActive } = body;

    // Verify store ownership
    const store = await kv.get(storeId);
    if (!store || store.userId !== userId) {
      return c.json({ error: 'Store not found or access denied' }, 404);
    }

    const menuId = crypto.randomUUID();
    const now = new Date().toISOString();

    const menuData = {
      menuId,
      storeId,
      categoryId,
      name,
      description: description || '',
      price,
      imageUrl: imageUrl || '',
      displayOrder: displayOrder || 0,
      stockQuantity: stockQuantity || null,
      isSoldOut: isSoldOut || false,
      isActive: isActive !== false,
      createdAt: now,
      updatedAt: now
    };

    await kv.set(`menu_${menuId}`, menuData);

    return c.json(menuData, 201);
  } catch (error) {
    console.error('Menu creation error:', error);
    return c.json({ error: 'Failed to create menu' }, 500);
  }
});

// 3.2. Get Menu List
app.get("/boss-get-menu-list", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const storeId = c.req.query('storeId');
    const categoryId = c.req.query('categoryId');
    const page = parseInt(c.req.query('page') || '1');
    const size = parseInt(c.req.query('size') || '20');

    if (!storeId) {
      return c.json({ error: 'Store ID is required' }, 400);
    }

    // Verify store ownership
    const store = await kv.get(storeId);
    if (!store || store.userId !== userId) {
      return c.json({ error: 'Store not found or access denied' }, 404);
    }

    // Get all menus
    const allMenus = await kv.getByPrefix('menu_');
    const allCategories = await kv.getByPrefix('category_');

    // Filter menus by store and optionally by category
    let menus = allMenus.filter((menu: any) => 
      menu && menu.storeId === storeId && menu.isActive !== false
    );

    if (categoryId) {
      menus = menus.filter((menu: any) => menu.categoryId === categoryId);
    }

    // Sort by display order
    menus.sort((a: any, b: any) => (a.displayOrder || 0) - (b.displayOrder || 0));

    // Pagination
    const totalElements = menus.length;
    const totalPages = Math.ceil(totalElements / size);
    const startIndex = (page - 1) * size;
    const endIndex = startIndex + size;
    const paginatedMenus = menus.slice(startIndex, endIndex);

    // Add category names
    const menusWithCategory = paginatedMenus.map((menu: any) => {
      const category = allCategories.find((cat: any) => cat && cat.id === menu.categoryId);
      return {
        ...menu,
        categoryName: category ? category.name : ''
      };
    });

    return c.json({
      pageInfo: {
        page,
        size,
        totalElements,
        totalPages
      },
      menus: menusWithCategory
    });
  } catch (error) {
    console.error('Menu list error:', error);
    return c.json({ error: 'Failed to get menu list' }, 500);
  }
});

// 3.3. Get Menu Details
app.get("/boss-get-menu-details", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const storeId = c.req.query('storeId');
    const menuId = c.req.query('menuId');

    if (!storeId || !menuId) {
      return c.json({ error: 'Store ID and Menu ID are required' }, 400);
    }

    // Verify store ownership
    const store = await kv.get(storeId);
    if (!store || store.userId !== userId) {
      return c.json({ error: 'Store not found or access denied' }, 404);
    }

    const menu = await kv.get(`menu_${menuId}`);
    if (!menu || menu.storeId !== storeId) {
      return c.json({ error: 'Menu not found' }, 404);
    }

    return c.json(menu);
  } catch (error) {
    console.error('Menu details error:', error);
    return c.json({ error: 'Failed to get menu details' }, 500);
  }
});

// 3.4. Update Menu
app.patch("/boss-update-menu", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const body = await c.req.json();
    const { storeId, menuId, ...updates } = body;

    // Verify store ownership
    const store = await kv.get(storeId);
    if (!store || store.userId !== userId) {
      return c.json({ error: 'Store not found or access denied' }, 404);
    }

    // Get existing menu
    const menu = await kv.get(`menu_${menuId}`);
    if (!menu || menu.storeId !== storeId) {
      return c.json({ error: 'Menu not found' }, 404);
    }

    // Update menu
    const updatedMenu = {
      ...menu,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    await kv.set(`menu_${menuId}`, updatedMenu);

    return c.json(updatedMenu);
  } catch (error) {
    console.error('Menu update error:', error);
    return c.json({ error: 'Failed to update menu' }, 500);
  }
});

// 3.5. Delete Menu
app.delete("/boss-delete-menu", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const storeId = c.req.query('storeId');
    const menuId = c.req.query('menuId');

    if (!storeId || !menuId) {
      return c.json({ error: 'Store ID and Menu ID are required' }, 400);
    }

    // Verify store ownership
    const store = await kv.get(storeId);
    if (!store || store.userId !== userId) {
      return c.json({ error: 'Store not found or access denied' }, 404);
    }

    // Get existing menu
    const menu = await kv.get(`menu_${menuId}`);
    if (!menu || menu.storeId !== storeId) {
      return c.json({ error: 'Menu not found' }, 404);
    }

    // Soft delete (set isActive to false)
    const deletedMenu = {
      ...menu,
      isActive: false,
      updatedAt: new Date().toISOString()
    };

    await kv.set(`menu_${menuId}`, deletedMenu);

    return c.text('', 204);
  } catch (error) {
    console.error('Menu delete error:', error);
    return c.json({ error: 'Failed to delete menu' }, 500);
  }
});

// ===== ORDER ENDPOINTS =====

// 4.1. Get Order Summary
app.get("/boss-get-order-summary", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const storeId = c.req.query('storeId');

    if (!storeId) {
      return c.json({ error: 'Store ID is required' }, 400);
    }

    // Verify store ownership
    const store = await kv.get(storeId);
    if (!store || store.userId !== userId) {
      return c.json({ error: 'Store not found or access denied' }, 404);
    }

    // Get all orders for the store
    const allOrders = await kv.getByPrefix('order_');
    const storeOrders = allOrders.filter((order: any) => order && order.storeId === storeId);

    // Calculate summary
    const totalOrderCount = storeOrders.length;
    const today = new Date().toISOString().split('T')[0];
    const todayOrders = storeOrders.filter((order: any) => 
      order.createdAt && order.createdAt.startsWith(today)
    );
    
    const todaySales = todayOrders.reduce((sum: number, order: any) => 
      sum + (order.totalAmount || 0), 0
    );

    const pendingOrderCount = storeOrders.filter((order: any) => 
      order.status === 'APPROVAL_PENDING'
    ).length;

    const acceptedOrderCount = storeOrders.filter((order: any) => 
      order.status === 'ACCEPTED'
    ).length;

    const preparingOrderCount = storeOrders.filter((order: any) => 
      order.status === 'PREPARING'
    ).length;

    const readyOrderCount = storeOrders.filter((order: any) => 
      order.status === 'READY'
    ).length;

    return c.json({
      totalOrderCount,
      todaySales,
      pendingOrderCount,
      acceptedOrderCount,
      preparingOrderCount,
      readyOrderCount
    });
  } catch (error) {
    console.error('Order summary error:', error);
    return c.json({ error: 'Failed to get order summary' }, 500);
  }
});

// 4.2. Get Order List
app.get("/boss-get-order-list", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const storeId = c.req.query('storeId');
    const status = c.req.query('status');
    const page = parseInt(c.req.query('page') || '1');
    const size = parseInt(c.req.query('size') || '20');

    if (!storeId) {
      return c.json({ error: 'Store ID is required' }, 400);
    }

    // Verify store ownership
    const store = await kv.get(storeId);
    if (!store || store.userId !== userId) {
      return c.json({ error: 'Store not found or access denied' }, 404);
    }

    // Get all orders for the store
    const allOrders = await kv.getByPrefix('order_');
    let storeOrders = allOrders.filter((order: any) => order && order.storeId === storeId);

    // Filter by status if provided
    if (status) {
      const statusList = status.split(',');
      storeOrders = storeOrders.filter((order: any) => statusList.includes(order.status));
    }

    // Sort by order time (newest first)
    storeOrders.sort((a: any, b: any) => {
      const timeA = new Date(a.createdAt || a.orderTime || 0).getTime();
      const timeB = new Date(b.createdAt || b.orderTime || 0).getTime();
      return timeB - timeA;
    });

    // Pagination
    const totalElements = storeOrders.length;
    const totalPages = Math.ceil(totalElements / size);
    const startIndex = (page - 1) * size;
    const endIndex = startIndex + size;
    const paginatedOrders = storeOrders.slice(startIndex, endIndex);

    return c.json({
      pageInfo: {
        page,
        size,
        totalElements,
        totalPages
      },
      orders: paginatedOrders
    });
  } catch (error) {
    console.error('Order list error:', error);
    return c.json({ error: 'Failed to get order list' }, 500);
  }
});

// 4.3. Update Order Status
app.patch("/boss-update-order-status", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const body = await c.req.json();
    const { storeId, orderId, status, cancellationReason } = body;

    // Verify store ownership
    const store = await kv.get(storeId);
    if (!store || store.userId !== userId) {
      return c.json({ error: 'Store not found or access denied' }, 404);
    }

    // Get existing order
    const order = await kv.get(`order_${orderId}`);
    if (!order || order.storeId !== storeId) {
      return c.json({ error: 'Order not found' }, 404);
    }

    // Update order status
    const updateTime = new Date().toISOString();
    const updatedOrder = {
      ...order,
      status,
      cancellationReason: cancellationReason || null,
      lastUpdated: updateTime,
      updatedAt: updateTime
    };

    await kv.set(`order_${orderId}`, updatedOrder);

    return c.json({
      orderId,
      status,
      updateTime,
      cancellationReason: cancellationReason || null
    });
  } catch (error) {
    console.error('Order status update error:', error);
    return c.json({ error: 'Failed to update order status' }, 500);
  }
});

Deno.serve(app.fetch);