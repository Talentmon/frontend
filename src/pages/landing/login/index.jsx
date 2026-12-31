import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useSignIn, useSignUp } from '@clerk/react/legacy';
import { homePathFor, useCurrentUser } from '../../../lib/CurrentUserContext';
import { setRememberLogin } from '../../../lib/rememberMe';
import { AccountDeleted, AuthLoadError, NoRole } from '../../../components/auth/AuthStatus';
import CodeInput, { isFullCode } from '../../../components/ui/CodeInput';
import ContentSwap from '../../../components/ui/ContentSwap';
import Unfold from '../../../components/ui/Unfold';
import ShowPassword from './ShowPassword';
import './styles.scss';

// Clerk's own wording where it doesn't fit Talentmon: there is no "other method" to sign in with.
const CLERK_MESSAGES = {
  form_password_incorrect: 'Password is incorrect. Try again.',
  form_identifier_not_found: 'No Talentmon account uses this email.',
  form_param_format_invalid: 'Enter a valid email address.',
};

function firstClerkError(err, fallback) {
  const first = err?.errors?.[0];
  return CLERK_MESSAGES[first?.code] || first?.longMessage || first?.message || fallback;
}

const CODE_INCOMPLETE = 'Enter all 6 digits of the code.';

/** name@domain.tld, checked before anything goes to Clerk (it answered "Identifier is invalid."). */
const looksLikeEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const Icon = ({ strokeWidth = 1.8, children }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
const ArrowIcon = () => <Icon strokeWidth={2.2}><path d="M5 12h14M13 6l6 6-6 6" /></Icon>;
const PersonIcon = () => <Icon strokeWidth={2}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></Icon>;
const BriefcaseIcon = () => <Icon strokeWidth={2}><rect x="3" y="8" width="18" height="12" rx="2.5" /><path d="M8 8V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></Icon>;
const MailIcon = () => <Icon><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7.5 8 5.5 8-5.5" /></Icon>;
const LockIcon = () => <Icon><rect x="4" y="10.5" width="16" height="10.5" rx="2.5" /><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" /></Icon>;

/** Under the button that logs in; the form reads it as `remember` (lib/rememberMe). */
const KeepLoggedIn = () => (
  <label className="remember keep-logged-in">
    <input type="checkbox" name="remember" />
    <span className="box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2"><path d="M20 6 9 17l-5-5" /></svg></span>
    Keep me logged in
  </label>
);

const Login = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { signIn, isLoaded: signInLoaded, setActive: setActiveSignIn } = useSignIn();
  const { signUp, isLoaded: signUpLoaded, setActive: setActiveSignUp } = useSignUp();
  const { isSignedIn, loading: currentUserLoading, loadError, accountDeleted, user, role, company, refetch } = useCurrentUser();

  const [uiRole, setRole] = useState('hr'); // 'hr' | 'candidate' — matches existing UI naming
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [step, setStep] = useState('form'); // 'form' | 'verify' | 'login-code' | 'reset-request' | 'reset'
  const [showPassword, setShowPassword] = useState(false);
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [verifyCode, setVerifyCode] = useState('');
  const [resetEmail, setResetEmail] = useState(''); // forgot-password flow
  const [resetCode, setResetCode] = useState('');
  const [secondFactor, setSecondFactor] = useState(null); // { emailAddressId, email } while a login waits for its emailed code
  const [loginCode, setLoginCode] = useState('');
  const emailRef = useRef(null);

  useEffect(() => {
    const t = searchParams?.get('tab');
    setRole(t === 'candidate' ? 'candidate' : 'hr');
    const m = searchParams?.get('mode');
    if (m === 'signup' || m === 'login') setMode(m);
  }, [searchParams]);

  // Already signed in with a completed profile — no reason to see the login form.
  useEffect(() => {
    if (!currentUserLoading && isSignedIn && role) {
      navigate(homePathFor(role, company), { replace: true });
    }
  }, [currentUserLoading, isSignedIn, role, company, navigate]);

  const switchMode = (m) => {
    setMode(m);
    setStep('form');
    setNote('');
    setErrors({});
  };

  const switchRole = (r) => {
    setRole(r);
    setMode('login');
    setStep('form');
    setNote('');
    setErrors({});
  };

  function isAlreadySignedInError(err) {
    return /already signed in/i.test(firstClerkError(err, ''));
  }

  // Clerk's Client Trust: a password login from a browser it hasn't seen
  // before also needs a code emailed to the account. Core 3 reports that as
  // needs_client_trust (Core 2 said needs_second_factor); both take the code
  // through the second-factor calls below.
  const needsSecondFactor = (attempt) =>
    attempt.status === 'needs_second_factor' || attempt.status === 'needs_client_trust';

  // Sends that code and opens the code step; false if the account needs a
  // factor we don't offer.
  const startEmailSecondFactor = async (attempt) => {
    const factor = attempt.supportedSecondFactors?.find((f) => f.strategy === 'email_code');
    if (!factor) return false;
    await signIn.prepareSecondFactor({ strategy: 'email_code', emailAddressId: factor.emailAddressId });
    setSecondFactor({ emailAddressId: factor.emailAddressId, email: factor.safeIdentifier });
    setLoginCode('');
    setNote('');
    setStep('login-code');
    return true;
  };

  const handleLoginSubmit = async (email, password, remember) => {
    if (!signInLoaded) throw new Error('Still loading — please try again in a moment.');
    // Before the session goes active — CurrentUserProvider checks it as soon as isSignedIn flips.
    setRememberLogin(remember);
    try {
      const result = await signIn.create({ identifier: email, password });
      if (needsSecondFactor(result) && (await startEmailSecondFactor(result))) return;
      if (result.status !== 'complete') {
        setNote('Additional verification is required for this account.');
        return;
      }
      await setActiveSignIn({ session: result.createdSessionId });
      // useCurrentUser() picks up the new session and the effect above navigates once role loads.
    } catch (err) {
      if (!isAlreadySignedInError(err)) throw err;
      // A session from an earlier step (e.g. a signup that didn't finish
      // redirecting) is still active — just re-sync our state instead of
      // erroring; the auto-redirect effect takes it from here. If our backend
      // can't be reached, say so rather than blaming the password.
      try {
        await refetch();
      } catch {
        setNote('You are signed in, but we could not load your account — please try again in a moment.');
      }
    }
  };

  // `name` is the candidate's full name, or the company name for a company
  // signup — a company account is the company itself, not a person. What they
  // sign up as is kept with the login on Clerk, so it isn't lost if the page is
  // closed after the code: CurrentUserProvider makes the account from it, now
  // or the next time they sign in.
  const handleSignupSubmit = async (name, email, password) => {
    if (!signUpLoaded) throw new Error('Still loading — please try again in a moment.');
    if (uiRole === 'hr') {
      await signUp.create({ emailAddress: email, password, unsafeMetadata: { role: 'COMPANY', companyName: name } });
    } else {
      const [firstName, ...rest] = name.split(' ');
      await signUp.create({
        emailAddress: email,
        password,
        firstName,
        lastName: rest.join(' ') || undefined,
        unsafeMetadata: { role: 'CANDIDATE' },
      });
    }
    await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
    setStep('verify');
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setNote('');
    const els = e.target.elements;
    const email = els.email?.value?.trim().toLowerCase() || '';
    const password = els.password?.value || '';

    if (mode === 'login') {
      const nextErrors = {};
      if (!email) nextErrors.email = 'This field is required.';
      else if (!looksLikeEmail(email)) nextErrors.email = 'Enter a valid email address.';
      if (!password) nextErrors.password = 'This field is required.';
      setErrors(nextErrors);
      if (Object.keys(nextErrors).length > 0) return;

      setSubmitting(true);
      try {
        await handleLoginSubmit(email, password, !!els.remember?.checked);
      } catch (err) {
        setNote(firstClerkError(err, 'Invalid email or password.'));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // ---- signup ----
    const nameField = uiRole === 'hr' ? 'companyName' : 'fullName';
    const name = els[nameField]?.value?.trim() || '';
    const confirmPassword = els.confirmPassword?.value || '';
    const termsAccepted = !!els.terms?.checked;

    const nextErrors = {};
    if (!name) nextErrors[nameField] = 'This field is required.';
    if (!email) nextErrors.email = 'This field is required.';
    else if (!looksLikeEmail(email)) nextErrors.email = 'Enter a valid email address.';
    if (!password) nextErrors.password = 'This field is required.';
    else if (password.length < 8) nextErrors.password = 'Use at least 8 characters.';
    if (!confirmPassword) nextErrors.confirmPassword = 'Please confirm your password.';
    else if (confirmPassword !== password) nextErrors.confirmPassword = 'Passwords do not match.';
    if (!termsAccepted) nextErrors.terms = 'You must accept the Terms of Service and Privacy Policy.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setNote('Please fix the highlighted fields.');
      return;
    }

    setSubmitting(true);
    try {
      await handleSignupSubmit(name, email, password);
    } catch (err) {
      setNote(firstClerkError(err, 'Could not create your account.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifySubmit = async (e) => {
    e?.preventDefault();
    if (!signUpLoaded) return;
    if (!isFullCode(verifyCode)) {
      setNote(CODE_INCOMPLETE);
      return;
    }
    setNote('');
    setSubmitting(true);
    // As after a login: the button stays disabled while the account is made and loaded.
    let signedIn = false;
    try {
      const result = await signUp.attemptEmailAddressVerification({ code: verifyCode });
      if (result.status !== 'complete') {
        setNote('That code did not work — check it and try again.');
        return;
      }
      // The signup form has no "Keep me logged in" — a fresh account stays signed in.
      setRememberLogin(true);
      try {
        await setActiveSignUp({ session: result.createdSessionId });
      } catch (activateErr) {
        // Clerk sometimes activates the session automatically as part of
        // completing verification — a redundant setActive() throws
        // "already signed in" here, which is fine to ignore.
        if (!isAlreadySignedInError(activateErr)) throw activateErr;
      }
      signedIn = true;
      setNote('Setting up your account…');
      // The redirect effect above takes it from here.
    } catch (err) {
      setNote(firstClerkError(err, 'That code did not work — check it and try again.'));
    } finally {
      if (!signedIn) setSubmitting(false);
    }
  };

  const handleResendCode = async () => {
    if (!signUpLoaded) return;
    setNote('');
    try {
      await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
      setNote('New code sent.');
    } catch (err) {
      setNote(firstClerkError(err, 'Could not resend the code.'));
    }
  };

  const handleLoginCodeSubmit = async (e) => {
    e?.preventDefault();
    if (!signInLoaded) return;
    if (!isFullCode(loginCode)) {
      setNote(CODE_INCOMPLETE);
      return;
    }
    setNote('');
    setSubmitting(true);
    // Once signed in, the button stays disabled while our backend loads the
    // account (slow on a cold start) — a second click would only hit
    // Clerk's "already signed in".
    let signedIn = false;
    try {
      const result = await signIn.attemptSecondFactor({ strategy: 'email_code', code: loginCode });
      if (result.status !== 'complete') {
        setNote('That code did not work — check it and try again.');
        return;
      }
      await setActiveSignIn({ session: result.createdSessionId });
      signedIn = true;
      setNote('Signed in — loading your account…');
      // Same as a normal login: the redirect effect above takes it from here.
    } catch (err) {
      if (isAlreadySignedInError(err)) {
        signedIn = true;
        setNote('Signed in — loading your account…');
        await refetch().catch(() => {});
        return;
      }
      setNote(firstClerkError(err, 'That code did not work — check it and try again.'));
    } finally {
      if (!signedIn) setSubmitting(false);
    }
  };

  const handleResendLoginCode = async () => {
    if (!signInLoaded || !secondFactor) return;
    setNote('');
    try {
      await signIn.prepareSecondFactor({ strategy: 'email_code', emailAddressId: secondFactor.emailAddressId });
      setLoginCode('');
      setNote('New code sent.');
    } catch (err) {
      setNote(firstClerkError(err, 'Could not resend the code.'));
    }
  };

  // ---- forgot password ----
  // Clerk emails a 6-digit code; the code + a new password then sign the
  // person straight in, and every other device is signed out.
  const openForgotPassword = () => {
    setResetEmail(emailRef.current?.value?.trim() || '');
    setResetCode('');
    setNote('');
    setErrors({});
    setStep('reset-request');
  };

  const sendResetCode = (email) => signIn.create({ strategy: 'reset_password_email_code', identifier: email });

  const handleResetRequest = async (e) => {
    e?.preventDefault();
    if (!signInLoaded) return;
    const email = resetEmail.trim().toLowerCase();
    if (!looksLikeEmail(email)) {
      setErrors({ resetEmail: email ? 'Enter a valid email address.' : 'This field is required.' });
      return;
    }
    setErrors({});
    setNote('');
    setSubmitting(true);
    try {
      await sendResetCode(email);
      setResetEmail(email);
      setResetCode('');
      setStep('reset');
    } catch (err) {
      setNote(firstClerkError(err, 'Could not send the reset code.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e?.preventDefault();
    if (!signInLoaded) return;
    setNote('');
    const els = e.target.elements;
    const password = els.newPassword?.value || '';
    const confirmPassword = els.confirmNewPassword?.value || '';

    const nextErrors = {};
    if (!resetCode) nextErrors.resetCode = 'This field is required.';
    else if (!isFullCode(resetCode)) nextErrors.resetCode = CODE_INCOMPLETE;
    if (!password) nextErrors.newPassword = 'This field is required.';
    else if (password.length < 8) nextErrors.newPassword = 'Use at least 8 characters.';
    if (!confirmPassword) nextErrors.confirmNewPassword = 'Please confirm your password.';
    else if (confirmPassword !== password) nextErrors.confirmNewPassword = 'Passwords do not match.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      // An accepted code is spent — if Clerk then rejected the new password
      // (e.g. found in a data breach), a retry only resends the password.
      let result = signIn.status === 'needs_new_password'
        ? signIn
        : await signIn.attemptFirstFactor({ strategy: 'reset_password_email_code', code: resetCode });
      if (result.status === 'needs_new_password') {
        result = await signIn.resetPassword({ password, signOutOfOtherSessions: true });
      }
      if (needsSecondFactor(result)) {
        setRememberLogin(!!els.remember?.checked);
        if (await startEmailSecondFactor(result)) return;
      }
      if (result.status !== 'complete') {
        switchMode('login');
        setNote('Your password was changed — log in with it to continue.');
        return;
      }
      setRememberLogin(!!els.remember?.checked);
      await setActiveSignIn({ session: result.createdSessionId });
      // Same as a normal login: the redirect effect above takes it from here.
    } catch (err) {
      setNote(firstClerkError(err, 'Could not reset your password — check the code and try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendResetCode = async () => {
    if (!signInLoaded) return;
    setNote('');
    try {
      await sendResetCode(resetEmail);
      setResetCode('');
      setNote('New code sent.');
    } catch (err) {
      setNote(firstClerkError(err, 'Could not resend the code.'));
    }
  };

  if (isSignedIn && accountDeleted) return <AccountDeleted />;

  if (isSignedIn && loadError) return <AuthLoadError onRetry={() => refetch({ silent: true })} />;

  if (isSignedIn && user && !role) return <NoRole onRetry={() => refetch({ silent: true })} />;

  return (
    <div className="auth-page" data-role={uiRole}>
      <title>Talentmon</title>

      <div className="auth">
        {/* ===== ASIDE ===== */}
        <aside className="auth-aside">
          <div className="aside-brand">
            <Link to="/landing-page" className="brand">
              <span className="mark">
                <img src="/assets/images/talentmon.png" alt="Talentmon" />
              </span>
              <span>Talent<b>mon</b></span>
            </Link>
          </div>

          <div className="aside-body">
            <div className={`role-block${uiRole === 'hr' ? ' on' : ''}`}>
              <span className="aside-eyebrow">For HR &amp; companies</span>
              <h1>Find <span className="u">top talent</span>.</h1>
              <p>Jump back into your search — browse candidates, check your credits, and unlock the matches that fit.</p>
              <ul className="aside-list">
                <li><span className="tick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M20 6 9 17l-5-5" /></svg></span>Search without posting a job</li>
                <li><span className="tick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M20 6 9 17l-5-5" /></svg></span>Pay only when you unlock a match</li>
                <li><span className="tick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M20 6 9 17l-5-5" /></svg></span>Candidates ranked by match score</li>
              </ul>
            </div>

            <div className={`role-block${uiRole === 'candidate' ? ' on' : ''}`}>
              <span className="aside-eyebrow">For candidates</span>
              <h1>Get <span className="u">discovered</span>.</h1>
              <p>Pick up where you left off — refresh your profile, set your availability, and let the right companies come to you.</p>
              <ul className="aside-list">
                <li><span className="tick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M20 6 9 17l-5-5" /></svg></span>One profile, instant standardized CV</li>
                <li><span className="tick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M20 6 9 17l-5-5" /></svg></span>You control who can see you</li>
                <li><span className="tick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M20 6 9 17l-5-5" /></svg></span>See who&apos;s viewed and saved you</li>
              </ul>
            </div>
          </div>
        </aside>

        {/* ===== MAIN ===== */}
        <main className="auth-main">
          <div className="auth-topbar">
            <Link to="/landing-page" className="brand">
              <span className="mark">
                <img src="/assets/images/talentmon.png" alt="Talentmon" />
              </span>
              <span>Talent<b>mon</b></span>
            </Link>
            <Link to="/landing-page" className="back-link">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
              Site
            </Link>
          </div>

          <div className="auth-top">
            <Link to="/landing-page" className="back-link">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
              Back to site
            </Link>
          </div>

          <div className="auth-card">
            <ContentSwap id={step}>
              {step === 'verify' && (
                <>
                  <div className="card-head">
                    <h2>Check your email</h2>
                    <p>We sent a 6-digit code to confirm your address.</p>
                  </div>
                  <form onSubmit={handleVerifySubmit} noValidate>
                    <div className="field">
                      <CodeInput id="verifyCode" label="Verification code" value={verifyCode} onChange={setVerifyCode} />
                    </div>
                    <button type="submit" className="btn-submit" disabled={submitting || !signUpLoaded}>
                      <span>Confirm &amp; continue</span>
                      <ArrowIcon />
                    </button>
                    <p className={`form-note${note ? ' show' : ''}`}>{note}</p>
                  </form>
                  <div className="card-foot">
                    <span>Didn&apos;t get it? <button type="button" className="link-btn" onClick={handleResendCode}>Resend code <ArrowIcon /></button></span>
                  </div>
                </>
              )}

              {step === 'login-code' && (
                <>
                  <div className="card-head">
                    <h2>Check your email</h2>
                    <p>You&apos;re logging in from a new device or browser, so we sent a 6-digit code to {secondFactor?.email} to make sure it&apos;s you.</p>
                  </div>
                  <form onSubmit={handleLoginCodeSubmit} noValidate>
                    <div className="field">
                      <CodeInput id="loginCode" label="Verification code" value={loginCode} onChange={setLoginCode} />
                    </div>
                    <button type="submit" className="btn-submit" disabled={submitting || !signInLoaded || !loginCode}>
                      <span>{submitting ? 'Please wait…' : 'Confirm & log in'}</span>
                      <ArrowIcon />
                    </button>
                    <p className={`form-note${note ? ' show' : ''}`}>{note}</p>
                  </form>
                  <div className="card-foot">
                    <span>
                      Didn&apos;t get it? <button type="button" className="link-btn" onClick={handleResendLoginCode}>Resend code <ArrowIcon /></button>
                      {' · '}
                      <button type="button" className="link-btn" onClick={() => switchMode('login')}>Back to log in</button>
                    </span>
                  </div>
                </>
              )}

              {step === 'reset-request' && (
                <>
                  <div className="card-head">
                    <h2>Reset your password</h2>
                    <p>Enter your account email and we&apos;ll send you a 6-digit code.</p>
                  </div>
                  <form onSubmit={handleResetRequest} noValidate>
                    <div className={`field${errors.resetEmail ? ' invalid' : ''}`}>
                      <label htmlFor="resetEmail">Email</label>
                      <div className="ctrl">
                        <MailIcon />
                        <input
                          id="resetEmail"
                          type="email"
                          autoComplete="email"
                          placeholder="you@email.com"
                          value={resetEmail}
                          onChange={(e) => setResetEmail(e.target.value)}
                          required
                        />
                      </div>
                      {errors.resetEmail && <span className="field-hint error">{errors.resetEmail}</span>}
                    </div>
                    <button type="submit" className="btn-submit" disabled={submitting || !signInLoaded}>
                      <span>{submitting ? 'Please wait…' : 'Send code'}</span>
                      <ArrowIcon />
                    </button>
                    <p className={`form-note${note ? ' show' : ''}`}>{note}</p>
                  </form>
                  <div className="card-foot">
                    <span>Remembered it? <button type="button" className="link-btn" onClick={() => switchMode('login')}>Back to log in <ArrowIcon /></button></span>
                  </div>
                </>
              )}

              {step === 'reset' && (
                <>
                  <div className="card-head">
                    <h2>Set a new password</h2>
                    <p>We sent a 6-digit code to {resetEmail}.</p>
                  </div>
                  <form onSubmit={handleResetSubmit} noValidate>
                    <div className={`field${errors.resetCode ? ' invalid' : ''}`}>
                      <CodeInput id="resetCode" label="Code from the email" value={resetCode} onChange={setResetCode} invalid={!!errors.resetCode} />
                      {errors.resetCode && <span className="field-hint error">{errors.resetCode}</span>}
                    </div>

                    <div className={`field${errors.newPassword ? ' invalid' : ''}`}>
                      <label htmlFor="newPassword">New password</label>
                      <div className="ctrl">
                        <LockIcon />
                        <input
                          id="newPassword"
                          name="newPassword"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="••••••••"
                          required
                        />
                      </div>
                      {errors.newPassword && <span className="field-hint error">{errors.newPassword}</span>}
                    </div>

                    <div className={`field${errors.confirmNewPassword ? ' invalid' : ''}`}>
                      <label htmlFor="confirmNewPassword">Confirm new password</label>
                      <div className="ctrl">
                        <LockIcon />
                        <input
                          id="confirmNewPassword"
                          name="confirmNewPassword"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="••••••••"
                          onPaste={(e) => e.preventDefault()}
                          onDrop={(e) => e.preventDefault()}
                          onCopy={(e) => e.preventDefault()}
                          required
                        />
                      </div>
                      {errors.confirmNewPassword ? (
                        <span className="field-hint error">{errors.confirmNewPassword}</span>
                      ) : (
                        <span className="field-hint">Type it again — pasting is disabled here.</span>
                      )}
                    </div>

                    <div className="row-between">
                      <ShowPassword on={showPassword} onChange={setShowPassword} />
                      <button type="button" className="forgot" onClick={() => switchMode('login')}>Back to log in</button>
                    </div>

                    <button type="submit" className="btn-submit" disabled={submitting || !signInLoaded}>
                      <span>{submitting ? 'Please wait…' : 'Save password & log in'}</span>
                      <ArrowIcon />
                    </button>
                    <Unfold when={note}>{note && <p className="form-note show">{note}</p>}</Unfold>
                    <KeepLoggedIn />
                  </form>
                  <div className="card-foot">
                    <span>Didn&apos;t get it? <button type="button" className="link-btn" onClick={handleResendResetCode}>Resend code <ArrowIcon /></button></span>
                  </div>
                </>
              )}

              {step === 'form' && (
                <>
                  {/* TABS */}
                  <div className="tabs" role="tablist" aria-label="Choose account type">
                    <span className={`tab-ind${uiRole === 'hr' ? ' to-hr' : ''}`} aria-hidden="true" />
                    <button
                      type="button"
                      className={`tab${uiRole === 'candidate' ? ' on' : ''}`}
                      role="tab"
                      aria-selected={uiRole === 'candidate'}
                      onClick={() => switchRole('candidate')}
                    >
                      <PersonIcon />
                      Candidate
                    </button>
                    <button
                      type="button"
                      className={`tab${uiRole === 'hr' ? ' on' : ''}`}
                      role="tab"
                      aria-selected={uiRole === 'hr'}
                      onClick={() => switchRole('hr')}
                    >
                      <BriefcaseIcon />
                      Company
                    </button>
                  </div>

                  <ContentSwap id={`${uiRole}|${mode}`}>
                    {/* HEADING */}
                    <div className="card-head">
                      {mode === 'signup' ? (
                        uiRole === 'hr' ? (
                          <>
                            <h2>Create your account</h2>
                            <p>Set up your hiring dashboard.</p>
                          </>
                        ) : (
                          <>
                            <h2>Create your account</h2>
                            <p>Set up your candidate profile.</p>
                          </>
                        )
                      ) : uiRole === 'hr' ? (
                        <>
                          <h2>Welcome back</h2>
                          <p>Log in to your hiring dashboard.</p>
                        </>
                      ) : (
                        <>
                          <h2>Welcome back</h2>
                          <p>Log in to manage your profile.</p>
                        </>
                      )}
                    </div>

                    {/* FORM */}
                    <form onSubmit={handleSubmit} noValidate>
                      {mode === 'signup' && uiRole === 'hr' && (
                        <div className={`field${errors.companyName ? ' invalid' : ''}`}>
                          <label htmlFor="companyName">Company name</label>
                          <div className="ctrl">
                            <BriefcaseIcon />
                            <input key="companyName" id="companyName" name="companyName" type="text" autoComplete="organization" placeholder="Acme d.o.o." maxLength={200} required />
                          </div>
                          {errors.companyName && <span className="field-hint error">{errors.companyName}</span>}
                        </div>
                      )}

                      {mode === 'signup' && uiRole === 'candidate' && (
                        <div className={`field${errors.fullName ? ' invalid' : ''}`}>
                          <label htmlFor="fullName">Full name</label>
                          <div className="ctrl">
                            <PersonIcon />
                            <input key="fullName" id="fullName" name="fullName" type="text" autoComplete="name" placeholder="Jovana Kovacevic" required />
                          </div>
                          {errors.fullName && <span className="field-hint error">{errors.fullName}</span>}
                        </div>
                      )}

                      <div className={`field${errors.email ? ' invalid' : ''}`}>
                        <label htmlFor="email">Email</label>
                        <div className="ctrl">
                          <MailIcon />
                          <input ref={emailRef} id="email" name="email" type="email" autoComplete="email" placeholder="you@email.com" required />
                        </div>
                        {errors.email && <span className="field-hint error">{errors.email}</span>}
                      </div>

                      <div className={`field${errors.password ? ' invalid' : ''}`}>
                        <label htmlFor="password">Password</label>
                        <div className="ctrl">
                          <LockIcon />
                          <input
                            id="password"
                            name="password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                            placeholder={mode === 'signup' ? '••••••••' : 'Enter your password'}
                            required
                          />
                        </div>
                        {errors.password && <span className="field-hint error">{errors.password}</span>}
                      </div>

                      {mode === 'signup' && (
                        <div className={`field${errors.confirmPassword ? ' invalid' : ''}`}>
                          <label htmlFor="confirmPassword">Confirm password</label>
                          <div className="ctrl">
                            <LockIcon />
                            <input
                              id="confirmPassword"
                              name="confirmPassword"
                              type={showPassword ? 'text' : 'password'}
                              autoComplete="new-password"
                              placeholder="••••••••"
                              onPaste={(e) => e.preventDefault()}
                              onDrop={(e) => e.preventDefault()}
                              onCopy={(e) => e.preventDefault()}
                              required
                            />
                          </div>
                          {errors.confirmPassword ? (
                            <span className="field-hint error">{errors.confirmPassword}</span>
                          ) : (
                            <span className="field-hint">Type it again — pasting is disabled here.</span>
                          )}
                        </div>
                      )}

                      <div className="row-between">
                        <ShowPassword on={showPassword} onChange={setShowPassword} />
                        {mode === 'login' && <button type="button" className="forgot" onClick={openForgotPassword}>Forgot password?</button>}
                      </div>

                      {mode === 'signup' && (
                        <div className={`field terms-field${errors.terms ? ' invalid' : ''}`}>
                          <label className="remember">
                            <input type="checkbox" name="terms" />
                            <span className="box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2"><path d="M20 6 9 17l-5-5" /></svg></span>
                            <span className="terms-text">I agree to the <a href="/terms-of-service" target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>Terms</a> and <a href="/privacy-policy" target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>Privacy Policy</a>.</span>
                          </label>
                          {errors.terms && <span className="field-hint error">{errors.terms}</span>}
                        </div>
                      )}

                      {mode === 'signup' && <div id="clerk-captcha" />}

                      <button type="submit" className="btn-submit" disabled={submitting || (mode === 'login' ? !signInLoaded : !signUpLoaded)}>
                        <span>
                          {submitting
                            ? 'Please wait…'
                            : mode === 'signup'
                              ? (uiRole === 'hr' ? 'Create account' : 'Create profile')
                              : (uiRole === 'hr' ? 'Log in to dashboard' : 'Log in to my profile')}
                        </span>
                        <ArrowIcon />
                      </button>
                      <Unfold when={note}>{note && <p className="form-note show">{note}</p>}</Unfold>
                      {mode === 'login' && <KeepLoggedIn />}
                    </form>

                    {/* FOOTER */}
                    <div className="card-foot">
                      {mode === 'signup' ? (
                        <span>Already have an account? <button type="button" className="link-btn" onClick={() => switchMode('login')}>Log in <ArrowIcon /></button></span>
                      ) : uiRole === 'hr' ? (
                        <span>New to Talentmon? <button type="button" className="link-btn" onClick={() => switchMode('signup')}>Make account <ArrowIcon /></button></span>
                      ) : (
                        <span>Don&apos;t have a profile yet? <button type="button" className="link-btn" onClick={() => switchMode('signup')}>Create one free <ArrowIcon /></button></span>
                      )}
                    </div>

                    {mode === 'login' && (
                      <p className="legal">By continuing you agree to our <a href="/terms-of-service" target="_blank" rel="noreferrer">Terms</a> and <a href="/privacy-policy" target="_blank" rel="noreferrer">Privacy Policy</a>.</p>
                    )}
                  </ContentSwap>
                </>
              )}
            </ContentSwap>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Login;
