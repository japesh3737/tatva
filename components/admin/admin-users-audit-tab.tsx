"use client";

import React, { useEffect, useState } from "react";
import type { AdminUserInfo } from "./admin-types";

interface AuditRow {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  ipAddress: string | null;
  createdAt: string;
}

export function AdminUsersAuditTab({ currentUser }: { currentUser: AdminUserInfo }) {
  const [users, setUsers] = useState<AdminUserInfo[]>([]);
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [msg, setMsg] = useState("");

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<AdminUserInfo["role"]>("REVIEWER");

  const load = async () => {
    const res = await fetch("/api/admin/users");
    const data = await res.json();
    if (res.ok && data.success) {
      setUsers(data.users);
      setLogs(data.auditLogs);
    } else {
      setMsg(data.message || "Unable to load users & audit logs.");
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/admin/users")
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (ok && data.success) {
          setUsers(data.users);
          setLogs(data.auditLogs);
        } else {
          setMsg(data.message || "Unable to load users & audit logs.");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, name, password, role }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      setMsg(`Created user ${data.item.email} (${data.item.role}).`);
      setEmail("");
      setName("");
      setPassword("");
      await load();
    } else {
      setMsg(data.message || "Failed to create user.");
    }
  };

  const toggleActive = async (u: AdminUserInfo) => {
    setMsg("");
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: u.id, isActive: !u.isActive }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      await load();
    } else {
      setMsg(data.message || "Failed to update user.");
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2
          className="text-2xl font-normal text-[#F6EAD8]"
          style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
        >
          Admin Users &amp; Immutable Audit Log
        </h2>
        <p className="text-xs text-[#F6EAD8]/70 mt-1">
          Role-based access control (`SUPER_ADMIN`, `OPS_MANAGER`, `FINANCE`, `REVIEWER`, `VIEWER`) and who-changed-what-when logs.
        </p>
      </div>

      {msg && (
        <div className="p-3 bg-[#320700] border border-[#C59B6D]/50 text-xs text-[#C59B6D] font-mono">
          {msg}
        </div>
      )}

      {currentUser.role === "SUPER_ADMIN" && (
        <form
          onSubmit={createUser}
          className="bg-[#320700] border border-[#C59B6D]/40 p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
        >
          <input
            type="email"
            required
            placeholder="Staff Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="bg-[#4A0A00] border border-[#F6EAD8]/20 px-3 py-2 text-xs text-[#F6EAD8]"
          />
          <input
            required
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="bg-[#4A0A00] border border-[#F6EAD8]/20 px-3 py-2 text-xs text-[#F6EAD8]"
          />
          <input
            type="password"
            required
            minLength={10}
            placeholder="Password (10+ chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="bg-[#4A0A00] border border-[#F6EAD8]/20 px-3 py-2 text-xs text-[#F6EAD8]"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as AdminUserInfo["role"])}
            className="bg-[#4A0A00] border border-[#F6EAD8]/20 px-3 py-2 text-xs text-[#F6EAD8]"
          >
            <option value="REVIEWER">REVIEWER</option>
            <option value="OPS_MANAGER">OPS_MANAGER</option>
            <option value="FINANCE">FINANCE</option>
            <option value="VIEWER">VIEWER</option>
            <option value="SUPER_ADMIN">SUPER_ADMIN</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2 bg-[#C59B6D] text-[#320700] text-xs font-mono uppercase font-semibold cursor-pointer"
          >
            Add Staff
          </button>
        </form>
      )}

      {/* Users Table */}
      <div className="space-y-2">
        {users.map((u) => (
          <div
            key={u.id}
            className="bg-[#320700]/80 border border-[#F6EAD8]/15 p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
          >
            <div>
              <span className="text-[#F6EAD8] font-medium">{u.name}</span>{" "}
              <span className="text-[#F6EAD8]/70 font-mono">({u.email})</span>
              <span className="ml-2 px-2 py-0.5 bg-[#4A0A00] border border-[#C59B6D]/40 text-[#C59B6D] font-mono text-[10px]">
                {u.role}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-mono text-[#F6EAD8]/60">
                Last login: {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : "Never"}
              </span>
              {currentUser.role === "SUPER_ADMIN" && u.id !== currentUser.id && (
                <button
                  type="button"
                  onClick={() => toggleActive(u)}
                  className="px-2.5 py-1 border border-[#F6EAD8]/25 text-[10px] font-mono uppercase cursor-pointer"
                >
                  {u.isActive ? "Deactivate" : "Reactivate"}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Audit Log */}
      <div className="pt-4 border-t border-[#F6EAD8]/15 space-y-3">
        <h3 className="text-xs font-mono uppercase tracking-wider text-[#C59B6D]">
          Audit Log ({logs.length} Recent Events)
        </h3>
        <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
          {logs.map((log) => (
            <div
              key={log.id}
              className="bg-[#320700]/75 border border-[#F6EAD8]/15 p-3 text-xs space-y-1"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[#C59B6D]">
                  {log.action} • {log.entityType} ({log.entityId})
                </span>
                <span className="text-[10px] font-mono text-[#F6EAD8]/60">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
              <div className="text-[#F6EAD8]/90">{log.summary}</div>
              <div className="text-[10px] font-mono text-[#F6EAD8]/55">
                Actor: {log.actorEmail} ({log.actorRole}) • IP: {log.ipAddress || "N/A"}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
