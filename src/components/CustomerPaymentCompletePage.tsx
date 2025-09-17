import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { BottomMenu } from './BottomMenu';
import { 
  CheckCircle, 
  Clock,
  MapPin,
  CreditCard,
  Users
} from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner@2.0.3';

interface CustomerPaymentCompletePageProps {
  walletAddress: string;
  accessToken: string;
  customerData: any;
  paymentData: any;
  onNavigate: (page: string) => void;
  onHome: () => void;
}

export function CustomerPaymentCompletePage({ 
  walletAddress, 
  accessToken, 
  customerData,
  paymentData,
  onNavigate,
  onHome
}: CustomerPaymentCompletePageProps) {
  const [showConfetti, setShowConfetti] = useState(false);
  const [orderDetails, setOrderDetails] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setShowConfetti(true);
    toast.success('Payment completed successfully!');
    
    // Hide confetti after animation
    setTimeout(() => {
      setShowConfetti(false);
    }, 3000);

    // Fetch order details
    fetchOrderDetails();
  }, []);

  const fetchOrderDetails = async () => {
    try {
      if (!paymentData?.orderId && !customerData?.order?.orderId) {
        console.warn('No order ID available');
        setLoading(false);
        return;
      }

      const orderId = paymentData?.orderId || customerData?.order?.orderId;
      console.log('Fetching order details for:', orderId);

      // Use new get-order-detail API endpoint
      const baseUrl = `https://lftzulzxztwzpmwwswoy.supabase.co/functions/v1`;
      const response = await fetch(`${baseUrl}/get-order-detail?order_id=${encodeURIComponent(orderId)}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      console.log('Order details response:', result);

      if (!result.success) {
        throw new Error(result.message || 'Failed to fetch order details');
      }

      setOrderDetails(result.data);
    } catch (error) {
      console.error('Fetch order details error:', error);
      // Don't show error toast as this is not critical for the success page
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return '$' + new Intl.NumberFormat('en-US').format(price);
  };

  const getOrderTotal = () => {
    return orderDetails?.total_amount || customerData.order?.total || 0;
  };

  const getOrderItems = () => {
    return orderDetails?.items || customerData.order?.items || [];
  };

  const getPaymentMethod = () => {
    if (orderDetails?.payment_method === 'split') {
      if (orderDetails?.split_type === 'equal_split') {
        return 'Equal Split Payment';
      } else if (orderDetails?.split_type === 'menu_split') {
        return 'Item-based Split Payment';
      }
      return 'Split Payment';
    }
    return 'Solo Payment';
  };

  const getPaidAmount = () => {
    return orderDetails?.my_payment_amount || paymentData?.paidAmount || getOrderTotal();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-cyan-50 pb-20">
      {/* Animated Background Elements */}
      {showConfetti && (
        <div className="fixed inset-0 pointer-events-none z-10">
          {[...Array(20)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-3 h-3"
              initial={{ 
                x: Math.random() * window.innerWidth,
                y: -20,
                rotate: 0,
                opacity: 1
              }}
              animate={{ 
                y: window.innerHeight + 20,
                rotate: 360,
                opacity: 0
              }}
              transition={{ 
                duration: 3,
                delay: Math.random() * 2,
                ease: "easeOut"
              }}
            >
              <div className={`w-full h-full rounded-full ${
                i % 3 === 0 ? 'bg-purple-400' : 
                i % 3 === 1 ? 'bg-cyan-400' : 'bg-green-400'
              }`} />
            </motion.div>
          ))}
        </div>
      )}

      {/* Success Animation */}
      <div className="relative z-20">
        <motion.div 
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ 
            duration: 0.6,
            type: "spring",
            stiffness: 200,
            damping: 20,
            delay: 0.2
          }}
          className="pt-16 pb-8"
        >
          <div className="text-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ 
                scale: [0, 1.2, 1],
                rotate: [0, 180, 360]
              }}
              transition={{ 
                duration: 0.8,
                times: [0, 0.6, 1],
                delay: 0.3
              }}
              className="w-24 h-24 bg-gradient-to-r from-green-400 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg"
            >
              <CheckCircle className="w-12 h-12 text-white" />
            </motion.div>
            
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.5 }}
              className="text-2xl font-bold text-gray-900 mb-2"
            >
              Payment Complete!
            </motion.h1>
            
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.6 }}
              className="text-gray-600"
            >
              Your order has been successfully processed
            </motion.p>
          </div>
        </motion.div>

        <div className="px-4 space-y-6">
          {/* Payment Summary */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.7 }}
          >
            <Card className="border-0 bg-gradient-to-r from-green-50 to-emerald-50 shadow-lg rounded-2xl border border-green-100/50">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <CreditCard className="w-6 h-6 text-green-600" />
                    <div>
                      <h3 className="font-semibold text-gray-900">{getPaymentMethod()}</h3>
                      <p className="text-sm text-gray-600">Payment processed</p>
                    </div>
                  </div>
                  <Badge className="bg-green-100 text-green-800 border-green-200">
                    Completed
                  </Badge>
                </div>
                
                <div className="border-t border-green-100 pt-4">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Amount Paid</span>
                    <span className="text-xl font-bold text-green-600">
                      {formatPrice(getPaidAmount())}
                    </span>
                  </div>
                  {paymentData?.mode !== 'solo' && (
                    <div className="flex justify-between items-center mt-2">
                      <span className="text-sm text-gray-500">Total Order Amount</span>
                      <span className="text-sm text-gray-700">
                        {formatPrice(getOrderTotal())}
                      </span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Order Details */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.8 }}
          >
            <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-gray-900">Order Summary</h3>
                  <Badge variant="outline" className="border-purple-200 text-purple-700">
                    Order #{orderDetails?.order_number || Math.random().toString().slice(2, 8)}
                  </Badge>
                </div>
                
                <div className="space-y-3">
                  {getOrderItems().map((item: any, index: number) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-gradient-to-r from-purple-100 to-cyan-100 rounded-lg flex items-center justify-center">
                          <span className="text-sm">🍽️</span>
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900 text-sm">{item.menu_name || item.name}</h4>
                          <p className="text-xs text-purple-600">{formatPrice(item.menu_price || item.price)} x {item.quantity}</p>
                        </div>
                      </div>
                      <p className="font-semibold text-gray-900">{formatPrice((item.menu_price || item.price) * item.quantity)}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Store Info */}
          {customerData.storeInfo && (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.9 }}
            >
              <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
                <CardContent className="p-6">
                  <div className="flex items-center space-x-3 mb-3">
                    <MapPin className="w-5 h-5 text-purple-600" />
                    <div>
                      <h3 className="font-semibold text-gray-900">{customerData.storeInfo.name}</h3>
                      <p className="text-sm text-gray-600">Table {customerData.tableId}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <Clock className="w-4 h-4" />
                    <span>Paid at {new Date().toLocaleTimeString()}</span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Bottom spacing for fixed bottom menu */}
          <div className="h-20"></div>
        </div>
      </div>

      {/* Bottom Menu */}
      <BottomMenu 
        currentPage="customer-payment-complete"
        onNavigate={onNavigate}
        cartItemCount={0}
      />
    </div>
  );
}