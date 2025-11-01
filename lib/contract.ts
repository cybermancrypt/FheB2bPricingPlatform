import { Contract, Interface } from "ethers";
import type { ContractRunner } from "ethers";

const MOCK_CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_MOCK_CONTRACT_ADDRESS || "";

const MOCK_ABI = [
  "function createNegotiation(address _buyer) external returns (uint256)",
  "function submitSupplierProposal(uint256 _negotiationId, uint256 _price, uint256 _quantity, uint256 _delivery, uint256 _quality) external",
  "function submitBuyerProposal(uint256 _negotiationId, uint256 _maxPrice, uint256 _quantity, uint256 _delivery, uint256 _minQuality) external",
  "function checkAgreement(uint256 _negotiationId) external view returns (bool compatible, uint256 optimalPrice)",
  "function finalizeAgreement(uint256 _negotiationId) external",
  "function closeNegotiation(uint256 _negotiationId) external",
  "function getOptimalPrice(uint256 _negotiationId) external view returns (uint256)",
  "function getNegotiationDetails(uint256 _negotiationId) external view returns (address supplier, address buyer, bool isActive, uint256 createdAt, bool agreementReached, uint256 optimalPrice, bool isPriceComputed)",
  "function supplierProposals(uint256) external view returns (uint256 pricePerUnit, uint256 quantity, uint256 deliveryTimeline, uint256 qualityLevel, uint256 timestamp, bool isActive)",
  "function buyerProposals(uint256) external view returns (uint256 pricePerUnit, uint256 quantity, uint256 deliveryTimeline, uint256 qualityLevel, uint256 timestamp, bool isActive)",
  "function negotiationCounter() external view returns (uint256)",
  "event NegotiationCreated(uint256 indexed negotiationId, address indexed supplier, address indexed buyer)",
  "event ProposalSubmitted(uint256 indexed negotiationId, address indexed submitter, bool isSupplier)",
  "event OptimalPriceComputed(uint256 indexed negotiationId, uint256 optimalPrice, bool compatible)",
  "event AgreementReached(uint256 indexed negotiationId, uint256 timestamp)",
  "event NegotiationClosed(uint256 indexed negotiationId)",
];

export function getContract(signerOrProvider: ContractRunner): Contract {
  if (!MOCK_CONTRACT_ADDRESS) {
    throw new Error("Contract address not configured");
  }
  return new Contract(MOCK_CONTRACT_ADDRESS, MOCK_ABI, signerOrProvider);
}

export function getContractAddress(): string {
  return MOCK_CONTRACT_ADDRESS;
}

export { MOCK_ABI };

