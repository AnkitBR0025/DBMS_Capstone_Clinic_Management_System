import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

function Patients() {
    const [patients, setPatients] = useState([]);
    const [search, setSearch] = useState("");
    const [message, setMessage] = useState("");

    const loadPatients = async () => {
        try {
            const response = await api.get("/patients");
            setPatients(response.data.data);
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to load patients.");
        }
    };

    useEffect(() => {
        loadPatients();
    }, []);

    const deletePatient = async (id) => {
        if (!window.confirm("Are you sure you want to delete this patient?")) {
            return;
        }

        try {
            await api.delete(`/patients/${id}`);
            setMessage("Patient deleted successfully.");
            loadPatients();
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to delete patient.");
        }
    };

    const filteredPatients = patients.filter((patient) =>
        patient.name.toLowerCase().includes(search.toLowerCase()) ||
        String(patient.contact || "").includes(search)
    );

    return (
        <div>
            <div className="page-heading">
                <div>
                    <h1>Patients</h1>
                    <p>{patients.length} registered patients · View records and patient history</p>
                </div>
            </div>

            {message && <p className="message">{message}</p>}

            <section className="content-card">
                <div className="section-heading">
                    <h2>Patient Records</h2>
                    <input
                        className="search-input"
                        placeholder="Search name or contact..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />
                </div>

                <div className="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Name</th>
                                <th>Age</th>
                                <th>Gender</th>
                                <th>Contact</th>
                                <th>Address</th>
                                <th>Email</th>
                                <th>Blood group</th>
                                <th>Emergency contact</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {filteredPatients.map((patient) => (
                                <tr key={patient.patient_id}>
                                    <td>{patient.patient_id}</td>
                                    <td>{patient.name}</td>
                                    <td>{patient.age ?? "-"}</td>
                                    <td>{patient.gender || "-"}</td>
                                    <td>{patient.contact || "-"}</td>
                                    <td>{patient.address || "-"}</td>
                                    <td>{patient.email || "-"}</td>
                                    <td>{patient.blood_group || "-"}</td>
                                    <td>{patient.emergency_contact || "-"}</td>
                                    <td className="actions">
                                        <Link className="button-link" to={`/patients/${patient.patient_id}`}>
                                            Profile
                                        </Link>
                                        <button
                                            className="danger-button"
                                            onClick={() => deletePatient(patient.patient_id)}
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}

                            {filteredPatients.length === 0 && (
                                <tr><td colSpan="10">No patients found.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}

export default Patients;
