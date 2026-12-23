import { useState, useEffect } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../config/firebaseConfig";
import { envVars } from "../config/envConfig";
import { deriveSalesOffers } from "./salesModel";

const legacyPrices = {
  single: Math.round(Number(envVars.singleDashboardPrice) * 100),
  bundle: Math.round(Number(envVars.bundleDashboardPrice) * 100),
  unlimited: Math.round(Number(envVars.unlimitedDashboardPrice) * 100),
};

const useListSbfCodes = () => {
  const [state, setState] = useState({
    dashboards: [], offers: null, isLoading: !envVars.testMode, error: null,
  });

  useEffect(() => {
    if (envVars.testMode) {
      const dashboards = [
        { name: "Feb2025", preOrder: false },
        { name: "Jul2025", preOrder: true },
      ];
      setState({
        dashboards, offers: deriveSalesOffers(dashboards, null, legacyPrices),
        isLoading: false, error: null,
      });
      return;
    }

    // Never use the old 48-hour browser cache to sell a product. A server
    // snapshot of the same document carries both release state and offers.
    return onSnapshot(doc(db, "system", "config"), { includeMetadataChanges: true },
      snapshot => {
        if (snapshot.metadata.fromCache) {
          setState(previous => ({
            ...previous, offers: null, isLoading: false,
            error: "Waiting for a current catalogue. Check your connection.",
          }));
          return;
        }
        const config = snapshot.exists() ? snapshot.data() : {};
        const dashboards = Array.isArray(config.sbfCodes)
          ? config.sbfCodes.filter(item => item?.name !== "Unlimited") : [];
        const offers = deriveSalesOffers(dashboards, config.salesOffers, legacyPrices);
        setState({ dashboards, offers, isLoading: false,
          error: offers ? null : "Current sales offers are unavailable." });
      },
      () => setState(previous => ({
        ...previous, offers: null, isLoading: false,
        error: "Unable to load the current catalogue.",
      }))
    );
  }, []);

  return state;
};
export default useListSbfCodes;
