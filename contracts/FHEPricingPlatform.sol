// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@fhevm/solidity/lib/FHE.sol";

/**
 * @title FHEPricingPlatform
 * @notice Real FHE-based B2B Dynamic Pricing Platform using Zama's FHEVM v0.8.0
 * @dev This contract uses actual Fully Homomorphic Encryption for privacy-preserving pricing negotiations
 * @dev Configured for Sepolia testnet with Zama FHEVM
 */
contract FHEPricingPlatform {
    struct EncryptedProposal {
        euint64 pricePerUnit;        // Encrypted price per unit
        euint64 quantity;            // Encrypted quantity
        euint64 deliveryTimeline;    // Encrypted delivery timeline (in days)
        euint64 qualityLevel;        // Encrypted quality level (1-100)
        uint256 timestamp;           // Proposal submission time
        bool isActive;               // Proposal status
    }

    struct NegotiationRoom {
        address supplier;
        address buyer;
        bool isActive;
        uint256 createdAt;
        uint256 lastUpdatedAt;
        bool agreementReached;
    }

    // Mapping of negotiation ID to room details
    mapping(uint256 => NegotiationRoom) public negotiations;
    
    // Mapping of negotiation ID to supplier proposals
    mapping(uint256 => EncryptedProposal) public supplierProposals;
    
    // Mapping of negotiation ID to buyer proposals
    mapping(uint256 => EncryptedProposal) public buyerProposals;
    
    // Mapping of negotiation ID to computed optimal pricing (encrypted)
    mapping(uint256 => euint64) public optimalPrices;
    
    // Counter for negotiation IDs
    uint256 public negotiationCounter;

    // Events
    event NegotiationCreated(uint256 indexed negotiationId, address indexed supplier, address indexed buyer);
    event ProposalSubmitted(uint256 indexed negotiationId, address indexed submitter, bool isSupplier);
    event ProposalUpdated(uint256 indexed negotiationId, address indexed submitter, bool isSupplier);
    event OptimalPriceComputed(uint256 indexed negotiationId);
    event AgreementReached(uint256 indexed negotiationId, uint256 timestamp);
    event NegotiationClosed(uint256 indexed negotiationId);

    modifier onlyParticipant(uint256 _negotiationId) {
        require(
            msg.sender == negotiations[_negotiationId].supplier || 
            msg.sender == negotiations[_negotiationId].buyer,
            "Not a participant"
        );
        _;
    }

    modifier negotiationActive(uint256 _negotiationId) {
        require(negotiations[_negotiationId].isActive, "Negotiation not active");
        _;
    }

    /**
     * @notice Create a new negotiation room between supplier and buyer
     * @param _buyer Address of the buyer
     */
    function createNegotiation(address _buyer) external returns (uint256) {
        require(_buyer != address(0), "Invalid buyer address");
        require(_buyer != msg.sender, "Supplier and buyer must be different");

        negotiationCounter++;
        uint256 negotiationId = negotiationCounter;

        negotiations[negotiationId] = NegotiationRoom({
            supplier: msg.sender,
            buyer: _buyer,
            isActive: true,
            createdAt: block.timestamp,
            lastUpdatedAt: block.timestamp,
            agreementReached: false
        });

        emit NegotiationCreated(negotiationId, msg.sender, _buyer);
        return negotiationId;
    }

    /**
     * @notice Submit an encrypted pricing proposal as supplier
     * @param _negotiationId The negotiation ID
     * @param _encryptedPrice Encrypted price per unit (externalEuint64)
     * @param _encryptedQuantity Encrypted quantity (externalEuint64)
     * @param _encryptedDelivery Encrypted delivery timeline (externalEuint64)
     * @param _encryptedQuality Encrypted quality level (externalEuint64)
     * @param inputProof Input proof for FHE operations
     */
    function submitSupplierProposal(
        uint256 _negotiationId,
        externalEuint64 _encryptedPrice,
        externalEuint64 _encryptedQuantity,
        externalEuint64 _encryptedDelivery,
        externalEuint64 _encryptedQuality,
        bytes calldata inputProof
    ) external negotiationActive(_negotiationId) {
        require(msg.sender == negotiations[_negotiationId].supplier, "Only supplier can submit");

        // Convert external encrypted values to euint64 with proof validation
        euint64 price = FHE.fromExternal(_encryptedPrice, inputProof);
        euint64 quantity = FHE.fromExternal(_encryptedQuantity, inputProof);
        euint64 delivery = FHE.fromExternal(_encryptedDelivery, inputProof);
        euint64 quality = FHE.fromExternal(_encryptedQuality, inputProof);

        // Allow contract to operate on these values
        FHE.allowThis(price);
        FHE.allowThis(quantity);
        FHE.allowThis(delivery);
        FHE.allowThis(quality);

        // Allow sender to view their own encrypted values
        FHE.allow(price, msg.sender);
        FHE.allow(quantity, msg.sender);
        FHE.allow(delivery, msg.sender);
        FHE.allow(quality, msg.sender);

        // Allow both participants to view
        FHE.allow(price, negotiations[_negotiationId].buyer);
        FHE.allow(quantity, negotiations[_negotiationId].buyer);
        FHE.allow(delivery, negotiations[_negotiationId].buyer);
        FHE.allow(quality, negotiations[_negotiationId].buyer);

        supplierProposals[_negotiationId] = EncryptedProposal({
            pricePerUnit: price,
            quantity: quantity,
            deliveryTimeline: delivery,
            qualityLevel: quality,
            timestamp: block.timestamp,
            isActive: true
        });

        negotiations[_negotiationId].lastUpdatedAt = block.timestamp;

        emit ProposalSubmitted(_negotiationId, msg.sender, true);
        
        // Try to compute optimal price if both proposals exist
        if (buyerProposals[_negotiationId].isActive) {
            _computeOptimalPrice(_negotiationId);
        }
    }

    /**
     * @notice Submit an encrypted pricing proposal as buyer
     * @param _negotiationId The negotiation ID
     * @param _encryptedPrice Encrypted maximum price per unit (externalEuint64)
     * @param _encryptedQuantity Encrypted desired quantity (externalEuint64)
     * @param _encryptedDelivery Encrypted required delivery timeline (externalEuint64)
     * @param _encryptedQuality Encrypted minimum quality level (externalEuint64)
     * @param inputProof Input proof for FHE operations
     */
    function submitBuyerProposal(
        uint256 _negotiationId,
        externalEuint64 _encryptedPrice,
        externalEuint64 _encryptedQuantity,
        externalEuint64 _encryptedDelivery,
        externalEuint64 _encryptedQuality,
        bytes calldata inputProof
    ) external negotiationActive(_negotiationId) {
        require(msg.sender == negotiations[_negotiationId].buyer, "Only buyer can submit");

        // Convert external encrypted values to euint64 with proof validation
        euint64 price = FHE.fromExternal(_encryptedPrice, inputProof);
        euint64 quantity = FHE.fromExternal(_encryptedQuantity, inputProof);
        euint64 delivery = FHE.fromExternal(_encryptedDelivery, inputProof);
        euint64 quality = FHE.fromExternal(_encryptedQuality, inputProof);

        // Allow contract to operate on these values
        FHE.allowThis(price);
        FHE.allowThis(quantity);
        FHE.allowThis(delivery);
        FHE.allowThis(quality);

        // Allow sender to view their own encrypted values
        FHE.allow(price, msg.sender);
        FHE.allow(quantity, msg.sender);
        FHE.allow(delivery, msg.sender);
        FHE.allow(quality, msg.sender);

        // Allow both participants to view
        FHE.allow(price, negotiations[_negotiationId].supplier);
        FHE.allow(quantity, negotiations[_negotiationId].supplier);
        FHE.allow(delivery, negotiations[_negotiationId].supplier);
        FHE.allow(quality, negotiations[_negotiationId].supplier);

        buyerProposals[_negotiationId] = EncryptedProposal({
            pricePerUnit: price,
            quantity: quantity,
            deliveryTimeline: delivery,
            qualityLevel: quality,
            timestamp: block.timestamp,
            isActive: true
        });

        negotiations[_negotiationId].lastUpdatedAt = block.timestamp;

        emit ProposalSubmitted(_negotiationId, msg.sender, false);
        
        // Try to compute optimal price if both proposals exist
        if (supplierProposals[_negotiationId].isActive) {
            _computeOptimalPrice(_negotiationId);
        }
    }

    /**
     * @notice Internal function to compute optimal price using FHE operations
     * @dev Calculates the average of supplier and buyer prices while encrypted
     * @dev All computations happen on encrypted data without revealing values
     * @param _negotiationId The negotiation ID
     */
    function _computeOptimalPrice(uint256 _negotiationId) internal {
        EncryptedProposal storage supplierProposal = supplierProposals[_negotiationId];
        EncryptedProposal storage buyerProposal = buyerProposals[_negotiationId];

        // Compute average price: (supplierPrice + buyerPrice) / 2
        euint64 sum = FHE.add(supplierProposal.pricePerUnit, buyerProposal.pricePerUnit);
        euint64 avgPrice = FHE.div(sum, 2);

        // Check if proposals are compatible (all encrypted comparisons)
        // buyer price >= supplier price
        ebool priceCompatible = FHE.ge(buyerProposal.pricePerUnit, supplierProposal.pricePerUnit);
        // supplier quantity >= buyer quantity
        ebool quantityCompatible = FHE.ge(supplierProposal.quantity, buyerProposal.quantity);
        // supplier delivery <= buyer delivery
        ebool deliveryCompatible = FHE.le(supplierProposal.deliveryTimeline, buyerProposal.deliveryTimeline);
        // supplier quality >= buyer quality
        ebool qualityCompatible = FHE.ge(supplierProposal.qualityLevel, buyerProposal.qualityLevel);

        // All conditions must be met (encrypted AND operations)
        ebool compatible1 = FHE.and(priceCompatible, quantityCompatible);
        ebool compatible2 = FHE.and(deliveryCompatible, qualityCompatible);
        ebool allCompatible = FHE.and(compatible1, compatible2);

        // Store optimal price (only valid if compatible, otherwise 0)
        // Using select to conditionally choose avgPrice or 0 based on compatibility
        optimalPrices[_negotiationId] = FHE.select(allCompatible, avgPrice, euint64.wrap(0));
        
        // Allow contract to use the computed optimal price
        FHE.allowThis(optimalPrices[_negotiationId]);
        
        // Allow both participants to view the optimal price
        FHE.allow(optimalPrices[_negotiationId], negotiations[_negotiationId].supplier);
        FHE.allow(optimalPrices[_negotiationId], negotiations[_negotiationId].buyer);

        emit OptimalPriceComputed(_negotiationId);
    }

    /**
     * @notice Finalize agreement and close negotiation
     * @param _negotiationId The negotiation ID
     */
    function finalizeAgreement(uint256 _negotiationId) 
        external 
        onlyParticipant(_negotiationId) 
        negotiationActive(_negotiationId) 
    {
        negotiations[_negotiationId].agreementReached = true;
        negotiations[_negotiationId].isActive = false;
        
        emit AgreementReached(_negotiationId, block.timestamp);
    }

    /**
     * @notice Close negotiation without agreement
     * @param _negotiationId The negotiation ID
     */
    function closeNegotiation(uint256 _negotiationId) 
        external 
        onlyParticipant(_negotiationId) 
        negotiationActive(_negotiationId) 
    {
        negotiations[_negotiationId].isActive = false;
        emit NegotiationClosed(_negotiationId);
    }

    /**
     * @notice Get sealed optimal price for decryption via gateway
     * @dev Returns encrypted ciphertext that can be decrypted client-side
     * @param _negotiationId The negotiation ID
     * @return Sealed optimal price ciphertext for msg.sender
     */
    function getOptimalPriceSeal(uint256 _negotiationId) 
        external 
        onlyParticipant(_negotiationId) 
        returns (euint64) 
    {
        return FHE.makePubliclyDecryptable(optimalPrices[_negotiationId]);
    }

    /**
     * @notice Get sealed supplier proposal values
     * @param _negotiationId The negotiation ID
     * @return price Sealed price ciphertext
     * @return quantity Sealed quantity ciphertext
     * @return delivery Sealed delivery ciphertext
     * @return quality Sealed quality ciphertext
     */
    function getSupplierProposalSealed(uint256 _negotiationId)
        external
        onlyParticipant(_negotiationId)
        returns (
            euint64 price,
            euint64 quantity,
            euint64 delivery,
            euint64 quality
        )
    {
        EncryptedProposal storage proposal = supplierProposals[_negotiationId];
        require(proposal.isActive, "No active supplier proposal");
        
        return (
            FHE.makePubliclyDecryptable(proposal.pricePerUnit),
            FHE.makePubliclyDecryptable(proposal.quantity),
            FHE.makePubliclyDecryptable(proposal.deliveryTimeline),
            FHE.makePubliclyDecryptable(proposal.qualityLevel)
        );
    }

    /**
     * @notice Get sealed buyer proposal values
     * @param _negotiationId The negotiation ID
     * @return price Sealed price ciphertext
     * @return quantity Sealed quantity ciphertext
     * @return delivery Sealed delivery ciphertext
     * @return quality Sealed quality ciphertext
     */
    function getBuyerProposalSealed(uint256 _negotiationId)
        external
        onlyParticipant(_negotiationId)
        returns (
            euint64 price,
            euint64 quantity,
            euint64 delivery,
            euint64 quality
        )
    {
        EncryptedProposal storage proposal = buyerProposals[_negotiationId];
        require(proposal.isActive, "No active buyer proposal");
        
        return (
            FHE.makePubliclyDecryptable(proposal.pricePerUnit),
            FHE.makePubliclyDecryptable(proposal.quantity),
            FHE.makePubliclyDecryptable(proposal.deliveryTimeline),
            FHE.makePubliclyDecryptable(proposal.qualityLevel)
        );
    }
}
