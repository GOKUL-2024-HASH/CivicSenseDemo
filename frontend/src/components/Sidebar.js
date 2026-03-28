import React from "react";
import { NavLink } from "react-router-dom";
import {
    LayoutDashboard,
    BarChart2,
    ClipboardList,
    AlertTriangle,
    ShieldAlert,
    ActivitySquare, // ✅ new icon for predictive maintenance
} from "lucide-react";
import "./Sidebar.css";

function Sidebar() {
    const menuItems = [
        { name: "Dashboard", path: "/", icon: <LayoutDashboard size={18} /> },
        { name: "Analytics & Reports", path: "/analytics", icon: <BarChart2 size={18} /> },
        { name: "Task Assignment", path: "/tasks", icon: <ClipboardList size={18} /> },
        { name: "Escalation & SLA", path: "/escalation", icon: <AlertTriangle size={18} /> },
        { name: "Fake Reports", path: "/fake-reports", icon: <ShieldAlert size={18} /> },
        { name: "Predictive Maintenance", path: "/predictive-maintenance", icon: <ActivitySquare size={18} /> }, // ✅ added
    ];

    return (
        <div className="sidebar">
            <h2 className="sidebar-logo">Civic Admin</h2>
            <ul className="sidebar-menu">
                {menuItems.map((item, index) => (
                    <li key={index}>
                        <NavLink
                            to={item.path}
                            className={({ isActive }) =>
                                isActive ? "sidebar-link active" : "sidebar-link"
                            }
                        >
                            {item.icon}
                            <span>{item.name}</span>
                        </NavLink>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default Sidebar;
