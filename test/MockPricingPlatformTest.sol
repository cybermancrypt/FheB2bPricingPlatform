// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "../contracts/MockPricingPlatform.sol";

/**
 * @title MockPricingPlatformTest
 * @notice Solidity-based tests for MockPricingPlatform contract
 */
contract MockPricingPlatformTest {
    MockPricingPlatform public platform;
    
    address public supplier = address(0x1);
    address public buyer = address(0x2);
    
    event TestResult(string testName, bool passed);
    
    constructor() {
        platform = new MockPricingPlatform();
    }
    
    /**
     * @notice Run all tests
     */
    function runAllTests() external {
        testCreateNegotiation();
        testSupplierProposal();
        testBuyerProposal();
        testCompatibleProposals();
        testIncompatibleProposals();
        testFinalizeAgreement();
    }
    
    /**
     * @notice Test negotiation creation
     */
    function testCreateNegotiation() public {
        // Simulate supplier creating negotiation
        vm_prank(supplier);
        uint256 negotiationId = platform.createNegotiation(buyer);
        
        (address negotiationSupplier, address negotiationBuyer, bool isActive, , , , ) = 
            platform.getNegotiationDetails(negotiationId);
        
        bool passed = negotiationSupplier == supplier && 
                     negotiationBuyer == buyer && 
                     isActive == true &&
                     negotiationId == 1;
        
        emit TestResult("testCreateNegotiation", passed);
    }
    
    /**
     * @notice Test supplier proposal submission
     */
    function testSupplierProposal() public {
        vm_prank(supplier);
        uint256 negotiationId = platform.createNegotiation(buyer);
        
        vm_prank(supplier);
        platform.submitSupplierProposal(negotiationId, 100, 1000, 30, 80);
        
        (uint256 price, uint256 quantity, uint256 delivery, uint256 quality, , bool isActive) = 
            platform.supplierProposals(negotiationId);
        
        bool passed = price == 100 && 
                     quantity == 1000 && 
                     delivery == 30 && 
                     quality == 80 && 
                     isActive == true;
        
        emit TestResult("testSupplierProposal", passed);
    }
    
    /**
     * @notice Test buyer proposal submission
     */
    function testBuyerProposal() public {
        vm_prank(supplier);
        uint256 negotiationId = platform.createNegotiation(buyer);
        
        vm_prank(buyer);
        platform.submitBuyerProposal(negotiationId, 120, 500, 45, 70);
        
        (uint256 price, uint256 quantity, uint256 delivery, uint256 quality, , bool isActive) = 
            platform.buyerProposals(negotiationId);
        
        bool passed = price == 120 && 
                     quantity == 500 && 
                     delivery == 45 && 
                     quality == 70 && 
                     isActive == true;
        
        emit TestResult("testBuyerProposal", passed);
    }
    
    /**
     * @notice Test compatible proposals result in optimal price
     */
    function testCompatibleProposals() public {
        vm_prank(supplier);
        uint256 negotiationId = platform.createNegotiation(buyer);
        
        // Supplier offers: price=100, quantity=1000, delivery=30, quality=80
        vm_prank(supplier);
        platform.submitSupplierProposal(negotiationId, 100, 1000, 30, 80);
        
        // Buyer wants: maxPrice=120, quantity=500, delivery=45, quality=70
        // This should be compatible (buyer price >= supplier, supplier quantity >= buyer, etc.)
        vm_prank(buyer);
        platform.submitBuyerProposal(negotiationId, 120, 500, 45, 70);
        
        (bool compatible, uint256 optimalPrice) = platform.checkAgreement(negotiationId);
        
        // Optimal price should be (100 + 120) / 2 = 110
        bool passed = compatible == true && optimalPrice == 110;
        
        emit TestResult("testCompatibleProposals", passed);
    }
    
    /**
     * @notice Test incompatible proposals result in no agreement
     */
    function testIncompatibleProposals() public {
        vm_prank(supplier);
        uint256 negotiationId = platform.createNegotiation(buyer);
        
        // Supplier offers: price=150, quantity=100, delivery=60, quality=50
        vm_prank(supplier);
        platform.submitSupplierProposal(negotiationId, 150, 100, 60, 50);
        
        // Buyer wants: maxPrice=120, quantity=500, delivery=45, quality=70
        // This should be incompatible (buyer price < supplier price)
        vm_prank(buyer);
        platform.submitBuyerProposal(negotiationId, 120, 500, 45, 70);
        
        (bool compatible, uint256 optimalPrice) = platform.checkAgreement(negotiationId);
        
        bool passed = compatible == false && optimalPrice == 0;
        
        emit TestResult("testIncompatibleProposals", passed);
    }
    
    /**
     * @notice Test finalizing agreement
     */
    function testFinalizeAgreement() public {
        vm_prank(supplier);
        uint256 negotiationId = platform.createNegotiation(buyer);
        
        vm_prank(supplier);
        platform.submitSupplierProposal(negotiationId, 100, 1000, 30, 80);
        
        vm_prank(buyer);
        platform.submitBuyerProposal(negotiationId, 120, 500, 45, 70);
        
        vm_prank(supplier);
        platform.finalizeAgreement(negotiationId);
        
        (, , bool isActive, , bool agreementReached, , ) = 
            platform.getNegotiationDetails(negotiationId);
        
        bool passed = isActive == false && agreementReached == true;
        
        emit TestResult("testFinalizeAgreement", passed);
    }
    
    // Simple vm functions for testing (in production, use proper testing framework)
    address private currentPrank;
    
    function vm_prank(address who) internal {
        currentPrank = who;
        // In actual testing with Foundry/Hardhat, this would be vm.prank(who)
    }
}

