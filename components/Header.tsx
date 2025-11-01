"use client";

import { motion } from "framer-motion";
import { useWallet } from "@/lib/WalletContext";
import { Button } from "@/components/ui/button";
import { shortenAddress } from "@/lib/utils";
import { Wallet, LogOut, Shield, AlertCircle } from "lucide-react";

export default function Header() {
  const { account, isConnecting, connectWallet, disconnectWallet, isCorrectNetwork, switchToSepolia } = useWallet();

  return (
    <motion.header
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="sticky top-0 z-50 w-full border-b bg-white/80 backdrop-blur-lg shadow-sm"
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <motion.div
            className="flex items-center space-x-3"
            whileHover={{ scale: 1.05 }}
            transition={{ type: "spring", stiffness: 400 }}
          >
            <Shield className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-xl font-bold gradient-text">FHE B2B Pricing</h1>
              <p className="text-xs text-muted-foreground">Privacy-Preserving Platform</p>
            </div>
          </motion.div>

          <div className="flex items-center space-x-4">
            {account && !isCorrectNetwork && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="flex items-center space-x-2 text-yellow-600"
              >
                <AlertCircle className="h-5 w-5" />
                <span className="text-sm font-medium hidden sm:inline">Wrong Network</span>
                <Button
                  onClick={switchToSepolia}
                  variant="outline"
                  size="sm"
                  className="ml-2"
                >
                  Switch to Sepolia
                </Button>
              </motion.div>
            )}

            {account ? (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 200 }}
                className="flex items-center space-x-3"
              >
                <div className="hidden sm:flex items-center space-x-2 bg-primary/10 px-4 py-2 rounded-lg">
                  <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse" />
                  <span className="text-sm font-medium text-primary">
                    {shortenAddress(account)}
                  </span>
                </div>
                <Button
                  onClick={disconnectWallet}
                  variant="outline"
                  size="sm"
                  className="space-x-2"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Disconnect</span>
                </Button>
              </motion.div>
            ) : (
              <Button
                onClick={connectWallet}
                disabled={isConnecting}
                className="space-x-2 shadow-lg hover:shadow-xl"
              >
                <Wallet className="h-4 w-4" />
                <span>{isConnecting ? "Connecting..." : "Connect Wallet"}</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </motion.header>
  );
}

