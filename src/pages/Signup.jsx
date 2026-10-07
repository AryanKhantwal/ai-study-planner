import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock, User, Eye, EyeOff, UserPlus, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import FormField from "../components/ui/FormField";
import { Spinner } from "../components/ui/Loading";
import { validateSignup } from "../utils/validation";

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
    if (formError) setFormError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const validation = validateSignup(form);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    const result = await signup(form);
    setSubmitting(false);
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    navigate("/onboarding", { replace: true });
  }

  return (
    <div>
      <h2 className="text-xl font-semibold">Create your account</h2>
      <p className="text-sm text-mist-500 mt-1 mb-6">
        Set up your study space in under a minute.
      </p>

      {formError && (
        <div className="flex items-start gap-2 bg-bad-500/10 border border-bad-500/30 text-bad-400 text-sm rounded-lg px-3.5 py-2.5 mb-5">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <FormField
          id="name"
          name="name"
          type="text"
          label="Full name"
          icon={User}
          placeholder="Ananya Sharma"
          value={form.name}
          onChange={handleChange}
          error={errors.name}
          autoComplete="name"
        />

        <FormField
          id="email"
          name="email"
          type="email"
          label="Email"
          icon={Mail}
          placeholder="you@college.edu"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
          autoComplete="email"
        />

        <FormField
          id="password"
          name="password"
          type={showPassword ? "text" : "password"}
          label="Password"
          icon={Lock}
          placeholder="At least 6 characters"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          autoComplete="new-password"
          rightSlot={
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="text-mist-700 hover:text-mist-300 p-1"
              tabIndex={-1}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          }
        />

        <FormField
          id="confirmPassword"
          name="confirmPassword"
          type={showPassword ? "text" : "password"}
          label="Confirm password"
          icon={Lock}
          placeholder="Re-enter your password"
          value={form.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
          autoComplete="new-password"
        />

        <button type="submit" className="btn-primary w-full mt-2" disabled={submitting}>
          {submitting ? (
            <Spinner size={16} />
          ) : (
            <>
              <UserPlus size={16} /> Create account
            </>
          )}
        </button>
      </form>

      <p className="text-sm text-mist-500 text-center mt-6">
        Already have an account?{" "}
        <Link to="/login" className="text-signal-400 font-medium hover:text-signal-300">
          Log in
        </Link>
      </p>
    </div>
  );
}
