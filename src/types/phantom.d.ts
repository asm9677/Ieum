interface Window {
  solana?: {
    isPhantom: boolean;
    connect: (options?: { onlyIfTrusted?: boolean }) => Promise<{ 
      publicKey: { 
        toString: () => string;
      };
    }>;
    disconnect: () => Promise<void>;
    on: (event: string, callback: (args: any) => void) => void;
    request: (options: any) => Promise<any>;
    signTransaction?: (transaction: any) => Promise<any>;
    signAllTransactions?: (transactions: any[]) => Promise<any[]>;
    signMessage?: (message: Uint8Array, encoding?: string) => Promise<any>;
  };
}