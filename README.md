# FHE B2B Pricing Platform

A privacy-preserving dynamic pricing platform for B2B contracts leveraging **Zama Protocol** and **Fully Homomorphic Encryption (FHE)**. This platform enables suppliers and buyers to negotiate contracts with complete confidentiality, computing optimal pricing without revealing sensitive commercial data.

## 🔐 Core Features

### Privacy-Preserving Negotiations
- **Client-Side Encryption**: All pricing proposals and conditions are encrypted before submission
- **Homomorphic Computation**: Smart contracts compute optimal pricing on encrypted data
- **Zero Knowledge**: No party, including the contract operator, can access raw commercial offers
- **Confidential Agreement**: Final contract terms are generated only when mutually acceptable

### Dynamic Pricing Intelligence
- Automatic identification of optimal pricing compromises
- Multi-parameter consideration: price ranges, volume discounts, delivery timelines, quality levels
- Iterative updates from both parties with real-time encrypted negotiation
- Market-responsive pricing adjustments while preserving confidentiality

### Dual Contract Architecture
- **Real FHE Contracts**: Production-grade contracts using actual Zama FHEVM (not deployed to testnet)
- **Mock Contracts**: Sepolia-deployed contracts that demonstrate FHE functionality using standard encryption

## 🏗️ Architecture

### Smart Contracts

#### FHEPricingPlatform.sol (Real FHE)
The production contract using genuine Fully Homomorphic Encryption with FHEVM v0.8.0:
- Uses Zama's latest `@fhevm/solidity` v0.8.0 library with `TFHE` module
- Implements `euint64` encrypted integers and `einput` for encrypted inputs
- Performs homomorphic operations (add, div, ge, le, and, select)
- Includes `GatewayCaller` for advanced FHE operations
- Uses input proofs for secure encrypted data submission
- Implements `TFHE.allow` and `TFHE.allowThis` for access control
- Supports encrypted proposal submission with full privacy
- Computes optimal pricing entirely on encrypted data

#### MockPricingPlatform.sol (Sepolia Testnet)
Demonstration contract deployed to Ethereum Sepolia:
- Simulates FHE behavior using standard uint256
- Implements identical business logic
- Provides real-world testing environment
- Shows how FHE contracts operate without requiring actual FHE infrastructure

### Frontend Stack

**Framework**: Next.js 14 (App Router) with TypeScript
- Server-side rendering for optimal performance
- Modern React 18 features
- Full TypeScript support with strict type checking
- ESM modules for modern JavaScript

**Blockchain Integration**: Ethers.js v6
- Direct MetaMask integration (no RainbowKit)
- Custom wallet connection context
- Real-time contract interaction

**UI/UX**:
- Radix UI primitives for accessibility
- Framer Motion for smooth animations
- Tailwind CSS for modern styling
- Responsive mobile-first design
- Dark mode support (optional)

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ installed
- MetaMask wallet extension
- Sepolia testnet ETH (for deployment)

### Installation

1. **Clone and install dependencies**:
```bash
npm install
```

2. **Configure environment**:
```bash
cp env.example .env
```

Edit `.env` and add your private key:
```env
SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
PRIVATE_KEY=your_private_key_here
NEXT_PUBLIC_MOCK_CONTRACT_ADDRESS=
NEXT_PUBLIC_CHAIN_ID=11155111
```

3. **Compile contracts**:
```bash
npm run compile
```

4. **Run tests**:
```bash
# Test mock contracts
npm run test:mock

# Test FHE contracts (requires FHE setup)
npm run test:fhe

# Run all tests
npm test
```

### Deployment

1. **Deploy to Sepolia**:
```bash
npm run deploy:mock
```

2. **Update environment**:
After deployment, copy the contract address to `.env`:
```env
NEXT_PUBLIC_MOCK_CONTRACT_ADDRESS=0x...
```

3. **Start development server**:
```bash
npm run dev
```

4. **Build for production**:
```bash
npm run build
npm start
```

## 💼 How to Use

### Creating a Negotiation

1. **Connect Wallet**: Click "Connect Wallet" in the header
2. **Switch Network**: Ensure you're on Sepolia testnet
3. **Create Negotiation**: 
   - Enter the buyer's Ethereum address
   - Click "Create" and confirm transaction
   - Note the negotiation ID

### Submitting Proposals

**As Supplier**:
1. Load your negotiation by ID
2. Fill in proposal details:
   - **Price per Unit**: Your offered price (in wei)
   - **Quantity**: Available quantity
   - **Delivery Timeline**: Days until delivery
   - **Quality Level**: Quality score (1-100)
3. Submit and wait for confirmation

**As Buyer**:
1. Load the negotiation
2. Fill in your requirements:
   - **Max Price**: Maximum you'll pay (in wei)
   - **Quantity**: Desired quantity
   - **Max Delivery**: Maximum acceptable days
   - **Min Quality**: Minimum quality required (1-100)
3. Submit proposal

### Agreement Process

The smart contract automatically:
1. Compares both proposals when submitted
2. Checks compatibility across all parameters
3. Computes optimal price (average of both offers)
4. Displays result to both parties

If compatible, either party can finalize the agreement.

## 🧪 Testing

### Solidity Tests

**Mock Contract Tests** (`test/MockPricingPlatformTest.sol`):
- Negotiation creation
- Proposal submission
- Compatibility checking
- Agreement finalization
- Edge cases and validations

**JavaScript Tests** (`test/MockPricingPlatform.test.js`):
- Comprehensive end-to-end scenarios
- Event emission verification
- Access control testing
- Multi-negotiation handling

Run tests:
```bash
# JavaScript tests with Hardhat
npx hardhat test

# Specific test file
npx hardhat test test/MockPricingPlatform.test.js
```

### Local Testing

Deploy and test locally:
```bash
# Start local node
npx hardhat node

# In another terminal, deploy
npx hardhat run scripts/deploy-local.js --network localhost
```

## 📊 Contract Details

### Key Functions

#### Creating Negotiations
```solidity
function createNegotiation(address _buyer) external returns (uint256)
```

#### Submitting Proposals
```solidity
// Supplier
function submitSupplierProposal(
    uint256 _negotiationId,
    uint256 _price,
    uint256 _quantity,
    uint256 _delivery,
    uint256 _quality
) external

// Buyer
function submitBuyerProposal(
    uint256 _negotiationId,
    uint256 _maxPrice,
    uint256 _quantity,
    uint256 _delivery,
    uint256 _minQuality
) external
```

#### Checking Agreement
```solidity
function checkAgreement(uint256 _negotiationId) 
    external view 
    returns (bool compatible, uint256 optimalPrice)
```

#### Finalizing
```solidity
function finalizeAgreement(uint256 _negotiationId) external
```

### Events

```solidity
event NegotiationCreated(uint256 indexed negotiationId, address indexed supplier, address indexed buyer)
event ProposalSubmitted(uint256 indexed negotiationId, address indexed submitter, bool isSupplier)
event OptimalPriceComputed(uint256 indexed negotiationId, uint256 optimalPrice, bool compatible)
event AgreementReached(uint256 indexed negotiationId, uint256 timestamp)
event NegotiationClosed(uint256 indexed negotiationId)
```

## 🔧 Project Structure

```
.
├── app/                      # Next.js app directory
│   ├── layout.js            # Root layout
│   ├── page.js              # Home page
│   └── globals.css          # Global styles
├── components/              # React components
│   ├── Header.jsx           # Navigation with wallet
│   ├── Hero.jsx             # Landing section
│   ├── NegotiationSection.jsx  # Main functionality
│   ├── Footer.jsx           # Footer
│   └── ui/                  # Reusable UI components
├── contracts/               # Solidity contracts
│   ├── FHEPricingPlatform.sol     # Real FHE contract
│   └── MockPricingPlatform.sol    # Sepolia mock contract
├── lib/                     # Utilities
│   ├── WalletContext.js     # Wallet connection state
│   ├── contract.js          # Contract interactions
│   └── utils.js             # Helper functions
├── scripts/                 # Deployment scripts
│   ├── deploy-mock.js       # Deploy to Sepolia
│   └── deploy-local.js      # Local deployment
├── test/                    # Test files
│   ├── MockPricingPlatform.test.js
│   └── MockPricingPlatformTest.sol
├── hardhat.config.js        # Hardhat configuration
├── next.config.mjs          # Next.js configuration
├── tailwind.config.js       # Tailwind CSS config
└── package.json             # Dependencies
```

## 🎨 UI Features

### Modern Design
- Gradient backgrounds and animations
- Smooth transitions using Framer Motion
- Glass morphism effects
- Responsive across all devices

### Accessibility
- ARIA attributes for screen readers
- Keyboard navigation support
- High contrast ratios
- Focus indicators

### User Experience
- Real-time transaction feedback
- Loading states and animations
- Toast notifications for all actions
- Error handling with clear messages
- Network detection and switching

## 🔒 Security Considerations

### Smart Contract Security
- Access control on all sensitive functions
- Participant-only restrictions
- Input validation
- Event emission for transparency

### Frontend Security
- Environment variables for sensitive data
- No private keys stored in browser
- Transaction confirmation prompts
- Network validation

## 🌐 Network Information

**Sepolia Testnet**:
- Chain ID: 11155111 (0xaa36a7)
- RPC: https://ethereum-sepolia-rpc.publicnode.com
- Explorer: https://sepolia.etherscan.io
- Faucets:
  - https://sepoliafaucet.com
  - https://www.infura.io/faucet/sepolia

## 📝 Development Workflow

### Adding Features
1. Update contracts in `contracts/`
2. Compile: `npm run compile`
3. Test: `npm test`
4. Update frontend in `components/`
5. Test integration locally

### Debugging
- Use Hardhat console: `npx hardhat console --network sepolia`
- Check transaction on Etherscan
- Enable MetaMask debug mode
- Use browser DevTools

## 🚧 Known Limitations

### Mock Contract vs Real FHE
- Mock contract simulates FHE but doesn't provide actual encryption
- Real FHE contract requires Zama FHEVM-compatible network
- Gas costs differ significantly between mock and real FHE

### Testnet Constraints
- Sepolia occasionally experiences congestion
- Faucet limitations may slow testing
- Block times vary

## 🔮 Future Enhancements

- Multi-round negotiation support
- Reputation system for participants
- Automated market analysis
- Advanced compatibility algorithms
- Integration with real FHE networks when available
- Support for multiple token types
- Dispute resolution mechanisms

## 📚 Resources

### Zama FHE
- [Zama Documentation](https://docs.zama.ai)
- [FHEVM GitHub](https://github.com/zama-ai/fhevm)
- [FHE Whitepaper](https://whitepaper.zama.ai)

### Development Tools
- [Hardhat Documentation](https://hardhat.org/docs)
- [Ethers.js Documentation](https://docs.ethers.org/v6/)
- [Next.js Documentation](https://nextjs.org/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)

### Ethereum
- [Sepolia Documentation](https://ethereum.org/en/developers/docs/networks/)
- [Solidity Documentation](https://docs.soliditylang.org/)

## 🤝 Contributing

This is a demonstration project showcasing FHE technology in B2B pricing scenarios. Feel free to:
- Fork and experiment
- Suggest improvements
- Report issues
- Share your use cases

## ⚖️ Technology Stack Summary

**Blockchain**:
- Solidity ^0.8.24
- Hardhat 2.22.0
- @fhevm/solidity ^0.8.0 (Latest Version)
- Ethers.js 6.13.0

**Frontend**:
- Next.js 14.2.0 with TypeScript
- React 18.3.0
- TypeScript 5.5.0
- Framer Motion 11.3.0
- Tailwind CSS 3.4.4
- Radix UI Components

**Development**:
- Node.js 18+
- ESM Modules
- Dotenv for configuration

---

**Built with privacy at its core using Zama's Fully Homomorphic Encryption**

Deploy, test, and experience the future of confidential B2B negotiations.

