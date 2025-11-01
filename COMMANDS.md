# 💻 Development Commands Cheatsheet

Quick reference for all available commands in the FHE B2B Pricing Platform.

## 📦 Installation

```bash
# Install all dependencies
npm install

# Clean install
rm -rf node_modules .next
npm install
```

## 🔨 Smart Contract Commands

```bash
# Compile contracts
npm run compile

# Clean build artifacts
npm run clean

# Full rebuild
npm run clean && npm run compile
```

## 🧪 Testing Commands

```bash
# Run all tests
npm test

# Run only mock contract tests
npm run test:mock

# Run only FHE contract tests (requires FHE setup)
npm run test:fhe

# Run tests with gas reporting
npx hardhat test --gas-report

# Run single test file
npx hardhat test test/MockPricingPlatform.test.js

# Run tests with coverage
npx hardhat coverage
```

## 🚀 Deployment Commands

```bash
# Deploy mock contract to Sepolia
npm run deploy:mock

# Deploy to local Hardhat network
npx hardhat run scripts/deploy-local.js --network localhost

# Deploy with custom network
npx hardhat run scripts/deploy-mock.js --network <network-name>
```

## 💻 Frontend Commands

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linter
npm run lint

# Run linter with auto-fix
npm run lint -- --fix

# Type check
npx tsc --noEmit
```

## 🔍 Hardhat Commands

```bash
# Start local Hardhat node
npx hardhat node

# Open Hardhat console
npx hardhat console

# Open console on Sepolia
npx hardhat console --network sepolia

# List available tasks
npx hardhat help

# Check Hardhat config
npx hardhat config

# Get accounts
npx hardhat accounts
```

## 🛠️ TypeScript Commands

```bash
# Type check all files
npx tsc --noEmit

# Type check specific file
npx tsc --noEmit path/to/file.ts

# Watch mode for type checking
npx tsc --noEmit --watch
```

## 🌐 Network Commands

```bash
# Check Sepolia connection
curl -X POST https://ethereum-sepolia-rpc.publicnode.com \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}'
```

## 📊 Development Workflow

### First Time Setup
```bash
npm install
npm run compile
npm test
npm run deploy:mock
# Update .env with contract address
npm run dev
```

### Daily Development
```bash
# Terminal 1: Local blockchain
npx hardhat node

# Terminal 2: Deploy
npx hardhat run scripts/deploy-local.js --network localhost

# Terminal 3: Frontend
npm run dev
```

### Before Committing
```bash
npm run clean
npm run compile
npm test
npx tsc --noEmit
npm run lint
npm run build
```

## 🐛 Debugging Commands

```bash
# Enable Hardhat debug logs
DEBUG=hardhat:* npx hardhat test

# Verbose test output
npx hardhat test --verbose

# Check contract size
npx hardhat size-contracts
```

## 📝 Code Quality

```bash
# Type check
npx tsc --noEmit

# Format check (if prettier configured)
npx prettier --check .

# Format fix
npx prettier --write .

# Lint check
npm run lint

# Lint fix
npm run lint -- --fix
```

## 🔐 Security Commands

```bash
# Run security audit
npm audit

# Fix vulnerabilities
npm audit fix

# Check for outdated packages
npm outdated

# Update packages
npm update
```

## 🎯 Quick Actions

### Create New Negotiation
```bash
npx hardhat run scripts/create-negotiation.js --network sepolia
```

### Check Negotiation Status
```bash
npx hardhat run scripts/check-negotiation.js --network sepolia
```

## 📦 Environment Management

```bash
# Copy environment template
cp env.example .env

# Validate environment variables
node -r dotenv/config scripts/validate-env.js

# Load environment in Node
node -r dotenv/config your-script.js
```

## 🔄 Git Workflow

```bash
# Initial commit
git init
git add .
git commit -m "Initial commit: FHE B2B Pricing Platform"

# Create feature branch
git checkout -b feature/your-feature

# Commit changes
git add .
git commit -m "feat: add feature description"

# Push to repository
git push origin feature/your-feature
```

## 📱 Testing on Different Devices

```bash
# Expose dev server to network
npm run dev -- -H 0.0.0.0

# Access from mobile: http://YOUR_LOCAL_IP:3000
```

## ⚡ Performance Testing

```bash
# Build and check size
npm run build
du -sh .next

# Test production build locally
npm run build && npm start
```

## 🔍 Monitoring

```bash
# Watch for file changes
npx hardhat watch compilation

# Monitor gas usage
npx hardhat test --gas-reporter
```

## 🎯 Most Used Commands

```bash
# Development cycle
npm run compile && npm test && npm run dev

# Full test & build
npm run compile && npm test && npm run build

# Quick deploy & test
npm run deploy:mock && npm run dev

# Production ready check
npm run clean && npm run compile && npm test && npx tsc --noEmit && npm run build
```

## 💡 Pro Tips

Create aliases in `.bashrc` or `.zshrc`:

```bash
# Add these to your shell config
alias hh="npx hardhat"
alias hhtest="npx hardhat test"
alias hhnode="npx hardhat node"
alias nextdev="npm run dev"
alias tc="npx tsc --noEmit"

# Then use:
hh compile
hhtest
hhnode
nextdev
tc
```

## 🆘 Emergency Commands

```bash
# Reset everything
npm run clean
rm -rf node_modules package-lock.json .next
npm install
npm run compile

# Reset Hardhat
npx hardhat clean
rm -rf cache artifacts

# Reset Next.js
rm -rf .next
npm run dev
```

## 📋 Makefile (Optional)

Create a `Makefile` for quicker access:

```makefile
.PHONY: install compile test deploy dev build clean

install:
	npm install

compile:
	npm run compile

test:
	npm test

typecheck:
	npx tsc --noEmit

deploy:
	npm run deploy:mock

dev:
	npm run dev

build:
	npm run build

clean:
	npm run clean
	rm -rf node_modules .next

all: clean install compile typecheck test build
```

Then use: `make install`, `make test`, `make dev`, etc.

---

**💡 Tip**: Keep this file bookmarked for quick reference during development!

