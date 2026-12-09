import React, { useEffect, useState } from "react";
import {
  Title,
  Muted,
  Card,
  Form,
  Field,
  Input,
  Button,
  ErrorText,
} from "../styles";
import {
  getMeApi,
  updateProfileApi,
  getErrorMessage,
} from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function Settings() {
  const [user, setUser] = useState({ name: "", email: "" });
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const { setUser: setAuthUser } = useAuth();

  async function loadUser() {
    setError("");
    try {
      const res = await getMeApi();
      if (res?.user) {
        setUser(res.user);
        setName(res.user.name || "");
      }
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load profile"));
    }
  }

  useEffect(() => {
    loadUser();
  }, []);

  async function save(event) {
    event.preventDefault();
    setMessage("");
    setError("");
    setSaving(true);
    try {
      const res = await updateProfileApi({ name });
      if (res?.user) {
        setUser(res.user);
        setName(res.user.name);
        setAuthUser(res.user);
        localStorage.setItem("pulseworks_user", JSON.stringify(res.user));
      }
      setMessage(res?.message || "Profile updated successfully");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update profile"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Title>Settings</Title>
      <Muted>Manage your basic profile details.</Muted>
      <Card style={{ marginTop: 20 }}>
        <Form onSubmit={save}>
          <Field>
            Name
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </Field>
          <Field>
            Email
            <Input value={user.email} disabled />
          </Field>
          <Button disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </Button>
          {message && <div style={{ color: "#1b5e20", fontWeight: 600 }}>{message}</div>}
          {error && <ErrorText>{error}</ErrorText>}
        </Form>
      </Card>
    </>
  );
}
