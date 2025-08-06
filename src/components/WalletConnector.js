import { useState, useEffect, createContext, useContext, useCallback } from 'react';
import { ethers } from "ethers";

let netid = 0;//0 ropsten, 1 bsc
let provider = null;

// Utility function to detect and get MetaMask specifically
const getMetaMaskProvider = () => {
  // Check for MetaMask in global scope first
  if (typeof window !== 'undefined' && window.ethereum) {
    // Method 1: Check if window.ethereum is MetaMask directly
    if (window.ethereum.isMetaMask && !window.ethereum.providers) {
      return window.ethereum;
    }

    // Method 2: Check if multiple providers exist (EIP-5749)
    if (window.ethereum.providers && Array.isArray(window.ethereum.providers)) {
      const metamaskProvider = window.ethereum.providers.find(provider => provider.isMetaMask);
      if (metamaskProvider) {
        return metamaskProvider;
      }
    }

    // Method 3: Force MetaMask selection by checking constructor or other identifiers
    if (window.ethereum.isMetaMask) {
      return window.ethereum;
    }

    // Method 4: Try to access MetaMask directly via constructor name or other means
    if (window.ethereum._metamask || (window.ethereum.constructor && window.ethereum.constructor.name === 'MetaMaskInpageProvider')) {
      return window.ethereum;
    }
  }

  // Method 5: Check for MetaMask in window directly
  if (typeof window !== 'undefined' && window.MetaMask) {
    return window.MetaMask;
  }

  return null;
};

// Create Web3 Context for Ethers.js
const Web3Context = createContext({
  account: null,
  provider: null,
  signer: null,
  chainId: null,
  isConnected: false,
  connectWallet: () => { },
  disconnectWallet: () => { },
  switchNetwork: () => { }
});

const netlist = [
  {
    chaind: 3,
    rpcurl: "https://ropsten.infura.io/v3/9aa3d95b3bc440fa88ea12eaa4456161",
    blockurl: "https://ropsten.etherscan.io/",
    chainname: "Ropsten Test Network",
    chainnetname: "RPS",
    chainsymbol: "ETH",
    chaindecimals: 18
  },
  {
    chaind: 97,
    rpcurl: "https://data-seed-prebsc-1-s1.binance.org:8545",
    blockurl: "https://testnet.bscscan.com/",
    chainname: "Bnb Chain Test net",
    chainnetname: "RPS",
    chainsymbol: "BNB",
    chaindecimals: 18
  },
]

// Web3Provider component using Ethers.js
export function Web3Provider({ children }) {
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  const handleAccountsChanged = useCallback((accounts) => {
    if (accounts.length === 0) {
      setAccount(null);
      setProvider(null);
      setSigner(null);
      setChainId(null);
      setIsConnected(false);
    } else {
      setAccount(accounts[0]);
    }
  }, []);

  const handleChainChanged = useCallback((chainId) => {
    // Convert hex to decimal
    const decimalChainId = parseInt(chainId, 16);
    setChainId(decimalChainId);
    // Reload the page to refresh the provider
    window.location.reload();
  }, []);

  const connectWallet = useCallback(async () => {
    const metamaskProvider = getMetaMaskProvider();

    if (!metamaskProvider) {
      alert('MetaMask is not installed or not detected! Please install MetaMask extension.');
      return;
    }

    try {
      // Request account access specifically from MetaMask
      let accounts;
      if (metamaskProvider.request) {
        accounts = await metamaskProvider.request({
          method: 'eth_requestAccounts',
          params: []
        });
      } else {
        // Fallback for older versions
        accounts = await metamaskProvider.enable();
      }

      if (!accounts || accounts.length === 0) {
        throw new Error('No accounts returned from MetaMask');
      }

      // Create provider and signer using MetaMask provider
      const ethersProvider = new ethers.providers.Web3Provider(metamaskProvider);
      const ethersSigner = ethersProvider.getSigner();
      const address = await ethersSigner.getAddress();
      const network = await ethersProvider.getNetwork();

      setProvider(ethersProvider);
      setSigner(ethersSigner);
      setAccount(address);
      setChainId(network.chainId);
      setIsConnected(true);

      // Listen for account changes on MetaMask specifically
      metamaskProvider.on('accountsChanged', handleAccountsChanged);
      metamaskProvider.on('chainChanged', handleChainChanged);

    } catch (error) {
      if (error.code === 4001) {
        alert('Please connect to MetaMask.');
      } else {
        alert('Failed to connect to MetaMask: ' + error.message);
      }
    }
  }, [handleAccountsChanged, handleChainChanged]);

  const disconnectWallet = () => {
    setAccount(null);
    setProvider(null);
    setSigner(null);
    setChainId(null);
    setIsConnected(false);

    // Remove event listeners from MetaMask specifically
    const metamaskProvider = getMetaMaskProvider();
    if (metamaskProvider) {
      metamaskProvider.removeListener('accountsChanged', handleAccountsChanged);
      metamaskProvider.removeListener('chainChanged', handleChainChanged);
    }
  };

  // Check if wallet is already connected on component mount
  useEffect(() => {
    let mounted = true;

    const checkConnection = async () => {
      if (!mounted) return;

      const metamaskProvider = getMetaMaskProvider();

      if (metamaskProvider) {
        try {
          const accounts = await metamaskProvider.request({ method: 'eth_accounts' });
          if (!mounted) return;

          if (accounts.length > 0) {
            // Only connect if we actually have accounts
            const ethersProvider = new ethers.providers.Web3Provider(metamaskProvider);
            const ethersSigner = ethersProvider.getSigner();
            const address = await ethersSigner.getAddress();
            const network = await ethersProvider.getNetwork();

            if (mounted) {
              setProvider(ethersProvider);
              setSigner(ethersSigner);
              setAccount(address);
              setChainId(network.chainId);
              setIsConnected(true);

              // Listen for account changes on MetaMask specifically
              metamaskProvider.on('accountsChanged', handleAccountsChanged);
              metamaskProvider.on('chainChanged', handleChainChanged);
            }
          } else if (mounted) {
            // No accounts, ensure we're disconnected
            setAccount(null);
            setProvider(null);
            setSigner(null);
            setChainId(null);
            setIsConnected(false);
          }
        } catch (error) {
          if (mounted) {
            // On error, ensure we're disconnected
            setAccount(null);
            setProvider(null);
            setSigner(null);
            setChainId(null);
            setIsConnected(false);
          }
        }
      } else if (mounted) {
        // No MetaMask provider, ensure we're disconnected
        setAccount(null);
        setProvider(null);
        setSigner(null);
        setChainId(null);
        setIsConnected(false);
      }
    };

    checkConnection();

    return () => {
      mounted = false;
    };
  }, [handleAccountsChanged, handleChainChanged]); // Dependencies are now memoized with useCallback

  const switchNetwork = async (targetChainId) => {
    const metamaskProvider = getMetaMaskProvider();
    if (!metamaskProvider) return;

    try {
      await metamaskProvider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${targetChainId.toString(16)}` }],
      });
    } catch (error) {
      throw error;
    }
  };

  const contextValue = {
    account,
    provider,
    signer,
    chainId,
    isConnected,
    connectWallet,
    disconnectWallet,
    switchNetwork
  };

  return (
    <Web3Context.Provider value={contextValue}>
      {children}
    </Web3Context.Provider>
  );
}

// Hook to use Web3 context
export function useWeb3() {
  const context = useContext(Web3Context);
  if (!context) {
    throw new Error('useWeb3 must be used within a Web3Provider');
  }
  return context;
}

export function getDefaultProvider() {
  if (!provider) {
    provider = new ethers.providers.JsonRpcProvider(netlist[netid].rpcurl);
  }
  return provider;
}

export function setNet(id) {
  netid = id;
}

export function useWalletConnector() {
  const { connectWallet, disconnectWallet, switchNetwork } = useWeb3();

  const setupNetwork = async () => {
    try {
      await switchNetwork(netlist[netid].chaind);
      return true;
    } catch (error) {
      return false;
    }
  };

  const loginMetamask = async () => {
    try {
      await connectWallet();
      // Try to switch to the correct network
      await setupNetwork();
    } catch (error) {
      // Silent fail - error already handled in connectWallet
    }
  };

  const loginWalletConnect = async () => {
    // For now, we'll use the same MetaMask connection
    // In a full implementation, you'd add WalletConnect support
    alert('WalletConnect not implemented in this Ethers.js version');
  };

  const loginBSC = async () => {
    // For now, we'll use the same MetaMask connection
    // BSC is handled by network switching
    await loginMetamask();
  };

  const logoutWalletConnector = () => {
    disconnectWallet();
    return true;
  };

  const logoutMetamask = () => {
    disconnectWallet();
    return true;
  };

  const logoutWalletConnect = () => {
    disconnectWallet();
    return true;
  };

  const logoutBSC = () => {
    disconnectWallet();
    return true;
  };

  return {
    loginMetamask,
    loginWalletConnect,
    loginBSC,
    logoutWalletConnector,
    logoutMetamask,
    logoutWalletConnect,
    logoutBSC
  };
}