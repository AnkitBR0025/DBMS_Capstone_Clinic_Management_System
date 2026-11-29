import { useEffect, useState } from "react";
import api from "../services/api";

function Settings() {
    const [staff, setStaff] = useState({ name: "", email: "", password: "" });
    const [receptionists, setReceptionists] = useState([]);
    const [message, setMessage] = useState("");

    const loadReceptionists = async () => {
        try {
            const response = await api.get("/admin/receptionists");
            setReceptionists(response.data.data);
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to load receptionists.");
        }
    };
    useEffect(() => { loadReceptionists(); }, []);

    const createReceptionist = async (event) => {
        event.preventDefault();
        try {
            const response = await api.post("/admin/receptionists", staff);
            setMessage(`${response.data.message}: ${response.data.receptionist.email}`);
            setStaff({ name: "", email: "", password: "" });
            await loadReceptionists();
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to create receptionist.");
        }
    };

    const deactivateReceptionist = async (receptionist) => {
        if (!window.confirm(`Deactivate ${receptionist.email}'s access? Existing records will be retained.`)) return;
        try {
            const response = await api.delete(`/admin/receptionists/${receptionist.user_id}`);
            setMessage(response.data.message);
            await loadReceptionists();
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to deactivate receptionist.");
        }
    };

    return (
        <div>
            <div className="page-heading">
                <div><h1>Receptionists</h1><p>Manage receptionist login accounts</p></div>
            </div>
            {message && <p className="message" role="status">{message}</p>}
            <section className="content-card">
                <h2>Create Receptionist Login</h2>
                <form onSubmit={createReceptionist} className="form-grid">
                    <input placeholder="Receptionist name" value={staff.name} onChange={(e) => setStaff({ ...staff, name: e.target.value })} required />
                    <input type="email" placeholder="Receptionist email" value={staff.email} onChange={(e) => setStaff({ ...staff, email: e.target.value })} required />
                    <input type="password" placeholder="Temporary password" value={staff.password} onChange={(e) => setStaff({ ...staff, password: e.target.value })} required />
                    <div className="form-actions"><button type="submit">Create Receptionist</button></div>
                </form>
            </section>
            <section className="content-card">
                <h2>Receptionists</h2>
                <div className="table-wrapper">
                    <table>
                        <thead><tr><th>Name</th><th>Email</th><th>Status</th><th>Actions</th></tr></thead>
                        <tbody>{receptionists.map((item) => (
                            <tr key={item.user_id}>
                                <td>{item.display_name || "Name not set"}</td>
                                <td>{item.email}</td>
                                <td>{item.is_active ? "Active" : "Inactive"}</td>
                                <td>{item.is_active && (
                                    <button className="danger-button" onClick={() => deactivateReceptionist(item)}>
                                        Delete Access
                                    </button>
                                )}</td>
                            </tr>
                        ))}</tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}

export default Settings;
