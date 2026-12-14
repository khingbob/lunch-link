import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Mail, ShieldCheck } from "lucide-react";
import "./signup.css";

// A stand-in for real university sign-in. Nothing is sent: the address and code are filled in
// so a demo can walk through the whole sign-up in a few clicks.
export const DEMO_EMAIL = "alex.morgan@tum.de";
const DEMO_CODE = "482913";

export function SignUp({ onVerified, onBack }: { onVerified: () => void; onBack: () => void }) {
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState(DEMO_EMAIL);
  const [code, setCode] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  useEffect(() => { heading.current?.focus(); }, [step]);

  // The demo "receives" the code and types it in, one digit at a time.
  useEffect(() => {
    if (step !== "code" || code.length >= DEMO_CODE.length) return;
    const timer = setTimeout(() => setCode(DEMO_CODE.slice(0, code.length + 1)), code ? 90 : 500);
    return () => clearTimeout(timer);
  }, [step, code]);

  return (
    <div className="signup">
      <p className="signup-progress">Step {step === "email" ? 1 : 2} of 5 · Account</p>
      {step === "email" ? (
        <form onSubmit={event => { event.preventDefault(); if (valid) setStep("code"); }}>
          <h1 ref={heading} tabIndex={-1}>Create your account</h1>
          <p>Sign up with your university email. We’ll send you a code to confirm it’s you.</p>
          <label className="signup-field">
            University email
            <span><Mail size={17} aria-hidden="true"/>
              <input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)}/>
            </span>
          </label>
          <small className="signup-hint">Demo: a sample address is filled in. No email is sent.</small>
          <div className="signup-actions">
            <button type="button" className="button secondary" onClick={onBack}><ArrowLeft size={16}/> Back</button>
            <button className="button primary" disabled={!valid}>Send code <ArrowRight size={16}/></button>
          </div>
        </form>
      ) : (
        <form onSubmit={event => { event.preventDefault(); if (code.length === DEMO_CODE.length) onVerified(); }}>
          <h1 ref={heading} tabIndex={-1}>Check your inbox</h1>
          <p>We sent a 6-digit code to <strong>{email.trim()}</strong>.</p>
          <div className="signup-code" role="group" aria-label="Verification code">
            {Array.from(DEMO_CODE, (_, index) => (
              <span key={index} className={code[index] ? "filled" : ""}>{code[index] ?? ""}</span>
            ))}
          </div>
          <small className="signup-hint" aria-live="polite">
            {code.length === DEMO_CODE.length ? <><ShieldCheck size={14}/> Code filled in for the demo.</> : "Waiting for the code…"}
          </small>
          <div className="signup-actions">
            <button type="button" className="button secondary" onClick={() => { setCode(""); setStep("email"); }}>
              <ArrowLeft size={16}/> Change email
            </button>
            <button className="button primary" disabled={code.length < DEMO_CODE.length}>Verify <ArrowRight size={16}/></button>
          </div>
        </form>
      )}
    </div>
  );
}
