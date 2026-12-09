import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  LoginPage,
  LoginCard,
  Brand,
  Form,
  Field,
  Input,
  Button,
  ErrorText,
  Muted,
} from "../styles";
import { loginApi, getErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const nav = useNavigate();
  const { setAuthSession } = useAuth();

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await loginApi({ email, password });
      if (res?.success && res?.user) {
        setAuthSession(res.user, res.token);
        nav("/dashboard", { replace: true });
      } else {
        setError(res?.message || "Login failed");
      }
    } catch (err) {
      setError(getErrorMessage(err, "Invalid email or password"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <LoginPage>
      <LoginCard>
        <Brand>
          Pulse<span>Works</span>
        </Brand>
        <h2>Welcome back</h2>
        <Muted>Sign in to manage your workspace.</Muted>
        <Form onSubmit={submit}>
          <Field>
            Email
            <Input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </Field>
          <Field>
            Password
            <Input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </Field>
          {error && <ErrorText>{error}</ErrorText>}
          <Button disabled={submitting}>
            {submitting ? "Signing in..." : "Login"}
          </Button>
        </Form>
      </LoginCard>
    </LoginPage>
  );
}
