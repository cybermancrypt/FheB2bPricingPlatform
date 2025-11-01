import { expect } from "chai";
import pkg from "hardhat";
const { ethers } = pkg;

describe("MockPricingPlatform", function () {
  let mockPlatform;
  let supplier;
  let buyer;
  let otherAccount;

  beforeEach(async function () {
    [supplier, buyer, otherAccount] = await ethers.getSigners();

    const MockPricingPlatform = await ethers.getContractFactory("MockPricingPlatform");
    mockPlatform = await MockPricingPlatform.deploy();
    await mockPlatform.waitForDeployment();
  });

  describe("Negotiation Creation", function () {
    it("Should create a new negotiation", async function () {
      const tx = await mockPlatform.connect(supplier).createNegotiation(buyer.address);
      const receipt = await tx.wait();

      const event = receipt.logs.find(log => {
        try {
          return mockPlatform.interface.parseLog(log).name === "NegotiationCreated";
        } catch {
          return false;
        }
      });

      expect(event).to.not.be.undefined;
      const negotiationId = 1n;
      
      const details = await mockPlatform.getNegotiationDetails(negotiationId);
      expect(details[0]).to.equal(supplier.address);
      expect(details[1]).to.equal(buyer.address);
      expect(details[2]).to.equal(true); // isActive
    });

    it("Should increment negotiation counter", async function () {
      await mockPlatform.connect(supplier).createNegotiation(buyer.address);
      await mockPlatform.connect(supplier).createNegotiation(otherAccount.address);

      const counter = await mockPlatform.negotiationCounter();
      expect(counter).to.equal(2n);
    });

    it("Should reject same address for supplier and buyer", async function () {
      await expect(
        mockPlatform.connect(supplier).createNegotiation(supplier.address)
      ).to.be.revertedWith("Supplier and buyer must be different");
    });

    it("Should reject zero address for buyer", async function () {
      await expect(
        mockPlatform.connect(supplier).createNegotiation(ethers.ZeroAddress)
      ).to.be.revertedWith("Invalid buyer address");
    });
  });

  describe("Supplier Proposals", function () {
    let negotiationId;

    beforeEach(async function () {
      const tx = await mockPlatform.connect(supplier).createNegotiation(buyer.address);
      await tx.wait();
      negotiationId = 1n;
    });

    it("Should allow supplier to submit proposal", async function () {
      await expect(
        mockPlatform.connect(supplier).submitSupplierProposal(
          negotiationId,
          100n, // price
          1000n, // quantity
          30n, // delivery
          80n // quality
        )
      ).to.emit(mockPlatform, "ProposalSubmitted");

      const proposal = await mockPlatform.supplierProposals(negotiationId);
      expect(proposal.pricePerUnit).to.equal(100n);
      expect(proposal.quantity).to.equal(1000n);
      expect(proposal.deliveryTimeline).to.equal(30n);
      expect(proposal.qualityLevel).to.equal(80n);
      expect(proposal.isActive).to.equal(true);
    });

    it("Should reject non-supplier submission", async function () {
      await expect(
        mockPlatform.connect(buyer).submitSupplierProposal(
          negotiationId,
          100n,
          1000n,
          30n,
          80n
        )
      ).to.be.revertedWith("Only supplier can submit");
    });

    it("Should reject invalid quality values", async function () {
      await expect(
        mockPlatform.connect(supplier).submitSupplierProposal(
          negotiationId,
          100n,
          1000n,
          30n,
          150n // invalid quality > 100
        )
      ).to.be.revertedWith("Quality must be between 1-100");
    });
  });

  describe("Buyer Proposals", function () {
    let negotiationId;

    beforeEach(async function () {
      const tx = await mockPlatform.connect(supplier).createNegotiation(buyer.address);
      await tx.wait();
      negotiationId = 1n;
    });

    it("Should allow buyer to submit proposal", async function () {
      await expect(
        mockPlatform.connect(buyer).submitBuyerProposal(
          negotiationId,
          120n, // max price
          500n, // quantity
          45n, // delivery
          70n // min quality
        )
      ).to.emit(mockPlatform, "ProposalSubmitted");

      const proposal = await mockPlatform.buyerProposals(negotiationId);
      expect(proposal.pricePerUnit).to.equal(120n);
      expect(proposal.quantity).to.equal(500n);
      expect(proposal.deliveryTimeline).to.equal(45n);
      expect(proposal.qualityLevel).to.equal(70n);
      expect(proposal.isActive).to.equal(true);
    });

    it("Should reject non-buyer submission", async function () {
      await expect(
        mockPlatform.connect(supplier).submitBuyerProposal(
          negotiationId,
          120n,
          500n,
          45n,
          70n
        )
      ).to.be.revertedWith("Only buyer can submit");
    });
  });

  describe("Optimal Price Computation", function () {
    let negotiationId;

    beforeEach(async function () {
      const tx = await mockPlatform.connect(supplier).createNegotiation(buyer.address);
      await tx.wait();
      negotiationId = 1n;
    });

    it("Should compute optimal price for compatible proposals", async function () {
      // Supplier: price=100, quantity=1000, delivery=30, quality=80
      await mockPlatform.connect(supplier).submitSupplierProposal(
        negotiationId,
        100n,
        1000n,
        30n,
        80n
      );

      // Buyer: maxPrice=120, quantity=500, delivery=45, quality=70
      const tx = await mockPlatform.connect(buyer).submitBuyerProposal(
        negotiationId,
        120n,
        500n,
        45n,
        70n
      );

      await expect(tx).to.emit(mockPlatform, "OptimalPriceComputed");

      const [compatible, optimalPrice] = await mockPlatform.connect(supplier).checkAgreement(negotiationId);
      expect(compatible).to.equal(true);
      expect(optimalPrice).to.equal(110n); // (100 + 120) / 2
    });

    it("Should detect incompatible price proposals", async function () {
      // Supplier price too high
      await mockPlatform.connect(supplier).submitSupplierProposal(
        negotiationId,
        150n,
        1000n,
        30n,
        80n
      );

      // Buyer max price too low
      await mockPlatform.connect(buyer).submitBuyerProposal(
        negotiationId,
        120n,
        500n,
        45n,
        70n
      );

      const [compatible, optimalPrice] = await mockPlatform.connect(buyer).checkAgreement(negotiationId);
      expect(compatible).to.equal(false);
      expect(optimalPrice).to.equal(0n);
    });

    it("Should detect incompatible quantity proposals", async function () {
      // Supplier quantity too low
      await mockPlatform.connect(supplier).submitSupplierProposal(
        negotiationId,
        100n,
        100n, // too low
        30n,
        80n
      );

      // Buyer needs more
      await mockPlatform.connect(buyer).submitBuyerProposal(
        negotiationId,
        120n,
        500n,
        45n,
        70n
      );

      const [compatible] = await mockPlatform.connect(supplier).checkAgreement(negotiationId);
      expect(compatible).to.equal(false);
    });

    it("Should detect incompatible delivery timeline", async function () {
      // Supplier delivery too long
      await mockPlatform.connect(supplier).submitSupplierProposal(
        negotiationId,
        100n,
        1000n,
        60n, // too long
        80n
      );

      // Buyer needs sooner
      await mockPlatform.connect(buyer).submitBuyerProposal(
        negotiationId,
        120n,
        500n,
        45n,
        70n
      );

      const [compatible] = await mockPlatform.connect(buyer).checkAgreement(negotiationId);
      expect(compatible).to.equal(false);
    });

    it("Should detect incompatible quality level", async function () {
      // Supplier quality too low
      await mockPlatform.connect(supplier).submitSupplierProposal(
        negotiationId,
        100n,
        1000n,
        30n,
        50n // too low
      );

      // Buyer needs higher quality
      await mockPlatform.connect(buyer).submitBuyerProposal(
        negotiationId,
        120n,
        500n,
        45n,
        70n
      );

      const [compatible] = await mockPlatform.connect(supplier).checkAgreement(negotiationId);
      expect(compatible).to.equal(false);
    });
  });

  describe("Agreement Finalization", function () {
    let negotiationId;

    beforeEach(async function () {
      const tx = await mockPlatform.connect(supplier).createNegotiation(buyer.address);
      await tx.wait();
      negotiationId = 1n;

      // Submit compatible proposals
      await mockPlatform.connect(supplier).submitSupplierProposal(
        negotiationId,
        100n,
        1000n,
        30n,
        80n
      );

      await mockPlatform.connect(buyer).submitBuyerProposal(
        negotiationId,
        120n,
        500n,
        45n,
        70n
      );
    });

    it("Should allow finalization of compatible proposals", async function () {
      await expect(
        mockPlatform.connect(supplier).finalizeAgreement(negotiationId)
      ).to.emit(mockPlatform, "AgreementReached");

      const details = await mockPlatform.getNegotiationDetails(negotiationId);
      expect(details[2]).to.equal(false); // isActive = false
      expect(details[4]).to.equal(true); // agreementReached = true
    });

    it("Should allow either party to finalize", async function () {
      await expect(
        mockPlatform.connect(buyer).finalizeAgreement(negotiationId)
      ).to.emit(mockPlatform, "AgreementReached");
    });

    it("Should reject finalization by non-participants", async function () {
      await expect(
        mockPlatform.connect(otherAccount).finalizeAgreement(negotiationId)
      ).to.be.revertedWith("Not a participant");
    });

    it("Should reject finalization of incompatible proposals", async function () {
      // Create new negotiation with incompatible proposals
      const tx = await mockPlatform.connect(supplier).createNegotiation(otherAccount.address);
      await tx.wait();
      const newNegId = 2n;

      await mockPlatform.connect(supplier).submitSupplierProposal(
        newNegId,
        150n,
        100n,
        60n,
        50n
      );

      await mockPlatform.connect(otherAccount).submitBuyerProposal(
        newNegId,
        120n,
        500n,
        45n,
        70n
      );

      await expect(
        mockPlatform.connect(supplier).finalizeAgreement(newNegId)
      ).to.be.revertedWith("No compatible pricing found");
    });
  });

  describe("Negotiation Closure", function () {
    let negotiationId;

    beforeEach(async function () {
      const tx = await mockPlatform.connect(supplier).createNegotiation(buyer.address);
      await tx.wait();
      negotiationId = 1n;
    });

    it("Should allow closing negotiation without agreement", async function () {
      await expect(
        mockPlatform.connect(supplier).closeNegotiation(negotiationId)
      ).to.emit(mockPlatform, "NegotiationClosed");

      const details = await mockPlatform.getNegotiationDetails(negotiationId);
      expect(details[2]).to.equal(false); // isActive = false
      expect(details[4]).to.equal(false); // agreementReached = false
    });

    it("Should prevent operations on closed negotiation", async function () {
      await mockPlatform.connect(supplier).closeNegotiation(negotiationId);

      await expect(
        mockPlatform.connect(supplier).submitSupplierProposal(
          negotiationId,
          100n,
          1000n,
          30n,
          80n
        )
      ).to.be.revertedWith("Negotiation not active");
    });
  });
});

