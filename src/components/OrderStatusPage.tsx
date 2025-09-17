import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { ArrowLeft, DollarSign, ShoppingCart, Clock, TrendingUp } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

// Safe environment variable access with fallbacks
const getEnvVar = (key: string, fallback: string) => {
  // For this environment, we'll just use the fallback values
  // This ensures the app works regardless of environment variable setup
  return fallback;
};

interface OrderStatusPageProps {
  store: any;
  walletAddress: string;
  accessToken: string;
  onBack: () => void;
}

export function OrderStatusPage({ store, walletAddress, accessToken, onBack }: OrderStatusPageProps) {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (store) {
      fetchOrders();
      // Refresh orders every 30 seconds
      const interval = setInterval(fetchOrders, 30000);
      return () => clearInterval(interval);
    }
  }, [store]);

  const fetchOrders = async () => {
    try {
      const response = await fetch(`${getEnvVar('VITE_SUPABASE_URL', 'https://lftzulzxztwzpmwwswoy.supabase.co')}/functions/v1/boss-get-order-list?storeId=${store.storeId}`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setOrders(data.orders || []);
      } else {
        console.log('Failed to load order information:', await response.text());
        setOrders([]);
      }
    } catch (error) {
      console.error('Fetch orders error:', error);
      toast.error('Failed to load order information.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PAYMENT_PENDING':
        return <Badge variant="secondary" className="bg-yellow-100 text-yellow-700">Payment Pending</Badge>;
      case 'PAYMENT_COMPLETED':
        return <Badge variant="default" className="bg-green-500 text-white">Payment Completed</Badge>;
      case 'APPROVAL_PENDING':
        return <Badge variant="outline" className="border-orange-500 text-orange-600">Approval Pending</Badge>;
      case 'ACCEPTED':
        return <Badge variant="default" className="bg-blue-500 text-white">Accepted</Badge>;
      case 'PREPARING':
        return <Badge variant="default" className="bg-purple-500 text-white">Preparing</Badge>;
      case 'READY':
        return <Badge variant="default" className="bg-green-600 text-white">Ready</Badge>;
      case 'COMPLETED':
        return <Badge variant="default" className="bg-green-700 text-white">Completed</Badge>;
      case 'CANCELLED_BY_CUSTOMER':
      case 'CANCELLED_BY_STORE':
      case 'PAYMENT_CANCELLED':
        return <Badge variant="destructive">Cancelled</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US').format(price);
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Calculate statistics
  const today = new Date().toDateString();
  const todayOrders = orders.filter(order => new Date(order.orderTime).toDateString() === today);
  
  const totalOrders = todayOrders.length;
  const todayRevenue = todayOrders
    .filter(order => order.status === 'PAYMENT_COMPLETED' || order.status === 'COMPLETED')
    .reduce((sum, order) => sum + (order.totalAmount || 0), 0);
  const pendingOrders = orders.filter(order => order.status === 'APPROVAL_PENDING').length;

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
          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={onBack}
              className="p-2 hover:bg-purple-50"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-xl font-semibold text-gray-900">Order Status</h1>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Statistics Cards */}
        <div className="grid grid-cols-2 gap-3">
          <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-purple-600">Total Orders</p>
                  <p className="text-2xl font-bold text-gray-900">{totalOrders}</p>
                </div>
                <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-xl flex items-center justify-center shadow-lg">
                  <ShoppingCart className="w-5 h-5 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-purple-600">Today's Revenue</p>
                  <p className="text-xl font-bold text-gray-900">${formatPrice(todayRevenue)}</p>
                </div>
                <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg">
                  <DollarSign className="w-5 h-5 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-purple-600">Pending Orders</p>
                  <p className="text-2xl font-bold text-gray-900">{pendingOrders}</p>
                </div>
                <div className="w-10 h-10 bg-gradient-to-r from-orange-500 to-amber-500 rounded-xl flex items-center justify-center shadow-lg">
                  <Clock className="w-5 h-5 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-purple-600">Analytics</p>
                  <p className="text-lg font-bold text-gray-900">{(todayRevenue / 100).toFixed(2)}%</p>
                </div>
                <div className="w-10 h-10 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-xl flex items-center justify-center shadow-lg">
                  <TrendingUp className="w-5 h-5 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Real-time Orders */}
        <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-gray-900">
              <span>Real-time Order Status</span>
              <Button
                variant="outline"
                size="sm"
                onClick={fetchOrders}
                disabled={loading}
                className="border-purple-200 text-purple-600 hover:bg-purple-50"
              >
                Refresh
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500 mx-auto mb-2"></div>
                <p className="text-purple-700">Loading order information...</p>
              </div>
            ) : orders.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-12 h-12 bg-gradient-to-r from-purple-200 to-cyan-200 rounded-xl mx-auto mb-3 flex items-center justify-center shadow-lg">
                  <ShoppingCart className="w-6 h-6 text-purple-600" />
                </div>
                <h3 className="font-medium text-gray-900 mb-1">No orders yet</h3>
                <p className="text-purple-600 text-sm">Waiting for new orders.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {orders
                  .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                  .map((order) => (
                    <div
                      key={order.id}
                      className="border border-purple-100/50 bg-white/50 backdrop-blur-sm rounded-xl p-4 hover:shadow-lg transition-all duration-300"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <div className="flex items-center space-x-2 mb-1">
                            <span className="font-medium text-gray-900">Table {order.tableNumber || 'N/A'}</span>
                            {getStatusBadge(order.status)}
                          </div>
                          <p className="text-sm text-purple-600">
                            Order time: {formatTime(order.createdAt)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-lg text-gray-900">${formatPrice(order.totalAmount || 0)}</p>
                        </div>
                      </div>
                      
                      {order.items && order.items.length > 0 && (
                        <div className="border-t border-purple-100/50 pt-3">
                          <p className="text-sm text-purple-600 mb-2">Order items:</p>
                          <div className="space-y-1">
                            {order.items.map((item: any, index: number) => (
                              <div key={index} className="flex justify-between text-sm">
                                <span className="text-gray-700">{item.name} x{item.quantity}</span>
                                <span className="text-gray-900 font-medium">${formatPrice(item.price * item.quantity)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}