import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
} from "firebase/auth";
import { auth, useE2EEmulators } from "../config/firebaseConfig";
import { envVars } from "../config/envConfig";
import { logLoginAttempt, logLoginSuccess, logLoginFailure } from "../utils/loginEventLogger";
import { Button, Input, Divider } from "../components/ui";
import { LandingIntro, LandingDetails } from "./landing/LandingContent";

const actionCodeSettings = {
  url: useE2EEmulators ? window.location.origin : envVars.WEB_URL,
  handleCodeInApp: true,
  ...(!useE2EEmulators && { linkDomain: envVars.WEB_DOMAIN }),
};

// ─── Google SVG logo ───────────────────────────────────────────────────────
const GoogleIcon = () => (
  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none">
    <path d="M23.766 12.277c0-.816-.066-1.636-.207-2.438H12.24v4.619h6.482a5.547 5.547 0 01-2.392 3.641v3.003h3.865c2.271-2.09 3.571-5.173 3.571-8.825z" fill="#4285F4"/>
    <path d="M12.24 24c3.24 0 5.956-.07 7.955-1.897l-3.865-3.003c-1.074.724-2.454 1.153-4.09 1.153-3.13 0-5.785-2.112-6.733-4.952H1.52v3.096A12 12 0 0012.24 24z" fill="#34A853"/>
    <path d="M5.507 15.301A7.196 7.196 0 015.021 12c0-1.146.197-2.258.486-3.301V5.603H1.52A12.008 12.008 0 000 12c0 1.935.463 3.763 1.52 5.397l3.987-3.096z" fill="#FBBC04"/>
    <path d="M12.24 4.748c1.768 0 3.352.609 4.6 1.793l3.433-3.433C18.196 1.185 15.48 0 12.24 0A12 12 0 001.52 5.603L5.507 8.7c.948-2.84 3.603-3.952 6.733-3.952z" fill="#EA4335"/>
  </svg>
);

// ─── Main ──────────────────────────────────────────────────────────────────
const LoginScreen = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [cooldown, setCooldown] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const navigate = useNavigate();

  const validateEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

  useEffect(() => {
    setPersistence(auth, browserLocalPersistence).catch(console.error);
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) navigate("/home");
    });

    if (isSignInWithEmailLink(auth, window.location.href)) {
      let stored = window.localStorage.getItem("emailForSignIn");
      if (!stored) {
        stored = prompt("Please provide your email for confirmation:");
        if (!stored) { setError("Email is required to complete sign-in."); return; }
      }
      signInWithEmailLink(auth, stored, window.location.href)
        .then((result) => {
          logLoginSuccess(result.user.uid, result.user.email, "email_link");
          window.localStorage.removeItem("emailForSignIn");
          navigate("/home");
        })
        .catch((err) => {
          logLoginFailure(stored, "email_link", err);
          setError("Error signing in: " + err.message);
        });
    }
    return () => unsubscribe();
  }, [navigate]);

  useEffect(() => {
    if (countdown <= 0) { setCooldown(false); return; }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const sendSignInEmail = async () => {
    if (cooldown) return;
    if (!email || !validateEmail(email)) { setError("Please enter a valid email address."); return; }
    setLoading(true); setError(""); setMessage("");
    try {
      logLoginAttempt(email, "email_link");
      await sendSignInLinkToEmail(auth, email, actionCodeSettings);
      window.localStorage.setItem("emailForSignIn", email);
      setMessage("Check your inbox (or spam) for the sign-in link.");
      setCooldown(true); setCountdown(30);
    } catch (err) {
      logLoginFailure(email, "email_link", err);
      setError("Error sending email: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    const provider = new GoogleAuthProvider();
    setError(""); setMessage(""); setLoading(true);
    try {
      logLoginAttempt("google_oauth_user", "google_oauth");
      const result = await signInWithPopup(auth, provider);
      logLoginSuccess(result.user.uid, result.user.email, "google_oauth");
      navigate("/home");
    } catch (popupError) {
      try {
        const result = await signInWithRedirect(auth, provider);
        if (result) {
          logLoginSuccess(result.user.uid, result.user.email, "google_oauth");
          navigate("/home");
        }
      } catch (redirectError) {
        logLoginFailure("google_oauth_user", "google_oauth", redirectError);
        setError("Google sign-in failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-1 sm:px-4 pb-6">
      <section className="grid gap-7 lg:gap-16 lg:grid-cols-[minmax(0,1fr)_360px] items-center pt-7 sm:pt-12 lg:pt-14 pb-10 lg:pb-14">
        <LandingIntro />

        <section id="sign-in" aria-labelledby="sign-in-heading" className="scroll-mt-20 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-5 sm:p-7 shadow-card">
          <h2 id="sign-in-heading" className="text-xl font-semibold tracking-tight text-gray-900 dark:text-gray-100">Sign in or create an account</h2>
          <p className="mt-2 mb-5 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
            Already bought a dashboard? Use the same email to access it. New here? Create an account at no charge.
          </p>
          <Button
            variant="secondary"
            size="lg"
            className="w-full"
            icon={<GoogleIcon />}
            disabled={loading}
            onClick={handleGoogleSignIn}
          >
            Continue with Google
          </Button>

          <Divider label="or sign in with email" className="my-5" />

          <form onSubmit={(e) => { e.preventDefault(); sendSignInEmail(); }} className="space-y-3">
            <label htmlFor="sign-in-email" className="block text-sm font-medium text-gray-700 dark:text-gray-200">Email address</label>
            <Input
              id="sign-in-email"
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(""); setMessage(""); }}
              placeholder="you@example.com"
              autoComplete="email"
              aria-describedby="email-help"
              aria-invalid={!!error}
              disabled={loading}
              className="min-h-[44px] text-base sm:text-sm"
            />
            <p id="email-help" className="text-xs leading-relaxed text-gray-500 dark:text-gray-400">We'll email you a secure sign-in link. No password needed.</p>
            <Button type="submit" size="lg" className="w-full" loading={loading} disabled={cooldown}>
              {cooldown ? `Resend in ${countdown}s` : loading ? "Sending link…" : "Email me a sign-in link"}
            </Button>
          </form>

          {message && (
            <p role="status" className="mt-4 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 p-3 text-sm leading-relaxed text-emerald-800 dark:text-emerald-300">{message}</p>
          )}
          {error && (
            <p role="alert" className="mt-4 rounded-lg bg-red-50 dark:bg-red-900/20 p-3 text-sm leading-relaxed text-red-800 dark:text-red-300">{error}</p>
          )}

          <p className="mt-5 text-xs leading-relaxed text-gray-500 dark:text-gray-400">
            By continuing, you agree to our <a href="/terms-of-service" className="underline hover:text-brand-700 dark:hover:text-brand-300">Terms</a> and <a href="/privacy-policy" className="underline hover:text-brand-700 dark:hover:text-brand-300">Privacy Policy</a>.
          </p>
        </section>
      </section>
      <LandingDetails />
    </div>
  );
};

export default LoginScreen;
