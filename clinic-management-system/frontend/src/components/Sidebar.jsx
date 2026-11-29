import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import healthDeskLogo from "../assets/healthdesk-logo.jpg";

function Sidebar() {
    const { user, profileImage } = useAuth();
    const roleLinks = {
        SuperAdmin: [
            { name: "Hospital Control", path: "/super-admin" }
        ],
        Admin: [
            { name: "Doctors", path: "/doctors" },
            { name: "Receptionists", path: "/settings" },
            { name: "Patients", path: "/patients" }
        ],
        Receptionist: [
            { name: "Reception Desk", path: "/reception" },
            { name: "Appointments", path: "/appointments" },
            { name: "Medical History", path: "/medical-history" },
            { name: "Prescriptions", path: "/prescriptions" },
            { name: "Billing and Payments", path: "/billing" },
            { name: "Reports", path: "/reports" }
        ],
        Doctor: [
            { name: "Dashboard", path: "/doctor" },
            { name: "Appointments", path: "/doctor/appointments" },
            { name: "Schedule", path: "/doctor/schedule" }
        ],
        Patient: [
            { name: "Dashboard", path: "/patient" },
            { name: "Book Appointment", path: "/patient/book" },
            { name: "My Appointments", path: "/patient/appointments" },
            { name: "Medical History", path: "/patient/medical-history" }
        ]
    };
    const links = roleLinks[user?.role] || [];

    return (
        <aside className="sidebar">
            <div className="brand">
                <img className="brand-logo" src={healthDeskLogo} alt="HealthDesk Clinic Management" />
            </div>

            <p className="menu-label">HEALTHDESK</p>

            <nav>
                {links.map((link) => (
                    <NavLink
                        key={link.path}
                        to={link.path}
                        end={link.path === "/"}
                        className={({ isActive }) =>
                            isActive ? "nav-link active" : "nav-link"
                        }
                    >
                        {link.name}
                    </NavLink>
                ))}
            </nav>

            <div className="sidebar-footer">
                <div className="sidebar-profile">
                    {profileImage
                        ? <img className="sidebar-avatar" src={profileImage} alt="Profile" />
                        : <span className="sidebar-avatar sidebar-avatar-fallback">
                            {(user?.name || user?.email || "U").charAt(0).toUpperCase()}
                        </span>}
                    <span className="sidebar-email">{user?.email}</span>
                </div>
                <NavLink
                    to="/account-settings"
                    className={({ isActive }) => isActive ? "account-nav-link active" : "account-nav-link"}
                >
                    Account Settings
                </NavLink>
            </div>
        </aside>
    );
}

export default Sidebar;
