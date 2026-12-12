import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../config/firebaseConfig";
import { envVars } from "../config/envConfig";

const demo = { uid: "demo", codes: ["Unlimited"], count: 1, error: null };
export default function useDashboardAccess(uid) {
  const [snapshot, setSnapshot] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (envVars.testMode || !uid) return;
    let active = true;
    setSnapshot(null);
    const unsubscribe = onSnapshot(
      query(collection(db, "access"), where("userId", "==", uid)),
      result => {
        if (!active) return;
        const codes = new Set();
        result.forEach(doc => {
          const code = doc.data().sbfCode;
          if (typeof code === "string" && code.trim()) codes.add(code.trim());
        });
        setSnapshot({ uid, codes: [...codes].sort(), count: result.size, error: null });
      },
      error => {
        if (active) setSnapshot({ uid, codes: [], count: 0, error });
      },
    );
    return () => { active = false; unsubscribe(); };
  }, [uid, attempt]);
  // Never expose a previous account's entitlement state during an auth change.
  const current = envVars.testMode ? demo : snapshot?.uid === uid ? snapshot : null;
  return { snapshot: current, retry: () => { setSnapshot(null); setAttempt(n => n + 1); } };
}
