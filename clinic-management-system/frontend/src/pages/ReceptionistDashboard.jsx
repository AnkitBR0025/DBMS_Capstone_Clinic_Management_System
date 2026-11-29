import { useEffect, useState } from "react";
import api from "../services/api";

function ReceptionistDashboard() {
    const [appointments, setAppointments] = useState([]);
    const [patients, setPatients] = useState([]);
    const [doctors, setDoctors] = useState([]);
    const [beds, setBeds] = useState([]);
    const [appointmentForm, setAppointmentForm] = useState({ patient_id: "", doctor_id: "", appointment_date: "", appointment_time: "" });
    const [bedForm, setBedForm] = useState({ bed_id: "", patient_id: "", notes: "" });
    const [bedCreate, setBedCreate] = useState({ bed_number: "", ward: "", bed_type: "General" });
    const [message, setMessage] = useState("");

    const load = async () => {
        try {
            const [appointmentResponse, patientResponse, doctorResponse, bedResponse] = await Promise.all([
                api.get("/appointments"),
                api.get("/patients"),
                api.get("/doctors"),
                api.get("/beds")
            ]);
            setAppointments(appointmentResponse.data.data);
            setPatients(patientResponse.data.data);
            setDoctors(doctorResponse.data.data.filter((doctor) => doctor.is_active));
            setBeds(bedResponse.data.data);
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to load receptionist information.");
        }
    };

    useEffect(() => { load(); }, []);

    const review = async (appointment, decision) => {
        let rejectionNote = "";
        if (decision === "reject") {
            rejectionNote = window.prompt("Reason for rejection:");
            if (!rejectionNote?.trim()) return;
        }
        try {
            const response = await api.put(`/admin/appointments/${appointment.appointment_id}/review`, {
                decision,
                rejection_note: rejectionNote
            });
            setMessage(response.data.message);
            await load();
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to review appointment.");
        }
    };

    const createAppointment = async (event) => {
        event.preventDefault();
        try {
            await api.post("/appointments", {
                ...appointmentForm,
                payment_method: "Cash"
            });
            setAppointmentForm({ patient_id: "", doctor_id: "", appointment_date: "", appointment_time: "" });
            setMessage("Appointment booked successfully.");
            await load();
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to book appointment.");
        }
    };

    const addBed = async (event) => {
        event.preventDefault();
        try {
            await api.post("/beds", bedCreate);
            setBedCreate({ bed_number: "", ward: "", bed_type: "General" });
            setMessage("Bed added successfully.");
            await load();
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to add bed.");
        }
    };

    const allocateBed = async (event) => {
        event.preventDefault();
        try {
            await api.post("/beds/allocate", bedForm);
            setBedForm({ bed_id: "", patient_id: "", notes: "" });
            setMessage("Bed allocated successfully.");
            await load();
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to allocate bed.");
        }
    };

    const releaseBed = async (allocationId) => {
        try {
            await api.put(`/beds/allocations/${allocationId}/release`);
            setMessage("Bed released successfully.");
            await load();
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to release bed.");
        }
    };

    return (
        <div>
            <div className="page-heading"><div><h1>Reception Desk</h1><p>Appointments, patient visits and bed management</p></div></div>
            {message && <p className="message">{message}</p>}
            <section className="content-card">
                <h2>Appointment Requests</h2>
                <div className="table-wrapper">
                    <table><thead><tr><th>Patient</th><th>Doctor</th><th>Date</th><th>Status</th><th>Note</th><th>Action</th></tr></thead>
                        <tbody>{appointments.map((appointment) => (
                            <tr key={appointment.appointment_id}>
                                <td>{appointment.patient_name}</td><td>{appointment.doctor_name}</td>
                                <td>{String(appointment.appointment_date).slice(0, 10)} {String(appointment.appointment_time).slice(0, 5)}</td>
                                <td>{appointment.status}</td><td>{appointment.rejection_note || "-"}</td>
                                <td>{appointment.status === "Pending Approval" && (
                                    <div className="form-actions">
                                        <button onClick={() => review(appointment, "approve")}>Approve</button>
                                        <button className="danger-button" onClick={() => review(appointment, "reject")}>Reject</button>
                                    </div>
                                )}</td>
                            </tr>
                        ))}</tbody>
                    </table>
                </div>
            </section>
            <section className="content-card">
                <h2>Book Patient Appointment</h2>
                <form onSubmit={createAppointment} className="form-grid">
                    <select value={appointmentForm.patient_id} onChange={(e) => setAppointmentForm({ ...appointmentForm, patient_id: e.target.value })} required>
                        <option value="">Select patient</option>{patients.map((patient) => <option key={patient.patient_id} value={patient.patient_id}>{patient.name}</option>)}
                    </select>
                    <select value={appointmentForm.doctor_id} onChange={(e) => setAppointmentForm({ ...appointmentForm, doctor_id: e.target.value })} required>
                        <option value="">Select doctor</option>{doctors.map((doctor) => <option key={doctor.doctor_id} value={doctor.doctor_id}>{doctor.name} · {doctor.specialization}</option>)}
                    </select>
                    <input type="date" value={appointmentForm.appointment_date} onChange={(e) => setAppointmentForm({ ...appointmentForm, appointment_date: e.target.value })} required />
                    <input type="time" value={appointmentForm.appointment_time} onChange={(e) => setAppointmentForm({ ...appointmentForm, appointment_time: e.target.value })} required />
                    <div className="form-actions"><button type="submit">Book Appointment</button></div>
                </form>
            </section>
            <section className="content-card">
                <h2>Add Bed</h2>
                <form onSubmit={addBed} className="form-grid">
                    <input placeholder="Bed number" value={bedCreate.bed_number} onChange={(e) => setBedCreate({ ...bedCreate, bed_number: e.target.value })} required />
                    <input placeholder="Ward" value={bedCreate.ward} onChange={(e) => setBedCreate({ ...bedCreate, ward: e.target.value })} />
                    <select value={bedCreate.bed_type} onChange={(e) => setBedCreate({ ...bedCreate, bed_type: e.target.value })}>
                        <option>General</option><option>ICU</option><option>Emergency</option><option>Private</option>
                    </select>
                    <div className="form-actions"><button type="submit">Add Bed</button></div>
                </form>
            </section>
            <section className="content-card">
                <h2>Allocate Bed</h2>
                <form onSubmit={allocateBed} className="form-grid">
                    <select value={bedForm.patient_id} onChange={(e) => setBedForm({ ...bedForm, patient_id: e.target.value })} required>
                        <option value="">Select patient</option>{patients.map((patient) => <option key={patient.patient_id} value={patient.patient_id}>{patient.name}</option>)}
                    </select>
                    <select value={bedForm.bed_id} onChange={(e) => setBedForm({ ...bedForm, bed_id: e.target.value })} required>
                        <option value="">Select available bed</option>{beds.filter((bed) => bed.status === "Available").map((bed) => <option key={bed.bed_id} value={bed.bed_id}>{bed.bed_number} · {bed.ward || bed.bed_type}</option>)}
                    </select>
                    <input placeholder="Allocation notes" value={bedForm.notes} onChange={(e) => setBedForm({ ...bedForm, notes: e.target.value })} />
                    <div className="form-actions"><button type="submit">Allocate</button></div>
                </form>
            </section>
            <section className="content-card">
                <h2>Beds</h2>
                <div className="table-wrapper">
                    <table><thead><tr><th>Bed</th><th>Ward</th><th>Type</th><th>Status</th><th>Patient</th><th>Action</th></tr></thead>
                        <tbody>{beds.map((bed) => (
                            <tr key={bed.bed_id}><td>{bed.bed_number}</td><td>{bed.ward || "-"}</td><td>{bed.bed_type}</td><td>{bed.status}</td><td>{bed.patient_name || "-"}</td>
                                <td>{bed.allocation_id && <button className="secondary-button" onClick={() => releaseBed(bed.allocation_id)}>Release</button>}</td>
                            </tr>
                        ))}</tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}

export default ReceptionistDashboard;
