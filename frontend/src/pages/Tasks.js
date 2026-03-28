// Tasks.js

import React, { useState, useEffect } from "react";
import {
    Eye,
    Calendar,
    User,
    MapPin,
    Clock,
    CheckCircle,
    Search,
    Filter,
    ClipboardList,
    Users,
    FileText,
    MapIcon,
} from "lucide-react";
import "./Tasks.css";

const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
        case "completed": return "green";
        case "in progress": return "orange";
        case "pending": return "red";
        default: return "gray";
    }
};

const getPriorityColor = (priority) => {
    switch (priority.toLowerCase()) {
        case "high": return "red";
        case "medium": return "orange";
        case "low": return "green";
        default: return "gray";
    }
};

const departments = [
    "Solid Waste Management Department of GCC",
    "Department of Drinking Water and Sanitation",
    "Road Construction Department",
    "Jharkhand Bijli Vitran Nigam Limited (JBVNL)",
    "Jharkhand State Disaster Management Authority",
    "Department of Police, State Government",
    "Local Block Development Office (BDO)",
    "Jharkhand State Highways Authority and Road Construction Department",
    "Rural Development Department Special Division",
    "Rural Engineering Organization (REO)",
    "Public Works"
];
const roles = ["Manager", "Supervisor", "Worker", "Inspector"];
const priorities = ["High", "Medium", "Low"];
const statuses = ["Pending", "In Progress", "Completed"];

const TaskManagement = () => {
    const [tasks, setTasks] = useState([]);
    const [selectedTask, setSelectedTask] = useState(null);
    const [selectedGroup, setSelectedGroup] = useState(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [activeTab, setActiveTab] = useState("tasks");
    const [groupFilter, setGroupFilter] = useState("all");
    const [loading, setLoading] = useState(false);

    // Modals
    const [showReassignModal, setShowReassignModal] = useState(false);
    const [reassignDepartment, setReassignDepartment] = useState("");
    const [reassignRole, setReassignRole] = useState("");
    const [assignedTo, setAssignedTo] = useState("");
    const [assignedDate, setAssignedDate] = useState("");
    const [estimatedCompletion, setEstimatedCompletion] = useState("");
    const [deadline, setDeadline] = useState("");

    const [showProgressModal, setShowProgressModal] = useState(false);
    const [populationAffected, setPopulationAffected] = useState(0);
    const [priority, setPriority] = useState("");
    const [status, setStatus] = useState("");
    const [progressValue, setProgressValue] = useState(0);

    const fetchTasks = () => {
        setLoading(true);
        fetch("http://localhost:5000/api/issues")
            .then(res => res.json())
            .then(data => {
                setTasks(data);
                setLoading(false);
            })
            .catch(err => {
                console.error("Error loading issues:", err);
                setLoading(false);
            });
    };

    useEffect(() => {
        fetchTasks();
    }, []);

    const filteredTasks = tasks.filter(
        task =>
            task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            task.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
            task.location.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Group similar issues for the grouped issues tab
    const groupedIssues = (() => {
        const groups = {};

        tasks.forEach(task => {
            const title = task.title.toLowerCase();
            let category = 'Other';
            let type = 'other';

            if (title.includes('pothole') || title.includes('road') || title.includes('street repair')) {
                category = 'Road & Infrastructure';
                type = 'pothole';
            } else if (title.includes('light') || title.includes('lamp') || title.includes('streetlight')) {
                category = 'Street Lighting';
                type = 'streetlight-outage';
            } else if (title.includes('water') || title.includes('leak') || title.includes('supply') || title.includes('handpump') || title.includes('tank')) {
                category = 'Water Supply';
                type = 'water-leak';
            } else if (title.includes('garbage') || title.includes('waste') || title.includes('cleaning')) {
                category = 'Sanitation & Waste';
                type = 'garbage';
            } else if (title.includes('drain') || title.includes('sewer') || title.includes('overflow') || title.includes('flood')) {
                category = 'Drainage System';
                type = 'drainage';
            } else if (title.includes('traffic') || title.includes('signal') || title.includes('crossing')) {
                category = 'Traffic Management';
                type = 'traffic';
            } else if (title.includes('power') || title.includes('transformer') || title.includes('outage')) {
                category = 'Power Supply';
                type = 'power';
            } else {
                category = task.department + ' Issues';
                type = task.department.toLowerCase().replace(/\s+/g, '-');
            }

            const groupKey = `${type}-${task.department}`;

            if (!groups[groupKey]) {
                groups[groupKey] = {
                    id: `group-${groupKey}`,
                    type: type,
                    location: category,
                    primaryLocation: 'Multiple Locations',
                    severity: 'medium',
                    department: task.department,
                    reportCount: 0,
                    affectedPopulation: 0,
                    completionProgress: 0,
                    estimatedCompletion: 'TBD',
                    recentReports: [],
                    description: `Multiple ${category.toLowerCase()} issues reported across various locations`,
                    category: category,
                    issues: []
                };
            }

            groups[groupKey].reportCount++;
            groups[groupKey].affectedPopulation += task.populationAffected || 0;
            groups[groupKey].issues.push(task);

            // Add to recent reports (limit to last 5)
            if (groups[groupKey].recentReports.length < 5) {
                groups[groupKey].recentReports.push({
                    id: task.id,
                    location: task.location,
                    reportedAt: (() => {
                        const times = ['T09:30:00', 'T14:15:00', 'T11:45:00', 'T16:20:00', 'T08:00:00'];
                        const timeIndex = (task.id - 1) % times.length;
                        return task.reportedDate + times[timeIndex];
                    })(),
                    reporter: `Citizen ${task.id}`
                });
            }

            // Calculate completion progress
            const completedCount = groups[groupKey].issues.filter(i =>
                i.status.toLowerCase() === 'completed'
            ).length;
            groups[groupKey].completionProgress = Math.round(
                (completedCount / groups[groupKey].reportCount) * 100
            );

            // Determine severity based on count and priority
            const highPriorityCount = groups[groupKey].issues.filter(i =>
                i.priority.toLowerCase() === 'high'
            ).length;

            if (highPriorityCount > 0 || groups[groupKey].reportCount >= 3) {
                groups[groupKey].severity = 'high';
            } else if (groups[groupKey].reportCount >= 2) {
                groups[groupKey].severity = 'medium';
            } else {
                groups[groupKey].severity = 'low';
            }

            // Set primary location to most common location
            const locationCounts = {};
            groups[groupKey].issues.forEach(issue => {
                const loc = issue.location.split(',')[0].trim();
                locationCounts[loc] = (locationCounts[loc] || 0) + 1;
            });

            const mostCommonLocation = Object.entries(locationCounts)
                .sort(([, a], [, b]) => b - a)[0];

            if (mostCommonLocation) {
                groups[groupKey].primaryLocation = mostCommonLocation[0];
            }

            // Estimate completion based on progress
            if (groups[groupKey].completionProgress === 100) {
                groups[groupKey].estimatedCompletion = 'Completed';
            } else {
                const avgProgress = groups[groupKey].issues.reduce((sum, issue) =>
                    sum + (issue.progress || 0), 0) / groups[groupKey].reportCount;

                if (avgProgress > 75) {
                    groups[groupKey].estimatedCompletion = '2025-01-22';
                } else if (avgProgress > 50) {
                    groups[groupKey].estimatedCompletion = '2025-12-26';
                } else {
                    groups[groupKey].estimatedCompletion = '2025-12-20';
                }
            }
        });

        return Object.values(groups).filter(group => group.reportCount > 1);
    })();

    const handleReassignSubmit = async () => {
        if (!selectedTask) return;

        setLoading(true);
        const currentTask = tasks.find(t => t.id === selectedTask);

        const updatedTask = {
            ...currentTask,
            department: reassignDepartment || currentTask.department,
            assignedRole: reassignRole || currentTask.assignedRole,
            assignedTo: assignedTo || currentTask.assignedTo,
            assignedDate: assignedDate || currentTask.assignedDate,
            estimatedCompletion: estimatedCompletion || currentTask.estimatedCompletion,
            deadline: deadline || currentTask.deadline
        };

        try {
            const response = await fetch(`http://localhost:5000/api/issues/${selectedTask}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updatedTask),
            });

            if (response.ok) {
                const result = await response.json();
                console.log("Task updated successfully:", result);

                setTasks(prevTasks =>
                    prevTasks.map(task =>
                        task.id === selectedTask ? updatedTask : task
                    )
                );

                setShowReassignModal(false);

                setReassignDepartment("");
                setReassignRole("");
                setAssignedTo("");
                setAssignedDate("");
                setEstimatedCompletion("");
                setDeadline("");

            } else {
                console.error("Failed to update task");
                alert("Failed to update task. Please try again.");
            }
        } catch (err) {
            console.error("Error updating task:", err);
            alert("Error updating task. Please check your connection.");
        }

        setLoading(false);
    };

    const handleProgressSubmit = async () => {
        if (!selectedTask) return;

        setLoading(true);
        const currentTask = tasks.find(t => t.id === selectedTask);

        const updatedTask = {
            ...currentTask,
            populationAffected: populationAffected || currentTask.populationAffected,
            priority: priority || currentTask.priority,
            status: status || currentTask.status,
            progress: progressValue !== undefined ? progressValue : currentTask.progress
        };

        try {
            const response = await fetch(`http://localhost:5000/api/issues/${selectedTask}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updatedTask),
            });

            if (response.ok) {
                const result = await response.json();
                console.log("Task progress updated successfully:", result);

                setTasks(prevTasks =>
                    prevTasks.map(task =>
                        task.id === selectedTask ? updatedTask : task
                    )
                );

                setShowProgressModal(false);

                setPopulationAffected(0);
                setPriority("");
                setStatus("");
                setProgressValue(0);

            } else {
                console.error("Failed to update task progress");
                alert("Failed to update task progress. Please try again.");
            }
        } catch (err) {
            console.error("Error updating task progress:", err);
            alert("Error updating task progress. Please check your connection.");
        }

        setLoading(false);
    };

    return (
        <div className="tasks-container">
            {/* Header */}
            <div className="tasks-header">
                <h1>Civic Admin Dashboard</h1>
                <p>Assign, track and monitor civic issue resolution tasks</p>
            </div>

            {/* Buttons */}
            <div className="task-buttons">
                <button className="outline-button" disabled={loading}>
                    <Filter /> Filter Tasks
                </button>
                <button className="primary-button" disabled={loading}>
                    <ClipboardList /> Create Task
                </button>
            </div>

            {/* Search */}
            <div className="search-bar">
                <Search />
                <input
                    type="text"
                    placeholder="Search tasks by title, department, or location..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    disabled={loading}
                />
            </div>

            {/* Tabs */}
            <div className="tabs">
                <button
                    className={activeTab === "tasks" ? "active" : ""}
                    onClick={() => setActiveTab("tasks")}
                    disabled={loading}
                >
                    Task List & Details
                </button>
                <button
                    className={activeTab === "updates" ? "active" : ""}
                    onClick={() => setActiveTab("updates")}
                    disabled={loading}
                >
                    Status Updates
                </button>
                <button
                    className={activeTab === "grouped" ? "active" : ""}
                    onClick={() => setActiveTab("grouped")}
                    disabled={loading}
                >
                    Grouped Issues
                </button>
            </div>

            {loading && <div className="loading-indicator">Updating data...</div>}

            {activeTab === "tasks" && (
                <div className="tasks-content">
                    {/* Task List */}
                    <div className="task-list">
                        <h3>Active Tasks ({filteredTasks.length})</h3>
                        {filteredTasks.map(task => (
                            <div
                                key={task.id}
                                className={`task-card ${selectedTask === task.id ? "selected" : ""}`}
                                onClick={() => setSelectedTask(task.id)}
                            >
                                <p className="task-title">{task.title}</p>
                                <small>{task.department}</small>
                                <div className="badge-container">
                                    <span
                                        className="badge"
                                        style={{ backgroundColor: getStatusColor(task.status) }}
                                    >
                                        {task.status}
                                    </span>
                                    <span
                                        className="badge"
                                        style={{ backgroundColor: getPriorityColor(task.priority) }}
                                    >
                                        {task.priority} Priority
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Task Details */}
                    <div className="task-details">
                        {selectedTask ? (() => {
                            const task = tasks.find(t => t.id === selectedTask);
                            if (!task) return null;
                            return (
                                <>
                                    <h3><Eye /> Task Details</h3>
                                    <div className="task-image-container">
                                        {task.image && task.image !== "https://via.placeholder.com/400" ? (
                                            <img
                                                src={task.image ? `http://localhost:5000${encodeURI(task.image)}` : null}
                                                alt={task.title}
                                                className="task-image"
                                                onError={(e) => {
                                                    e.target.style.display = 'none';
                                                    e.target.nextSibling.style.display = 'flex';
                                                }}
                                            />
                                        ) : null}
                                        <div
                                            className="no-image-placeholder"
                                            style={{
                                                display: (!task.image || task.image === "https://via.placeholder.com/400") ? 'flex' : 'none'
                                            }}
                                        >
                                            <Eye size={32} />
                                            <span>No Image Available</span>
                                        </div>
                                    </div>
                                    <h4>{task.title}</h4>
                                    <p>{task.description}</p>

                                    <p>
                                        <MapPin /> {task.location} | <User /> Assigned to: {task.assignedTo || task.assignedRole || "Not Assigned"}
                                    </p>
                                    <p>
                                        <Calendar /> Reported: {task.reportedDate} | Deadline: {task.deadline || "Not Set"}
                                    </p>

                                    <div className="badge-container">
                                        <span
                                            className="badge"
                                            style={{ backgroundColor: getPriorityColor(task.priority) }}
                                        >
                                            {task.priority} Priority
                                        </span>
                                        <span
                                            className="badge"
                                            style={{ backgroundColor: getStatusColor(task.status) }}
                                        >
                                            {task.status}
                                        </span>
                                    </div>

                                    <div className="progress-bar">
                                        <div
                                            className="progress"
                                            style={{ width: `${task.progress || 0}%` }}
                                        ></div>
                                    </div>
                                    <p>{task.progress || 0}% Complete</p>
                                    <p>Department: {task.department}</p>
                                    <p>Predicted Affected: {task.populationAffected || "N/A"}</p>
                                    <p>Estimated Completion: {task.estimatedCompletion || "N/A"}</p>

                                    <div className="action-buttons">
                                        <button
                                            className="primary-button"
                                            onClick={() => {
                                                setProgressValue(task.progress || 0);
                                                setPopulationAffected(task.populationAffected || 0);
                                                setPriority(task.priority || "");
                                                setStatus(task.status || "");
                                                setShowProgressModal(true);
                                            }}
                                            disabled={loading}
                                        >
                                            <CheckCircle /> Update Progress
                                        </button>
                                        <button
                                            className="outline-button"
                                            onClick={() => {
                                                setReassignDepartment(task.department || "");
                                                setReassignRole(task.assignedRole || "");
                                                setAssignedTo(task.assignedTo || "");
                                                setAssignedDate(task.assignedDate || "");
                                                setEstimatedCompletion(task.estimatedCompletion || "");
                                                setDeadline(task.deadline || "");
                                                setShowReassignModal(true);
                                            }}
                                            disabled={loading}
                                        >
                                            <User /> Reassign
                                        </button>
                                    </div>
                                </>
                            );
                        })() : (
                            <div className="no-task-selected">
                                <Eye />
                                <p>Select a task from the list to view details</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {activeTab === "updates" && (
                <div className="status-updates">
                    <h3><Clock /> Recent Status Updates</h3>
                    <p>Status updates can be linked to tasks dynamically. (Placeholder)</p>
                </div>
            )}

            {activeTab === "grouped" && (
                <div>
                    {/* Filter Controls */}
                    <div className="grouped-filter-controls">
                        <div className="filter-header">
                            <Filter />
                            <span>Filter by:</span>
                        </div>

                        <div className="filter-buttons">
                            <select
                                value={groupFilter}
                                onChange={(e) => setGroupFilter(e.target.value)}
                                className="filter-select"
                            >
                                <option value="all">All Categories</option>
                                <option value="Road & Infrastructure">Road & Infrastructure</option>
                                <option value="Street Lighting">Street Lighting</option>
                                <option value="Water Supply">Water Supply</option>
                                <option value="Sanitation & Waste">Sanitation & Waste</option>
                                <option value="Drainage System">Drainage System</option>
                                <option value="Traffic Management">Traffic Management</option>
                                <option value="Power Supply">Power Supply</option>
                            </select>

                            <button
                                onClick={() => setGroupFilter('highest-count')}
                                className={`filter-button ${groupFilter === 'highest-count' ? 'active' : ''}`}
                            >
                                Highest Count
                            </button>

                            <button
                                onClick={() => setGroupFilter('recent')}
                                className={`filter-button ${groupFilter === 'recent' ? 'active' : ''}`}
                            >
                                Recent
                            </button>
                        </div>
                    </div>

                    <div className="tasks-content">
                        {/* Grouped Issues List */}
                        <div className="task-list">
                            <h3>
                                Grouped Issues ({groupedIssues.filter(group =>
                                    groupFilter === 'all' ||
                                    groupFilter === 'highest-count' ||
                                    groupFilter === 'recent' ||
                                    group.category === groupFilter
                                ).length})
                            </h3>

                            {groupedIssues
                                .filter(group => {
                                    if (groupFilter === 'all') return true;
                                    if (groupFilter === 'highest-count') return true;
                                    if (groupFilter === 'recent') return true;
                                    return group.category === groupFilter;
                                })
                                .sort((a, b) => {
                                    if (groupFilter === 'highest-count') return b.reportCount - a.reportCount;
                                    if (groupFilter === 'recent') {
                                        const aRecent = Math.max(...a.recentReports.map(r => new Date(r.reportedAt).getTime()));
                                        const bRecent = Math.max(...b.recentReports.map(r => new Date(r.reportedAt).getTime()));
                                        return bRecent - aRecent;
                                    }
                                    return b.reportCount - a.reportCount;
                                })
                                .map((group) => (
                                    <div
                                        key={group.id}
                                        className={`task-card grouped-card ${selectedGroup?.id === group.id ? "selected" : ""}`}
                                        onClick={() => setSelectedGroup(group)}
                                    >
                                        <p className="task-title">
                                            {group.type.replace('-', ' ').toUpperCase()} - {group.location}
                                        </p>
                                        <small>{group.department}</small>

                                        <div className="grouped-stats">
                                            <div className="stat-item">
                                                <FileText size={14} />
                                                <span>Reports: {group.reportCount}</span>
                                            </div>
                                            <div className="stat-item">
                                                <Users size={14} />
                                                <span>{group.affectedPopulation} affected</span>
                                            </div>
                                        </div>

                                        <div className="progress-bar">
                                            <div
                                                className="progress"
                                                style={{ width: `${group.completionProgress}%` }}
                                            ></div>
                                        </div>
                                        <p>{group.completionProgress}% Complete</p>

                                        <div className="badge-container">
                                            <span
                                                className="badge"
                                                style={{ backgroundColor: getPriorityColor(group.severity) }}
                                            >
                                                {group.severity} Priority
                                            </span>
                                        </div>
                                    </div>
                                ))}
                        </div>

                        {/* Group Details Panel */}
                        <div className="task-details">
                            {selectedGroup ? (
                                <>
                                    {/* Header Section */}
                                    <div className="group-header">
                                        <h3>{selectedGroup.category} - {selectedGroup.primaryLocation}</h3>
                                        <p>{selectedGroup.description}</p>
                                        <div className="header-badges">
                                            <span
                                                className={`priority-badge ${selectedGroup.severity}`}
                                            >
                                                {selectedGroup.severity}
                                            </span>
                                            <span className="department-badge">
                                                {selectedGroup.department}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Similar Issues Counter */}
                                    <div className="similar-issues-counter">
                                        <div className="counter-header">
                                            <FileText />
                                            <div>
                                                <h5>Similar Issues Reported</h5>
                                                <small>Based on location and issue type</small>
                                            </div>
                                        </div>
                                        <div className="counter-value">
                                            <div className="count">{selectedGroup.reportCount}</div>
                                            <div className="label">total reports</div>
                                        </div>
                                    </div>

                                    {/* Enhanced Details Grid */}
                                    <div className="enhanced-details-grid">
                                        <div className="detail-column">
                                            <h5>Location Information</h5>
                                            <div className="detail-item">
                                                <MapPin />
                                                <span>{selectedGroup.primaryLocation}</span>
                                            </div>
                                            <div className="detail-item">
                                                <MapIcon />
                                                <span>
                                                    Coords: {(() => {
                                                        const firstIssue = selectedGroup.issues[0];
                                                        return `${firstIssue?.lat?.toFixed(4) || '0.0000'}, ${firstIssue?.lng?.toFixed(4) || '0.0000'}`;
                                                    })()}
                                                </span>
                                            </div>
                                            <div className="detail-item">
                                                <Users />
                                                <span>Affected Population: {selectedGroup.affectedPopulation}</span>
                                            </div>
                                        </div>

                                        <div className="detail-column">
                                            <h5>Department & Progress</h5>
                                            <div className="detail-item">
                                                <User />
                                                <span>Department: {selectedGroup.department}</span>
                                            </div>
                                            <div className="detail-item">
                                                <Calendar />
                                                <span>Est. Completion: {selectedGroup.estimatedCompletion}</span>
                                            </div>
                                            <div className="detail-item">
                                                <CheckCircle />
                                                <span>Progress: {selectedGroup.completionProgress}%</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Enhanced Progress Section */}
                                    <div className="enhanced-progress-section">
                                        <div className="progress-header">
                                            <span>Overall Completion Progress</span>
                                            <span className="progress-percentage">
                                                {selectedGroup.completionProgress}%
                                            </span>
                                        </div>
                                        <div className="progress-bar-enhanced">
                                            <div
                                                className={`progress ${selectedGroup.completionProgress >= 80 ? 'completed' :
                                                    selectedGroup.completionProgress >= 50 ? 'in-progress' :
                                                        selectedGroup.completionProgress >= 25 ? 'started' : 'pending'
                                                    }`}
                                                style={{ width: `${selectedGroup.completionProgress}%` }}
                                            ></div>
                                        </div>
                                    </div>

                                    {/* Enhanced Reports Section */}
                                    <div className="enhanced-reports-section">
                                        <h5>Recent Reports ({selectedGroup.recentReports.length})</h5>
                                        <div className="reports-grid">
                                            {selectedGroup.recentReports.map((report) => (
                                                <div key={report.id} className="enhanced-report-item">
                                                    <div className="report-info">
                                                        <div className="reporter-name">{report.reporter}</div>
                                                        <div className="report-date">
                                                            {new Date(report.reportedAt).toLocaleDateString('en-IN', {
                                                                month: 'numeric',
                                                                day: 'numeric',
                                                                year: 'numeric',
                                                                hour: 'numeric',
                                                                minute: '2-digit',
                                                                hour12: true
                                                            })}
                                                        </div>
                                                    </div>
                                                    <div className="report-location-enhanced">
                                                        <MapPin size={12} />
                                                        <span>{report.location}</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <div className="no-task-selected">
                                    <Users />
                                    <p>Select a grouped issue to view detailed information</p>
                                    <small>Groups show similar issues reported in the same area</small>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Reassign Modal */}
            {showReassignModal && (
                <div className="reassign-modal-overlay" onClick={() => setShowReassignModal(false)}>
                    <div className="reassign-modal" onClick={(e) => e.stopPropagation()}>
                        <h3>Reassign Task</h3>

                        <label>Department</label>
                        <select
                            value={reassignDepartment}
                            onChange={(e) => setReassignDepartment(e.target.value)}
                        >
                            <option value="">Select Department</option>
                            {departments.map(dep => <option key={dep} value={dep}>{dep}</option>)}
                        </select>

                        <label>Role</label>
                        <select
                            value={reassignRole}
                            onChange={(e) => setReassignRole(e.target.value)}
                        >
                            <option value="">Select Role</option>
                            {roles.map(role => <option key={role} value={role}>{role}</option>)}
                        </select>

                        <label>Assigned To</label>
                        <input
                            type="text"
                            value={assignedTo}
                            onChange={(e) => setAssignedTo(e.target.value)}
                            placeholder="Enter person's name"
                        />

                        <label>Assigned Date</label>
                        <input
                            type="date"
                            value={assignedDate}
                            onChange={(e) => setAssignedDate(e.target.value)}
                        />

                        <label>Estimated Completion</label>
                        <input
                            type="date"
                            value={estimatedCompletion}
                            onChange={(e) => setEstimatedCompletion(e.target.value)}
                        />

                        <label>Deadline</label>
                        <input
                            type="date"
                            value={deadline}
                            onChange={(e) => setDeadline(e.target.value)}
                        />

                        <div className="modal-buttons">
                            <button
                                className="primary-button"
                                onClick={handleReassignSubmit}
                                disabled={loading}
                            >
                                {loading ? "Saving..." : "Save"}
                            </button>
                            <button
                                className="outline-button"
                                onClick={() => setShowReassignModal(false)}
                                disabled={loading}
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Progress Modal */}
            {showProgressModal && (
                <div className="reassign-modal-overlay" onClick={() => setShowProgressModal(false)}>
                    <div className="reassign-modal" onClick={(e) => e.stopPropagation()}>
                        <h3>Update Progress</h3>

                        <label>Population Affected</label>
                        <input
                            type="number"
                            value={populationAffected}
                            onChange={(e) => setPopulationAffected(Number(e.target.value))}
                            min="0"
                        />

                        <label>Priority</label>
                        <select
                            value={priority}
                            onChange={(e) => setPriority(e.target.value)}
                        >
                            <option value="">Select Priority</option>
                            {priorities.map(p => <option key={p} value={p}>{p}</option>)}
                        </select>

                        <label>Status</label>
                        <select
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                        >
                            <option value="">Select Status</option>
                            {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>

                        <label>Progress (%)</label>
                        <input
                            type="number"
                            min="0"
                            max="100"
                            value={progressValue}
                            onChange={(e) => setProgressValue(Number(e.target.value))}
                        />

                        <div className="modal-buttons">
                            <button
                                className="primary-button"
                                onClick={handleProgressSubmit}
                                disabled={loading}
                            >
                                {loading ? "Saving..." : "Save"}
                            </button>
                            <button
                                className="outline-button"
                                onClick={() => setShowProgressModal(false)}
                                disabled={loading}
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

export default TaskManagement;