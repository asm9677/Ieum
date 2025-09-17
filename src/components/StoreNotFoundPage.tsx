import React from 'react';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Store, Home, RefreshCw, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface StoreNotFoundPageProps {
  onGoHome: () => void;
  onRetry?: () => void;
}

export function StoreNotFoundPage({ onGoHome, onRetry }: StoreNotFoundPageProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-blue-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <Card className="border-0 bg-white/90 backdrop-blur-sm shadow-xl rounded-3xl border border-gray-100/50">
          <CardContent className="p-8 text-center">
            {/* Icon */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ 
                duration: 0.6, 
                type: "spring", 
                stiffness: 200,
                delay: 0.2 
              }}
              className="w-20 h-20 bg-gradient-to-r from-orange-100 to-red-100 rounded-full mx-auto mb-6 flex items-center justify-center"
            >
              <Store className="w-10 h-10 text-orange-600" />
            </motion.div>

            {/* Title */}
            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="text-2xl font-bold text-gray-900 mb-3"
            >
              Store Not Found
            </motion.h1>

            {/* Description */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.5 }}
              className="space-y-3 mb-8"
            >
              <p className="text-gray-600 leading-relaxed">
                We couldn't find the store you're looking for. This might happen if:
              </p>
              
              <div className="bg-gray-50 rounded-2xl p-4 space-y-2 text-sm text-gray-700">
                <div className="flex items-start space-x-2">
                  <AlertCircle className="w-4 h-4 text-orange-500 mt-0.5 flex-shrink-0" />
                  <span>The QR code is invalid or expired</span>
                </div>
                <div className="flex items-start space-x-2">
                  <AlertCircle className="w-4 h-4 text-orange-500 mt-0.5 flex-shrink-0" />
                  <span>The store is temporarily unavailable</span>
                </div>
                <div className="flex items-start space-x-2">
                  <AlertCircle className="w-4 h-4 text-orange-500 mt-0.5 flex-shrink-0" />
                  <span>The store has been permanently closed</span>
                </div>
              </div>
            </motion.div>

            {/* Action Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.6 }}
              className="space-y-3"
            >
              {onRetry && (
                <Button
                  onClick={onRetry}
                  variant="outline"
                  className="w-full h-12 border-2 border-blue-200 text-blue-600 hover:bg-blue-50 hover:border-blue-300 rounded-xl font-medium transition-all duration-200"
                >
                  <RefreshCw className="w-5 h-5 mr-2" />
                  Try Again
                </Button>
              )}
              
              <Button
                onClick={onGoHome}
                className="w-full h-12 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl font-medium shadow-lg transform transition-all duration-200 hover:scale-105"
              >
                <Home className="w-5 h-5 mr-2" />
                Go to Home
              </Button>
            </motion.div>

            {/* Help Text */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.8 }}
              className="text-xs text-gray-500 mt-6"
            >
              Need help? Please contact the store directly or try scanning the QR code again.
            </motion.p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}