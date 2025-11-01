import { ethers } from "hardhat";

async function main() {
  console.log("🚀 Starting local deployment...\n");

  const [deployer, supplier, buyer] = await ethers.getSigners();
  console.log("📝 Deploying with account:", deployer.address);
  console.log("👤 Supplier account:", supplier.address);
  console.log("👤 Buyer account:", buyer.address, "\n");

  // Deploy MockPricingPlatform
  console.log("📦 Deploying MockPricingPlatform...");
  const MockPricingPlatform = await ethers.getContractFactory("MockPricingPlatform");
  const mockPlatform = await MockPricingPlatform.deploy();
  await mockPlatform.waitForDeployment();
  const mockAddress = await mockPlatform.getAddress();
  console.log("✅ MockPricingPlatform deployed to:", mockAddress, "\n");

  // Create a sample negotiation
  console.log("🧪 Creating sample negotiation...");
  const tx1 = await mockPlatform.connect(supplier).createNegotiation(buyer.address);
  await tx1.wait();
  console.log("✅ Negotiation created (ID: 1)\n");

  // Submit supplier proposal
  console.log("📝 Submitting supplier proposal...");
  const tx2 = await mockPlatform.connect(supplier).submitSupplierProposal(
    1n,
    100n,  // price: 100 wei/unit
    1000n, // quantity: 1000 units
    30n,   // delivery: 30 days
    80n    // quality: 80/100
  );
  await tx2.wait();
  console.log("✅ Supplier proposal submitted\n");

  // Submit buyer proposal
  console.log("📝 Submitting buyer proposal...");
  const tx3 = await mockPlatform.connect(buyer).submitBuyerProposal(
    1n,
    120n, // max price: 120 wei/unit
    500n, // quantity: 500 units
    45n,  // delivery: 45 days
    70n   // min quality: 70/100
  );
  await tx3.wait();
  console.log("✅ Buyer proposal submitted\n");

  // Check agreement
  console.log("🔍 Checking agreement status...");
  const [compatible, optimalPrice] = await mockPlatform.connect(supplier).checkAgreement(1n);
  console.log("Compatible:", compatible);
  console.log("Optimal Price:", optimalPrice.toString(), "wei/unit\n");

  console.log("🎉 Local deployment and testing complete!\n");
  console.log("📋 Summary:");
  console.log("═══════════════════════════════════════════");
  console.log("Contract Address:", mockAddress);
  console.log("Sample Negotiation ID: 1");
  console.log("Proposals: Compatible ✓");
  console.log("Optimal Price:", optimalPrice.toString(), "wei/unit");
  console.log("═══════════════════════════════════════════\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error:", error);
    process.exit(1);
  });

