import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

function AccountSettings() {
    const { user, profileImage, updateProfileImage, logout } = useAuth();
    const navigate = useNavigate();
    const [password, setPassword] = useState({ currentPassword: "", newPassword: "" });
    const [message, setMessage] = useState("");

    const displayName = user?.name || user?.email?.split("@")[0] || "User";
    const initials = displayName
        .split(/[ ._-]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join("");

    const changeProfileImage = (event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            setMessage("Choose a JPG, PNG, or WebP image.");
            event.target.value = "";
            return;
        }
        if (file.size > 1024 * 1024) {
            setMessage("Profile images must be 1 MB or smaller.");
            event.target.value = "";
            return;
        }

        const reader = new FileReader();
        reader.onload = () => {
            try {
                updateProfileImage(String(reader.result));
                setMessage("Profile image saved in this browser.");
            } catch {
                setMessage("Unable to save the profile image in browser storage.");
            }
        };
        reader.onerror = () => setMessage("Unable to read the selected image.");
        reader.readAsDataURL(file);
        event.target.value = "";
    };

    const removeProfileImage = () => {
        try {
            updateProfileImage(null);
            setMessage("Profile image removed.");
        } catch {
            setMessage("Unable to remove the profile image.");
        }
    };

    const changePassword = async (event) => {
        event.preventDefault();
        setMessage("");
        try {
            const response = await api.put("/auth/change-password", password);
            setMessage(response.data.message);
            setPassword({ currentPassword: "", newPassword: "" });
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to change password.");
        }
    };

    const signOut = () => {
        logout();
        navigate("/login", { replace: true });
    };

    return (
        <div>
            <div className="page-heading">
                <div><h1>Account Settings</h1><p>Manage your profile, password, and session</p></div>
            </div>
            {message && <p className="message" role="status">{message}</p>}

            <section className="content-card">
                <h2>Profile</h2>
                <div className="account-profile">
                    {profileImage
                        ? <img className="account-avatar" src={profileImage} alt="Your profile" />
                        : <div className="account-avatar account-avatar-fallback" aria-label="Profile image placeholder">{initials}</div>}
                    <div className="account-profile-details">
                        <strong>{displayName}</strong>
                        <span>{user?.email}</span>
                        <span>{user?.role}</span>
                        <label className="button-link profile-upload">
                            Choose profile image
                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={changeProfileImage}
                                aria-label="Choose profile image"
                            />
                        </label>
                        {profileImage && (
                            <button type="button" className="secondary-button" onClick={removeProfileImage}>
                                Remove image
                            </button>
                        )}
                        <small>Optional · JPG, PNG, or WebP · up to 1 MB · saved in this browser only</small>
                    </div>
                </div>
            </section>

            <section className="content-card">
                <h2>Change Password</h2>
                <form onSubmit={changePassword} className="form-grid">
                    <input
                        type="password"
                        autoComplete="current-password"
                        placeholder="Current password"
                        value={password.currentPassword}
                        onChange={(event) => setPassword({ ...password, currentPassword: event.target.value })}
                        required
                    />
                    <input
                        type="password"
                        autoComplete="new-password"
                        placeholder="New password (at least 8 characters)"
                        value={password.newPassword}
                        onChange={(event) => setPassword({ ...password, newPassword: event.target.value })}
                        minLength={8}
                        required
                    />
                    <div className="form-actions"><button type="submit">Update Password</button></div>
                </form>
            </section>

            <section className="content-card">
                <h2>Session</h2>
                <p>Sign out of your HealthDesk account on this device.</p>
                <div className="form-actions account-signout">
                    <button className="danger-button" onClick={signOut}>Log Out</button>
                </div>
            </section>
        </div>
    );
}

export default AccountSettings;
