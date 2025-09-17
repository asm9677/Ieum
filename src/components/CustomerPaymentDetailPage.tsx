import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Avatar, AvatarFallback } from './ui/avatar';
import { 
  ArrowLeft, 
  Users, 
  User, 
  QrCode, 
  Share2, 
  CheckCircle,
  CreditCard,
  Wallet,
  Clock,
  DollarSign,
  Plus,
  Minus
} from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import QRCodeLib from 'qrcode';
import { motion, AnimatePresence } from 'motion/react';
import solLogo from 'figma:asset/526b6f3835cb20ae323bb774a68afa73cb0a36b8.png';
import usdcLogo from 'figma:asset/2654d0ea7067f6da4d09a20d5d807a46ea193b8e.png';

interface PaymentSession {
  id: string;
  splitType: 'equal' | 'item';
  totalParticipants: number;
  totalAmount: number;
  participants: PaymentParticipant[];
  createdAt: Date;
  completedAmount: number;
}

interface PaymentParticipant {
  id: string;
  walletAddress: string;
  name: string;
  avatar: string;
  joinedAt: Date;
  paymentStatus: 'pending' | 'completed';
  paidAmount: number;
  selectedItemQuantities?: {[key: string]: number}; // For item-based split
}

interface CustomerPaymentDetailPageProps {
  walletAddress: string;
  accessToken: string;
  customerData: any;
  onBack: () => void;
  onPaymentComplete: (paymentData: any) => void;
  onNavigate: (page: string) => void;
}

export function CustomerPaymentDetailPage({ 
  walletAddress, 
  accessToken, 
  customerData, 
  onBack, 
  onPaymentComplete,
  onNavigate 
}: CustomerPaymentDetailPageProps) {
  const [step, setStep] = useState<'setup' | 'waiting' | 'payment'>(
    customerData.splitOrderId ? 'waiting' : 'setup'
  );

  // Load order data if splitOrderId is provided (from QR code)
  useEffect(() => {
    if (customerData.splitOrderId) {
      loadOrderData(customerData.splitOrderId);
    }
  }, [customerData.splitOrderId]);

  const loadOrderData = async (orderId: string) => {
    setLoadingOrder(true);
    try {
      const baseUrl = `https://lftzulzxztwzpmwwswoy.supabase.co/functions/v1`;
      const response = await fetch(`${baseUrl}/get-order-detail?order_id=${orderId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to load order! status: ${response.status}`);
      }

      const result = await response.json();
      console.log('🔍 Raw API Response:', result);
      console.log('🔍 API Response Data:', result.data);
      console.log('🔍 API Response Order:', result.data?.order);
      console.log('🔍 API Response Items:', result.data?.items);

      if (!result.success) {
        throw new Error(result.message || 'Failed to load order');
      }

      // Parse and store order data properly
      const orderData = {
        order: result.data?.order || result.data,
        items: result.data?.items || result.data?.order_items || [],
        store: result.data?.store || result.data?.store_info
      };
      
      console.log('✅ Parsed order data:', orderData);
      console.log('✅ Order total_amount:', orderData.order?.total_amount);
      console.log('✅ Items count:', orderData.items?.length);
      setOrderData(orderData);
      setStep('waiting'); // Go directly to waiting step for split payment
      
      // Set split configuration based on order data
      if (orderData.order) {
        const splitTypeValue = orderData.order.split_type === 'equal_split' ? 'equal' : 'item';
        const participantCountValue = (orderData.order.split_num || 2).toString();
        
        setSplitType(splitTypeValue);
        setParticipantCount(participantCountValue);
        setPaymentMode('split');
        
        // Create payment session for QR code join
        const session: PaymentSession = {
          id: `existing_${orderData.order.id}_${Date.now()}`,
          splitType: splitTypeValue,
          totalParticipants: parseInt(participantCountValue),
          totalAmount: orderData.order.total_amount || 0,
          participants: [{
            id: '1',
            walletAddress: walletAddress || 'current_user',
            name: 'Me',
            avatar: '',
            joinedAt: new Date(),
            paymentStatus: 'pending',
            paidAmount: 0,
            selectedItemQuantities: splitTypeValue === 'item' ? {} : undefined
          }],
          createdAt: new Date(),
          completedAmount: 0,
          orderData: orderData
        };
        
        console.log('🎯 Created payment session:', session);
        setPaymentSession(session);
      }

      toast.success('Order loaded successfully!');
    } catch (error) {
      console.error('Load order error:', error);
      toast.error('Failed to load order. Please try again.');
    } finally {
      setLoadingOrder(false);
    }
  };
  const [paymentMode, setPaymentMode] = useState<'solo' | 'split'>('solo');
  const [splitType, setSplitType] = useState<'equal' | 'item'>('equal');
  const [participantCount, setParticipantCount] = useState('1');
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [paymentSession, setPaymentSession] = useState<PaymentSession | null>(null);
  const [selectedItemQuantities, setSelectedItemQuantities] = useState<{[key: string]: number}>({});
  const [processing, setProcessing] = useState(false);
  const [selectedToken, setSelectedToken] = useState<'SOL' | 'USDC'>('SOL');
  const [orderData, setOrderData] = useState<any>(null);
  const [loadingOrder, setLoadingOrder] = useState(false);
  const [paymentDebugData, setPaymentDebugData] = useState<any>(null);

  const formatPrice = (price: number | string | undefined | null) => {
    // Convert to number and handle edge cases
    const numPrice = typeof price === 'number' ? price : parseFloat(String(price || '0'));
    
    // Check if the result is a valid number
    if (isNaN(numPrice) || !isFinite(numPrice)) {
      console.warn('Invalid price value:', price, 'converted to:', numPrice);
      return '$0';
    }
    
    return '$' + new Intl.NumberFormat('en-US').format(numPrice);
  };



  const getOrderTotal = () => {
    console.log('🏷️ getOrderTotal called');
    console.log('🏷️ orderData:', orderData);
    console.log('🏷️ orderData.order:', orderData?.order);
    console.log('🏷️ orderData.order.total_amount:', orderData?.order?.total_amount);
    console.log('🏷️ customerData.order:', customerData.order);
    
    if (orderData?.order) {
      const total = orderData.order.total_amount || 0;
      console.log('🏷️ Returning orderData total:', total);
      return total;
    }
    const fallbackTotal = customerData.order?.total || 0;
    console.log('🏷️ Returning fallback total:', fallbackTotal);
    return fallbackTotal;
  };

  const getOrderItems = () => {
    if (orderData?.items && Array.isArray(orderData.items)) {
      // get-order-detail API에서 받아온 items
      return orderData.items.map((item: any) => ({
        ...item,
        // 일관된 필드명으로 매핑
        menuId: item.menu_id || item.menuId,
        name: item.menu_name || item.name,
        price: item.menu_price || item.price || item.unit_price,
        quantity: item.quantity || 1
      }));
    }
    // 기존 customerData에서 온 items (fallback)
    return customerData.order?.items || [];
  };

  const getItemPrice = (item: any) => {
    // Try different possible price field names
    const priceFields = ['price', 'unit_price', 'menu_price', 'unitPrice', 'amount'];
    
    for (const field of priceFields) {
      if (item[field] !== undefined && item[field] !== null) {
        const price = typeof item[field] === 'number' ? item[field] : parseFloat(String(item[field]));
        if (!isNaN(price) && isFinite(price)) {
          return price;
        }
      }
    }
    
    console.warn('No valid price found for item:', item);
    return 0;
  };

  const updateItemQuantity = (menuId: string, newQuantity: number) => {
    const maxQuantity = getOrderItems().find(item => 
      item.menuId === menuId || item.menu_id === menuId
    )?.quantity || 1;
    
    if (newQuantity < 0 || newQuantity > maxQuantity) {
      return;
    }

    setSelectedItemQuantities(prev => ({
      ...prev,
      [menuId]: newQuantity
    }));
  };

  const getSelectedTotal = () => {
    return Object.entries(selectedItemQuantities).reduce((total, [menuId, quantity]) => {
      const item = getOrderItems().find(item => 
        item.menuId === menuId || item.menu_id === menuId
      );
      if (item) {
        return total + (getItemPrice(item) * quantity);
      }
      return total;
    }, 0);
  };

  const getMyPaymentAmount = () => {
    if (splitType === 'equal') {
      return Math.ceil(getOrderTotal() / parseInt(participantCount));
    } else {
      return getSelectedTotal();
    }
  };

  const hasSelectedItems = () => {
    if (splitType === 'equal') {
      return true; // Equal split doesn't require item selection
    }
    return Object.values(selectedItemQuantities).some(qty => qty > 0);
  };

  const handlePaymentAction = async () => {
    try {
      setProcessing(true);

      if (paymentMode === 'solo') {
        // Solo payment: create order first, then create payment
        toast.success('Creating order...');
        
        // Step 1: Create order
        const orderPayload = {
          store_id: customerData.order?.storeId,
          table_number: parseInt(customerData.order?.tableId),
          is_split: false,
          split_type: null,
          split_num: null,
          items: customerData.order?.items?.map((item: any) => ({
            menu_id: item.menu_id,
            quantity: item.quantity
          })) || []
        };

        console.log('Creating order with payload:', orderPayload);

        const baseUrl = `https://lftzulzxztwzpmwwswoy.supabase.co/functions/v1`;
        const orderResponse = await fetch(`${baseUrl}/create-order`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(orderPayload)
        });

        if (!orderResponse.ok) {
          throw new Error(`Order creation failed! status: ${orderResponse.status}`);
        }

        const orderResult = await orderResponse.json();
        console.log('Order creation response:', orderResult);

        if (!orderResult.success) {
          throw new Error(orderResult.message || 'Failed to create order');
        }

        // Step 2: Create payment with the order ID
        toast.success('Order created! Creating payment...');
        
        const paymentPayload = {
          order_id: orderResult.data.order.id,
          payment_token: selectedToken,
          items: customerData.order?.items?.map((item: any) => ({
            menu_id: item.menu_id,
            quantity: item.quantity
          })) || []
        };

        console.log('Creating payment with payload:', paymentPayload);

        const paymentResponse = await fetch(`${baseUrl}/create-payment`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(paymentPayload)
        });

        if (!paymentResponse.ok) {
          throw new Error(`Payment creation failed! status: ${paymentResponse.status}`);
        }

        const paymentResult = await paymentResponse.json();
        console.log('Payment creation response:', paymentResult);

        if (!paymentResult.success) {
          throw new Error(paymentResult.message || 'Failed to create payment');
        }

        toast.success('Payment created successfully!');
        
        // Show debugging info instead of completing payment
        setStep('debug');
        setPaymentSession({
          id: 'debug_session',
          splitType: 'equal',
          totalParticipants: 1,
          totalAmount: getOrderTotal(),
          participants: [],
          createdAt: new Date(),
          completedAmount: 0,
          debugData: {
            orderResult,
            paymentResult,
            orderPayload,
            paymentPayload
          }
        } as any);
        
        return;
      }

      // Split payment: create order with split information
      toast.success('Creating split order...');
      
      const orderPayload = {
        store_id: customerData.order?.storeId,
        table_number: parseInt(customerData.order?.tableId),
        is_split: true,
        split_type: splitType === 'equal' ? 'equal_split' : 'menu_split',
        split_num: parseInt(participantCount),
        items: customerData.order?.items?.map((item: any) => ({
          menu_id: item.menu_id,
          quantity: item.quantity
        })) || []
      };

      console.log('Creating split order with payload:', orderPayload);

      const baseUrl = `https://lftzulzxztwzpmwwswoy.supabase.co/functions/v1`;
      const orderResponse = await fetch(`${baseUrl}/create-order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderPayload)
      });

      if (!orderResponse.ok) {
        throw new Error(`Split order creation failed! status: ${orderResponse.status}`);
      }

      const orderResult = await orderResponse.json();
      console.log('Split order creation response:', orderResult);

      if (!orderResult.success) {
        throw new Error(orderResult.message || 'Failed to create split order');
      }

      // Generate QR code for split payment (only order_id parameter)
      const sessionId = `split_${orderResult.data.order.id}_${Date.now()}`;
      const paymentUrl = `${window.location.origin}/?order=${orderResult.data.order.id}`;
      
      const qrDataUrl = await QRCodeLib.toDataURL(paymentUrl, {
        width: 300,
        margin: 2,
        color: {
          dark: '#8B5CF6',
          light: '#FFFFFF'
        }
      });

      setQrCode(qrDataUrl);

      // Create payment session with order data
      const session: PaymentSession = {
        id: sessionId,
        splitType,
        totalParticipants: parseInt(participantCount),
        totalAmount: orderResult.data.order.total_amount,
        participants: [{
          id: '1',
          walletAddress,
          name: 'Me',
          avatar: '',
          joinedAt: new Date(),
          paymentStatus: 'pending',
          paidAmount: 0,
          selectedItemQuantities: splitType === 'item' ? selectedItemQuantities : undefined
        }],
        createdAt: new Date(),
        completedAmount: 0,
        orderData: orderResult.data
      };

      setPaymentSession(session);
      setStep('waiting');
      toast.success('Split order created! QR code generated for other participants.');
    } catch (error) {
      console.error('Payment action error:', error);
      toast.error('Failed to process payment. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const handleIndividualPayment = async () => {
    setProcessing(true);
    try {
      const paymentAmount = getMyPaymentAmount();
      
      if (paymentAmount <= 0) {
        toast.error('Please select items to pay for');
        return;
      }

      // Create payment for individual participant
      const paymentPayload = {
        order_id: orderData?.order?.id || customerData.splitOrderId,
        payment_token: selectedToken,
        amount: paymentAmount,
        participant_wallet: walletAddress || 'demo_wallet',
        selected_items: splitType === 'item' ? 
          Object.entries(selectedItemQuantities)
            .filter(([_, qty]) => qty > 0)
            .map(([menuId, quantity]) => ({ menu_id: menuId, quantity }))
          : undefined
      };

      console.log('Creating individual payment with payload:', paymentPayload);

      const baseUrl = `https://lftzulzxztwzpmwwswoy.supabase.co/functions/v1`;
      const response = await fetch(`${baseUrl}/create-payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(paymentPayload)
      });

      if (!response.ok) {
        throw new Error(`Payment creation failed! status: ${response.status}`);
      }

      const result = await response.json();
      console.log('Individual payment creation response:', result);

      // Set debug data for display
      setPaymentDebugData({
        paymentPayload,
        response: result,
        timestamp: new Date().toISOString(),
        paymentAmount,
        selectedItems: splitType === 'item' ? selectedItemQuantities : 'equal_split'
      });

      if (result.success) {
        toast.success('Payment created successfully!');
      } else {
        toast.error(result.message || 'Payment creation failed');
      }

    } catch (error) {
      console.error('Individual payment error:', error);
      toast.error('Failed to create payment. Please try again.');
      setPaymentDebugData({
        error: error.message,
        timestamp: new Date().toISOString(),
        paymentAmount: getMyPaymentAmount()
      });
    } finally {
      setProcessing(false);
    }
  };

  const sharePaymentLink = async () => {
    if (!paymentSession) return;

    const paymentUrl = `${window.location.origin}/?session=${paymentSession.id}&type=payment`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join Payment Session',
          text: `Join our payment session to split the bill!`,
          url: paymentUrl,
        });
      } catch (error) {
        console.log('Error sharing:', error);
        fallbackShare(paymentUrl);
      }
    } else {
      fallbackShare(paymentUrl);
    }
  };

  const fallbackShare = (url: string) => {
    navigator.clipboard.writeText(url).then(() => {
      toast.success('Payment link copied to clipboard!');
    }).catch(() => {
      toast.error('Failed to copy link');
    });
  };

  const simulateNewParticipant = () => {
    if (!paymentSession) return;

    const newParticipant: PaymentParticipant = {
      id: `${paymentSession.participants.length + 1}`,
      walletAddress: `phantom_user_${Date.now()}`,
      name: `User ${paymentSession.participants.length + 1}`,
      avatar: '',
      joinedAt: new Date(),
      paymentStatus: 'pending',
      paidAmount: 0,
      selectedItemQuantities: splitType === 'item' ? {} : undefined
    };

    setPaymentSession(prev => prev ? {
      ...prev,
      participants: [...prev.participants, newParticipant]
    } : null);

    toast.success(`${newParticipant.name} joined the payment session!`);
  };

  const handlePayment = async (participantId: string) => {
    if (!paymentSession) return;

    setProcessing(true);
    try {
      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 2000));

      const participant = paymentSession.participants.find(p => p.id === participantId);
      if (!participant) return;

      let paymentAmount = 0;
      if (splitType === 'equal') {
        paymentAmount = Math.ceil(getOrderTotal() / paymentSession.totalParticipants);
      } else {
        // Item-based payment calculation - use current selectedItemQuantities for the current user
        if (participant.walletAddress === walletAddress) {
          paymentAmount = getOrderItems()
            .reduce((total: number, item: any) => {
              const menuId = item.menuId || item.menu_id;
              const selectedQty = selectedItemQuantities[menuId] || 0;
              const itemPrice = getItemPrice(item);
              return total + (itemPrice * selectedQty);
            }, 0);
        } else {
          // For other participants, use their stored selectedItemQuantities
          paymentAmount = getOrderItems()
            .reduce((total: number, item: any) => {
              const menuId = item.menuId || item.menu_id;
              const selectedQty = participant.selectedItemQuantities?.[menuId] || 0;
              const itemPrice = getItemPrice(item);
              return total + (itemPrice * selectedQty);
            }, 0);
        }
      }

      setPaymentSession(prev => prev ? {
        ...prev,
        participants: prev.participants.map(p => 
          p.id === participantId 
            ? { ...p, paymentStatus: 'completed' as const, paidAmount: paymentAmount }
            : p
        ),
        completedAmount: prev.completedAmount + paymentAmount
      } : null);

      toast.success('Payment completed successfully!');

      // Check if all payments are complete
      const updatedSession = {
        ...paymentSession,
        participants: paymentSession.participants.map(p => 
          p.id === participantId 
            ? { ...p, paymentStatus: 'completed' as const, paidAmount: paymentAmount }
            : p
        ),
        completedAmount: paymentSession.completedAmount + paymentAmount
      };
      
      const allCompleted = updatedSession.participants.every(p => 
        p.paymentStatus === 'completed'
      );

      if (allCompleted || updatedSession.completedAmount >= updatedSession.totalAmount) {
        const paymentData = {
          mode: 'split',
          splitType,
          participantCount: parseInt(participantCount),
          amount: getOrderTotal(),
          paidAmount: paymentAmount,
          timestamp: new Date(),
          transactionId: `split_${Date.now()}`,
          sessionId: updatedSession.id,
          selectedToken,
          tokenAmount: formatTokenAmount(paymentAmount, selectedToken)
        };
        
        setTimeout(() => {
          onPaymentComplete(paymentData);
        }, 1500);
      }
    } catch (error) {
      console.error('Payment error:', error);
      toast.error('Payment failed. Please try again.');
    } finally {
      setProcessing(false);
    }
  };



  // Token conversion helpers (mock exchange rates)
  const getTokenExchangeRate = (token: 'SOL' | 'USDC') => {
    // Mock exchange rates - KRW to token
    const rates = {
      SOL: 0.00012, // 1 KRW = 0.00012 SOL (roughly $200 SOL)
      USDC: 0.00074 // 1 KRW = 0.00074 USDC (roughly $1350 USD/KRW)
    };
    return rates[token];
  };

  const formatTokenAmount = (krwAmount: number, token: 'SOL' | 'USDC') => {
    const rate = getTokenExchangeRate(token);
    const tokenAmount = krwAmount * rate;
    return tokenAmount.toFixed(token === 'SOL' ? 6 : 2);
  };

  const getTokenIcon = (token: 'SOL' | 'USDC') => {
    return token === 'SOL' ? '◎' : '$';
  };

  // Helper function to get participant's payment amount
  const getParticipantPaymentAmount = (participant: PaymentParticipant) => {
    if (splitType === 'equal') {
      return Math.ceil(getOrderTotal() / (paymentSession?.totalParticipants || 1));
    } else {
      // For item-based split
      if (participant.walletAddress === walletAddress) {
        // Current user - use live selectedItemQuantities
        return getOrderItems()
          .reduce((total: number, item: any) => {
            const menuId = item.menuId || item.menu_id;
            const selectedQty = selectedItemQuantities[menuId] || 0;
            const itemPrice = getItemPrice(item);
            return total + (itemPrice * selectedQty);
          }, 0);
      } else {
        // Other participants - use their stored selectedItemQuantities
        return getOrderItems()
          .reduce((total: number, item: any) => {
            const menuId = item.menuId || item.menu_id;
            const selectedQty = participant.selectedItemQuantities?.[menuId] || 0;
            const itemPrice = getItemPrice(item);
            return total + (itemPrice * selectedQty);
          }, 0);
      }
    }
  };

  // Loading screen for order data
  if (loadingOrder) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-cyan-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-purple-700">Loading order information...</p>
        </div>
      </div>
    );
  }

  if (step === 'setup') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-cyan-50 pb-20">
        {/* Header */}
        <div className="bg-white/90 backdrop-blur-md border-b border-purple-200/30 sticky top-0 z-10 shadow-sm">
          <div className="px-4 py-4">
            <div className="flex items-center space-x-3">
              <Button
                onClick={onBack}
                variant="ghost"
                size="sm"
                className="p-2 hover:bg-purple-100"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-lg font-semibold text-gray-900">Payment Setup</h1>
                <p className="text-sm text-purple-600">Configure split payment</p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 space-y-6">
          {/* Order Summary */}
          <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2 text-gray-900">
                <CreditCard className="w-5 h-5 text-purple-600" />
                <span>Order Summary</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                {getOrderItems().map((item: any, index: number) => {
                  const itemPrice = getItemPrice(item);
                  return (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-gradient-to-r from-purple-100 to-cyan-100 rounded-lg flex items-center justify-center">
                          <span className="text-sm">🍽️</span>
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900 text-sm">{item.name}</h4>
                          <p className="text-xs text-purple-600">{formatPrice(itemPrice)} x {item.quantity}</p>
                        </div>
                      </div>
                      <p className="font-semibold text-gray-900">{formatPrice(itemPrice * item.quantity)}</p>
                    </div>
                  );
                })}
              </div>
              <div className="border-t border-gray-100 pt-3">
                <div className="flex justify-between text-lg font-semibold text-gray-900">
                  <span>Total</span>
                  <span className="text-purple-600">{formatPrice(getOrderTotal())}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Payment Method Selection */}
          <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
            <CardHeader>
              <CardTitle>Payment Method</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <motion.div
                  whileHover={{ scale: 1.02, y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                >
                  <Button
                    onClick={() => {
                      setPaymentMode('solo');
                      setParticipantCount('1');
                      setSplitType('equal');
                    }}
                    variant={paymentMode === 'solo' ? 'default' : 'outline'}
                    className="w-full h-16 justify-start text-left transition-all duration-200 hover:shadow-lg"
                  >
                    <div className="flex items-center space-x-3">
                      <motion.div
                        animate={{ 
                          scale: paymentMode === 'solo' ? 1.2 : 1,
                          rotate: paymentMode === 'solo' ? 360 : 0
                        }}
                        transition={{ duration: 0.3 }}
                        className="flex-shrink-0"
                      >
                        <User className="w-6 h-6" />
                      </motion.div>
                      <div>
                        <div className="font-medium">Solo Payment</div>
                        <div className="text-sm opacity-70">Pay the full amount by myself</div>
                      </div>
                    </div>
                  </Button>
                </motion.div>
                
                <motion.div
                  whileHover={{ scale: 1.02, y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                >
                  <Button
                    onClick={() => {
                      setPaymentMode('split');
                      setParticipantCount('2');
                      setSplitType('equal');
                    }}
                    variant={paymentMode === 'split' ? 'default' : 'outline'}
                    className="w-full h-16 justify-start text-left transition-all duration-200 hover:shadow-lg"
                  >
                    <div className="flex items-center space-x-3">
                      <motion.div
                        animate={{ 
                          scale: paymentMode === 'split' ? 1.2 : 1,
                          rotate: paymentMode === 'split' ? 360 : 0
                        }}
                        transition={{ duration: 0.3 }}
                        className="flex-shrink-0"
                      >
                        <Users className="w-6 h-6" />
                      </motion.div>
                      <div>
                        <div className="font-medium">Split Payment</div>
                        <div className="text-sm opacity-70">Share the payment with others</div>
                      </div>
                    </div>
                  </Button>
                </motion.div>
              </div>

              {/* Split Type Options - Only show when Split Payment is selected */}
              <AnimatePresence mode="wait">
                {paymentMode === 'split' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, marginTop: 0 }}
                    animate={{ 
                      opacity: 1, 
                      height: "auto", 
                      marginTop: 16,
                      transition: {
                        duration: 0.4,
                        ease: [0.25, 0.46, 0.45, 0.94],
                        opacity: { duration: 0.3, delay: 0.1 },
                        height: { duration: 0.4 },
                        marginTop: { duration: 0.4 }
                      }
                    }}
                    exit={{ 
                      opacity: 0, 
                      height: 0, 
                      marginTop: 0,
                      transition: {
                        duration: 0.3,
                        ease: [0.25, 0.46, 0.45, 0.94],
                        opacity: { duration: 0.2 },
                        height: { duration: 0.3, delay: 0.1 },
                        marginTop: { duration: 0.3, delay: 0.1 }
                      }
                    }}
                    className="overflow-hidden"
                  >
                    <div className="p-4 bg-gradient-to-r from-purple-50/80 to-cyan-50/80 rounded-xl border border-purple-100/50 backdrop-blur-sm shadow-sm">
                      <motion.h4 
                        initial={{ y: -10, opacity: 0 }}
                        animate={{ 
                          y: 0, 
                          opacity: 1,
                          transition: { duration: 0.3, delay: 0.2 }
                        }}
                        className="font-medium text-gray-900 mb-3"
                      >
                        Choose Split Method
                      </motion.h4>
                      <motion.div 
                        initial={{ y: 10, opacity: 0 }}
                        animate={{ 
                          y: 0, 
                          opacity: 1,
                          transition: { duration: 0.3, delay: 0.3 }
                        }}
                        className="space-y-2"
                      >
                        <motion.div
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          transition={{ type: "spring", stiffness: 400, damping: 30 }}
                        >
                          <Button
                            onClick={() => setSplitType('equal')}
                            variant={splitType === 'equal' ? 'default' : 'outline'}
                            className="w-full h-12 justify-start text-left transition-all duration-200 hover:shadow-md"
                            size="sm"
                          >
                            <div className="flex items-center space-x-3">
                              <motion.div
                                animate={{ 
                                  rotate: splitType === 'equal' ? 360 : 0,
                                  scale: splitType === 'equal' ? 1.1 : 1
                                }}
                                transition={{ duration: 0.3 }}
                              >
                                <DollarSign className="w-5 h-5" />
                              </motion.div>
                              <div>
                                <div className="font-medium">Equal Split</div>
                                <div className="text-xs opacity-70">Everyone pays the same amount</div>
                              </div>
                            </div>
                          </Button>
                        </motion.div>
                        
                        <motion.div
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          transition={{ type: "spring", stiffness: 400, damping: 30 }}
                        >
                          <Button
                            onClick={() => setSplitType('item')}
                            variant={splitType === 'item' ? 'default' : 'outline'}
                            className="w-full h-12 justify-start text-left transition-all duration-200 hover:shadow-md"
                            size="sm"
                          >
                            <div className="flex items-center space-x-3">
                              <motion.div
                                animate={{ 
                                  rotate: splitType === 'item' ? 360 : 0,
                                  scale: splitType === 'item' ? 1.1 : 1
                                }}
                                transition={{ duration: 0.3 }}
                              >
                                <Users className="w-5 h-5" />
                              </motion.div>
                              <div>
                                <div className="font-medium">Item-based Split</div>
                                <div className="text-xs opacity-70">Pay for specific items</div>
                              </div>
                            </div>
                          </Button>
                        </motion.div>
                      </motion.div>

                      {/* Participant Count Input */}
                      <motion.div
                        initial={{ y: 10, opacity: 0 }}
                        animate={{ 
                          y: 0, 
                          opacity: 1,
                          transition: { duration: 0.3, delay: 0.4 }
                        }}
                        className="mt-4"
                      >
                        <Label htmlFor="participantCount" className="text-sm font-medium text-gray-700 mb-2 block">
                          Number of People
                        </Label>
                        <div className="flex items-center space-x-3">
                          <Button
                            onClick={() => setParticipantCount(String(Math.max(2, parseInt(participantCount) - 1)))}
                            variant="outline"
                            size="sm"
                            className="h-10 w-10 p-0 border-purple-200 hover:bg-purple-50"
                          >
                            <Minus className="w-4 h-4" />
                          </Button>
                          <Input
                            id="participantCount"
                            type="number"
                            min="2"
                            max="10"
                            value={participantCount}
                            onChange={(e) => {
                              const value = Math.max(2, Math.min(10, parseInt(e.target.value) || 2));
                              setParticipantCount(String(value));
                            }}
                            className="text-center h-10 w-20 border-purple-200 focus:border-purple-400"
                          />
                          <Button
                            onClick={() => setParticipantCount(String(Math.min(10, parseInt(participantCount) + 1)))}
                            variant="outline"
                            size="sm"
                            className="h-10 w-10 p-0 border-purple-200 hover:bg-purple-50"
                          >
                            <Plus className="w-4 h-4" />
                          </Button>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">Split payment between {participantCount} people</p>
                      </motion.div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Token Selection - Only show when Solo Payment is selected */}
              <AnimatePresence mode="wait">
                {paymentMode === 'solo' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, marginTop: 0 }}
                    animate={{ 
                      opacity: 1, 
                      height: "auto", 
                      marginTop: 16,
                      transition: {
                        duration: 0.4,
                        ease: [0.25, 0.46, 0.45, 0.94],
                        opacity: { duration: 0.3, delay: 0.1 },
                        height: { duration: 0.4 },
                        marginTop: { duration: 0.4 }
                      }
                    }}
                    exit={{ 
                      opacity: 0, 
                      height: 0, 
                      marginTop: 0,
                      transition: {
                        duration: 0.3,
                        ease: [0.25, 0.46, 0.45, 0.94],
                        opacity: { duration: 0.2 },
                        height: { duration: 0.3, delay: 0.1 },
                        marginTop: { duration: 0.3, delay: 0.1 }
                      }
                    }}
                    className="overflow-hidden"
                  >
                    <div className="p-4 bg-gradient-to-r from-green-50/80 to-blue-50/80 rounded-xl border border-green-100/50 backdrop-blur-sm shadow-sm">
                      <motion.h4 
                        initial={{ y: -10, opacity: 0 }}
                        animate={{ 
                          y: 0, 
                          opacity: 1,
                          transition: { duration: 0.3, delay: 0.2 }
                        }}
                        className="font-medium text-gray-900 mb-3"
                      >
                        Choose Payment Token
                      </motion.h4>
                      <motion.div 
                        initial={{ y: 10, opacity: 0 }}
                        animate={{ 
                          y: 0, 
                          opacity: 1,
                          transition: { duration: 0.3, delay: 0.3 }
                        }}
                        className="space-y-2"
                      >
                        <motion.div
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          transition={{ type: "spring", stiffness: 400, damping: 30 }}
                        >
                          <Button
                            onClick={() => setSelectedToken('SOL')}
                            variant={selectedToken === 'SOL' ? 'default' : 'outline'}
                            className="w-full h-12 justify-start text-left transition-all duration-200 hover:shadow-md"
                            size="sm"
                          >
                            <div className="flex items-center space-x-3">
                              <div className="w-6 h-6 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center">
                                <span className="text-white text-xs font-bold">◎</span>
                              </div>
                              <div className="flex-1">
                                <div className="font-medium">Solana (SOL)</div>
                                <div className="text-xs opacity-70">
                                  ≈ {formatTokenAmount(getOrderTotal(), 'SOL')} SOL
                                </div>
                              </div>
                            </div>
                          </Button>
                        </motion.div>
                        
                        <motion.div
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          transition={{ type: "spring", stiffness: 400, damping: 30 }}
                        >
                          <Button
                            onClick={() => setSelectedToken('USDC')}
                            variant={selectedToken === 'USDC' ? 'default' : 'outline'}
                            className="w-full h-12 justify-start text-left transition-all duration-200 hover:shadow-md"
                            size="sm"
                          >
                            <div className="flex items-center space-x-3">
                              <div className="w-6 h-6 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 flex items-center justify-center">
                                <span className="text-white text-xs font-bold">$</span>
                              </div>
                              <div className="flex-1">
                                <div className="font-medium">USD Coin (USDC)</div>
                                <div className="text-xs opacity-70">
                                  ≈ {formatTokenAmount(getOrderTotal(), 'USDC')} USDC
                                </div>
                              </div>
                            </div>
                          </Button>
                        </motion.div>
                      </motion.div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Continue Payment Button */}
              <div className="pt-4">
                <Button
                  onClick={handlePaymentAction}
                  disabled={processing}
                  className="w-full h-12 bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700 text-white font-medium rounded-xl transition-all duration-200 transform hover:scale-105 shadow-lg"
                >
                  {processing ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                      Processing...
                    </>
                  ) : paymentMode === 'solo' ? (
                    'Complete Payment'
                  ) : (
                    'Generate QR Code'
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Debug screen for solo payment
  if (step === 'debug') {
    const debugData = (paymentSession as any)?.debugData;
    
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-cyan-50 pb-20">
        {/* Header */}
        <div className="bg-white/90 backdrop-blur-md border-b border-purple-200/30 sticky top-0 z-10 shadow-sm">
          <div className="px-4 py-4">
            <div className="flex items-center space-x-3">
              <Button
                onClick={() => setStep('setup')}
                variant="ghost"
                size="sm"
                className="p-2 hover:bg-purple-100"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-lg font-semibold text-gray-900">Payment Debug</h1>
                <p className="text-sm text-purple-600">Solo payment creation result</p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 space-y-6">
          {/* Success Message */}
          <Card className="border-0 bg-green-50 shadow-lg rounded-2xl border border-green-200">
            <CardContent className="p-6">
              <div className="flex items-center space-x-3">
                <CheckCircle className="w-8 h-8 text-green-600" />
                <div>
                  <h3 className="font-semibold text-green-900">Payment Created Successfully!</h3>
                  <p className="text-sm text-green-700">Order and payment have been processed</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Debug Data */}
          <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
            <CardHeader>
              <CardTitle>Debug Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Order Creation Response:</h4>
                <pre className="bg-gray-100 p-3 rounded-lg text-xs overflow-x-auto">
                  {JSON.stringify(debugData?.orderResult, null, 2)}
                </pre>
              </div>
              
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Payment Creation Response:</h4>
                <pre className="bg-gray-100 p-3 rounded-lg text-xs overflow-x-auto">
                  {JSON.stringify(debugData?.paymentResult, null, 2)}
                </pre>
              </div>

              <div>
                <h4 className="font-medium text-gray-900 mb-2">Order Payload Sent:</h4>
                <pre className="bg-blue-50 p-3 rounded-lg text-xs overflow-x-auto">
                  {JSON.stringify(debugData?.orderPayload, null, 2)}
                </pre>
              </div>

              <div>
                <h4 className="font-medium text-gray-900 mb-2">Payment Payload Sent:</h4>
                <pre className="bg-blue-50 p-3 rounded-lg text-xs overflow-x-auto">
                  {JSON.stringify(debugData?.paymentPayload, null, 2)}
                </pre>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="space-y-3">
            <Button
              onClick={() => setStep('setup')}
              className="w-full h-12 bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700 text-white font-medium rounded-xl"
            >
              Back to Payment Setup
            </Button>
            <Button
              onClick={onBack}
              variant="outline"
              className="w-full h-12 border-2 border-purple-200 text-purple-600 hover:bg-purple-50 rounded-xl"
            >
              Back to Cart
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Split payment waiting screen
  if (step === 'waiting') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-cyan-50 pb-20">
        {/* Header */}
        <div className="bg-white/90 backdrop-blur-md border-b border-purple-200/30 sticky top-0 z-10 shadow-sm">
          <div className="px-4 py-4">
            <div className="flex items-center space-x-3">
              <Button
                onClick={() => setStep('setup')}
                variant="ghost"
                size="sm"
                className="p-2 hover:bg-purple-100"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-lg font-semibold text-gray-900">Split Payment</h1>
                <p className="text-sm text-purple-600">Waiting for participants</p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 space-y-6">
          {/* QR Code */}
          {qrCode && (
            <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
              <CardContent className="p-6 text-center">
                <h3 className="font-semibold text-gray-900 mb-4">Share this QR Code</h3>
                <div className="bg-white p-4 rounded-xl inline-block shadow-sm">
                  <img src={qrCode} alt="Payment QR Code" className="w-48 h-48 mx-auto" />
                </div>
                <p className="text-sm text-gray-600 mt-4">
                  Other participants can scan this code to join the payment
                </p>
              </CardContent>
            </Card>
          )}

          {/* Split Information */}
          <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
            <CardHeader>
              <CardTitle>Split Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Split Method:</span>
                <span className="font-medium">
                  {splitType === 'equal' ? 'Equal Split' : 'Item-based Split'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Total Participants:</span>
                <span className="font-medium">{participantCount} people</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Total Amount:</span>
                <span className="font-medium text-purple-600">
                  {formatPrice(paymentSession?.totalAmount || 0)}
                </span>
              </div>
              {splitType === 'equal' && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Amount per person:</span>
                  <span className="font-medium text-green-600">
                    {formatPrice(Math.ceil((paymentSession?.totalAmount || 0) / parseInt(participantCount)))}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Menu Selection for Item-based Split */}
          {splitType === 'item' && (
            <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span>Choose Your Items</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {(orderData?.items || getOrderItems()).map((item: any, index: number) => {
                  const itemPrice = getItemPrice(item);
                  const selectedQty = selectedItemQuantities[item.menu_id || item.menuId] || 0;
                  const maxQty = item.quantity || 1;
                  
                  return (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="w-12 h-12 bg-gradient-to-r from-purple-100 to-cyan-100 rounded-lg flex items-center justify-center">
                          <span className="text-lg">🍽️</span>
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900">{item.name || item.menu_name}</h4>
                          <p className="text-sm text-purple-600">{formatPrice(itemPrice)} (Available: {maxQty})</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          onClick={() => updateItemQuantity(item.menu_id || item.menuId, selectedQty - 1)}
                          variant="outline"
                          size="sm"
                          className="h-8 w-8 p-0"
                          disabled={selectedQty <= 0}
                        >
                          <Minus className="w-4 h-4" />
                        </Button>
                        <span className="font-medium w-8 text-center">{selectedQty}</span>
                        <Button
                          onClick={() => updateItemQuantity(item.menu_id || item.menuId, selectedQty + 1)}
                          variant="outline"
                          size="sm"
                          className="h-8 w-8 p-0"
                          disabled={selectedQty >= maxQty}
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
                
                <div className="border-t border-gray-200 pt-3">
                  <div className="flex justify-between text-lg font-semibold">
                    <span>Your Total:</span>
                    <span className="text-purple-600">{formatPrice(getSelectedTotal())}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Participants Status */}
          <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Users className="w-5 h-5" />
                <span>Participants ({paymentSession?.participants?.length || 0}/{participantCount})</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {paymentSession?.participants?.map((participant, index) => (
                <div key={participant.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Avatar className="w-8 h-8">
                      <AvatarFallback className="bg-purple-100 text-purple-600">
                        {participant.name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="font-medium">{participant.name}</span>
                  </div>
                  <Badge variant={participant.paymentStatus === 'completed' ? 'default' : 'secondary'}>
                    {participant.paymentStatus}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="space-y-3">
            {/* Payment Button */}
            <Button
              onClick={handleIndividualPayment}
              disabled={processing || (splitType === 'item' && !hasSelectedItems())}
              className="w-full h-12 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-medium rounded-xl"
            >
              {processing ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Processing Payment...
                </>
              ) : (
                <>
                  <Wallet className="w-5 h-5 mr-2" />
                  Pay My Share ({formatPrice(getMyPaymentAmount())})
                </>
              )}
            </Button>

            <Button
              onClick={sharePaymentLink}
              className="w-full h-12 bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700 text-white font-medium rounded-xl"
            >
              <Share2 className="w-5 h-5 mr-2" />
              Share Payment Link
            </Button>
            
            <Button
              onClick={simulateNewParticipant}
              variant="outline"
              className="w-full h-12 border-2 border-purple-200 text-purple-600 hover:bg-purple-50 rounded-xl"
            >
              <Plus className="w-5 h-5 mr-2" />
              Simulate New Participant (Demo)
            </Button>
          </div>

          {/* Payment Debug Output */}
          {paymentDebugData && (
            <Card className="border-0 bg-yellow-50 shadow-lg rounded-2xl border border-yellow-200">
              <CardHeader>
                <CardTitle className="text-yellow-800">Payment Debug Information</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="bg-yellow-100 p-3 rounded-lg text-xs overflow-x-auto text-yellow-900">
                  {JSON.stringify(paymentDebugData, null, 2)}
                </pre>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    );
  }

  // Default loading screen
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-cyan-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
        <p className="text-purple-700">Loading payment interface...</p>
      </div>
    </div>
  );
}