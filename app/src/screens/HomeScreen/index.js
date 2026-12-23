import React, { useMemo, useRef, useState } from "react";
import { httpsCallable } from "firebase/functions";
import { auth, functions } from "../../config/firebaseConfig";
import useListSbfCodes from "../../hooks/useListSBFCodes";
import useDashboardAccess from "../../hooks/useDashboardAccess";
import LoadingSpinner from "../../components/LoadingSpinner";
import NetworkErrorBoundary from "../../components/NetworkErrorBoundary";
import Dashboard from "../../components/dashboard";
import PurchaseDashboardBlock from "./purchase/PurchaseDashboardBlock";
import SimpleDashboardUpsell from "./purchase/SimpleDashboardUpsell";
import { deriveAccess } from "./accessModel";

const HomeScreen = ({ user, isDarkMode }) => {
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [selection, setSelection] = useState({ key: "", items: [] });
  const checkoutPending = useRef(false);
  const { dashboards, offers, isLoading, error: catalogError } = useListSbfCodes();
  const { snapshot, retry } = useDashboardAccess(user?.uid);
  const codes = snapshot?.codes;
  const access = useMemo(() => deriveAccess(dashboards, codes), [dashboards, codes]);
  // Changing entitlements invalidates previous selections and dashboard filters.
  const accessKey = JSON.stringify([snapshot?.uid, codes, access.accessibleCodes]);
  const offerKey = JSON.stringify([accessKey, offers, access.availableDashboards]);
  const selectedPurchase = selection.key === offerKey ? selection.items : [];
  const setSelectedPurchase = items => setSelection({ key: offerKey, items });

  const handleCheckout = async () => {
    if (checkoutPending.current || !snapshot || snapshot.error || !offers) return;
    const productCodes = [...new Set(selectedPurchase.map(item => item.name))];
    if (!productCodes.length || access.unlimited ||
        productCodes.some(code => codes.includes(code)) ||
        (access.hasAccess && productCodes.some(code => !access.availableDashboards.some(item => item.name === code)))) return;
    checkoutPending.current = true;
    setPaymentLoading(true);
    try {
      const email = auth.currentUser?.email;
      if (!email || auth.currentUser.uid !== snapshot.uid) throw new Error("Sign in again to continue");
      const createCheckoutSession = httpsCallable(functions, "createCheckoutSession");
      const result = await createCheckoutSession({ email, productCodes });
      window.location.href = result.data.url;
    } catch (error) {
      console.error("Payment Error:", error);
      alert("Payment failed. Please try again.");
      checkoutPending.current = false;
      setPaymentLoading(false);
    }
  };

  if (!snapshot || isLoading) return <LoadingSpinner />;
  if (snapshot.error) return <NetworkErrorBoundary error={snapshot.error} retry={retry} />;

  const upsell = offers && !access.unlimited && access.availableDashboards.length > 0 && (
    <SimpleDashboardUpsell
      key={offerKey}
      singlePrice={offers?.prices.single / 100}
      availableDashboards={access.availableDashboards}
      selectedPurchase={selectedPurchase}
      setSelectedPurchase={setSelectedPurchase}
      handleCheckout={handleCheckout}
      paymentLoading={paymentLoading}
    />
  );

  return (
    <div className="relative min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100">
      {!access.hasAccess ? (
        <PurchaseDashboardBlock
          offers={offers}
          availableDashboards={access.availableDashboards}
          selectedPurchase={selectedPurchase}
          setSelectedPurchase={setSelectedPurchase}
          handleCheckout={handleCheckout}
          paymentLoading={paymentLoading}
        />
      ) : access.accessibleCodes.length ? (
        <div className="lg:ml-80 px-2 max-w-full">
          <Dashboard
            key={accessKey}
            isDarkMode={isDarkMode}
            userId={snapshot.uid}
            paymentDocCount={snapshot.count}
            latestSbfCode={access.accessibleCodes[0]}
            accessibleSbfCodes={access.accessibleCodes}
          />
          {upsell}
        </div>
      ) : catalogError ? (
        <NetworkErrorBoundary
          error={{ message: "Unable to load your dashboard catalogue. Please try again." }}
          retry={() => window.location.reload()}
        />
      ) : (
        <div className="max-w-lg mx-auto my-12 p-6 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
          <h2 className="text-xl font-semibold">No released dashboards yet</h2>
          <p className="mt-2 text-sm">Your access is recorded. Pre-ordered dashboards will become available when released.</p>
          {access.pendingCodes.length > 0 && <p className="mt-3 text-sm">Pending: {access.pendingCodes.join(", ")}</p>}
          <button type="button" className="mt-4 text-brand-600 underline" onClick={() => { try { localStorage.removeItem("cachedSbfCodes"); } catch {} window.location.reload(); }}>Refresh availability</button>
          {upsell}
        </div>
      )}
    </div>
  );
};

export default HomeScreen;

