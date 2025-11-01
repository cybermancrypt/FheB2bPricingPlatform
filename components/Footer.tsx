"use client";

import { motion } from "framer-motion";
import { Shield } from "lucide-react";

export default function Footer() {
  return (
    <motion.footer
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 1 }}
      className="bg-slate-900 text-white py-12 mt-20"
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center space-x-2 mb-4">
              <Shield className="h-6 w-6 text-blue-400" />
              <h3 className="text-lg font-bold">FHE B2B Pricing</h3>
            </div>
            <p className="text-gray-400 text-sm">
              Privacy-preserving dynamic pricing platform powered by Zama's Fully Homomorphic Encryption technology.
            </p>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Technology</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li>• Zama FHEVM v0.8.0</li>
              <li>• Ethereum Sepolia</li>
              <li>• Next.js 14</li>
              <li>• TypeScript + Ethers.js v6</li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Features</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li>• Encrypted Negotiations</li>
              <li>• Automatic Pricing</li>
              <li>• Privacy-First Design</li>
              <li>• Smart Contract Powered</li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-gray-800 text-center text-sm text-gray-400">
          <p>Built with Zama FHE Technology © 2024</p>
        </div>
      </div>
    </motion.footer>
  );
}

