import React, { useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Wallet, Zap, Shield, TrendingUp, Users } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import billageLogo from 'figma:asset/68fb5ab75a8d94a42d427ee5fc6af34b59c7bef4.png';

interface WalletConnectPageProps {
  onConnect: (context?: 'initial' | 'profile') => Promise<string | void>;
  onCustomerMode: () => void;
}

export function WalletConnectPage({ onConnect, onCustomerMode }: WalletConnectPageProps) {
  const [connecting, setConnecting] = useState(false);

  const handleConnect = async () => {
    setConnecting(true);
    try {
      // Check if we're on mobile
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      
      if (isMobile) {
        // On mobile, check if Phantom is already available
        if (window.solana && window.solana.isPhantom) {
          // Phantom is already injected, use it directly
          toast.info('Connecting to Phantom...');
        } else {
          // Need to open Phantom app
          toast.info('Opening Phantom app...');
        }
        await new Promise(resolve => setTimeout(resolve, 500)); // Small delay to show toast
      }
      
      await onConnect('initial');
      
      if (!isMobile) {
        toast.success('Wallet connected successfully!');
      }
    } catch (error: any) {
      console.error('Wallet connect error:', error);
      
      // Don't show error toast if we're redirecting to mobile app
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      if (!isMobile || (!error.message?.includes('redirect') && !error.message?.includes('install'))) {
        toast.error(error.message || 'Failed to connect wallet');
      }
    } finally {
      setConnecting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-cyan-50 flex flex-col">
      {/* Header */}
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-8">
          {/* Logo/Brand */}
          <div className="text-center space-y-2">
            <div className="mx-auto flex items-center justify-center mt-12 mb-24">
              <img 
                src={billageLogo} 
                alt="billage" 
                className="max-w-full max-h-16 sm:max-h-20 md:max-h-24 w-auto h-auto object-contain" 
              />
            </div>
          </div>

          {/* Features */}
          <div className="grid grid-cols-1 gap-4">
            <Card className="bg-white/80 backdrop-blur-md border-purple-200/50 shadow-lg hover:shadow-xl transition-all duration-300">
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-xl flex items-center justify-center">
                    <Zap className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Instant Payments</h3>
                    <p className="text-sm text-purple-600">Fast crypto payments</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white/80 backdrop-blur-md border-purple-200/50 shadow-lg hover:shadow-xl transition-all duration-300">
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-xl flex items-center justify-center">
                    <Shield className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Secure Authentication</h3>
                    <p className="text-sm text-purple-600">Wallet integration</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white/80 backdrop-blur-md border-purple-200/50 shadow-lg hover:shadow-xl transition-all duration-300">
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Real-time Analytics</h3>
                    <p className="text-sm text-purple-600">Order tracking</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Connect Buttons */}
          <div className="space-y-4">
            <Button
              onClick={handleConnect}
              disabled={connecting}
              className="w-full h-14 bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white font-medium rounded-2xl shadow-xl transform transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:scale-100"
            >
              {connecting ? (
                <div className="flex items-center space-x-3">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  <span>Connecting...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-3">
                  <Wallet className="w-5 h-5" />
                  <span>Connect as Store Owner</span>
                </div>
              )}
            </Button>

            <div className="relative flex items-center justify-center py-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-purple-200"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="bg-gradient-to-br from-purple-50 via-white to-cyan-50 px-4 text-purple-600">or</span>
              </div>
            </div>

            <Button
              onClick={onCustomerMode}
              variant="outline"
              className="w-full h-14 border-2 border-purple-200 text-purple-600 hover:bg-purple-50 hover:border-purple-300 font-medium rounded-2xl shadow-lg transform transition-all duration-200 hover:scale-105"
            >
              <div className="flex items-center space-x-3">
                <Users className="w-5 h-5" />
                <span>Enter as Customer</span>
              </div>
            </Button>

            <div className="text-center space-y-2">
              <p className="text-xs text-purple-600">
                🔐 Store owners need authentication, customers explore freely
              </p>
              <p className="text-xs text-gray-500">
                By connecting, you agree to our Terms and Privacy Policy
              </p>
            </div>
          </div>

          {/* Install Wallet Notice */}
          <Card className="bg-gradient-to-r from-purple-50 to-cyan-50 border-purple-200/50">
            <CardContent className="p-4 text-center">
              <p className="text-sm text-purple-700 mb-2">
                Don't have Phantom wallet?
              </p>
              <Button
                variant="ghost"
                size="sm"
                className="text-purple-600 hover:text-purple-800 hover:bg-purple-100/50"
                onClick={() => window.open('https://phantom.app/', '_blank')}
              >
                Install Phantom Wallet →
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Footer */}
      <div className="p-4 text-center">
        <p className="text-xs text-purple-500">
          Powered by Solana • Web3 restaurant management
        </p>
      </div>
    </div>
  );
}