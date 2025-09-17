import React, { useState, useEffect } from 'react';
import { WalletConnectPage } from './components/WalletConnectPage';
import { StoreListPage } from './components/StoreListPage';
import { StoreRegistrationPage } from './components/StoreRegistrationPage';
import { StoreManagementPage } from './components/StoreManagementPage';
import { MenuCreationPage } from './components/MenuCreationPage';
import { OrderStatusPage } from './components/OrderStatusPage';
import { CustomerMainPage } from './components/CustomerMainPage';
import { CustomerMenuPage } from './components/CustomerMenuPage';
import { CustomerCartPage } from './components/CustomerCartPage';
import { CustomerPaymentPage } from './components/CustomerPaymentPage';
import { CustomerPaymentDetailPage } from './components/CustomerPaymentDetailPage';
import { CustomerPaymentCompletePage } from './components/CustomerPaymentCompletePage';
import { CustomerReceiptPage } from './components/CustomerReceiptPage';
import { CustomerInsightPage } from './components/CustomerInsightPage';
import { CustomerProfilePage } from './components/CustomerProfilePage';
import { StoreNotFoundPage } from './components/StoreNotFoundPage';
import { Toaster } from './components/ui/sonner';
import { createClient } from '@supabase/supabase-js';
import { PhantomWalletAdapter } from '@solana/wallet-adapter-phantom';

// Safe environment variable access with fallbacks
const getEnvVar = (key: string, fallback: string) => {
  // For this environment, we'll just use the fallback values
  // This ensures the app works regardless of environment variable setup
  return fallback;
};

const supabase = createClient(
  getEnvVar('VITE_SUPABASE_URL', 'https://lftzulzxztwzpmwwswoy.supabase.co'),
  getEnvVar('VITE_SUPABASE_ANON_KEY', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxmdHp1bHp4enR3enBtd3dzd295Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTc4MzU2MDYsImV4cCI6MjA3MzQxMTYwNn0.GwANv2w0xkxlyXuXENwozIF3QbvHZGl_cfj5z8YHgTU')
);

// Initialize Phantom wallet adapter
const phantomWallet = new PhantomWalletAdapter();

type Page = 'wallet-connect' | 'store-list' | 'store-registration' | 'store-management' | 'menu-creation' | 'order-status' | 'customer-main' | 'customer-menu' | 'customer-cart' | 'customer-payment' | 'customer-payment-detail' | 'customer-payment-complete' | 'customer-receipt' | 'customer-insight' | 'customer-profile' | 'store-not-found';

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('wallet-connect');
  const [walletAddress, setWalletAddress] = useState<string>('');
  const [accessToken, setAccessToken] = useState<string>('');
  const [user, setUser] = useState<any>(null);
  const [selectedStore, setSelectedStore] = useState<any>(null);
  const [editingMenu, setEditingMenu] = useState<any>(null);
  const [customerData, setCustomerData] = useState<any>({
    storeId: null,
    tableId: null,
    originalStoreParam: null,
    cart: [],
    order: null,
    paymentData: null
  });
  const [loading, setLoading] = useState(true);
  const [walletConnectionContext, setWalletConnectionContext] = useState<'initial' | 'profile' | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  useEffect(() => {
    // Initial checks
    const initializeApp = async () => {
      await checkWalletConnection();
      
      // Check for QR code URL parameters
      checkQRCodeParameters();
      
      // Check if we're returning from Phantom mobile app
      await checkPhantomReturn();
    };
    
    initializeApp();
    
    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state change:', event, session);
        
        if (event === 'SIGNED_IN' && session) {
          // Extract wallet address from user metadata, or parse from email if it's in phantom.wallet format
          let walletAddr = session.user.user_metadata?.wallet_address;
          
          if (!walletAddr && session.user.email) {
            // If email is in format "walletAddress@phantom.wallet", extract wallet address
            if (session.user.email.endsWith('@phantom.wallet')) {
              walletAddr = session.user.email.replace('@phantom.wallet', '');
            } else {
              walletAddr = session.user.email;
            }
          }
          
          console.log('Authenticated with wallet:', walletAddr);
          
          setUser(session.user);
          setAccessToken(session.access_token);
          setWalletAddress(walletAddr || '');
          
          // Navigate based on context
          if (walletConnectionContext === 'profile') {
            // Stay on profile page if connecting from profile
            setCurrentPage('customer-profile');
            setWalletConnectionContext(null);
          } else {
            // Default to store list for initial connection or app startup
            setCurrentPage('store-list');
          }
          setLoading(false);
        } else if (event === 'SIGNED_OUT') {
          console.log('Signed out');
          setUser(null);
          setAccessToken('');
          setWalletAddress('');
          setSelectedStore(null);
          setCurrentPage('wallet-connect');
          setLoading(false);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [walletConnectionContext]);

  const checkWalletConnection = async () => {
    try {
      // Check for QR code parameters first
      const urlParams = new URLSearchParams(window.location.search);
      const storeParam = urlParams.get('store');
      const tableParam = urlParams.get('table');
      
      if (storeParam && tableParam) {
        // QR code access - don't need wallet connection
        console.log('QR code access detected, skipping wallet check');
        return;
      }
      
      // Check existing Supabase session first
      const { data: { session }, error } = await supabase.auth.getSession();
      if (session && session.user) {
        // Extract wallet address from user metadata, or parse from email if it's in phantom.wallet format
        let walletAddr = session.user.user_metadata?.wallet_address;
        
        if (!walletAddr && session.user.email) {
          // If email is in format "walletAddress@phantom.wallet", extract wallet address
          if (session.user.email.endsWith('@phantom.wallet')) {
            walletAddr = session.user.email.replace('@phantom.wallet', '');
          } else {
            walletAddr = session.user.email;
          }
        }
        
        console.log('Existing session found with wallet:', walletAddr);
        setUser(session.user);
        setAccessToken(session.access_token);
        setWalletAddress(walletAddr || '');
        // Don't set page here - let onAuthStateChange handle all navigation
        // This ensures context-based navigation works properly
        return;
      }

      // No existing session, stay on current page (wallet-connect by default)
      console.log('No existing session found');
    } catch (error) {
      console.log('Wallet connection check error:', error);
    } finally {
      // Only set loading to false if we're not handling QR code parameters
      const urlParams = new URLSearchParams(window.location.search);
      const storeParam = urlParams.get('store');
      const tableParam = urlParams.get('table');
      
      if (!storeParam || !tableParam) {
        setLoading(false);
      }
    }
  };

  const checkQRCodeParameters = () => {
    // Check for QR code URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    const storeParam = urlParams.get('store');
    const tableParam = urlParams.get('table');
    const orderParam = urlParams.get('order');
    
    console.log('Checking URL parameters:', { store: storeParam, table: tableParam, order: orderParam });
    console.log('Current URL:', window.location.href);
    
    // Handle split payment QR code (order_id only)
    if (orderParam && !storeParam && !tableParam) {
      console.log('Split payment QR code detected:', { order: orderParam });
      
      // Set customer data with order info
      setCustomerData(prev => ({
        ...prev,
        splitOrderId: orderParam
      }));
      
      // Navigate to split payment page
      setCurrentPage('customer-payment-detail');
      setLoading(false);
      
      // Clear URL parameters to clean up the URL
      window.history.replaceState({}, document.title, window.location.pathname);
      return;
    }
    
    // Handle regular store QR code (store + table)
    if (storeParam && tableParam) {
      console.log('QR code parameters detected:', { store: storeParam, table: tableParam });
      
      // Use store parameter directly as store ID (no complex parsing needed)
      // QR codes are generated with format: ?store={store.id}&table={tableNumber}
      const actualStoreId = storeParam;
      
      console.log('Store ID:', actualStoreId);
      console.log('Table number:', tableParam);
      
      // Set customer data with store and table info (in-memory only)
      setCustomerData(prev => ({
        ...prev,
        storeId: actualStoreId,
        tableId: tableParam,
        originalStoreParam: storeParam
      }));
      
      // Navigate directly to customer menu page
      setCurrentPage('customer-menu');
      setLoading(false);
      
      // Clear URL parameters to clean up the URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  };

  const checkPhantomReturn = async () => {
    // Check if we're returning from Phantom mobile app
    const urlParams = new URLSearchParams(window.location.search);
    const phantomReturn = urlParams.get('phantomReturn');
    const shouldConnect = urlParams.get('connect');
    
    if (phantomReturn && shouldConnect === 'true') {
      console.log('Returning from Phantom mobile app, setting up connection listener');
      
      // Set wallet connection context 
      setWalletConnectionContext(phantomReturn as 'initial' | 'profile');
      
      // Clear URL parameters immediately to prevent re-triggering
      window.history.replaceState({}, document.title, window.location.pathname);
      
      // Set up listener for when Phantom provider becomes available
      // Don't auto-connect immediately - wait for user interaction or provider readiness
      setupMobileReturnListener(phantomReturn as 'initial' | 'profile');
      
      // Don't set loading to false yet - let the return listener handle it
      return;
    }
    
    // If no phantom return parameters, proceed normally
    setLoading(false);
  };

  const handleWalletConnect = async (context: 'initial' | 'profile' = 'initial') => {
    // Prevent multiple simultaneous connection attempts
    if (isConnecting) {
      console.log('Connection already in progress, ignoring duplicate request');
      return;
    }
    
    setIsConnecting(true);
    setWalletConnectionContext(context);
    
    try {
      // Check if we're on mobile
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      
      // On mobile, try to use phantom:// deep link first
      if (isMobile) {
        // Check if Phantom is already injected (user opened dapp from within Phantom browser)
        if (window.solana && window.solana.isPhantom) {
          console.log('Using injected Phantom provider...');
          
          // Connect using the injected provider
          const response = await window.solana.connect();
          const walletAddress = response.publicKey.toString();
          
          console.log('Mobile wallet connected:', walletAddress);
          
          // Convert wallet address to email format for Supabase
          const walletEmail = `${walletAddress}@phantom.wallet`;
          const walletPassword = walletAddress;
          
          // Authenticate with Supabase
          try {
            await handleEmailLogin(walletEmail, walletPassword);
            console.log('Mobile login successful');
            return walletAddress;
          } catch (loginError: any) {
            console.log('Mobile login failed, attempting signup:', loginError);
            await handleEmailSignup(walletEmail, walletPassword, walletAddress);
            console.log('Mobile signup successful');
            return walletAddress;
          }
        }
        
        // Try to open Phantom app directly with proper deep link format
        console.log('Attempting to open Phantom mobile app...');
        
        // Get current URL without query parameters for clean redirect
        const baseUrl = window.location.origin + window.location.pathname;
        const redirectUrl = `${baseUrl}?phantomReturn=${context}&connect=true`;
        
        // Generate a random app_url parameter (required by Phantom)
        const appUrl = encodeURIComponent(window.location.origin);
        
        try {
          // Use Phantom's official deep link format
          // Format: phantom://v1/connect?app_url={encoded_app_url}&dapp_encryption_public_key=optional&redirect_link={encoded_redirect_url}
          
          // Method 1: Try the connect deep link with proper parameters
          const connectParams = new URLSearchParams({
            app_url: appUrl,
            redirect_link: redirectUrl,
            cluster: 'mainnet-beta' // or 'devnet' depending on your needs
          });
          
          const phantomConnectLink = `phantom://v1/connect?${connectParams.toString()}`;
          
          console.log('Attempting Phantom connect deep link:', phantomConnectLink);
          
          // Create a more robust app detection system
          let appOpened = false;
          let detectionComplete = false;
          
          const openApp = () => {
            // Try opening with window.location first (most reliable on iOS)
            try {
              window.location.href = phantomConnectLink;
              appOpened = true;
              console.log('Opened Phantom via window.location');
            } catch (e) {
              console.log('Window.location failed, trying iframe method');
              
              // Fallback to iframe method
              const iframe = document.createElement('iframe');
              iframe.style.display = 'none';
              iframe.src = phantomConnectLink;
              document.body.appendChild(iframe);
              
              setTimeout(() => {
                if (document.body.contains(iframe)) {
                  document.body.removeChild(iframe);
                }
              }, 1000);
            }
          };
          
          // Set up app detection
          const handleVisibilityChange = () => {
            if (document.hidden && !detectionComplete) {
              detectionComplete = true;
              appOpened = true;
              console.log('Phantom app opened (visibility change detected)');
              document.removeEventListener('visibilitychange', handleVisibilityChange);
              window.removeEventListener('blur', handleWindowBlur);
              // Don't call setupMobileReturnListener here since we already set it up in checkPhantomReturn
            }
          };
          
          const handleWindowBlur = () => {
            if (!detectionComplete) {
              detectionComplete = true;
              appOpened = true;
              console.log('Phantom app opened (window blur detected)');
              document.removeEventListener('visibilitychange', handleVisibilityChange);
              window.removeEventListener('blur', handleWindowBlur);
              // Don't call setupMobileReturnListener here since we already set it up in checkPhantomReturn
            }
          };
          
          // Add detection listeners
          document.addEventListener('visibilitychange', handleVisibilityChange);
          window.addEventListener('blur', handleWindowBlur);
          
          // Open the app
          openApp();
          
          // If no app opening is detected in 3 seconds, assume app is not installed
          setTimeout(() => {
            if (!appOpened && !detectionComplete) {
              detectionComplete = true;
              console.log('Phantom app not detected, trying universal link...');
              document.removeEventListener('visibilitychange', handleVisibilityChange);
              window.removeEventListener('blur', handleWindowBlur);
              
              // Try universal link as fallback
              const universalLinkParams = new URLSearchParams({
                dapp_url: redirectUrl,
                app_url: appUrl
              });
              
              const phantomUniversalLink = `https://phantom.app/ul/v1/connect?${universalLinkParams.toString()}`;
              
              console.log('Trying universal link:', phantomUniversalLink);
              window.location.href = phantomUniversalLink;
            }
          }, 3000);
          
          return; // Exit here for mobile
          
        } catch (mobileError) {
          console.log('Mobile deep link failed:', mobileError);
          // Fall back to app store
          const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
          const appStoreUrl = isIOS 
            ? 'https://apps.apple.com/app/phantom-solana-wallet/1598432977'
            : 'https://play.google.com/store/apps/details?id=app.phantom';
          
          window.open(appStoreUrl, '_blank');
          throw new Error('Please install Phantom wallet app first.');
        }
      }
      
      // Desktop or mobile fallback - use wallet adapter
      if (!phantomWallet.readyState || phantomWallet.readyState === 'NotDetected') {
        throw new Error('Phantom wallet not found. Please install Phantom wallet.');
      }

      console.log('Attempting to connect wallet...');
      
      // Connect to Phantom wallet
      await phantomWallet.connect();
      
      if (!phantomWallet.publicKey) {
        throw new Error('Failed to connect wallet');
      }

      const walletAddress = phantomWallet.publicKey.toString();
      console.log('Wallet connected:', walletAddress);

      // Convert wallet address to email format for Supabase
      const walletEmail = `${walletAddress}@phantom.wallet`;
      const walletPassword = walletAddress; // Use wallet address as password

      console.log('Using email format:', walletEmail);

      // Use wallet email format for Supabase email auth
      try {
        // First try to login with wallet email
        await handleEmailLogin(walletEmail, walletPassword);
        console.log('Login successful');
        return walletAddress;
      } catch (loginError: any) {
        console.log('Login failed, attempting signup:', loginError);
        
        // If login fails, try to sign up with wallet email
        try {
          await handleEmailSignup(walletEmail, walletPassword, walletAddress);
          console.log('Signup successful');
          return walletAddress;
        } catch (signupError: any) {
          console.error('Both login and signup failed:', signupError);
          throw new Error('Authentication failed. Please try again.');
        }
      }

    } catch (error: any) {
      console.error('Wallet connection error details:', error);
      
      if (error.message?.includes('User rejected') || error.message?.includes('rejected')) {
        throw new Error('User rejected wallet connection.');
      }
      
      throw new Error(error.message || 'Wallet connection failed');
    } finally {
      setIsConnecting(false);
    }
  };

  // Set up listener for when user returns from mobile app
  const setupMobileReturnListener = (context: 'initial' | 'profile') => {
    let hasReturned = false;
    let connectionAttempted = false;
    
    const attemptConnection = async () => {
      if (connectionAttempted) return;
      connectionAttempted = true;
      
      console.log('Attempting to connect after return from Phantom app...');
      
      try {
        // Check if window.solana is available (injected by Phantom mobile)
        if (window.solana && window.solana.isPhantom) {
          console.log('Phantom provider detected, attempting connection...');
          
          // Try to connect - Phantom should now show the connection approval
          const response = await window.solana.connect({ onlyIfTrusted: false });
          
          if (response && response.publicKey) {
            const walletAddress = response.publicKey.toString();
            console.log('Mobile wallet connected successfully:', walletAddress);
            
            // Convert wallet address to email format for Supabase
            const walletEmail = `${walletAddress}@phantom.wallet`;
            const walletPassword = walletAddress;
            
            // Authenticate with Supabase
            try {
              await handleEmailLogin(walletEmail, walletPassword);
              console.log('Mobile authentication successful');
            } catch (loginError: any) {
              console.log('Mobile login failed, attempting signup:', loginError);
              try {
                await handleEmailSignup(walletEmail, walletPassword, walletAddress);
                console.log('Mobile signup successful');
              } catch (signupError: any) {
                console.error('Mobile authentication failed:', signupError);
                setLoading(false);
                throw new Error('Authentication failed after wallet connection');
              }
            }
          } else {
            console.log('Connection response invalid:', response);
            setLoading(false);
          }
        } else {
          console.log('Phantom provider not available after return');
          
          // Wait a bit more and try again
          setTimeout(() => {
            if (window.solana && window.solana.isPhantom && !hasReturned) {
              attemptConnection();
            } else {
              console.log('Phantom still not available, user may have cancelled');
              setLoading(false);
            }
          }, 1500);
        }
      } catch (connectionError: any) {
        console.log('Mobile connection error:', connectionError);
        
        if (connectionError.message?.includes('User rejected') || 
            connectionError.message?.includes('rejected') ||
            connectionError.message?.includes('denied')) {
          console.log('User cancelled wallet connection');
        } else {
          console.error('Unexpected connection error:', connectionError);
        }
        
        setLoading(false);
      }
    };
    
    const handleVisibilityChange = async () => {
      if (!document.hidden && !hasReturned) {
        hasReturned = true;
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        window.removeEventListener('pageshow', handlePageShow);
        window.removeEventListener('focus', handleWindowFocus);
        
        console.log('User returned from Phantom app (visibility change)...');
        
        // Small delay to let Phantom provider initialize
        setTimeout(attemptConnection, 800);
      }
    };

    const handlePageShow = async (event: PageTransitionEvent) => {
      if (!hasReturned) {
        hasReturned = true;
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        window.removeEventListener('pageshow', handlePageShow);
        window.removeEventListener('focus', handleWindowFocus);
        
        console.log('User returned via pageshow event, persisted:', event.persisted);
        
        // Small delay to let Phantom provider initialize
        setTimeout(attemptConnection, 1000);
      }
    };

    const handleWindowFocus = async () => {
      if (!hasReturned) {
        hasReturned = true;
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        window.removeEventListener('pageshow', handlePageShow);
        window.removeEventListener('focus', handleWindowFocus);
        
        console.log('User returned via window focus...');
        
        // Small delay to let Phantom provider initialize
        setTimeout(attemptConnection, 1200);
      }
    };

    // Listen for multiple events that indicate user returned
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('focus', handleWindowFocus);
    
    // Also try immediate connection in case provider is already available
    setTimeout(() => {
      if (window.solana && window.solana.isPhantom && !hasReturned) {
        console.log('Phantom provider detected immediately, attempting connection...');
        attemptConnection();
      }
    }, 500);
    
    // Clean up listeners after 45 seconds
    setTimeout(() => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('focus', handleWindowFocus);
      
      if (!hasReturned && !connectionAttempted) {
        console.log('Mobile return timeout, stopping listener');
        setLoading(false);
      }
    }, 45000);
  };

  const handleEmailLogin = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password,
      });

      if (error) {
        throw error;
      }

      if (!data.session) {
        throw new Error('Login failed');
      }

      // Don't set page here - let onAuthStateChange handle navigation
      // Context will be checked there
    } catch (error: any) {
      console.error('Email login error:', error);
      throw error;
    }
  };

  const handleEmailSignup = async (email: string, password: string, walletAddress?: string) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email,
        password: password,
        options: {
          data: {
            wallet_address: walletAddress || email, // Store actual wallet address
          }
        }
      });

      if (error) {
        throw error;
      }

      if (!data.session) {
        throw new Error('Account created but login failed');
      }

      // Don't set page here - let onAuthStateChange handle navigation
      // Context will be checked there
    } catch (error: any) {
      console.error('Email signup error:', error);
      throw error;
    }
  };

  const handleWalletDisconnect = async () => {
    try {
      // Sign out from Supabase
      await supabase.auth.signOut();
      
      // Disconnect wallet adapter
      try {
        await phantomWallet.disconnect();
      } catch (e) {
        console.log('Wallet disconnect warning:', e);
      }
      
      setUser(null);
      setAccessToken('');
      setWalletAddress('');
      setSelectedStore(null);
      setEditingMenu(null);
      setCurrentPage('wallet-connect');
    } catch (error) {
      console.log('Wallet disconnect error:', error);
    }
  };

  const navigateTo = (page: Page, store?: any, menu?: any) => {
    // Scroll to top when navigating to new page
    window.scrollTo({ top: 0, behavior: 'instant' });
    
    setCurrentPage(page);
    if (store) {
      setSelectedStore(store);
    }
    if (menu) {
      setEditingMenu(menu);
    } else {
      setEditingMenu(null);
    }
    
    // Ensure scroll position is reset after state updates
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }, 0);
  };

  // Clear QR code data from state
  const clearQRData = () => {
    setCustomerData(prev => ({ 
      ...prev,
      storeId: null,
      tableId: null,
      originalStoreParam: null
    }));
  };

  // Clear cart when navigating to different store
  const handleStoreNavigation = (page: Page, data?: any) => {
    // If navigating to a different store, clear the cart
    if (data && data.storeId && customerData.storeId && data.storeId !== customerData.storeId) {
      setCustomerData(prev => ({ 
        ...prev, 
        ...data, 
        cart: [] // Clear cart when switching stores
      }));
    } else if (data) {
      setCustomerData(prev => ({ ...prev, ...data }));
    }
    navigateTo(page as Page);
  };

  if (loading) {
    return (
      <div className="min-h-screen toss-gradient flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto mb-4" style={{ borderBottomColor: '#0064FF' }}></div>
          <p className="font-medium" style={{ color: '#0064FF' }}>Loading...</p>
        </div>
      </div>
    );
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'wallet-connect':
        return (
          <WalletConnectPage 
            onConnect={handleWalletConnect}
            onCustomerMode={() => navigateTo('customer-payment')}
          />
        );
      case 'store-list':
        return (
          <StoreListPage 
            walletAddress={walletAddress}
            accessToken={accessToken}
            onDisconnect={handleWalletDisconnect}
            onStoreSelect={(store) => navigateTo('store-management', store)}
            onCreateStore={() => navigateTo('store-registration')}
          />
        );
      case 'store-registration':
        return (
          <StoreRegistrationPage 
            walletAddress={walletAddress}
            accessToken={accessToken}
            onBack={() => navigateTo('store-list')}
            onSuccess={() => navigateTo('store-list')}
          />
        );
      case 'store-management':
        return (
          <StoreManagementPage 
            store={selectedStore}
            walletAddress={walletAddress}
            accessToken={accessToken}
            onBack={() => navigateTo('store-list')}
            onCreateMenu={() => navigateTo('menu-creation')}
            onEditMenu={(menu) => navigateTo('menu-creation', selectedStore, menu)}
            onViewOrders={() => navigateTo('order-status')}
          />
        );
      case 'menu-creation':
        return (
          <MenuCreationPage 
            store={selectedStore}
            walletAddress={walletAddress}
            accessToken={accessToken}
            onBack={() => navigateTo('store-management')}
            onSuccess={() => navigateTo('store-management')}
            editingMenu={editingMenu}
          />
        );
      case 'order-status':
        return (
          <OrderStatusPage 
            store={selectedStore}
            walletAddress={walletAddress}
            accessToken={accessToken}
            onBack={() => navigateTo('store-management')}
          />
        );
      case 'customer-main':
        return (
          <CustomerMainPage 
            walletAddress={walletAddress}
            accessToken={accessToken}
            onBack={() => navigateTo('customer-payment')}
            onNavigate={handleStoreNavigation}
            customerData={customerData}
          />
        );
      case 'customer-menu':
        return (
          <CustomerMenuPage 
            walletAddress={walletAddress}
            accessToken={accessToken}
            customerData={customerData}
            onBack={() => navigateTo('customer-payment')}
            onAddToCart={(newCart: any[]) => {
              setCustomerData(prev => ({
                ...prev,
                cart: newCart
              }));
            }}
            onGoToCart={() => navigateTo('customer-cart')}
            onNavigate={(page: string) => navigateTo(page as Page)}
            supabase={supabase}
          />
        );
      case 'customer-cart':
        return (
          <CustomerCartPage 
            walletAddress={walletAddress}
            accessToken={accessToken}
            customerData={customerData}
            onBack={() => navigateTo('customer-menu')}
            onUpdateCart={(cart: any[]) => {
              setCustomerData(prev => ({ ...prev, cart }));
            }}
            onCheckout={(orderData: any) => {
              setCustomerData(prev => ({ ...prev, order: orderData }));
              navigateTo('customer-payment-detail');
            }}
            onNavigate={(page: string) => navigateTo(page as Page)}
          />
        );
      case 'customer-payment':
        return (
          <CustomerPaymentPage 
            walletAddress={walletAddress}
            accessToken={accessToken}
            customerData={customerData}
            onBack={() => navigateTo('wallet-connect')}
            onPaymentComplete={() => {
              setCustomerData(prev => ({ ...prev, cart: [], order: null }));
            }}
            onNavigate={handleStoreNavigation}
            onUpdateCart={(cart: any[]) => {
              setCustomerData(prev => ({ ...prev, cart }));
            }}
          />
        );
      case 'customer-receipt':
        return (
          <CustomerReceiptPage 
            walletAddress={walletAddress}
            accessToken={accessToken}
            customerData={customerData}
            onBack={() => navigateTo('customer-payment')}
            onNavigate={(page: string) => navigateTo(page as Page)}
          />
        );
      case 'customer-insight':
        return (
          <CustomerInsightPage 
            walletAddress={walletAddress}
            accessToken={accessToken}
            customerData={customerData}
            onBack={() => navigateTo('customer-payment')}
            onNavigate={(page: string) => navigateTo(page as Page)}
          />
        );
      case 'customer-payment-detail':
        return (
          <CustomerPaymentDetailPage 
            walletAddress={walletAddress}
            accessToken={accessToken}
            customerData={customerData}
            onBack={() => navigateTo('customer-cart')}
            onPaymentComplete={(paymentData: any) => {
              setCustomerData(prev => ({ ...prev, paymentData }));
              navigateTo('customer-payment-complete');
            }}
            onNavigate={(page: string) => navigateTo(page as Page)}
          />
        );
      case 'customer-payment-complete':
        return (
          <CustomerPaymentCompletePage 
            walletAddress={walletAddress}
            accessToken={accessToken}
            customerData={customerData}
            paymentData={customerData.paymentData}
            onNavigate={(page: string) => navigateTo(page as Page)}
            onHome={() => {
              // Clear all customer data including QR data
              setCustomerData({ 
                storeId: null,
                tableId: null,
                originalStoreParam: null,
                cart: [], 
                order: null, 
                paymentData: null 
              });
              navigateTo('customer-payment');
            }}
          />
        );
      case 'customer-profile':
        return (
          <CustomerProfilePage 
            walletAddress={walletAddress}
            accessToken={accessToken}
            customerData={customerData}
            onNavigate={(page: string) => navigateTo(page as Page)}
            onBack={() => navigateTo('customer-payment')}
            onWalletConnect={() => handleWalletConnect('profile')}
          />
        );
      case 'store-not-found':
        return (
          <StoreNotFoundPage 
            onGoHome={() => {
              // Clear QR data and go to customer payment page
              setCustomerData({
                storeId: null,
                tableId: null,
                originalStoreParam: null,
                cart: [],
                order: null,
                paymentData: null
              });
              navigateTo('customer-payment');
            }}
            onRetry={() => {
              // Retry by going back to customer menu with current QR data
              if (customerData.storeId) {
                navigateTo('customer-menu');
              } else {
                navigateTo('customer-payment');
              }
            }}
          />
        );
      default:
        return <WalletConnectPage onConnect={handleWalletConnect} onCustomerMode={() => navigateTo('customer-payment')} />;
    }
  };

  return (
    <div className="min-h-screen toss-gradient">
      {renderPage()}
      <Toaster />
    </div>
  );
}