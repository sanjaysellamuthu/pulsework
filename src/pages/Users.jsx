import React, { useEffect, useState } from "react";
import {
  Title,
  Muted,
  Card,
  Form,
  Field,
  Input,
  Button,
  Table,
  TableRow,
  DangerButton,
  SecondaryButton,
  ErrorText,
} from "../styles";
import {
  getUsersApi,
  createUserApi,
  blockUserApi,
  deleteUserApi,
  getErrorMessage,
} from "../services/api";

export default function Users() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    setError("");
    try {
      const res = await getUsersApi();
      const normalized = (res?.data || []).map((u) => ({
        ...u,
        blocked: u.status === false || Boolean(u.blocked),
      }));
      setUsers(normalized);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load users"));
    }
  }

  useEffect(() => {
    load();
  }, []);

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function add(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await createUserApi(form);
      setForm({ name: "", email: "", password: "" });
      await load();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to create user"));
    } finally {
      setSubmitting(false);
    }
  }

  async function block(id, blocked) {
    setError("");
    try {
      await blockUserApi(id, blocked);
      await load();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update user status"));
    }
  }

  async function del(id) {
    setError("");
    try {
      await deleteUserApi(id);
      await load();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete user"));
    }
  }

  return (
    <>
      <Title>Users</Title>
      <Muted>Create and manage workspace users.</Muted>
      <Card style={{ margin: "20px 0" }}>
        <h3>Add User</h3>
        <Form onSubmit={add}>
          <Field>
            Name
            <Input name="name" value={form.name} onChange={change} required />
          </Field>
          <Field>
            Email
            <Input name="email" type="email" value={form.email} onChange={change} required />
          </Field>
          <Field>
            Temporary Password
            <Input name="password" type="password" value={form.password} onChange={change} required />
          </Field>
          {error && <ErrorText>{error}</ErrorText>}
          <Button disabled={submitting}>
            {submitting ? "Adding..." : "Add User"}
          </Button>
        </Form>
      </Card>
      <Table>
        <TableRow style={{ fontWeight: 800 }}>
          <div>Name</div><div>Email</div><div>Role</div><div>Status</div><div>Actions</div>
        </TableRow>
        {users.map((user) => (
          <TableRow key={user._id}>
            <div>{user.name}</div>
            <div>{user.email}</div>
            <div>{user.role}</div>
            <div>{user.blocked ? "Blocked" : "Active"}</div>
            <div>
              {user.role !== "admin" && (
                <>
                  <SecondaryButton onClick={() => block(user._id, !user.blocked)}>
                    {user.blocked ? "Unblock" : "Block"}
                  </SecondaryButton>{" "}
                  <DangerButton onClick={() => del(user._id)}>Delete</DangerButton>
                </>
              )}
            </div>
          </TableRow>
        ))}
      </Table>
    </>
  );
}
