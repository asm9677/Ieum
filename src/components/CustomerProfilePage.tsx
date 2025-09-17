import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { User, Receipt, BarChart3, Wallet, Clock, Settings, LogOut, Star, Copy, Shield, CreditCard, TrendingUp, AlertCircle } from 'lucide-react';
import { BottomMenu } from './BottomMenu';
import { motion } from 'motion/react';
import { toast } from 'sonner@2.0.3';

interface CustomerProfilePageProps {
  walletAddress: string;
  accessToken: string;
  customerData: any;
  onNavigate: (page: string) => void;
  onBack: () => void;
  onWalletConnect: () => Promise<string>;
}

export function CustomerProfilePage({ walletAddress, accessToken, customerData, onNavigate, onBack, onWalletConnect }: CustomerProfilePageProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    // Reset copied state after 2 seconds
    if (copied) {
      const timer = setTimeout(() => setCopied(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [copied]);

  const formatPrice = (price: number) => {
    return '$' + new Intl.NumberFormat('en-US').format(price);
  };

  const formatWalletAddress = (address: string) => {
    if (!address) return 'Not connected';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(walletAddress);
      setCopied(true);
      toast.success('Wallet address copied!');
    } catch (err) {
      toast.error('Failed to copy address');
    }
  };

  const handleDisconnectWallet = () => {
    toast.success('Disconnecting wallet...');
    setTimeout(() => onBack(), 1000);
  };

  const handleConnectWallet = async () => {
    const loadingToast = toast.loading('Connecting to Phantom wallet...');
    try {
      await onWalletConnect();
      toast.dismiss(loadingToast);
      toast.success('Wallet connected successfully!');
    } catch (error: any) {
      toast.dismiss(loadingToast);
      toast.error(error.message || 'Failed to connect wallet');
    }
  };

  // Enhanced user data with Web3 elements
  const userProfile = {
    name: 'Web3 User',
    walletAddress: walletAddress,
    memberSince: 'November 2024',
    totalSpent: 485000,
    totalRewards: 4850,
    level: 'Silver',
    nextLevelTarget: 500000,
    stakingBalance: 125000,
    loyaltyTokens: 2850
  };

  // Mock recent receipts
  const recentReceipts = [
    {
      id: '1',
      storeName: 'Demo Restaurant',
      amount: 45000,
      date: '2024-12-14',
      category: 'Food & Dining',
      rewards: 450
    },
    {
      id: '2',
      storeName: 'Coffee Shop',
      amount: 8500,
      date: '2024-12-13',
      category: 'Beverages',
      rewards: 85
    },
    {
      id: '3',
      storeName: 'Convenience Store',
      amount: 15500,
      date: '2024-12-12',
      category: 'Shopping',
      rewards: 155
    }
  ];

  // Mock spending insights
  const spendingInsights = {
    thisMonth: 125000,
    lastMonth: 98000,
    avgMonthly: 115000,
    topCategory: 'Food & Dining',
    frequentStore: 'Demo Restaurant'
  };

  const getTotalCartItems = () => {
    return customerData.cart?.reduce((total: number, item: any) => total + item.quantity, 0) || 0;
  };

  // Check if wallet is connected
  if (!walletAddress || walletAddress.trim() === '') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-cyan-50 pb-24">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-white/90 backdrop-blur-md border-b border-purple-200/30 sticky top-0 z-20 shadow-sm"
        >
          <div className="px-4 py-4">
            <div className="flex items-center justify-between">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
              >
                <h1 className="text-xl font-semibold text-gray-900">Profile</h1>
                <p className="text-sm text-purple-600">Connect wallet to continue</p>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
              >
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onNavigate('customer-payment')}
                  className="p-2 hover:bg-purple-50 rounded-xl"
                >
                  <Settings className="w-5 h-5 text-purple-600" />
                </Button>
              </motion.div>
            </div>
          </div>
        </motion.div>

        {/* Wallet Connection Required */}
        <div className="p-4 flex items-center justify-center min-h-[70vh]">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="text-center max-w-md mx-auto"
          >
            <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-xl rounded-2xl border border-purple-100/50">
              <CardContent className="p-8">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.5, delay: 0.5, type: "spring", stiffness: 200 }}
                  className="w-20 h-20 bg-gradient-to-r from-orange-100 to-red-100 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-orange-200"
                >
                  <AlertCircle className="w-10 h-10 text-orange-600" />
                </motion.div>
                
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.7 }}
                >
                  <h2 className="text-xl font-semibold text-gray-900 mb-3">Wallet Not Connected</h2>
                  <p className="text-gray-600 mb-6 leading-relaxed">
                    Connect your Phantom wallet to access your profile.
                  </p>
                  
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Button
                      onClick={handleConnectWallet}
                      className="w-full bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white rounded-xl h-12"
                    >
                      <Wallet className="w-5 h-5 mr-2" />
                      Connect Wallet
                    </Button>
                  </motion.div>
                </motion.div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Bottom Menu */}
        <BottomMenu 
          currentPage="customer-profile"
          onNavigate={onNavigate}
          cartItemCount={getTotalCartItems()}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-cyan-50 pb-24">
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="bg-white/90 backdrop-blur-md border-b border-purple-200/30 sticky top-0 z-20 shadow-sm"
      >
        <div className="px-4 py-4">
          <div className="flex items-center justify-between">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <h1 className="text-xl font-semibold text-gray-900">Profile</h1>
              <p className="text-sm text-purple-600">Manage Web3 account</p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onNavigate('customer-payment')}
                className="p-2 hover:bg-purple-50 rounded-xl"
              >
                <Settings className="w-5 h-5 text-purple-600" />
              </Button>
            </motion.div>
          </div>
        </div>
      </motion.div>

      <div className="p-4 space-y-6 pb-8">
        {/* Profile Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          <Card className="border-0 bg-gradient-to-r from-purple-500 to-cyan-500 shadow-xl rounded-2xl text-white overflow-hidden relative">
            {/* Animated background pattern */}
            <div className="absolute inset-0 opacity-10">
              <div className="absolute top-4 right-4 w-24 h-24 border border-white/20 rounded-full"></div>
              <div className="absolute bottom-4 left-4 w-16 h-16 border border-white/20 rounded-full"></div>
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-32 h-32 border border-white/10 rounded-full"></div>
            </div>
            
            <CardContent className="p-6 relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-4">
                  <motion.div 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.5, type: "spring", stiffness: 200 }}
                    className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm border border-white/30"
                  >
                    <Wallet className="w-8 h-8 text-white" />
                  </motion.div>
                  <div className="flex-1">
                    <motion.h2 
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.5, delay: 0.6 }}
                      className="text-xl font-semibold"
                    >
                      {userProfile.name}
                    </motion.h2>
                    <motion.div 
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.5, delay: 0.7 }}
                      className="flex items-center space-x-2 mt-1"
                    >
                      <span className="text-white/80 text-sm font-mono">
                        {formatWalletAddress(userProfile.walletAddress)}
                      </span>
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={copyToClipboard}
                        className="p-1 hover:bg-white/20 rounded-lg transition-colors"
                      >
                        <Copy className={`w-4 h-4 ${copied ? 'text-green-300' : 'text-white/80'}`} />
                      </motion.button>
                    </motion.div>
                    <motion.div 
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.5, delay: 0.8 }}
                      className="flex items-center space-x-2 mt-2"
                    >
                      <Badge className="bg-white/20 text-white border-white/20 backdrop-blur-sm">
                        <Shield className="w-3 h-3 mr-1" />
                        {userProfile.level} Member
                      </Badge>
                      <span className="text-xs text-white/80">Since {userProfile.memberSince}</span>
                    </motion.div>
                  </div>
                </div>
                
                {/* Disconnect Button in Header */}
                <motion.div
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, delay: 0.9 }}
                >
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleDisconnectWallet}
                    className="p-2 bg-white/20 hover:bg-white/30 rounded-xl transition-colors backdrop-blur-sm border border-white/30"
                  >
                    <LogOut className="w-5 h-5 text-white" />
                  </motion.button>
                </motion.div>
              </div>

              {/* Quick Stats */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 1.0 }}
                className="grid grid-cols-3 gap-4"
              >
                <motion.div 
                  whileHover={{ scale: 1.05 }}
                  className="text-center p-3 bg-white/10 rounded-xl backdrop-blur-sm border border-white/20"
                >
                  <p className="text-2xl font-bold">{formatPrice(userProfile.totalSpent)}</p>
                  <p className="text-xs text-white/80">Total Spent</p>
                </motion.div>
                <motion.div 
                  whileHover={{ scale: 1.05 }}
                  className="text-center p-3 bg-white/10 rounded-xl backdrop-blur-sm border border-white/20"
                >
                  <p className="text-2xl font-bold">{userProfile.loyaltyTokens}</p>
                  <p className="text-xs text-white/80">LEUM Tokens</p>
                </motion.div>
                <motion.div 
                  whileHover={{ scale: 1.05 }}
                  className="text-center p-3 bg-white/10 rounded-xl backdrop-blur-sm border border-white/20"
                >
                  <p className="text-2xl font-bold">{userProfile.totalRewards}</p>
                  <p className="text-xs text-white/80">Rewards</p>
                </motion.div>
              </motion.div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Membership Progress */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 1.1 }}
        >
          <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2 text-gray-900">
                <Star className="w-5 h-5 text-yellow-500" />
                <span>Membership Progress</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Current: {userProfile.level}</span>
                <span className="text-sm text-purple-600">Next: Gold</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${(userProfile.totalSpent / userProfile.nextLevelTarget) * 100}%` }}
                  transition={{ duration: 1, delay: 0.5, ease: "easeOut" }}
                  className="bg-gradient-to-r from-purple-500 to-cyan-500 h-3 rounded-full"
                />
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>{formatPrice(userProfile.totalSpent)}</span>
                <span>{formatPrice(userProfile.nextLevelTarget - userProfile.totalSpent)} to Gold</span>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Token Balances */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 1.2 }}
        >
          <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2 text-gray-900">
                <Wallet className="w-5 h-5 text-purple-600" />
                <span>Token Balances</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg flex items-center justify-center">
                    <span className="text-white font-bold text-sm">R</span>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">Reward Points</h4>
                    <p className="text-sm text-green-600">Dining Rewards</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-gray-900">{userProfile.totalRewards}</p>
                  <p className="text-xs text-gray-600">Redeemable</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>



        {/* Recent Receipts */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 1.4 }}
        >
          <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="flex items-center space-x-2 text-gray-900">
                  <Receipt className="w-5 h-5 text-purple-600" />
                  <span>Recent Receipts</span>
                </CardTitle>
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => onNavigate('customer-receipt')}
                  className="border-purple-200 text-purple-600 hover:bg-purple-50 rounded-xl"
                >
                  Upload New
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {recentReceipts.map((receipt, index) => (
                <motion.div
                  key={receipt.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-purple-50/30 rounded-xl hover:shadow-md transition-all"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                      <Receipt className="w-5 h-5 text-purple-600" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">{receipt.storeName}</h4>
                      <p className="text-sm text-gray-600">{receipt.date} • {receipt.category}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-gray-900">{formatPrice(receipt.amount)}</p>
                    <p className="text-xs text-green-600">+{receipt.rewards} LEUM</p>
                  </div>
                </motion.div>
              ))}
            </CardContent>
          </Card>
        </motion.div>

        {/* Spending Analytics */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 1.5 }}
        >
          <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2 text-gray-900">
                <BarChart3 className="w-5 h-5 text-purple-600" />
                <span>Spending Analytics</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl">
                  <h4 className="text-sm text-gray-600 mb-1">This Month</h4>
                  <p className="text-xl font-bold text-gray-900">{formatPrice(spendingInsights.thisMonth)}</p>
                  <p className="text-xs text-green-600">+27% from last month</p>
                </div>
                <div className="p-4 bg-gradient-to-r from-purple-50 to-cyan-50 rounded-xl">
                  <h4 className="text-sm text-gray-600 mb-1">Monthly Average</h4>
                  <p className="text-xl font-bold text-gray-900">{formatPrice(spendingInsights.avgMonthly)}</p>
                  <p className="text-xs text-blue-600">Past 6 months</p>
                </div>
              </div>
              
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Top Category</span>
                  <span className="font-semibold text-purple-600">{spendingInsights.topCategory}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Frequent Store</span>
                  <span className="font-semibold text-purple-600">{spendingInsights.frequentStore}</span>
                </div>
              </div>

              <Button 
                onClick={() => onNavigate('customer-insight')}
                className="w-full bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white rounded-xl"
              >
                View Detailed Analytics
              </Button>
            </CardContent>
          </Card>
        </motion.div>


      </div>

      {/* Bottom Menu */}
      <BottomMenu 
        currentPage="customer-profile"
        onNavigate={onNavigate}
        cartItemCount={getTotalCartItems()}
      />
    </div>
  );
}