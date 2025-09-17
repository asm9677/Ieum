import React, { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Label } from './ui/label';
import { Download, QrCode, Table } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import QRCode from 'qrcode';

interface QRCodeGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  store: any;
}

export function QRCodeGeneratorModal({ isOpen, onClose, store }: QRCodeGeneratorModalProps) {
  const [tableCount, setTableCount] = useState('');
  const [generating, setGenerating] = useState(false);
  const [baseUrl, setBaseUrl] = useState('https://disk-sprint-18216815.figma.site/');

  // Get store ID with fallback
  const storeId = store?.storeId || store?.id || 'unknown-store';
  const storeName = store?.name || store?.storeName || 'Unknown Store';

  // Debug logging
  React.useEffect(() => {
    if (isOpen) {
      console.log('QRCodeGeneratorModal opened with store:', store);
      console.log('Store ID:', storeId);
      console.log('Store Name:', storeName);
    }
  }, [isOpen, store, storeId, storeName]);

  const handleGenerateQRCodes = async () => {
    const count = parseInt(tableCount);
    
    if (!count || count <= 0 || count > 100) {
      toast.error('Please enter a valid number of tables (1-100)');
      return;
    }

    setGenerating(true);
    
    try {
      // Create a zip-like structure to download multiple QR codes
      const qrPromises = [];
      
      for (let i = 1; i <= count; i++) {
        const url = `${baseUrl}?store=${storeId}&table=${i}`;
        console.log(`Generating QR for table ${i}:`, url);
        qrPromises.push(
          QRCode.toDataURL(url, {
            width: 512,
            margin: 2,
            color: {
              dark: '#8B5CF6', // Purple color for QR code
              light: '#FFFFFF'
            }
          }).then(dataUrl => ({
            tableNumber: i,
            url: url,
            dataUrl: dataUrl
          }))
        );
      }

      const qrCodes = await Promise.all(qrPromises);
      
      // Create and download individual QR codes
      for (const qrCode of qrCodes) {
        await downloadQRCode(qrCode.dataUrl, `${storeName}-Table-${qrCode.tableNumber}.png`);
        
        // Add a small delay between downloads to avoid browser blocking
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      toast.success(`Successfully generated ${count} QR codes!`);
      onClose();
    } catch (error) {
      console.error('QR Code generation error:', error);
      toast.error('Failed to generate QR codes');
    } finally {
      setGenerating(false);
    }
  };

  const downloadQRCode = (dataUrl: string, filename: string): Promise<void> => {
    return new Promise((resolve) => {
      const link = document.createElement('a');
      link.download = filename;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      resolve();
    });
  };

  const handlePreviewQRCode = async () => {
    if (!tableCount || parseInt(tableCount) <= 0) {
      toast.error('Please enter a valid table number');
      return;
    }

    try {
      const url = `${baseUrl}?store=${storeId}&table=1`;
      console.log('Preview QR URL:', url);
      
      // Generate QR code as data URL instead of canvas
      const qrDataUrl = await QRCode.toDataURL(url, {
        width: 256,
        margin: 2,
        color: {
          dark: '#8B5CF6',
          light: '#FFFFFF'
        }
      });

      // Show preview in a new window with mobile-friendly size
      const isMobile = window.innerWidth <= 768;
      const windowFeatures = isMobile 
        ? 'width=' + Math.min(400, window.innerWidth - 40) + ',height=' + Math.min(500, window.innerHeight - 100)
        : 'width=400,height=500';
      
      const newWindow = window.open('', '_blank', windowFeatures);
      if (newWindow) {
        newWindow.document.write(`
          <html>
            <head>
              <title>QR Code Preview - Table 1</title>
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <style>
                * {
                  box-sizing: border-box;
                  margin: 0;
                  padding: 0;
                }
                body {
                  display: flex;
                  flex-direction: column;
                  align-items: center;
                  justify-content: center;
                  min-height: 100vh;
                  padding: 15px;
                  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                  background: #f8fafc;
                  margin: 0;
                  box-sizing: border-box;
                }
                .qr-container {
                  border: 2px solid #8B5CF6;
                  border-radius: 16px;
                  padding: 20px;
                  background: white;
                  box-shadow: 0 8px 32px rgba(139, 92, 246, 0.15);
                  max-width: 100%;
                  text-align: center;
                  display: flex;
                  flex-direction: column;
                  align-items: center;
                  justify-content: center;
                }
                .qr-image {
                  display: block;
                  width: 100%;
                  max-width: 256px;
                  height: auto;
                  border-radius: 8px;
                  margin: 0 auto;
                }
                .close-btn {
                  margin-top: 20px;
                  padding: 12px 24px;
                  background: linear-gradient(135deg, #8B5CF6 0%, #06B6D4 100%);
                  color: white;
                  border: none;
                  border-radius: 8px;
                  cursor: pointer;
                  font-size: 14px;
                  font-weight: 500;
                  transition: all 0.2s;
                  min-width: 100px;
                }
                .close-btn:hover {
                  transform: translateY(-1px);
                  box-shadow: 0 4px 12px rgba(139, 92, 246, 0.3);
                }
                .close-btn:active {
                  transform: translateY(0);
                }
                .url-text {
                  margin: 15px 0 0 0;
                  font-size: 11px;
                  color: #64748b;
                  word-break: break-all;
                  line-height: 1.4;
                  max-width: 100%;
                  background: #f1f5f9;
                  padding: 8px 12px;
                  border-radius: 6px;
                  font-family: 'Courier New', monospace;
                }
                .title {
                  color: #8B5CF6;
                  margin-bottom: 16px;
                  font-size: 18px;
                  font-weight: 600;
                  text-align: center;
                }
                @media (max-width: 480px) {
                  body {
                    padding: 10px;
                  }
                  .qr-container {
                    padding: 15px;
                    border-radius: 12px;
                  }
                  .title {
                    font-size: 16px;
                    margin-bottom: 12px;
                  }
                  .url-text {
                    font-size: 10px;
                    padding: 6px 8px;
                  }
                  .close-btn {
                    padding: 10px 20px;
                    font-size: 13px;
                  }
                }
              </style>
            </head>
            <body>
              <h3 class="title">${storeName}<br><small style="font-weight: 400; font-size: 14px; opacity: 0.8;">Table 1</small></h3>
              <div class="qr-container">
                <img src="${qrDataUrl}" alt="QR Code for Table 1" class="qr-image" />
                <div class="url-text">${url}</div>
              </div>
              <button onclick="window.close()" class="close-btn">Close Preview</button>
            </body>
          </html>
        `);
        newWindow.document.close();
      } else {
        toast.error('Please allow popups to see the preview');
      }
    } catch (error) {
      console.error('Preview error:', error);
      toast.error('Failed to generate preview');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[95vw] max-w-md mx-auto max-h-[90vh] overflow-y-auto">
        <DialogHeader className="space-y-3">
          <DialogTitle className="flex items-center space-x-2 text-gray-900 text-base sm:text-lg">
            <QrCode className="w-5 h-5 text-purple-600 flex-shrink-0" />
            <span className="line-clamp-1">Generate QR Codes</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pb-2">
          {/* Store Info */}
          <div className="p-3 sm:p-4 bg-gradient-to-r from-purple-50 to-cyan-50 rounded-lg border border-purple-200">
            <div className="flex items-center space-x-2 mb-1">
              <Table className="w-4 h-4 text-purple-600 flex-shrink-0" />
              <span className="font-medium text-purple-800 text-sm sm:text-base line-clamp-1">{storeName}</span>
            </div>
            <p className="text-xs sm:text-sm text-purple-700">Generate QR codes for table ordering</p>
          </div>

          {/* Base URL Configuration */}
          <div className="space-y-2">
            <Label htmlFor="baseUrl" className="text-gray-700 text-sm">Base URL</Label>
            <Input
              id="baseUrl"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://your-domain.com"
              className="h-10 bg-white/80 border-purple-200 focus:border-purple-300 rounded-lg text-sm"
            />
          </div>

          {/* Store Number - Disabled */}
          <div className="space-y-2">
            <Label htmlFor="storeId" className="text-gray-700 text-sm">Store Number</Label>
            <Input
              id="storeId"
              value={storeId}
              disabled
              className="h-10 bg-gray-100/80 border-gray-200 rounded-lg cursor-not-allowed text-gray-600 text-sm"
            />
            <p className="text-xs text-gray-500 leading-tight">
              Store number: <span className="font-mono font-medium">{storeId}</span> (used in QR code URLs)
            </p>
          </div>

          {/* Table Count Input */}
          <div className="space-y-2">
            <Label htmlFor="tableCount" className="text-gray-700 text-sm">Number of Tables</Label>
            <Input
              id="tableCount"
              type="number"
              min="1"
              max="100"
              value={tableCount}
              onChange={(e) => setTableCount(e.target.value)}
              placeholder="Enter number of tables (1-100)"
              className="h-10 bg-white/80 border-purple-200 focus:border-purple-300 rounded-lg text-sm"
            />
          </div>

          {/* URL Format Example */}
          {tableCount && parseInt(tableCount) > 0 && (
            <div className="p-3 bg-gray-50 rounded-lg border">
              <p className="text-sm text-gray-600 mb-2">Generated URLs will be:</p>
              <div className="space-y-1.5">
                <div className="text-xs font-mono bg-white px-2 py-1.5 rounded border break-all">
                  {baseUrl}?store={storeId}&table=1
                </div>
                {parseInt(tableCount) > 1 && (
                  <div className="text-xs font-mono bg-white px-2 py-1.5 rounded border break-all">
                    {baseUrl}?store={storeId}&table=2
                  </div>
                )}
                {parseInt(tableCount) > 2 && (
                  <div className="text-xs text-gray-500 px-2 py-1">
                    ... up to table {tableCount}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2 pt-2">
            <Button
              variant="outline"
              onClick={handlePreviewQRCode}
              disabled={!tableCount || parseInt(tableCount) <= 0}
              className="w-full sm:flex-1 border-purple-200 text-purple-600 hover:bg-purple-50 h-10 text-sm"
            >
              Preview
            </Button>
            <Button
              onClick={handleGenerateQRCodes}
              disabled={generating || !tableCount || parseInt(tableCount) <= 0}
              className="w-full sm:flex-1 bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white h-10 text-sm"
            >
              {generating ? (
                <div className="flex items-center justify-center space-x-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  <span className="hidden sm:inline">Generating...</span>
                  <span className="sm:hidden">Wait...</span>
                </div>
              ) : (
                <div className="flex items-center justify-center space-x-2">
                  <Download className="w-4 h-4" />
                  <span className="hidden sm:inline">Download All</span>
                  <span className="sm:hidden">Download</span>
                </div>
              )}
            </Button>
          </div>

          {/* Info */}
          <div className="pt-2 border-t border-purple-100">
            <p className="text-xs text-gray-500 leading-relaxed">
              Each QR code will be downloaded as a separate PNG file. 
              Files will be named: {storeName}-Table-1.png, {storeName}-Table-2.png, etc.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}