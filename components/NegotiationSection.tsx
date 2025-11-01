"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useWallet } from "@/lib/WalletContext";
import { getContract } from "@/lib/contract";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Toaster } from "@/components/ui/toaster";
import { useToast } from "@/components/ui/use-toast";
import { Plus, Send, CheckCircle, XCircle, Loader2, Users, DollarSign, Package, Clock, Award } from "lucide-react";

interface Proposal {
  price: string;
  quantity: string;
  delivery: string;
  quality: string;
}

interface NegotiationDetails {
  supplier: string;
  buyer: string;
  isActive: boolean;
  createdAt: bigint;
  agreementReached: boolean;
  optimalPrice: bigint;
  isPriceComputed: boolean;
  supplierProposal?: Proposal;
  buyerProposal?: Proposal;
}

export default function NegotiationSection() {
  const { account, signer, isConnected, isCorrectNetwork } = useWallet();
  const { toast } = useToast();
  
  const [buyerAddress, setBuyerAddress] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [activeNegotiationId, setActiveNegotiationId] = useState("");
  const [negotiationDetails, setNegotiationDetails] = useState<NegotiationDetails | null>(null);
  
  // Proposal states
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [delivery, setDelivery] = useState("");
  const [quality, setQuality] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const createNegotiation = async () => {
    if (!buyerAddress) {
      toast({
        title: "Error",
        description: "Please enter a buyer address",
        variant: "destructive",
      });
      return;
    }

    if (!signer) {
      toast({
        title: "Error",
        description: "Please connect your wallet",
        variant: "destructive",
      });
      return;
    }

    setIsCreating(true);
    try {
      const contract = getContract(signer);
      const tx = await contract.createNegotiation(buyerAddress);
      
      toast({
        title: "Transaction Sent",
        description: "Creating negotiation...",
      });

      const receipt = await tx.wait();
      
      // Extract negotiation ID from event
      const event = receipt?.logs.find((log: any) => {
        try {
          return contract.interface.parseLog(log)?.name === "NegotiationCreated";
        } catch {
          return false;
        }
      });

      if (event) {
        const parsedEvent = contract.interface.parseLog(event);
        const negotiationId = parsedEvent?.args?.negotiationId.toString();
        setActiveNegotiationId(negotiationId);
        
        toast({
          title: "Success!",
          description: `Negotiation #${negotiationId} created`,
        });
        
        loadNegotiationDetails(negotiationId);
      }

      setBuyerAddress("");
    } catch (error: any) {
      console.error("Error creating negotiation:", error);
      toast({
        title: "Error",
        description: error?.message || "Failed to create negotiation",
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  };

  const loadNegotiationDetails = async (negotiationId: string) => {
    if (!negotiationId || !signer) return;

    try {
      const contract = getContract(signer);
      const details = await contract.getNegotiationDetails(negotiationId);
      
      setNegotiationDetails({
        supplier: details[0],
        buyer: details[1],
        isActive: details[2],
        createdAt: details[3],
        agreementReached: details[4],
        optimalPrice: details[5],
        isPriceComputed: details[6],
      });

      // Load proposals
      const supplierProposal = await contract.supplierProposals(negotiationId);
      const buyerProposal = await contract.buyerProposals(negotiationId);
      
      setNegotiationDetails(prev => prev ? ({
        ...prev,
        supplierProposal: supplierProposal.isActive ? {
          price: supplierProposal.pricePerUnit.toString(),
          quantity: supplierProposal.quantity.toString(),
          delivery: supplierProposal.deliveryTimeline.toString(),
          quality: supplierProposal.qualityLevel.toString(),
        } : undefined,
        buyerProposal: buyerProposal.isActive ? {
          price: buyerProposal.pricePerUnit.toString(),
          quantity: buyerProposal.quantity.toString(),
          delivery: buyerProposal.deliveryTimeline.toString(),
          quality: buyerProposal.qualityLevel.toString(),
        } : undefined,
      }) : null);
    } catch (error) {
      console.error("Error loading negotiation:", error);
    }
  };

  const submitProposal = async (isSupplier: boolean) => {
    if (!price || !quantity || !delivery || !quality) {
      toast({
        title: "Error",
        description: "Please fill all fields",
        variant: "destructive",
      });
      return;
    }

    if (!signer) {
      toast({
        title: "Error",
        description: "Please connect your wallet",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const contract = getContract(signer);
      const tx = isSupplier
        ? await contract.submitSupplierProposal(
            activeNegotiationId,
            price,
            quantity,
            delivery,
            quality
          )
        : await contract.submitBuyerProposal(
            activeNegotiationId,
            price,
            quantity,
            delivery,
            quality
          );

      toast({
        title: "Transaction Sent",
        description: "Submitting proposal...",
      });

      await tx.wait();
      
      toast({
        title: "Success!",
        description: `${isSupplier ? "Supplier" : "Buyer"} proposal submitted`,
      });

      // Clear form
      setPrice("");
      setQuantity("");
      setDelivery("");
      setQuality("");
      
      // Reload details
      loadNegotiationDetails(activeNegotiationId);
    } catch (error: any) {
      console.error("Error submitting proposal:", error);
      toast({
        title: "Error",
        description: error?.message || "Failed to submit proposal",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const finalizeAgreement = async () => {
    if (!signer) return;

    try {
      const contract = getContract(signer);
      const tx = await contract.finalizeAgreement(activeNegotiationId);
      
      toast({
        title: "Transaction Sent",
        description: "Finalizing agreement...",
      });

      await tx.wait();
      
      toast({
        title: "Success!",
        description: "Agreement finalized",
      });
      
      loadNegotiationDetails(activeNegotiationId);
    } catch (error: any) {
      console.error("Error finalizing:", error);
      toast({
        title: "Error",
        description: error?.message || "Failed to finalize agreement",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    if (activeNegotiationId && signer) {
      loadNegotiationDetails(activeNegotiationId);
    }
  }, [activeNegotiationId, signer]);

  if (!isConnected) {
    return (
      <section className="py-20">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-md mx-auto bg-white rounded-xl shadow-lg p-8"
          >
            <Users className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-2xl font-bold mb-2">Connect Your Wallet</h3>
            <p className="text-gray-600">
              Please connect your wallet to start creating negotiations
            </p>
          </motion.div>
        </div>
      </section>
    );
  }

  if (!isCorrectNetwork) {
    return (
      <section className="py-20">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-md mx-auto bg-white rounded-xl shadow-lg p-8"
          >
            <XCircle className="h-16 w-16 text-yellow-500 mx-auto mb-4" />
            <h3 className="text-2xl font-bold mb-2">Wrong Network</h3>
            <p className="text-gray-600 mb-4">
              Please switch to Sepolia network to continue
            </p>
          </motion.div>
        </div>
      </section>
    );
  }

  const isSupplier = negotiationDetails?.supplier?.toLowerCase() === account?.toLowerCase();
  const isBuyer = negotiationDetails?.buyer?.toLowerCase() === account?.toLowerCase();

  return (
    <section className="py-20">
      <Toaster />
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-4xl mx-auto"
        >
          {/* Create Negotiation */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Plus className="h-6 w-6" />
                <span>Create New Negotiation</span>
              </CardTitle>
              <CardDescription>
                Start a new pricing negotiation by entering the buyer's address
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
                <div className="flex-1">
                  <Label htmlFor="buyerAddress">Buyer Address</Label>
                  <Input
                    id="buyerAddress"
                    placeholder="0x..."
                    value={buyerAddress}
                    onChange={(e) => setBuyerAddress(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div className="sm:self-end">
                  <Button
                    onClick={createNegotiation}
                    disabled={isCreating}
                    className="w-full sm:w-auto"
                  >
                    {isCreating ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <Plus className="mr-2 h-4 w-4" />
                        Create
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Load Existing Negotiation */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Load Existing Negotiation</CardTitle>
              <CardDescription>
                Enter a negotiation ID to view and manage it
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
                <div className="flex-1">
                  <Label htmlFor="negotiationId">Negotiation ID</Label>
                  <Input
                    id="negotiationId"
                    placeholder="1"
                    type="number"
                    value={activeNegotiationId}
                    onChange={(e) => setActiveNegotiationId(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div className="sm:self-end">
                  <Button
                    onClick={() => loadNegotiationDetails(activeNegotiationId)}
                    variant="outline"
                    className="w-full sm:w-auto"
                  >
                    Load
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Negotiation Details */}
          <AnimatePresence>
            {negotiationDetails && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-6"
              >
                {/* Status Card */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span>Negotiation #{activeNegotiationId}</span>
                      {negotiationDetails.agreementReached ? (
                        <span className="flex items-center text-green-600 text-sm">
                          <CheckCircle className="h-5 w-5 mr-1" />
                          Agreement Reached
                        </span>
                      ) : negotiationDetails.isPriceComputed ? (
                        <span className="flex items-center text-blue-600 text-sm">
                          <CheckCircle className="h-5 w-5 mr-1" />
                          Compatible
                        </span>
                      ) : (
                        <span className="flex items-center text-yellow-600 text-sm">
                          <Clock className="h-5 w-5 mr-1" />
                          Pending
                        </span>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Your Role</p>
                        <p className="font-medium">
                          {isSupplier ? "Supplier" : isBuyer ? "Buyer" : "Observer"}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Status</p>
                        <p className="font-medium">
                          {negotiationDetails.isActive ? "Active" : "Closed"}
                        </p>
                      </div>
                      {negotiationDetails.isPriceComputed && (
                        <div className="md:col-span-2">
                          <p className="text-sm text-muted-foreground">Optimal Price</p>
                          <p className="text-2xl font-bold text-green-600">
                            {negotiationDetails.optimalPrice.toString()} wei/unit
                          </p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Proposals */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Supplier Proposal */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Supplier Proposal</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {negotiationDetails.supplierProposal ? (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground flex items-center">
                              <DollarSign className="h-4 w-4 mr-1" />
                              Price
                            </span>
                            <span className="font-medium">{negotiationDetails.supplierProposal.price} wei</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground flex items-center">
                              <Package className="h-4 w-4 mr-1" />
                              Quantity
                            </span>
                            <span className="font-medium">{negotiationDetails.supplierProposal.quantity}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground flex items-center">
                              <Clock className="h-4 w-4 mr-1" />
                              Delivery
                            </span>
                            <span className="font-medium">{negotiationDetails.supplierProposal.delivery} days</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground flex items-center">
                              <Award className="h-4 w-4 mr-1" />
                              Quality
                            </span>
                            <span className="font-medium">{negotiationDetails.supplierProposal.quality}/100</span>
                          </div>
                        </div>
                      ) : (
                        <p className="text-muted-foreground text-center py-4">No proposal yet</p>
                      )}
                    </CardContent>
                  </Card>

                  {/* Buyer Proposal */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Buyer Proposal</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {negotiationDetails.buyerProposal ? (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground flex items-center">
                              <DollarSign className="h-4 w-4 mr-1" />
                              Max Price
                            </span>
                            <span className="font-medium">{negotiationDetails.buyerProposal.price} wei</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground flex items-center">
                              <Package className="h-4 w-4 mr-1" />
                              Quantity
                            </span>
                            <span className="font-medium">{negotiationDetails.buyerProposal.quantity}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground flex items-center">
                              <Clock className="h-4 w-4 mr-1" />
                              Max Delivery
                            </span>
                            <span className="font-medium">{negotiationDetails.buyerProposal.delivery} days</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground flex items-center">
                              <Award className="h-4 w-4 mr-1" />
                              Min Quality
                            </span>
                            <span className="font-medium">{negotiationDetails.buyerProposal.quality}/100</span>
                          </div>
                        </div>
                      ) : (
                        <p className="text-muted-foreground text-center py-4">No proposal yet</p>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Submit Proposal Form */}
                {negotiationDetails.isActive && (isSupplier || isBuyer) && (
                  <Card>
                    <CardHeader>
                      <CardTitle>
                        Submit {isSupplier ? "Supplier" : "Buyer"} Proposal
                      </CardTitle>
                      <CardDescription>
                        {isSupplier
                          ? "Enter your pricing and terms"
                          : "Enter your maximum acceptable terms"}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="price">
                            {isSupplier ? "Price per Unit" : "Max Price"} (wei)
                          </Label>
                          <Input
                            id="price"
                            type="number"
                            placeholder="100"
                            value={price}
                            onChange={(e) => setPrice(e.target.value)}
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label htmlFor="quantity">Quantity</Label>
                          <Input
                            id="quantity"
                            type="number"
                            placeholder="1000"
                            value={quantity}
                            onChange={(e) => setQuantity(e.target.value)}
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label htmlFor="delivery">
                            {isSupplier ? "Delivery Timeline" : "Max Delivery"} (days)
                          </Label>
                          <Input
                            id="delivery"
                            type="number"
                            placeholder="30"
                            value={delivery}
                            onChange={(e) => setDelivery(e.target.value)}
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label htmlFor="quality">
                            {isSupplier ? "Quality Level" : "Min Quality"} (1-100)
                          </Label>
                          <Input
                            id="quality"
                            type="number"
                            placeholder="80"
                            min="1"
                            max="100"
                            value={quality}
                            onChange={(e) => setQuality(e.target.value)}
                            className="mt-1"
                          />
                        </div>
                      </div>
                      <Button
                        onClick={() => submitProposal(isSupplier)}
                        disabled={isSubmitting}
                        className="w-full"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Submitting...
                          </>
                        ) : (
                          <>
                            <Send className="mr-2 h-4 w-4" />
                            Submit Proposal
                          </>
                        )}
                      </Button>
                    </CardContent>
                  </Card>
                )}

                {/* Finalize Agreement */}
                {negotiationDetails.isActive &&
                  negotiationDetails.isPriceComputed &&
                  !negotiationDetails.agreementReached &&
                  (isSupplier || isBuyer) && (
                    <Card className="border-green-200 bg-green-50">
                      <CardHeader>
                        <CardTitle className="text-green-800">
                          Agreement Available!
                        </CardTitle>
                        <CardDescription>
                          Both proposals are compatible. You can finalize the agreement.
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <Button
                          onClick={finalizeAgreement}
                          className="w-full bg-green-600 hover:bg-green-700"
                        >
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Finalize Agreement
                        </Button>
                      </CardContent>
                    </Card>
                  )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}

