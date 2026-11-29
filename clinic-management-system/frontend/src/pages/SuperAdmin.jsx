import { Fragment, useEffect, useState } from "react";
import api from "../services/api";

const emptyForm = {
    name: "", address: "", phone: "", email: "",
    admin_name: "", admin_email: "", admin_password: ""
};
const emptyAdminForm = { name: "", email: "", password: "", is_active: true };

function SuperAdmin() {
    const [hospitals, setHospitals] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [editingHospitalId, setEditingHospitalId] = useState(null);
    const [adminForm, setAdminForm] = useState(emptyAdminForm);
    const [message, setMessage] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const load = async () => {
        try {
            const response = await api.get("/hospitals");
            const uniqueHospitals = new Map();
            response.data.data.forEach((hospital) => {
                const current = uniqueHospitals.get(hospital.hospital_id);
                if (!current || Number(hospital.admin_user_id || 0) > Number(current.admin_user_id || 0)) {
                    uniqueHospitals.set(hospital.hospital_id, hospital);
                }
            });
            setHospitals(Array.from(uniqueHospitals.values()));
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to load hospitals.");
        }
    };

    useEffect(() => { load(); }, []);

    const submit = async (event) => {
        event.preventDefault();
        if (isSubmitting) return;
        setIsSubmitting(true);
        try {
            const response = await api.post("/hospitals", form);
            setMessage(`${response.data.message}. Admin login: ${response.data.adminEmail}`);
            setForm(emptyForm);
            await load();
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to create hospital.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const startEditingAdmin = (hospital) => {
        setEditingHospitalId(hospital.hospital_id);
        setAdminForm({
            name: hospital.admin_name || "",
            email: hospital.admin_email || "",
            password: "",
            is_active: Boolean(hospital.admin_active)
        });
    };

    const updateAdmin = async (event, hospitalId) => {
        event.preventDefault();
        try {
            const response = await api.put(`/hospitals/${hospitalId}/admin`, {
                ...adminForm,
                password: adminForm.password || undefined
            });
            setMessage(response.data.message);
            setEditingHospitalId(null);
            setAdminForm(emptyAdminForm);
            await load();
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to update administrator.");
        }
    };

    const deactivateAdmin = async (hospital) => {
        if (!window.confirm(`Deactivate ${hospital.admin_email}'s administrator access? Existing records will be retained.`)) return;
        try {
            const response = await api.delete(`/hospitals/${hospital.hospital_id}/admin`);
            setMessage(response.data.message);
            await load();
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to deactivate administrator.");
        }
    };

    return (
        <div>
            <div className="page-heading"><div><h1>Super Admin</h1><p>Create and manage hospital administrators</p></div></div>
            {message && <p className="message">{message}</p>}
            <section className="content-card">
                <h2>Create Hospital and Admin</h2>
                <form onSubmit={submit} className="form-grid">
                    {[
                        ["name", "Hospital name"],
                        ["address", "Address"],
                        ["phone", "Hospital phone"],
                        ["email", "Hospital email"],
                        ["admin_name", "Administrator name"],
                        ["admin_email", "Administrator email"],
                        ["admin_password", "Temporary administrator password"]
                    ].map(([field, placeholder]) => (
                        <input
                            key={field}
                            name={field}
                            type={field.includes("email") ? "email" : field === "admin_password" ? "password" : "text"}
                            placeholder={placeholder}
                            value={form[field]}
                            onChange={(event) => setForm({ ...form, [field]: event.target.value })}
                            required={["name", "admin_name", "admin_email", "admin_password"].includes(field)}
                        />
                    ))}
                    <div className="form-actions"><button type="submit" disabled={isSubmitting}>{isSubmitting ? "Creating..." : "Create Hospital"}</button></div>
                </form>
            </section>
            <section className="content-card">
                <h2>Hospitals and Admin Accounts</h2>
                <p className="account-security-note">
                    Admin passwords are stored as secure hashes and cannot be viewed. Use Edit Admin to set a new password.
                    Deleting access deactivates the account and retains its hospital records.
                </p>
                <div className="table-wrapper">
                    <table>
                        <thead><tr><th>Hospital Details</th><th>Administrator Details</th><th>Account Status</th><th>Actions</th></tr></thead>
                        <tbody>{hospitals.map((hospital) => (
                            <Fragment key={hospital.hospital_id}>
                                <tr>
                                    <td>
                                        <strong>{hospital.name}</strong><br />
                                        <small>{hospital.address || "No address"} · {hospital.phone || "No phone"}</small><br />
                                        <small>{hospital.email || "No hospital email"}</small>
                                        {hospital.active_admin_count > 1 && (
                                            <><br /><small>Warning: {hospital.active_admin_count} active administrator accounts are assigned; this row shows the newest.</small></>
                                        )}
                                    </td>
                                    <td>
                                        {hospital.admin_user_id ? <>
                                            <strong>{hospital.admin_name || "Name not set"}</strong><br />
                                            <small>{hospital.admin_email}</small><br />
                                            <small>Password: hidden (hashed)</small>
                                        </> : "No administrator"}
                                    </td>
                                    <td>{hospital.admin_active ? "Active" : hospital.admin_user_id ? "Inactive" : "-"}</td>
                                    <td>
                                        {hospital.admin_user_id && (
                                            <div className="form-actions">
                                                <button className="secondary-button" onClick={() => startEditingAdmin(hospital)}>Edit Admin</button>
                                                {hospital.admin_active && (
                                                    <button className="danger-button" onClick={() => deactivateAdmin(hospital)}>Delete Access</button>
                                                )}
                                            </div>
                                        )}
                                    </td>
                                </tr>
                                {editingHospitalId === hospital.hospital_id && (
                                    <tr>
                                        <td colSpan="4">
                                            <form onSubmit={(event) => updateAdmin(event, hospital.hospital_id)} className="form-grid">
                                                <input
                                                    placeholder="Administrator name"
                                                    value={adminForm.name}
                                                    onChange={(event) => setAdminForm({ ...adminForm, name: event.target.value })}
                                                    required
                                                />
                                                <input
                                                    type="email"
                                                    placeholder="Administrator email"
                                                    value={adminForm.email}
                                                    onChange={(event) => setAdminForm({ ...adminForm, email: event.target.value })}
                                                    required
                                                />
                                                <input
                                                    type="password"
                                                    placeholder="New password (leave blank to keep current)"
                                                    value={adminForm.password}
                                                    onChange={(event) => setAdminForm({ ...adminForm, password: event.target.value })}
                                                    minLength="8"
                                                    autoComplete="new-password"
                                                />
                                                <label className="checkbox-field">
                                                    <input
                                                        type="checkbox"
                                                        checked={adminForm.is_active}
                                                        onChange={(event) => setAdminForm({ ...adminForm, is_active: event.target.checked })}
                                                    />
                                                    Administrator account active
                                                </label>
                                                <small className="account-security-note">The table name updates after you select Save Admin Changes.</small>
                                                <div className="form-actions">
                                                    <button type="submit">Save Admin Changes</button>
                                                    <button type="button" className="secondary-button" onClick={() => setEditingHospitalId(null)}>Cancel</button>
                                                </div>
                                            </form>
                                        </td>
                                    </tr>
                                )}
                            </Fragment>
                        ))}</tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}

export default SuperAdmin;
