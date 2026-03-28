// Predictivemaintainance.js

import React, { useState, useEffect } from "react";
import { MapPin, BarChart2, Calendar, User } from "lucide-react";
import { Bar, Line } from "react-chartjs-2";
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    PointElement,
    LineElement,
} from "chart.js";
import "./predictive.css";

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    PointElement,
    LineElement
);

const PredictiveMaintenance = () => {
    const [city, setCity] = useState("");
    const [ward, setWard] = useState("");
    const [issuesData, setIssuesData] = useState([]);
    const [predictedIssues, setPredictedIssues] = useState([]);
    const [assignPopup, setAssignPopup] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    const departments = [
        "Electricity Dept",
        "Road Dept",
        "Sanitation Dept",
        "Water Dept",
    ];

    // Fetch predictive data from backend
    useEffect(() => {
        setIsLoading(true);
        fetch("http://localhost:5000/api/predictive-maintenance")
            .then((res) => {
                if (!res.ok) {
                    throw new Error(`HTTP error! status: ${res.status}`);
                }
                return res.json();
            })
            .then((data) => {
                if (data.details) {
                    // Transform backend data to fit UI
                    const transformed = data.details.map((item) => {
                        const last = new Date(item.lastMaintenance);
                        const next = new Date(item.predictedFailure);
                        const daysLeft = Math.ceil(
                            (next - new Date()) / (1000 * 60 * 60 * 24)
                        );
                        return {
                            id: item.id,
                            issue: item.asset,
                            category: item.category,
                            lastOccurrence: item.lastMaintenance,
                            frequencyWeeks: item.frequencyWeeks,
                            nextOccurrence: item.predictedFailure,
                            location: item.location,
                            assignedDept: item.assignedDept || null,
                            maintenanceStart: item.maintenanceStart || null,
                            maintenanceEnd: item.maintenanceEnd || null,
                            daysLeft,
                            risk: item.risk,
                            duration: item.duration,
                            status: item.status || 'unassigned'
                        };
                    });
                    setIssuesData(transformed);
                    setPredictedIssues(transformed);
                }
            })
            .catch((err) => {
                console.error("Error fetching predictive data:", err);
                alert("Error loading predictive data. Please check if the backend server is running.");
            })
            .finally(() => {
                setIsLoading(false);
            });
    }, []);

    const handleAssign = async (index, dept, startDate, durationDays) => {
        // Validate inputs
        if (!dept) {
            alert("Please select a department");
            return;
        }
        if (!startDate) {
            alert("Please select a start date");
            return;
        }
        if (!durationDays || durationDays <= 0) {
            alert("Please enter a valid duration");
            return;
        }

        try {
            const itemToUpdate = predictedIssues[index];

            // Calculate end date
            const start = new Date(startDate);
            const end = new Date(startDate);
            end.setDate(end.getDate() + Number(durationDays));

            const updateData = {
                assignedDept: dept,
                maintenanceStart: start.toISOString().slice(0, 10),
                maintenanceEnd: end.toISOString().slice(0, 10),
                status: 'assigned'
            };

            // Send update to backend first
            const response = await fetch(`http://localhost:5000/api/predictive-maintenance/${itemToUpdate.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(updateData)
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const responseData = await response.json();
            console.log("Backend response:", responseData);

            // Update local state only after successful backend update
            const newPredictions = [...predictedIssues];
            newPredictions[index] = {
                ...newPredictions[index],
                ...updateData
            };

            setPredictedIssues(newPredictions);
            setAssignPopup(null);

            alert(`Successfully assigned ${itemToUpdate.issue} to ${dept}`);

        } catch (error) {
            console.error("Error in handleAssign:", error);
            alert(`Error assigning maintenance: ${error.message}. Please try again.`);
        }
    };

    if (isLoading) {
        return (
            <div className="tasks-container">
                <div className="tasks-header">
                    <h1>Predictive Maintenance</h1>
                    <p>Loading predictive data...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="tasks-container">
            <div className="tasks-header">
                <h1>Predictive Maintenance</h1>
                <p>
                    Analyze recurring civic issues and assign preventive
                    maintenance
                </p>
            </div>

            {/* Charts & Data - Now in vertical stack layout */}
            {predictedIssues.length > 0 ? (
                <div className="dashboard-grid">
                    {/* Chart 1 - Recurring Issue Frequency (Full Width) */}
                    <div className="grid-box">
                        <h3>
                            <BarChart2 /> Recurring Issue Frequency
                        </h3>
                        <Bar
                            data={{
                                labels: issuesData.map((i) => i.issue),
                                datasets: [
                                    {
                                        label: "Frequency (weeks)",
                                        data: issuesData.map(
                                            (i) => i.frequencyWeeks
                                        ),
                                        backgroundColor:
                                            "#1e3b8ab1",
                                    },
                                ],
                            }}
                            options={{
                                responsive: true,
                                maintainAspectRatio: true,
                                plugins: {
                                    legend: {
                                        position: 'top',
                                    },
                                    title: {
                                        display: false,
                                    },
                                },
                            }}
                        />
                    </div>

                    {/* Chart 2 - Predicted Timeline with Notifications (Full Width) */}
                    <div className="grid-box line-chart-box">
                        <div className="chart-container">
                            <h3>
                                <Calendar /> Predicted Timeline (Next Occurrences)
                            </h3>
                            <Line
                                data={{
                                    labels: predictedIssues.map((i) => i.issue),
                                    datasets: [
                                        {
                                            label: "Next Occurrence Date",
                                            data: predictedIssues.map((i) =>
                                                new Date(i.nextOccurrence).getTime()
                                            ),
                                            borderColor: "#4f46e5",
                                            backgroundColor: "#4f46e5",
                                            tension: 0.4,
                                        },
                                    ],
                                }}
                                options={{
                                    responsive: true,
                                    maintainAspectRatio: false,
                                    scales: {
                                        y: {
                                            ticks: {
                                                callback: (val) => {
                                                    const date = new Date(val);
                                                    return date
                                                        .toISOString()
                                                        .slice(0, 10);
                                                },
                                            },
                                        },
                                    },
                                    plugins: {
                                        legend: {
                                            position: 'top',
                                        },
                                        title: {
                                            display: false,
                                        },
                                    },
                                }}
                            />
                        </div>

                        {/* Notifications within the same container */}
                        <div className="notifications-box">
                            <div className="notifications-header">
                                Live Updates
                            </div>
                            <div className="notifications-content">
                                <div className="scrolling-text">
                                    {predictedIssues.map((n, idx) => (
                                        <div key={idx} className="scroll-item">
                                            <strong>{n.issue}</strong> in {n.location} may need maintenance in <strong>{n.daysLeft} days</strong> (Risk: <span style={{ color: n.risk === 'high' ? '#dc2626' : n.risk === 'medium' ? '#d97706' : '#16a34a' }}>{n.risk}</span>)
                                        </div>
                                    ))}
                                    {/* Duplicate for seamless loop */}
                                    {predictedIssues.map((n, idx) => (
                                        <div key={`dup-${idx}`} className="scroll-item">
                                            <strong>{n.issue}</strong> in {n.location} may need maintenance in <strong>{n.daysLeft} days</strong> (Risk: <span style={{ color: n.risk === 'high' ? '#dc2626' : n.risk === 'medium' ? '#d97706' : '#16a34a' }}>{n.risk}</span>)
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Predicted Issues Table (Full Width) */}
                    <div className="grid-box table-box">
                        <h3>
                            <Calendar /> Predicted Next Occurrences
                        </h3>
                        <table className="predictive-table">
                            <thead>
                                <tr>
                                    <th>Issue</th>
                                    <th>Last Maintenance</th>
                                    <th>Frequency</th>
                                    <th>Next Predicted</th>
                                    <th>Risk</th>
                                    <th>Department</th>
                                    <th>Status</th>
                                    <th>Assign</th>
                                </tr>
                            </thead>
                            <tbody>
                                {predictedIssues.map((i, idx) => (
                                    <tr key={idx}>
                                        <td>{i.issue}</td>
                                        <td>{i.lastOccurrence}</td>
                                        <td>{i.frequencyWeeks}</td>
                                        <td>{i.nextOccurrence}</td>
                                        <td>
                                            <span className={`risk-badge risk-${i.risk}`}>
                                                {i.risk}
                                            </span>
                                        </td>
                                        <td>{i.assignedDept || "-"}</td>
                                        <td>
                                            <span className={`status-badge status-${i.status}`}>
                                                {i.status}
                                            </span>
                                        </td>
                                        <td>
                                            <button
                                                className="primary-button small"
                                                onClick={() =>
                                                    setAssignPopup(idx)
                                                }
                                                disabled={i.status === 'assigned'}
                                            >
                                                <User /> {i.status === 'assigned' ? 'Assigned' : 'Assign'}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                <p className="loading-text">No predictive data available.</p>
            )}

            {/* Assign Popup */}
            {assignPopup !== null && (
                <div className="assign-popup-overlay">
                    <div className="assign-popup">
                        <h3>Assign Maintenance</h3>
                        <p><strong>Asset:</strong> {predictedIssues[assignPopup]?.issue}</p>
                        <p><strong>Location:</strong> {predictedIssues[assignPopup]?.location}</p>

                        <label>Select Department:</label>
                        <select id="dept-select">
                            <option value="">Choose department...</option>
                            {departments.map((d) => (
                                <option key={d} value={d}>
                                    {d}
                                </option>
                            ))}
                        </select>

                        <label>Start Date:</label>
                        <input type="date" id="start-date" />

                        <label>Duration (days):</label>
                        <input
                            type="number"
                            id="duration"
                            placeholder="Enter duration"
                            min="1"
                            max="30"
                        />

                        <div className="popup-buttons">
                            <button
                                className="primary-button"
                                onClick={() => {
                                    const dept =
                                        document.getElementById("dept-select")
                                            .value;
                                    const start =
                                        document.getElementById("start-date")
                                            .value;
                                    const dur =
                                        document.getElementById("duration").value;
                                    handleAssign(assignPopup, dept, start, dur);
                                }}
                            >
                                Assign
                            </button>
                            <button
                                className="outline-button"
                                onClick={() => setAssignPopup(null)}
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PredictiveMaintenance;