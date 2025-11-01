// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title MockPricingPlatform
 * @notice Mock version for Ethereum Sepolia that simulates FHE behavior
 * @dev This contract uses regular uint256 values to simulate encrypted computations
 */
contract MockPricingPlatform {
    struct Proposal {
        uint256 pricePerUnit;        // Price per unit (simulated encrypted)
        uint256 quantity;            // Quantity (simulated encrypted)
        uint256 deliveryTimeline;    // Delivery timeline in days (simulated encrypted)
        uint256 qualityLevel;        // Quality level 1-100 (simulated encrypted)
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
        uint256 optimalPrice;        // Computed optimal price
        bool isPriceComputed;        // Whether price has been computed
    }

    // Mapping of negotiation ID to room details
    mapping(uint256 => NegotiationRoom) public negotiations;
    
    // Mapping of negotiation ID to supplier proposals
    mapping(uint256 => Proposal) public supplierProposals;
    
    // Mapping of negotiation ID to buyer proposals
    mapping(uint256 => Proposal) public buyerProposals;
    
    // Counter for negotiation IDs
    uint256 public negotiationCounter;

    // Events
    event NegotiationCreated(uint256 indexed negotiationId, address indexed supplier, address indexed buyer);
    event ProposalSubmitted(uint256 indexed negotiationId, address indexed submitter, bool isSupplier);
    event ProposalUpdated(uint256 indexed negotiationId, address indexed submitter, bool isSupplier);
    event OptimalPriceComputed(uint256 indexed negotiationId, uint256 optimalPrice, bool compatible);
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
            agreementReached: false,
            optimalPrice: 0,
            isPriceComputed: false
        });

        emit NegotiationCreated(negotiationId, msg.sender, _buyer);
        return negotiationId;
    }

    /**
     * @notice Submit a pricing proposal as supplier
     * @param _negotiationId The negotiation ID
     * @param _price Price per unit
     * @param _quantity Quantity
     * @param _delivery Delivery timeline
     * @param _quality Quality level
     */
    function submitSupplierProposal(
        uint256 _negotiationId,
        uint256 _price,
        uint256 _quantity,
        uint256 _delivery,
        uint256 _quality
    ) external negotiationActive(_negotiationId) {
        require(msg.sender == negotiations[_negotiationId].supplier, "Only supplier can submit");
        require(_price > 0, "Price must be greater than 0");
        require(_quantity > 0, "Quantity must be greater than 0");
        require(_quality > 0 && _quality <= 100, "Quality must be between 1-100");

        supplierProposals[_negotiationId] = Proposal({
            pricePerUnit: _price,
            quantity: _quantity,
            deliveryTimeline: _delivery,
            qualityLevel: _quality,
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
     * @notice Submit a pricing proposal as buyer
     * @param _negotiationId The negotiation ID
     * @param _maxPrice Maximum price per unit willing to pay
     * @param _quantity Desired quantity
     * @param _delivery Required delivery timeline
     * @param _minQuality Minimum quality level required
     */
    function submitBuyerProposal(
        uint256 _negotiationId,
        uint256 _maxPrice,
        uint256 _quantity,
        uint256 _delivery,
        uint256 _minQuality
    ) external negotiationActive(_negotiationId) {
        require(msg.sender == negotiations[_negotiationId].buyer, "Only buyer can submit");
        require(_maxPrice > 0, "Price must be greater than 0");
        require(_quantity > 0, "Quantity must be greater than 0");
        require(_minQuality > 0 && _minQuality <= 100, "Quality must be between 1-100");

        buyerProposals[_negotiationId] = Proposal({
            pricePerUnit: _maxPrice,
            quantity: _quantity,
            deliveryTimeline: _delivery,
            qualityLevel: _minQuality,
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
     * @notice Internal function to compute optimal price (mock FHE computation)
     * @dev Simulates homomorphic computation by checking compatibility and averaging prices
     * @param _negotiationId The negotiation ID
     */
    function _computeOptimalPrice(uint256 _negotiationId) internal {
        Proposal storage supplierProposal = supplierProposals[_negotiationId];
        Proposal storage buyerProposal = buyerProposals[_negotiationId];

        // Check compatibility
        bool priceCompatible = buyerProposal.pricePerUnit >= supplierProposal.pricePerUnit;
        bool quantityCompatible = supplierProposal.quantity >= buyerProposal.quantity;
        bool deliveryCompatible = supplierProposal.deliveryTimeline <= buyerProposal.deliveryTimeline;
        bool qualityCompatible = supplierProposal.qualityLevel >= buyerProposal.qualityLevel;

        bool allCompatible = priceCompatible && quantityCompatible && deliveryCompatible && qualityCompatible;

        if (allCompatible) {
            // Compute average price (simulating FHE average)
            uint256 optimalPrice = (supplierProposal.pricePerUnit + buyerProposal.pricePerUnit) / 2;
            negotiations[_negotiationId].optimalPrice = optimalPrice;
            negotiations[_negotiationId].isPriceComputed = true;
            
            emit OptimalPriceComputed(_negotiationId, optimalPrice, true);
        } else {
            negotiations[_negotiationId].optimalPrice = 0;
            negotiations[_negotiationId].isPriceComputed = false;
            
            emit OptimalPriceComputed(_negotiationId, 0, false);
        }
    }

    /**
     * @notice Check if agreement is reached
     * @param _negotiationId The negotiation ID
     * @return compatible Whether proposals are compatible
     * @return optimalPrice The computed optimal price (0 if incompatible)
     */
    function checkAgreement(uint256 _negotiationId) 
        external 
        view 
        onlyParticipant(_negotiationId) 
        returns (bool compatible, uint256 optimalPrice) 
    {
        NegotiationRoom storage room = negotiations[_negotiationId];
        return (room.isPriceComputed, room.optimalPrice);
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
        require(negotiations[_negotiationId].isPriceComputed, "No compatible pricing found");
        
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
     * @notice Get optimal price for a negotiation
     * @param _negotiationId The negotiation ID
     * @return price The optimal price
     */
    function getOptimalPrice(uint256 _negotiationId) 
        external 
        view 
        onlyParticipant(_negotiationId) 
        returns (uint256) 
    {
        return negotiations[_negotiationId].optimalPrice;
    }

    /**
     * @notice Get negotiation details
     * @param _negotiationId The negotiation ID
     */
    function getNegotiationDetails(uint256 _negotiationId) 
        external 
        view 
        returns (
            address supplier,
            address buyer,
            bool isActive,
            uint256 createdAt,
            bool agreementReached,
            uint256 optimalPrice,
            bool isPriceComputed
        ) 
    {
        NegotiationRoom storage room = negotiations[_negotiationId];
        return (
            room.supplier,
            room.buyer,
            room.isActive,
            room.createdAt,
            room.agreementReached,
            room.optimalPrice,
            room.isPriceComputed
        );
    }
}

