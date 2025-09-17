import React, { useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { ArrowLeft, Camera, Upload, CheckCircle, Gift, Zap } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { BottomMenu } from './BottomMenu';

interface CustomerReceiptPageProps {
  walletAddress: string;
  accessToken: string;
  customerData?: any;
  onBack: () => void;
  onNavigate?: (page: string) => void;
}

export function CustomerReceiptPage({ walletAddress, accessToken, customerData, onBack, onNavigate }: CustomerReceiptPageProps) {
  const [uploadedReceipt, setUploadedReceipt] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);
  const [ocrResult, setOcrResult] = useState<any>(null);
  const [rewardEarned, setRewardEarned] = useState<number | null>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast.error('Please select a valid image file');
        return;
      }
      
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        toast.error('File size must be less than 10MB');
        return;
      }
      
      setUploadedReceipt(file);
      toast.success('Receipt image selected successfully');
    }
  };

  const handleCameraCapture = () => {
    // Create hidden input element with camera capture
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.capture = 'environment'; // Use back camera for better receipt scanning
    
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        if (!file.type.startsWith('image/')) {
          toast.error('Please select a valid image file');
          return;
        }
        
        if (file.size > 10 * 1024 * 1024) { // 10MB limit
          toast.error('File size must be less than 10MB');
          return;
        }
        
        setUploadedReceipt(file);
        toast.success('Photo captured successfully');
      }
    };
    
    // Trigger the camera/file picker
    input.click();
  };

  const processReceipt = async () => {
    if (!uploadedReceipt) {
      toast.error('Please select a receipt image first');
      return;
    }

    setProcessing(true);
    try {
      // Simulate OCR processing
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Mock OCR results
      const mockResult = {
        storeName: 'Demo Convenience Store',
        totalAmount: 15500,
        category: 'Food & Beverages',
        items: [
          { name: 'Energy Drink', price: 2500, quantity: 2 },
          { name: 'Sandwich', price: 4500, quantity: 1 },
          { name: 'Coffee', price: 3000, quantity: 2 },
          { name: 'Snacks', price: 3000, quantity: 1 }
        ],
        date: new Date().toLocaleDateString(),
        merchantInfo: {
          address: '123 Main St, Seoul',
          phone: '02-1234-5678'
        }
      };

      setOcrResult(mockResult);
      
      // Calculate rewards (1% of total amount)
      const reward = Math.floor(mockResult.totalAmount * 0.01);
      setRewardEarned(reward);
      
      toast.success('Receipt processed successfully!');
    } catch (error) {
      console.error('OCR processing error:', error);
      toast.error('Failed to process receipt');
    } finally {
      setProcessing(false);
    }
  };

  const confirmAndSave = async () => {
    if (!ocrResult) return;
    
    setProcessing(true);
    try {
      // Simulate saving to blockchain/database
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      toast.success('Receipt saved and rewards earned!');
      
      // Reset form
      setUploadedReceipt(null);
      setOcrResult(null);
      setRewardEarned(null);
    } catch (error) {
      console.error('Save error:', error);
      toast.error('Failed to save receipt');
    } finally {
      setProcessing(false);
    }
  };

  const formatPrice = (price: number) => {
    return '$' + new Intl.NumberFormat('en-US').format(price);
  };

  const getTotalCartItems = () => {
    return customerData?.cart?.reduce((total: number, item: any) => total + item.quantity, 0) || 0;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-cyan-50 pb-20">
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
            <div>
              <h1 className="text-xl font-semibold text-gray-900">Receipt Upload</h1>
              <p className="text-sm text-purple-600">Earn rewards</p>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {/* Upload Section */}
        {!ocrResult && (
          <div className="space-y-4">
            <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 text-gray-900">
                  <Upload className="w-5 h-5 text-purple-600" />
                  <span>Upload Receipt</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {!uploadedReceipt ? (
                  <div className="space-y-4">
                    <div className="border-2 border-dashed border-purple-200 rounded-xl p-8 text-center bg-gradient-to-br from-purple-50/50 to-cyan-50/50">
                      <div className="w-16 h-16 bg-gradient-to-r from-purple-100 to-cyan-100 rounded-2xl mx-auto mb-4 flex items-center justify-center">
                        <Upload className="w-8 h-8 text-purple-600" />
                      </div>
                      <h3 className="font-semibold text-gray-900 mb-2">Upload Receipt Image</h3>
                      <p className="text-sm text-purple-600 mb-6">Photo or gallery</p>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <Button
                          onClick={handleCameraCapture}
                          variant="outline"
                          className="border-purple-200 text-purple-600 hover:bg-purple-50"
                        >
                          <Camera className="w-4 h-4 mr-2" />
                          Camera
                        </Button>
                        
                        <label htmlFor="receipt-upload" className="cursor-pointer">
                          <Button
                            variant="outline"
                            className="border-purple-200 text-purple-600 hover:bg-purple-50 w-full"
                            asChild
                          >
                            <span>
                              <Upload className="w-4 h-4 mr-2" />
                              Gallery
                            </span>
                          </Button>
                        </label>
                        <input
                          id="receipt-upload"
                          type="file"
                          accept="image/*"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                      </div>
                    </div>
                    
                    <div className="p-4 bg-gradient-to-r from-purple-50 to-cyan-50 rounded-xl border border-purple-200">
                      <h4 className="font-medium text-purple-800 mb-2">How it works:</h4>
                      <ul className="text-sm text-purple-700 space-y-1">
                        <li>• Upload receipt image</li>
                        <li>• OCR reads information</li>
                        <li>• Personal info removed</li>
                        <li>• Earn rewards</li>
                      </ul>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="p-4 bg-green-50 rounded-xl border border-green-200">
                      <div className="flex items-center space-x-3">
                        <CheckCircle className="w-6 h-6 text-green-600" />
                        <div>
                          <h4 className="font-medium text-green-800">Receipt Ready</h4>
                          <p className="text-sm text-green-700">{uploadedReceipt.name}</p>
                        </div>
                      </div>
                    </div>
                    
                    <Button
                      onClick={processReceipt}
                      disabled={processing}
                      className="w-full h-12 bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white rounded-xl shadow-lg"
                    >
                      {processing ? (
                        <div className="flex items-center space-x-2">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          <span>Processing Receipt...</span>
                        </div>
                      ) : (
                        'Process Receipt'
                      )}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* OCR Results */}
        {ocrResult && (
          <div className="space-y-4">
            {/* Reward Notification */}
            <Card className="border-0 bg-gradient-to-r from-green-50 to-emerald-50 shadow-lg rounded-2xl border border-green-200">
              <CardContent className="p-6">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center">
                    <Gift className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-green-800">Reward Earned!</h3>
                    <p className="text-2xl font-bold text-green-600">{rewardEarned} XP</p>
                    <p className="text-sm text-green-700">Based on {formatPrice(ocrResult.totalAmount)} spending</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Receipt Summary */}
            <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
              <CardHeader>
                <CardTitle className="text-gray-900">Receipt Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Store Name</p>
                    <p className="font-semibold text-gray-900">{ocrResult.storeName}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Category</p>
                    <p className="font-semibold text-purple-600">{ocrResult.category}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Date</p>
                    <p className="font-semibold text-gray-900">{ocrResult.date}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Total Amount</p>
                    <p className="font-semibold text-purple-600">{formatPrice(ocrResult.totalAmount)}</p>
                  </div>
                </div>

                <div className="border-t border-purple-100 pt-4">
                  <p className="text-sm text-gray-600 mb-3">Items</p>
                  <div className="space-y-2">
                    {ocrResult.items.map((item: any, index: number) => (
                      <div key={index} className="flex justify-between text-sm">
                        <span className="text-gray-700">{item.name} x{item.quantity}</span>
                        <span className="text-gray-900">{formatPrice(item.price * item.quantity)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-4 bg-yellow-50 rounded-xl border border-yellow-200">
                  <div className="flex items-center space-x-2 mb-2">
                    <Zap className="w-4 h-4 text-yellow-600" />
                    <span className="text-sm font-medium text-yellow-800">Privacy Protection</span>
                  </div>
                  <p className="text-xs text-yellow-700">
                    Personal information removed. Only spending data recorded.
                  </p>
                </div>

                <Button
                  onClick={confirmAndSave}
                  disabled={processing}
                  className="w-full h-12 bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white rounded-xl shadow-lg"
                >
                  {processing ? (
                    <div className="flex items-center space-x-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      <span>Saving to Blockchain...</span>
                    </div>
                  ) : (
                    'Confirm & Earn Rewards'
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Recent Uploads */}
        <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
          <CardHeader>
            <CardTitle className="text-gray-900">Recent Uploads</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <div className="w-12 h-12 bg-gradient-to-r from-purple-200 to-cyan-200 rounded-xl mx-auto mb-3 flex items-center justify-center">
                <Upload className="w-6 h-6 text-purple-600" />
              </div>
              <p className="text-gray-600">No recent uploads</p>
              <p className="text-sm text-purple-600">Upload receipts to earn rewards!</p>
            </div>
          </CardContent>
        </Card>

        {/* Bottom Menu */}
        <BottomMenu 
          currentPage="customer-receipt"
          onNavigate={(page: string) => {
            if (page === 'customer-payment') {
              onBack();
            } else if (onNavigate) {
              onNavigate(page);
            }
          }}
          cartItemCount={getTotalCartItems()}
        />
      </div>
    </div>
  );
}