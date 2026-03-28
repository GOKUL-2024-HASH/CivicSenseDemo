// Dashboard.js

import React, { useEffect, useState, useMemo } from "react";
import { GoogleMap, Marker, InfoWindow, HeatmapLayer, MarkerClusterer, useLoadScript } from "@react-google-maps/api";
import "./Dashboard.css";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { MapIcon, MapPin, FilterIcon, Mic2Icon, CameraIcon, MicOff, ChartBarIcon, CheckCircle2Icon, TimerIcon, Calendar1Icon } from "lucide-react";
import { mockIssues, mockDepartmentPerformance } from "../data/demoData";

const COLORS = ["#1e3a8a", "#e63946", "#ff9f1c", "#2a9d8f", "#457b9d"];

const mapContainerStyle = {
    width: "100%",
    height: "500px",
};

const center = {
    lat: 23.6102,
    lng: 85.2799
};

const indiaBounds = {
    north: 37.6,   // Jammu & Kashmir (north)
    south: 6.7,    // Kanyakumari / Nicobar (south)
    west: 68.1,    // Gujarat border (west)
    east: 97.4     // Arunachal Pradesh (east)
};

const departments = ["Sanitation", "Roads", "Electricity", "Water Supply", "Parks", "Public Works", "Traffic", "Urban Development", "Forest", "Environment", "Animal Control", "Education", "Fire Safety", "Electrical"];
const roles = ["Manager", "Supervisor", "Worker", "Inspector"];
const priorities = ["High", "Medium", "Low"];
const statuses = ["Pending", "In Progress", "Completed"];

function Dashboard() {
    const [issues, setIssues] = useState([]);
    const [activePill, setActivePill] = useState("all");
    const [departmentArray, setDepartmentArray] = useState([]);
    const [selectedCluster, setSelectedCluster] = useState(null);
    const [activeTab, setActiveTab] = useState("map");
    const [search, setSearch] = useState("");
    const [filters, setFilters] = useState({
        area: "All",
        department: "All",
        priority: "All",
        status: "All",
        sort: "Newest First",
    });

    // Modals for update functionality
    const [showReassignModal, setShowReassignModal] = useState(false);
    const [showProgressModal, setShowProgressModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedIssueId, setSelectedIssueId] = useState(null);
    const [selectedIssue, setSelectedIssue] = useState(null);

    // Reassign modal states
    const [reassignDepartment, setReassignDepartment] = useState("");
    const [reassignRole, setReassignRole] = useState("");
    const [assignedTo, setAssignedTo] = useState("");
    const [assignedDate, setAssignedDate] = useState("");
    const [estimatedCompletion, setEstimatedCompletion] = useState("");
    const [deadline, setDeadline] = useState("");

    // Progress modal states
    const [populationAffected, setPopulationAffected] = useState(0);
    const [priority, setPriority] = useState("");
    const [status, setStatus] = useState("");
    const [progressValue, setProgressValue] = useState(0);

    // Helper to get color based on priority
    const getPriorityColor = (priority) => {
        switch (priority.toLowerCase()) {
            case "high":
                return "#e63946"; // red
            case "medium":
                return "#ff9f1c"; // orange
            case "low":
                return "#2a9d8f"; // green
            default:
                return "#457b9d"; // blue
        }
    };

    // Compute summary dynamically
    const [summary, setSummary] = useState({
        totalComplaints: 0,
        allTimeComplaintsPercent: 0,
        resolvedIssues: 0,
        resolvedChange: 0,
        pendingIssues: 0,
        pendingChange: 0,
        slaBreaches: 0,
        slaChange: 0,
    });

    const { isLoaded } = useLoadScript({
        googleMapsApiKey: "AIzaSyD-wPLbXWcMaFdC7fu2TicWfsoIjUtUeO0", // 🔑 Replace with your real key
        libraries: ["visualization"],
    });

    // Fetch issues from backend
    // Fetch issues from backend
    useEffect(() => {
        // Using mock data for demo purposes
        const data = mockIssues;
        const normalized = data.map((i) => ({
            ...i,
            status: i.status?.trim().toLowerCase(),
            priority: i.priority?.trim().toLowerCase(),
            reportedDate: i.reportedDate ? new Date(i.reportedDate) : new Date(),
            date: i.reportedDate ? new Date(i.reportedDate).toLocaleDateString() : "",
            deadline: i.deadline ? new Date(i.deadline) : null,
        }));
        setIssues(normalized);

        /* Original fetch code preserved below
        fetch("http://localhost:5000/issues")
            .then((res) => res.json())
            .then((data) => {
                // Normalize issues
                const normalized = data.map((i) => ({
                    ...i,
                    status: i.status?.trim().toLowerCase(),
                    priority: i.priority?.trim().toLowerCase(),
                    reportedDate: i.reportedDate ? new Date(i.reportedDate) : new Date(),
                    date: i.reportedDate ? new Date(i.reportedDate).toLocaleDateString() : "",
                    deadline: i.deadline ? new Date(i.deadline) : null,
                }));
                setIssues(normalized);
            })
            .catch((err) => console.error("Error fetching issues:", err));
        */
    }, []);

    useEffect(() => {
        // Using mock data for demo purposes
        setDepartmentArray(mockDepartmentPerformance);

        /* Original fetch code
        fetch("http://localhost:5000/api/department-performance")
            .then(res => res.json())
            .then(data => setDepartmentArray(data))
            .catch(err => console.error("Error fetching department performance:", err));
        */
    }, []);

    useEffect(() => {
        if (!issues.length) return;

        const now = new Date();
        const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

        const getCount = (filterFn, start, end = now) =>
            issues.filter(i => i.reportedDate >= start && i.reportedDate <= end && filterFn(i)).length;

        const totalThisMonth = getCount(() => true, startOfThisMonth);
        const totalLastMonth = getCount(() => true, startOfLastMonth, endOfLastMonth);
        const resolvedThisMonth = getCount(i => i.status === "completed", startOfThisMonth);
        const resolvedLastMonth = getCount(i => i.status === "completed", startOfLastMonth, endOfLastMonth);
        const pendingThisMonth = getCount(i => i.status === "pending", startOfThisMonth);
        const pendingLastMonth = getCount(i => i.status === "pending", startOfLastMonth, endOfLastMonth);
        const slaThisMonth = getCount(
            i => i.deadline && i.status !== "completed" && new Date() > i.deadline,
            startOfThisMonth
        );
        const slaLastMonth = getCount(
            i => i.deadline && i.status !== "completed" && new Date() > i.deadline,
            startOfLastMonth,
            endOfLastMonth
        );

        const calcPercent = (current, previous) =>
            (previous === 0 ? "—" : ((current - previous) / previous * 100).toFixed(0));

        setSummary({
            totalComplaints: totalThisMonth,
            allTimeComplaintsPercent: calcPercent(totalThisMonth, totalLastMonth),
            resolvedIssues: resolvedThisMonth,
            resolvedChange: calcPercent(resolvedThisMonth, resolvedLastMonth),
            pendingIssues: pendingThisMonth,
            pendingChange: calcPercent(pendingThisMonth, pendingLastMonth),
            slaBreaches: slaThisMonth,
            slaChange: calcPercent(slaThisMonth, slaLastMonth),
        });
    }, [issues]);

    const handleReassignSubmit = async () => {
        if (!selectedIssueId) return;

        const currentIssue = issues.find(i => i.id === selectedIssueId);
        if (!currentIssue) return;

        const updatedIssue = {
            ...currentIssue,
            department: reassignDepartment || currentIssue.department,
            assignedRole: reassignRole || currentIssue.assignedRole,
            assignedTo: assignedTo || currentIssue.assignedTo,
            assignedDate: assignedDate || currentIssue.assignedDate,
            estimatedCompletion: estimatedCompletion || currentIssue.estimatedCompletion,
            deadline: deadline || currentIssue.deadline
        };

        try {
            const response = await fetch(`http://localhost:5000/api/issues/${selectedIssueId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updatedIssue),
            });

            if (response.ok) {
                setIssues(prevIssues =>
                    prevIssues.map(issue =>
                        issue.id === selectedIssueId ? updatedIssue : issue
                    )
                );
                setShowReassignModal(false);
                // Reset form
                setReassignDepartment("");
                setReassignRole("");
                setAssignedTo("");
                setAssignedDate("");
                setEstimatedCompletion("");
                setDeadline("");
            } else {
                alert("Failed to update issue. Please try again.");
            }
        } catch (err) {
            console.error("Error updating issue:", err);
            alert("Error updating issue. Please check your connection.");
        }
    };

    const handleProgressSubmit = async () => {
        if (!selectedIssueId) return;

        const currentIssue = issues.find(i => i.id === selectedIssueId);
        if (!currentIssue) return;

        const updatedIssue = {
            ...currentIssue,
            populationAffected: populationAffected || currentIssue.populationAffected,
            priority: priority || currentIssue.priority,
            status: status || currentIssue.status,
            progress: progressValue !== undefined ? progressValue : currentIssue.progress
        };

        try {
            const response = await fetch(`http://localhost:5000/api/issues/${selectedIssueId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updatedIssue),
            });

            if (response.ok) {
                setIssues(prevIssues =>
                    prevIssues.map(issue =>
                        issue.id === selectedIssueId ? updatedIssue : issue
                    )
                );
                setShowProgressModal(false);
                // Reset form
                setPopulationAffected(0);
                setPriority("");
                setStatus("");
                setProgressValue(0);
            } else {
                alert("Failed to update issue progress. Please try again.");
            }
        } catch (err) {
            console.error("Error updating issue progress:", err);
            alert("Error updating issue progress. Please check your connection.");
        }
    };

    // Heatmap data
    const heatmapData = isLoaded
        ? issues.filter(i => i.lat && i.lng).map(i => new window.google.maps.LatLng(i.lat, i.lng))
        : [];

    // Dropdown options
    const areas = useMemo(() => ["All", ...new Set(issues.map((i) => i.area || ""))], [issues]);
    const departmentOptions = useMemo(() => ["All", ...new Set(issues.map((i) => i.department || ""))], [issues]);
    const priorityOptions = useMemo(() => ["All", ...new Set(issues.map((i) => i.priority || ""))], [issues]);
    const statusOptions = useMemo(() => ["All", ...new Set(issues.map((i) => i.status || ""))], [issues]);

    const statusMap = {
        "pending": "pending",
        "in-progress": "in progress",
        "completed": "completed"
    };

    // Filter + Search issues
    const filteredIssues = issues.filter((i) => {
        return (
            (filters.area === "All" || i.area === filters.area) &&
            (filters.department === "All" || i.department === filters.department) &&
            (filters.priority === "All" || i.priority === filters.priority) &&
            (filters.status === "All" || i.status === filters.status) &&
            (search === "" ||
                i.title?.toLowerCase().includes(search.toLowerCase()) ||
                i.department?.toLowerCase().includes(search.toLowerCase()))
        );
    });

    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const weeklyTrends = weekdays.map((day) => ({
        day,
        count: issues.filter(
            (i) => new Date(i.reportedDate).getDay() === weekdays.indexOf(day)
        ).length,
    }));

    // filter logic before rendering cards
    const pillFilteredIssues = useMemo(() => {
        if (activePill === "all") return filteredIssues;
        if (activePill === "overdue") {
            return filteredIssues.filter(
                (i) => i.deadline && i.status !== "completed" && new Date() > new Date(i.deadline)
            );
        }
        return filteredIssues.filter(i => i.status === statusMap[activePill]);
    }, [activePill, filteredIssues]);

    const sortedFilteredIssues = useMemo(() => {
        const filtered = [...pillFilteredIssues]; // clone array to avoid mutation
        if (filters.sort === "Newest First") {
            return filtered.sort((a, b) => b.reportedDate - a.reportedDate);
        } else if (filters.sort === "Oldest First") {
            return filtered.sort((a, b) => a.reportedDate - b.reportedDate);
        }
        return filtered;
    }, [pillFilteredIssues, filters.sort]);

    // Complaint Types Distribution (grouped by department)
    const complaintTypes = (() => {
        const grouped = {
            "Road Maintenance": 0,
            "Electrical": 0,
            "Water & Sewer": 0,
            "Public Works": 0,
            "Parks & Recreation": 0,
        };

        issues.forEach((i) => {
            const title = i.title?.toLowerCase() || "";
            if (
                title.includes("pothole") ||
                title.includes("road") ||
                title.includes("footpath") ||
                title.includes("bridge")
            ) {
                grouped["Road Maintenance"]++;
            } else if (
                title.includes("streetlight") ||
                title.includes("power") ||
                title.includes("transformer") ||
                title.includes("signal")
            ) {
                grouped["Electrical"]++;
            } else if (
                title.includes("water") ||
                title.includes("drain") ||
                title.includes("sewer") ||
                title.includes("handpump") ||
                title.includes("tank")
            ) {
                grouped["Water & Sewer"]++;
            } else if (
                title.includes("garbage") ||
                title.includes("flood") ||
                title.includes("encroachment") ||
                title.includes("culvert") ||
                title.includes("school")
            ) {
                grouped["Public Works"]++;
            } else {
                grouped["Parks & Recreation"]++;
            }
        });

        return Object.entries(grouped).map(([name, value]) => ({ name, value }));
    })();

    // Recent Complaints (latest 5 by reportedDate)
    const recentComplaints = [...issues]
        .sort((a, b) => new Date(b.reportedDate) - new Date(a.reportedDate))
        .slice(0, 5);

    return (
        <div className="dashboard">
            <h1>Dashboard Overview</h1>

            {/* Summary Stats */}
            <div className="stats-cards">
                <div className="stat-card stat-total">
                    <div className="stat-card-header">
                        <h3 className="stat-card-title">Total Complaints</h3>
                        <div className="stat-card-icon"><ChartBarIcon /></div>
                    </div>
                    <div className="stat-card-value">{summary.totalComplaints.toLocaleString()}</div>
                    <div className="stat-card-subtitle">All time complaints</div>
                    <div className={`stat-card-change ${summary.allTimeComplaintsPercent === "—"
                        ? "stat-card-change-neutral"
                        : parseFloat(summary.allTimeComplaintsPercent) >= 0
                            ? "stat-card-change-positive"
                            : "stat-card-change-negative"
                        }`}>
                        {summary.allTimeComplaintsPercent}%
                        <span className="stat-card-change-text">vs last month</span>
                    </div>
                </div>

                <div className="stat-card stat-resolved">
                    <div className="stat-card-header">
                        <h3 className="stat-card-title">Resolved Issues</h3>
                        <div className="stat-card-icon"><CheckCircle2Icon /></div>
                    </div>
                    <div className="stat-card-value">{summary.resolvedIssues.toLocaleString()}</div>
                    <div className="stat-card-subtitle">Successfully resolved</div>
                    <div className={`stat-card-change ${summary.resolvedChange === "—"
                        ? "stat-card-change-neutral"
                        : parseFloat(summary.resolvedChange) >= 0
                            ? "stat-card-change-positive"
                            : "stat-card-change-negative"
                        }`}>
                        +{summary.resolvedChange}%
                        <span className="stat-card-change-text">vs last month</span>
                    </div>
                </div>

                <div className="stat-card stat-pending">
                    <div className="stat-card-header">
                        <h3 className="stat-card-title">Pending Issues</h3>
                        <div className="stat-card-icon"><TimerIcon /></div>
                    </div>
                    <div className="stat-card-value">{summary.pendingIssues.toLocaleString()}</div>
                    <div className="stat-card-subtitle">Awaiting resolution</div>
                    <div className={`stat-card-change ${summary.pendingChange === "—"
                        ? "stat-card-change-neutral"
                        : parseFloat(summary.pendingChange) >= 0
                            ? "stat-card-change-negative"
                            : "stat-card-change-positive"
                        }`}>
                        {summary.pendingChange}%
                        <span className="stat-card-change-text">vs last month</span>
                    </div>
                </div>

                <div className="stat-card stat-sla">
                    <div className="stat-card-header">
                        <h3 className="stat-card-title">SLA Breaches</h3>
                        <div className="stat-card-icon">📈</div>
                    </div>
                    <div className="stat-card-value">{summary.slaBreaches.toLocaleString()}</div>
                    <div className="stat-card-subtitle">Overdue complaints</div>
                    <div className={`stat-card-change ${summary.slaChange === "—"
                        ? "stat-card-change-neutral"
                        : parseFloat(summary.slaChange) >= 0
                            ? "stat-card-change-negative"
                            : "stat-card-change-positive"
                        }`}>
                        {summary.slaChange}%
                        <span className="stat-card-change-text">vs last month</span>
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <div className="top-nav">
                <button
                    className={activeTab === "map" ? "active" : ""}
                    onClick={() => setActiveTab("map")}
                >
                    <MapPin /> Live Map View
                </button>
                <button
                    className={activeTab === "filters" ? "active" : ""}
                    onClick={() => setActiveTab("filters")}
                >
                    <FilterIcon />
                    Filters & Categories
                </button>
            </div>

            {/* Map Section with Analytics */}
            {activeTab === "map" && isLoaded && (
                <>
                    <div className="section">
                        <GoogleMap
                            mapContainerStyle={mapContainerStyle}
                            zoom={8}
                            center={center}
                            options={{
                                restriction: {
                                    latLngBounds: indiaBounds,
                                    strictBounds: true,
                                },
                            }}
                        >
                            <HeatmapLayer data={heatmapData} />
                            <MarkerClusterer>
                                {(clusterer) =>
                                    issues.map((issue, idx) => (
                                        <Marker
                                            key={idx}
                                            position={{ lat: issue.lat, lng: issue.lng }}
                                            clusterer={clusterer}
                                            onClick={() => setSelectedCluster(issue)}
                                        />
                                    ))
                                }
                            </MarkerClusterer>

                            {selectedCluster && (
                                <InfoWindow
                                    position={{ lat: selectedCluster.lat, lng: selectedCluster.lng }}
                                    onCloseClick={() => setSelectedCluster(null)}
                                >
                                    <div className="issue-list">
                                        <h4 className="issue-header">📍 {selectedCluster.area}</h4>
                                        {issues
                                            .filter(
                                                (i) =>
                                                    Math.abs(i.lat - selectedCluster.lat) < 0.05 &&
                                                    Math.abs(i.lng - selectedCluster.lng) < 0.05
                                            )
                                            .map((i, index) => (
                                                <div key={index} className={`issue-card priority-${i.priority?.toLowerCase()}`}>
                                                    <h5>{i.title}</h5>
                                                    <p>{i.description}</p>
                                                    <p>
                                                        <strong>Dept:</strong> {i.department}
                                                    </p>
                                                    <p>
                                                        <strong>Status:</strong> {i.status}
                                                    </p>
                                                    <span className="priority-label">{i.priority}</span>
                                                </div>
                                            ))}
                                    </div>
                                </InfoWindow>
                            )}
                        </GoogleMap>
                    </div>

                    {/* Overall Analytics Section - Only for Map View */}
                    <div className="section analytics-section">
                        <h2>📊 Overall Analytics</h2>
                        <div className="analytics-grid-2x2">
                            {/* Weekly Complaint Trends */}
                            <div className="analytics-card analytics-container">
                                <h3>Weekly Complaint Trends</h3>
                                <ResponsiveContainer width="100%" height={250}>
                                    <LineChart data={weeklyTrends}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="day" />
                                        <YAxis />
                                        <Tooltip />
                                        <Line type="monotone" dataKey="count" stroke="#4285F4" />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>

                            {/* Complaint Types Distribution */}
                            <div className="analytics-card analytics-container">
                                <h3>Complaint Types Distribution</h3>
                                <ResponsiveContainer width="100%" height={250}>
                                    <PieChart>
                                        <Pie
                                            data={complaintTypes}
                                            cx="50%"
                                            cy="50%"
                                            labelLine={false}
                                            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                            outerRadius={80}
                                            fill="#8884d8"
                                            dataKey="value"
                                        >
                                            {complaintTypes.map((_, index) => (
                                                <Cell key={index} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>

                            {/* Recent Complaints */}
                            <div className="analytics-card analytics-container">
                                <h3>Recent Complaints</h3>
                                {recentComplaints.map((issue) => (
                                    <div className="complaint-card" key={issue.id}>
                                        <div className="complaint-header">
                                            <span className="complaint-title">{issue.title}</span>
                                            <span
                                                className="complaint-priority"
                                                style={{ backgroundColor: getPriorityColor(issue.priority) }}
                                            >
                                                {issue.priority}
                                            </span>
                                        </div>
                                        <div className="complaint-info">
                                            <span className="complaint-location">{issue.location}</span>
                                            <span className="complaint-department">• {issue.department}</span>
                                        </div>
                                        <div className={`complaint-status ${issue.status.toLowerCase().replace(" ", "-")}`}>
                                            {issue.status}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Department Performance */}
                            <div className="analytics-card analytics-container">
                                <h3>Department Performance</h3>
                                <div className="department-list">
                                    {departmentArray
                                        .filter((dept) => parseFloat(dept.rate) > 0) // hide 0% SLA
                                        .map((dept, index) => (
                                            <div key={index} className="department-list-item">
                                                <div className="dept-left">
                                                    <h4>{dept.dept}</h4>
                                                    <div className="status-counts">
                                                        {dept.resolved} resolved • {dept.pending} pending
                                                    </div>
                                                </div>
                                                <div className="dept-right">
                                                    <div className="percentage">{dept.rate}%</div>
                                                    <div className="sla-text">SLA Compliance</div>
                                                </div>
                                            </div>
                                        ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}

            {/* Filters Section - Redesigned */}
            {activeTab === "filters" && (
                <div className="section filters-section">
                    {/* Top Status Pills */}
                    <div className="status-pills">
                        <span
                            className={`pill total ${activePill === "all" ? "active" : ""}`}
                            onClick={() => setActivePill("all")}
                        >
                            Total: {issues.length}
                        </span>
                        <span
                            className={`pill overdue ${activePill === "overdue" ? "active" : ""}`}
                            onClick={() => setActivePill("overdue")}
                        >
                            Overdue: {issues.filter(
                                (i) => i.deadline && i.status !== "completed" && new Date() > new Date(i.deadline)
                            ).length}
                        </span>
                        <span
                            className={`pill pending ${activePill === "pending" ? "active" : ""}`}
                            onClick={() => setActivePill("pending")}
                        >
                            Pending: {issues.filter((i) => i.status.toLowerCase() === statusMap["pending"]).length}
                        </span>
                        <span
                            className={`pill in-progress ${activePill === "in-progress" ? "active" : ""}`}
                            onClick={() => setActivePill("in-progress")}
                        >
                            In Progress: {issues.filter((i) => i.status.toLowerCase() === statusMap["in-progress"]).length}
                        </span>
                        <span
                            className={`pill resolved ${activePill === "completed" ? "active" : ""}`}
                            onClick={() => setActivePill("completed")}
                        >
                            Completed: {issues.filter((i) => i.status.toLowerCase() === statusMap["completed"]).length}
                        </span>
                    </div>

                    <div className="filters-toolbar horizontal-filters">
                        {/* Filters Container */}
                        <div className="filters-container">
                            {/* Heading */}
                            <div className="filters-heading">
                                <h3>Filter & Search Complaints</h3>
                            </div>

                            {/* Toolbar - horizontal */}
                            <div className="filters-toolbar horizontal-filters">
                                {/* Search Bar */}
                                <div className="search-container">
                                    <input
                                        type="text"
                                        placeholder="Search by title or department..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        className="search-input"
                                    />
                                </div>

                                {/* Status */}
                                <select
                                    value={filters.status}
                                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                                >
                                    <option>All Statuses</option>
                                    {statusOptions.filter(s => s.toLowerCase() !== "all").map((s, idx) => (
                                        <option key={idx} value={s}>{s}</option>
                                    ))}
                                </select>

                                {/* Department */}
                                <select
                                    value={filters.department}
                                    onChange={(e) => setFilters({ ...filters, department: e.target.value })}
                                >
                                    <option>All Departments</option>
                                    {departmentOptions.filter(d => d.toLowerCase() !== "all").map((d, idx) => (
                                        <option key={idx} value={d}>{d}</option>
                                    ))}
                                </select>

                                {/* Priority */}
                                <select
                                    value={filters.priority}
                                    onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
                                >
                                    <option>All Priorities</option>
                                    {priorityOptions.filter(p => p.toLowerCase() !== "all").map((p, idx) => (
                                        <option key={idx} value={p}>{p}</option>
                                    ))}
                                </select>

                                {/* Sort */}
                                <select
                                    value={filters.sort}
                                    onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
                                >
                                    <option>Newest First</option>
                                    <option>Oldest First</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Results */}
                    <h3 className="results-heading">
                        Filtered Issues ({pillFilteredIssues.length} results)
                    </h3>
                    <div className="issues-grid">
                        {sortedFilteredIssues.map((i, idx) => (
                            <div key={idx} className={`complaint-card priority-${i.priority?.toLowerCase()}`}>
                                <div className="complaint-header">
                                    <h4>{i.title}</h4>
                                    <div className="header-badges">
                                        <span className={`priority-badge ${i.priority}`}>
                                            {i.priority}
                                        </span>
                                        {/* Voice Recording Indicator */}
                                        {i.voiceRecording && (
                                            <span className="voice-indicator" title="Voice recording available">
                                                <Mic2Icon />
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <p className="complaint-desc">{i.description}</p>
                                <div className="complaint-meta">
                                    <span>🏛 {i.department}</span>
                                    <span> {i.area}</span>
                                    <span><Calendar1Icon /> {i.date}</span>
                                    {/* Additional voice indicator in meta section if preferred */}
                                    {i.voiceRecording && (
                                        <span className="meta-voice-indicator" title="Has voice recording">
                                            <Mic2Icon /> Voice
                                        </span>
                                    )}
                                </div>
                                <div className={`status-badge ${i.status.replace(" ", "-")}`}>
                                    {i.status}
                                </div>
                                <div className="complaint-actions">
                                    <button
                                        className="btn view"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedIssue(i);
                                            setShowDetailsModal(true);
                                        }}
                                    >
                                        View Details
                                    </button>
                                    <button
                                        className="btn update"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedIssueId(i.id);
                                            setProgressValue(i.progress || 0);
                                            setPopulationAffected(i.populationAffected || 0);
                                            setPriority(i.priority || "");
                                            setStatus(i.status || "");
                                            setShowProgressModal(true);
                                        }}
                                    >
                                        Update Progress
                                    </button>
                                    <button
                                        className="btn assign"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedIssueId(i.id);
                                            setReassignDepartment(i.department || "");
                                            setReassignRole(i.assignedRole || "");
                                            setAssignedTo(i.assignedTo || "");
                                            setAssignedDate(i.assignedDate || "");
                                            setEstimatedCompletion(i.estimatedCompletion || "");
                                            setDeadline(i.deadline || "");
                                            setShowReassignModal(true);
                                        }}
                                    >
                                        Reassign
                                    </button>
                                </div>
                            </div>
                        ))}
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
                            <button className="primary-button" onClick={handleReassignSubmit}>
                                Save
                            </button>
                            <button className="outline-button" onClick={() => setShowReassignModal(false)}>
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

                        <label>Population Affected (Read-only)</label>
                        <input
                            type="number"
                            value={selectedIssue?.populationAffected || 0}
                            readOnly
                            disabled
                            min="0"
                            style={{
                                backgroundColor: '#f3f4f6',
                                color: '#6b7280',
                                cursor: 'not-allowed',
                                border: '1px solid #d1d5db'
                            }}
                        />

                        <label>Priority (Read-only)</label>
                        <input
                            type="text"
                            value={selectedIssue?.priority || 'Not specified'}
                            readOnly
                            disabled
                            style={{
                                backgroundColor: '#f3f4f6',
                                color: '#6b7280',
                                cursor: 'not-allowed',
                                border: '1px solid #d1d5db'
                            }}
                        />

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
                            <button className="primary-button" onClick={handleProgressSubmit}>
                                Save
                            </button>
                            <button className="outline-button" onClick={() => setShowProgressModal(false)}>
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* View Details Modal */}
            {showDetailsModal && selectedIssue && (
                <div className="details-modal-overlay" onClick={() => setShowDetailsModal(false)}>
                    <div className="details-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="details-header">
                            <h2>{selectedIssue.title}</h2>
                            <button className="close-btn" onClick={() => setShowDetailsModal(false)}>×</button>
                        </div>

                        <div className="details-content">
                            <div className="details-main">
                                <div className="details-section">
                                    <div className="detail-badges">
                                        <span className={`priority-badge ${selectedIssue.priority?.toLowerCase()}`}>
                                            {selectedIssue.priority || 'No Priority'}
                                        </span>
                                        <span className={`status-badge ${selectedIssue.status?.toLowerCase().replace(" ", "-")}`}>
                                            {selectedIssue.status || 'No Status'}
                                        </span>
                                    </div>

                                    <div className="detail-row">
                                        <label>Description:</label>
                                        <p>{selectedIssue.description || 'No description available'}</p>
                                    </div>

                                    <div className="detail-grid">
                                        <div className="detail-item">
                                            <label>Department:</label>
                                            <span>{selectedIssue.department || 'Not assigned'}</span>
                                        </div>
                                        <div className="detail-item">
                                            <label>Area/Location:</label>
                                            <span>{selectedIssue.area || selectedIssue.location || 'No location specified'}</span>
                                        </div>
                                        <div className="detail-item">
                                            <label>Reported Date:</label>
                                            <span>{selectedIssue.date || 'Not specified'}</span>
                                        </div>
                                        <div className="detail-item">
                                            <label>Reporter Name:</label>
                                            <span>{selectedIssue.reporterName || selectedIssue.name || 'Anonymous'}</span>
                                        </div>
                                        <div className="detail-item">
                                            <label>Contact:</label>
                                            <span>{selectedIssue.contactNumber || selectedIssue.phone || 'Not provided'}</span>
                                        </div>
                                        <div className="detail-item">
                                            <label>Email:</label>
                                            <span>{selectedIssue.email || 'Not provided'}</span>
                                        </div>
                                    </div>

                                    {/* Assignment Details */}
                                    <div className="details-section">
                                        <h4>Assignment Details</h4>
                                        <div className="detail-grid">
                                            <div className="detail-item">
                                                <label>Assigned To:</label>
                                                <span>{selectedIssue.assignedTo || 'Not assigned'}</span>
                                            </div>
                                            <div className="detail-item">
                                                <label>Role:</label>
                                                <span>{selectedIssue.assignedRole || 'Not specified'}</span>
                                            </div>
                                            <div className="detail-item">
                                                <label>Assigned Date:</label>
                                                <span>{selectedIssue.assignedDate || 'Not assigned'}</span>
                                            </div>
                                            <div className="detail-item">
                                                <label>Estimated Completion:</label>
                                                <span>{selectedIssue.estimatedCompletion || 'Not specified'}</span>
                                            </div>
                                            <div className="detail-item">
                                                <label>Deadline:</label>
                                                <span>{selectedIssue.deadline ? new Date(selectedIssue.deadline).toLocaleDateString() : 'No deadline'}</span>
                                            </div>
                                            <div className="detail-item">
                                                <label>Progress:</label>
                                                <div className="progress-container">
                                                    <div className="progress-bar">
                                                        <div
                                                            className="progress-fill"
                                                            style={{ width: `${selectedIssue.progress || 0}%` }}
                                                        ></div>
                                                    </div>
                                                    <span>{selectedIssue.progress || 0}%</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Additional Information */}
                                    <div className="details-section">
                                        <h4>Additional Information</h4>
                                        <div className="detail-grid">
                                            <div className="detail-item">
                                                <label>Population Affected:</label>
                                                <span>{selectedIssue.populationAffected || 'Not specified'}</span>
                                            </div>
                                            <div className="detail-item">
                                                <label>Coordinates:</label>
                                                <span>
                                                    {selectedIssue.lat && selectedIssue.lng
                                                        ? `${selectedIssue.lat.toFixed(4)}, ${selectedIssue.lng.toFixed(4)}`
                                                        : 'No coordinates available'
                                                    }
                                                </span>
                                            </div>
                                            <div className="detail-item">
                                                <label>Issue ID:</label>
                                                <span>{selectedIssue.id || 'Not available'}</span>
                                            </div>
                                            <div className="detail-item">
                                                <label>Category:</label>
                                                <span>{selectedIssue.category || 'Not categorized'}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>



                                {/* Voice Recording Section */}
                                <div className="details-voice-section">
                                    <h4><Mic2Icon /> Voice Recording</h4>
                                    {selectedIssue.voiceRecording ? (
                                        <div className="voice-player">
                                            <audio controls className="audio-player">
                                                <source
                                                    src={selectedIssue.voiceRecording.startsWith('http')
                                                        ? selectedIssue.voiceRecording
                                                        : `http://localhost:5000${selectedIssue.voiceRecording}`
                                                    }
                                                    type="audio/mpeg"
                                                />
                                                <source
                                                    src={selectedIssue.voiceRecording.startsWith('http')
                                                        ? selectedIssue.voiceRecording
                                                        : `http://localhost:5000${selectedIssue.voiceRecording}`
                                                    }
                                                    type="audio/wav"
                                                />
                                                <source
                                                    src={selectedIssue.voiceRecording.startsWith('http')
                                                        ? selectedIssue.voiceRecording
                                                        : `http://localhost:5000${selectedIssue.voiceRecording}`
                                                    }
                                                    type="audio/mp3"
                                                />
                                                Your browser does not support the audio element.
                                            </audio>
                                            <div className="voice-details">
                                                <p>Original voice report from the complainant</p>
                                                <small>Click play to listen to the voice recording</small>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="no-voice">
                                            <div className="no-voice-placeholder">
                                                <MicOff />
                                                <p>No voice recording available</p>
                                                <small>Voice recordings help provide additional context for issues</small>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Image Section */}
                                <div className="details-image-section">
                                    <h4><CameraIcon /> Attached Images</h4>
                                    <div className="image-gallery">
                                        {/* Handle multiple images array */}
                                        {selectedIssue.images && Array.isArray(selectedIssue.images) && selectedIssue.images.length > 0 ? (
                                            selectedIssue.images.map((image, index) => (
                                                <div key={index} className="image-container">
                                                    <img
                                                        src={image.startsWith('http') ? image : `http://localhost:5000${image}`}
                                                        alt={`Issue ${selectedIssue.title} - Image ${index + 1}`}
                                                        className="issue-image"
                                                        onError={(e) => {
                                                            console.log(`Failed to load image: ${image}`);
                                                            e.target.src = 'https://via.placeholder.com/300x200/f3f4f6/6b7280?text=Image+Not+Found';
                                                        }}
                                                        onClick={() => window.open(image.startsWith('http') ? image : `http://localhost:5000${image}`, '_blank')}
                                                    />
                                                </div>
                                            ))
                                        ) :
                                            /* Handle single image fields */
                                            selectedIssue.image || selectedIssue.imageUrl || selectedIssue.photo ? (
                                                <div className="image-container">
                                                    <img
                                                        src={
                                                            (selectedIssue.image || selectedIssue.imageUrl || selectedIssue.photo).startsWith('http')
                                                                ? (selectedIssue.image || selectedIssue.imageUrl || selectedIssue.photo)
                                                                : `http://localhost:5000${selectedIssue.image || selectedIssue.imageUrl || selectedIssue.photo}`
                                                        }
                                                        alt={`Issue: ${selectedIssue.title}`}
                                                        className="issue-image"
                                                        onError={(e) => {
                                                            console.log(`Failed to load image: ${e.target.src}`);
                                                            e.target.src = 'https://via.placeholder.com/300x200/f3f4f6/6b7280?text=Image+Not+Found';
                                                        }}
                                                        onClick={() => {
                                                            const imageUrl = (selectedIssue.image || selectedIssue.imageUrl || selectedIssue.photo).startsWith('http')
                                                                ? (selectedIssue.image || selectedIssue.imageUrl || selectedIssue.photo)
                                                                : `http://localhost:5000${selectedIssue.image || selectedIssue.imageUrl || selectedIssue.photo}`;
                                                            window.open(imageUrl, '_blank');
                                                        }}
                                                    />
                                                </div>
                                            ) :
                                                /* Handle base64 or blob images */
                                                selectedIssue.attachments && selectedIssue.attachments.length > 0 ? (
                                                    selectedIssue.attachments.map((attachment, index) => (
                                                        <div key={index} className="image-container">
                                                            <img
                                                                src={
                                                                    (attachment.url || attachment.data || attachment).startsWith('http')
                                                                        ? (attachment.url || attachment.data || attachment)
                                                                        : `http://localhost:5000${attachment.url || attachment.data || attachment}`
                                                                }
                                                                alt={`Attachment ${index + 1}`}
                                                                className="issue-image"
                                                                onError={(e) => {
                                                                    console.log(`Failed to load attachment: ${attachment}`);
                                                                    e.target.src = 'https://via.placeholder.com/300x200/f3f4f6/6b7280?text=Image+Not+Found';
                                                                }}
                                                                onClick={() => {
                                                                    const attachmentUrl = (attachment.url || attachment.data || attachment).startsWith('http')
                                                                        ? (attachment.url || attachment.data || attachment)
                                                                        : `http://localhost:5000${attachment.url || attachment.data || attachment}`;
                                                                    window.open(attachmentUrl, '_blank');
                                                                }}
                                                            />
                                                        </div>
                                                    ))
                                                ) : (
                                                    /* No images placeholder */
                                                    <div className="no-image">
                                                        <div className="no-image-placeholder">
                                                            <span>📷</span>
                                                            <p>No images attached to this issue</p>
                                                            <small>Images help us understand and resolve issues faster</small>
                                                        </div>
                                                    </div>
                                                )}
                                    </div>

                                    {/* Debug info - remove in production */}
                                    {/* {process.env.NODE_ENV === 'development' && (
                                        <div style={{ marginTop: '20px', padding: '10px', background: '#f3f4f6', borderRadius: '8px', fontSize: '12px', color: '#6b7280' }}>
                                            <strong>Debug - Image Fields Found:</strong><br />
                                            images: {selectedIssue.images ? JSON.stringify(selectedIssue.images).substring(0, 100) : 'null'}<br />
                                            image: {selectedIssue.image || 'null'}<br />
                                            imageUrl: {selectedIssue.imageUrl || 'null'}<br />
                                            photo: {selectedIssue.photo || 'null'}<br />
                                            attachments: {selectedIssue.attachments ? JSON.stringify(selectedIssue.attachments).substring(0, 100) : 'null'}<br />
                                            <strong>Constructed URL:</strong> {selectedIssue.image ? `http://localhost:5000${selectedIssue.image}` : 'No image field'}
                                        </div>
                                    )} */}
                                </div>
                            </div>
                        </div>

                        <div className="modal-buttons">
                            <button
                                className="primary-button"
                                onClick={() => {
                                    setSelectedIssueId(selectedIssue.id);
                                    setProgressValue(selectedIssue.progress || 0);
                                    setPopulationAffected(selectedIssue.populationAffected || 0);
                                    setPriority(selectedIssue.priority || "");
                                    setStatus(selectedIssue.status || "");
                                    setShowDetailsModal(false);
                                    setShowProgressModal(true);
                                }}
                            >
                                Update Progress
                            </button>
                            <button
                                className="secondary-button"
                                onClick={() => {
                                    setSelectedIssueId(selectedIssue.id);
                                    setReassignDepartment(selectedIssue.department || "");
                                    setReassignRole(selectedIssue.assignedRole || "");
                                    setAssignedTo(selectedIssue.assignedTo || "");
                                    setAssignedDate(selectedIssue.assignedDate || "");
                                    setEstimatedCompletion(selectedIssue.estimatedCompletion || "");
                                    setDeadline(selectedIssue.deadline || "");
                                    setShowDetailsModal(false);
                                    setShowReassignModal(true);
                                }}
                            >
                                Reassign Task
                            </button>
                            <button className="outline-button" onClick={() => setShowDetailsModal(false)}>
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Dashboard;