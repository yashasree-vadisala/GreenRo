import { useAuth } from "../contexts/AuthContext";

export default function ProfilePage() {
  const { user } = useAuth();

  return (
    <div className="page-container">
      <h2>Your Profile</h2>
      {user ? (
        <>
          <p>Name: {user.name || "-"}</p>
          <p>Email: {user.email || "-"}</p>
        </>
      ) : (
        <p>Not logged in.</p>
      )}
      <p>Total CO₂ Saved: 120 kg</p>
    </div>
  );
}
  