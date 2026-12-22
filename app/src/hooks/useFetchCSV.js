import { useQuery } from "@tanstack/react-query";
import { functions } from "../config/firebaseConfig";
import { httpsCallable } from "firebase/functions";
import testData from "../config/testData";
import { envVars } from "../config/envConfig";
import {
  getCSVFromIndexedDB,
  saveCSVToIndexedDB,
} from "../utils/indexedDB";

const CONFIG = {
  CACHE_TTL: 30 * 60 * 1000, // 30 minutes (reduced from 1 hour for fresher data)
  STALE_TIME: 15 * 60 * 1000, // 15 minutes (reduced from 30 minutes)
  FUNCTION_NAME: "getJsonFile",
  QUERY_KEY_PREFIX: "csvData",
  MAX_RETRIES: 3,
  RETRY_DELAY: 1000, // Base retry delay in ms
};

/**
 * Use a UID/entitlement/exercise-specific cache only within its TTL.
 * React Query's subsequent refetch must reach Firebase once the cache expires;
 * returning an expired IndexedDB value would renew its in-memory freshness
 * forever without ever fetching a corrected supply bundle.
 */
export const fetchCSV = async ({ userId, paymentDocCount, sbfCode }) => {
  try {
    const cached = await getCSVFromIndexedDB(userId, paymentDocCount, CONFIG.CACHE_TTL, sbfCode);
    if (cached && Array.isArray(cached.data) && Number.isFinite(cached.timestamp) &&
        Date.now() - cached.timestamp < CONFIG.CACHE_TTL) {
      return cached.data;
    }
  } catch (err) {
    logWarning("Failed to fetch from IndexedDB cache. Will refetch.", err);
  }
  return fetchFromFirebase(userId, paymentDocCount, sbfCode);
};

/**
 * Fetches JSON data from Firebase Functions and updates cache
 */
const fetchFromFirebase = async (userId, paymentDocCount, sbfCode) => {
  const startTime = performance.now();
  logDebug("🚀 Fetching JSON from Firebase Functions...");

  try {
    const getJsonFile = httpsCallable(functions, CONFIG.FUNCTION_NAME);
    const response = await getJsonFile({ sbfCode });
    
    if (envVars.REACT_APP_DEBUG || process.env.NODE_ENV === 'development') {
      console.log('[useFetchCSV] Firebase response:', {
        hasData: !!response?.data,
        dataStructure: response?.data ? Object.keys(response.data) : 'no data',
        dataLength: Array.isArray(response?.data?.data) ? response.data.data.length : 'not array'
      });
    }
    
    const rawData = response?.data?.data;

    if (!rawData || !Array.isArray(rawData)) {
      const errorDetails = {
        hasResponse: !!response,
        hasData: !!response?.data,
        rawDataType: typeof rawData,
        isArray: Array.isArray(rawData)
      };
      console.error('[useFetchCSV] Invalid data structure received:', errorDetails);
      throw new Error(`Invalid data returned from server: ${JSON.stringify(errorDetails)}`);
    }

    if (rawData.length === 0 && (envVars.REACT_APP_DEBUG || process.env.NODE_ENV === 'development')) {
      console.warn('[useFetchCSV] Empty data array received from server');
    }

    // Save to cache keyed by sbfCode
    try {
      await saveCSVToIndexedDB(userId, rawData, paymentDocCount, sbfCode);
    } catch (err) {
      logWarning("Could not save supply cache; returning fresh data.", err);
    }

    const fetchTime = Math.round(performance.now() - startTime);
    logDebug(`✅ Fetched from Firebase in ${fetchTime} ms`);

    // Log loaded supply data with sbfcodes
    if (envVars.REACT_APP_DEBUG || process.env.NODE_ENV === 'development') {
      const MAX_DISPLAY = 20;
      const sbfCodeCounts = new Map();
      rawData.forEach(item => {
        if (item.sbfCode) {
          sbfCodeCounts.set(item.sbfCode, (sbfCodeCounts.get(item.sbfCode) || 0) + 1);
        }
      });
      const entries = Array.from(sbfCodeCounts.entries());
      const recordCounts = entries.slice(0, MAX_DISPLAY)
        .map(([code, count]) => `${code} (${count} units)`)
        .join(', ');
      const displayText = entries.length > MAX_DISPLAY
        ? `${recordCounts}, ... and ${entries.length - MAX_DISPLAY} more`
        : recordCounts;
      console.log(`[CSV] Supply data loaded for ${sbfCodeCounts.size} sbfcode(s): ${displayText}`);
    }

    return rawData;
  } catch (error) {
    console.error('[useFetchCSV] Firebase fetch error:', {
      message: error.message,
      code: error.code,
      details: error.details || 'no details',
      paymentDocCount,
      sbfCode
    });
    throw error;
  }
};

/**
 * Custom hook for fetching JSON data with caching
 */
const useFetchCSV = ({ enabled = true, userId, paymentDocCount, sbfCode }) => {
  const shouldFetch = !envVars.testMode && enabled;

  logDebug(`Init | enabled: ${enabled}, docCount: ${paymentDocCount}, sbfCode: ${sbfCode}`);

  // Handle test mode
  if (envVars.testMode) {
    logDebug("🧪 Test mode enabled – using local test data.");
    return {
      data: testData,
      isLoading: false,
      error: null,
    };
  }

  // Use react-query for data fetching with improved network handling
  const queryResult = useQuery({
    queryKey: [CONFIG.QUERY_KEY_PREFIX, userId, paymentDocCount, sbfCode],
    queryFn: () => fetchCSV({ userId, paymentDocCount, sbfCode }),
    enabled: shouldFetch && !!userId && paymentDocCount !== null && !!sbfCode,
    staleTime: CONFIG.STALE_TIME,
    refetchOnWindowFocus: true, // DO refetch when user returns to tab (changed from false)
    refetchOnMount: true, // DO refetch on component mount to check for fresh data
    refetchInterval: CONFIG.CACHE_TTL, // Recheck while the dashboard remains open
    refetchOnReconnect: true, // DO refetch when network reconnects
    retry: (failureCount, error) => {
      // Retry logic with exponential backoff
      if (failureCount >= CONFIG.MAX_RETRIES) return false;
      
      // Don't retry on certain errors (like 403, 401)
      if (error?.code === 'permission-denied' || error?.code === 'unauthenticated') {
        return false;
      }
      
      return true;
    },
    retryDelay: (attemptIndex) => {
      // Exponential backoff with jitter
      const baseDelay = CONFIG.RETRY_DELAY * Math.pow(2, attemptIndex);
      const jitter = Math.random() * 1000; // Add up to 1s random delay
      return Math.min(baseDelay + jitter, 30000); // Cap at 30 seconds
    },
    onSuccess: () => logDebug("✅ useQuery succeeded – CSV data available."),
    onError: (error) => {
      logError("❌ useQuery error:", error);
      // Log additional context for debugging
      logError("Network status:", navigator.onLine ? 'online' : 'offline');
    },
  });

  return {
    ...queryResult,
    // Add helper properties for better UX
    isStale: queryResult.isStale,
    isFetching: queryResult.isFetching,
    isRefetching: queryResult.isRefetching,
  };
};

/**
 * Helper functions for logging
 */
const logDebug = (message, data) => {
  if (envVars.REACT_APP_DEBUG) {
    console.log(`[CSV] ${message}`, data || "");
  }
};

const logWarning = (message, error) => {
  console.warn(`[CSV] ⚠️ ${message}`, error);
};

const logError = (message, error) => {
  console.error(`[CSV] ${message}`, error);
};

export default useFetchCSV;
