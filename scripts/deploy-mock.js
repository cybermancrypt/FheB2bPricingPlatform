import pkg from 'hardhat';
const { ethers } = pkg;

async function main() {
  console.log("🚀 Starting MockPricingPlatform deployment to Sepolia...\n");

  const [deployer] = await ethers.getSigners();
  console.log("📝 Deploying contracts with account:", deployer.address);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("💰 Account balance:", ethers.formatEther(balance), "ETH\n");

  // Deploy MockPricingPlatform
  console.log("📦 Deploying MockPricingPlatform contract...");
  const MockPricingPlatform = await ethers.getContractFactory("MockPricingPlatform");
  const mockPlatform = await MockPricingPlatform.deploy();

  await mockPlatform.waitForDeployment();
  const mockAddress = await mockPlatform.getAddress();

  console.log("✅ MockPricingPlatform deployed to:", mockAddress);
  console.log("\n🎉 Deployment successful!\n");

  console.log("📋 Deployment Summary:");
  console.log("═══════════════════════════════════════════");
  console.log("Contract: MockPricingPlatform");
  console.log("Address:", mockAddress);
  console.log("Network: Sepolia");
  console.log("Deployer:", deployer.address);
  console.log("═══════════════════════════════════════════\n");

  console.log("📝 Next steps:");
  console.log("1. Update your .env file with:");
  console.log(`   NEXT_PUBLIC_MOCK_CONTRACT_ADDRESS=${mockAddress}`);
  console.log("2. Wait a few minutes for block confirmations");
  console.log("3. Start the frontend: npm run dev\n");

  return mockAddress;
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });

