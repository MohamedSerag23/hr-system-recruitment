import RequireAuth from "@/components/auth/RequireAuth";

export default function ProtectedHome() {
  return (
    <RequireAuth>
      <div className="p-6">Protected area (logged in)</div>
    </RequireAuth>
  );
}
