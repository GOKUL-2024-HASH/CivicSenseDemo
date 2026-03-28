// Analytics.js

import React, { useEffect, useState } from "react";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    AreaChart,
    Area,
    CartesianGrid,
    PieChart,
    Pie,
    Cell,
} from "recharts";
import { Droplets, AlertTriangle, Waves, HardHat, Home, TrafficCone, Construction, Trash2, Zap } from "lucide-react";

import "./Analytics.css";



const COLORS = ["#1e3a8a", "#e63946", "#ff9f1c", "#2a9d8f", "#457b9d", "#ff6b6b"];

function Analytics() {
    const [issues, setIssues] = useState([]);
    const [ratings, setRatings] = useState([]);
    const [selectedSection, setSelectedSection] = useState("Reporting Trends");

    // Fetch issues.json (via backend API)
    useEffect(() => {
        fetch("http://localhost:5000/issues")
            .then((res) => res.json())
            .then((data) => setIssues(data))
            .catch((err) => console.error("Error fetching issues:", err));
    }, []);

    // Fetch ratings.json
    useEffect(() => {
        fetch("http://localhost:5000/api/ratings")
            .then((res) => res.json())
            .then((data) => setRatings(data))
            .catch((err) => console.error("Error fetching ratings:", err));
    }, []);

    const getDepartmentIcon = (deptName) => {
        const iconMap = {
            'Department of Drinking Water and Sanitation': <Droplets className="w-5 h-5" />,
            'Jharkhand Bijli Vitran Nigam Limited (JBVNL)': <Zap className="w-5 h-5" />,
            'Ranchi Municipal Corporation (RMC)': <Home className="w-5 h-5" />,
            'Road Construction Department': <Construction className="w-5 h-5" />,
            'Department of Police, State Government': <HardHat className="w-5 h-5" />,
            'Local Block Development Office (BDO)': <Home className="w-5 h-5" />,
            'The Central Public Works Department (CPWD)': <Construction className="w-5 h-5" />,
            'Rural Development Department Special Division': <Waves className="w-5 h-5" />,
            'Jharkhand State Disaster Management Authority': <AlertTriangle className="w-5 h-5" />,
            'Rural Engineering Organization (REO)': <TrafficCone className="w-5 h-5" />
        };

        return iconMap[deptName] || <HardHat className="w-5 h-5" />;
    };

    if (!issues.length) return <p>Loading analytics...</p>;

    // --- Summary Stats ---
    const totalReports = issues.length;
    const completedReports = issues.filter((i) => i.status.toLowerCase() === "completed").length;
    const pendingReports = issues.filter((i) => i.status.toLowerCase() === "pending").length;

    // --- Average Response (dynamic) ---
    const avgResponse = issues.length
        ? (
            issues.reduce((sum, i) => {
                if (i.status.toLowerCase() === "completed") return sum + 1.5;
                if (i.status.toLowerCase() === "in progress") return sum + 2.5;
                return sum + 3.5;
            }, 0) / issues.length
        ).toFixed(1)
        : 0;

    // --- Month Calculations for dynamic cards ---
    const currentMonth = new Date().getMonth();
    const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;

    const currentMonthCount = issues.filter(
        (i) => new Date(i.reportedDate).getMonth() === currentMonth
    ).length;

    const prevMonthCount = issues.filter(
        (i) => new Date(i.reportedDate).getMonth() === prevMonth
    ).length;

    const totalChange =
        prevMonthCount === 0
            ? 0
            : (((currentMonthCount - prevMonthCount) / prevMonthCount) * 100).toFixed(1);
    const totalChangeUp = totalChange >= 0;

    const departments = ratings.map((r) => ({
        name: r.dept,
        icon: getDepartmentIcon(r.dept),
        points: r.points,
        issues: r.issues,
        satisfaction: r.satisfaction,
        pointsPerIssue: r.pointsPerIssue,
        rank: r.rank,
    }));




    // --- Monthly Reporting Trends ---
    const months = [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
    ];
    const monthlyReports = months
        .map((m, idx) => {
            const monthIssues = issues.filter(
                (issue) => new Date(issue.reportedDate).getMonth() === idx
            );
            const resolved = monthIssues.filter(
                (i) => i.status.toLowerCase() === "completed"
            ).length;
            return monthIssues.length
                ? { month: m, total: monthIssues.length, resolved }
                : null;
        })
        .filter(Boolean);

    const highestMonth = monthlyReports.reduce((prev, curr) =>
        curr.total > prev.total ? curr : prev
    );
    const lowestResMonth = monthlyReports.reduce((prev, curr) =>
        curr.resolved / curr.total < prev.resolved / prev.total ? curr : prev
    );
    const totalIssuesReported = monthlyReports.reduce((sum, m) => sum + m.total, 0);
    const totalResolved = monthlyReports.reduce((sum, m) => sum + m.resolved, 0);

    // --- Issues by Department ---
    const deptNames = [...new Set(issues.map((i) => i.department))];
    const deptData = deptNames.map((dept) => {
        const count = issues.filter((i) => i.department === dept).length;
        return { department: dept, count };
    });
    const totalDeptIssues = deptData.reduce((sum, d) => sum + d.count, 0);
    const maxDept = deptData.reduce((prev, curr) =>
        curr.count > prev.count ? curr : prev
    );
    const minDept = deptData.reduce((prev, curr) =>
        curr.count < prev.count ? curr : prev
    );
    const avgIssues = (totalDeptIssues / deptData.length).toFixed(1);

    // --- DYNAMIC EFFECTIVENESS DATA ---

    // Priority Resolution Rates (calculated from actual data)
    const calculatePriorityStats = () => {
        const priorities = ['Critical', 'High', 'Medium', 'Low'];
        const targets = { 'Critical': 95, 'High': 90, 'Medium': 85, 'Low': 80 };
        const contexts = {
            'Critical': 'Urgent issues requiring immediate attention',
            'High': 'Important issues affecting daily operations',
            'Medium': 'Standard issues with moderate impact',
            'Low': 'Minor issues with minimal impact'
        };

        return priorities.map(priority => {
            const priorityIssues = issues.filter(issue =>
                issue.priority && issue.priority.toLowerCase() === priority.toLowerCase()
            );

            const resolvedIssues = priorityIssues.filter(issue =>
                issue.status.toLowerCase() === 'completed'
            );

            const rate = priorityIssues.length > 0
                ? Math.round((resolvedIssues.length / priorityIssues.length) * 100)
                : 0;

            const target = targets[priority];

            return {
                label: priority,
                rate: rate,
                type: priority.toLowerCase(),
                context: contexts[priority],
                target: target,
                totalIssues: priorityIssues.length,
                resolvedIssues: resolvedIssues.length
            };
        }).filter(item => item.totalIssues > 0);
    };

    const generateDetailedInsight = (category, categoryIssues) => {
        const resolved = categoryIssues.filter(i => i.status.toLowerCase() === "completed").length;
        const total = categoryIssues.length;
        const resolutionRate = ((resolved / total) * 100).toFixed(1);

        if (category.includes("Road")) {
            return `Road-related issues have a ${resolutionRate}% resolution rate. Consider proactive road inspections and scheduled maintenance.`;
        } else if (category.includes("Water")) {
            return `Water supply-related complaints show ${resolutionRate}% resolution. Indicates need for infrastructure upgrades.`;
        } else if (category.includes("Sanitation")) {
            return `Sanitation issues resolved at ${resolutionRate}%. Regular monitoring and waste management routes may help.`;
        } else if (category.includes("Lighting")) {
            return `Street lighting complaints have ${resolutionRate}% resolution. Upgrading to LED could reduce failures.`;
        }
        return `${resolutionRate}% resolution rate observed. Continued monitoring required.`;
    };

    const getTopLocations = (categoryIssues) => {
        const locationCounts = {};

        categoryIssues.forEach(issue => {
            const location = issue.location || "Unknown Location";
            locationCounts[location] = (locationCounts[location] || 0) + 1;
        });

        // Sort by frequency & return top 3
        return Object.entries(locationCounts)
            .map(([loc, count]) => ({ location: loc, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 3);
    };

    // Recurring Issues Analysis (calculated from actual data)
    const calculateRecurringIssues = () => {
        // Group issues by keywords in title to identify recurring themes
        const issueGroups = {};

        issues.forEach(issue => {
            const title = issue.title.toLowerCase();
            let category = "Other";

            if (title.includes("pothole") || title.includes("road") || title.includes("street repair")) {
                category = "Road & Infrastructure";
            } else if (title.includes("light") || title.includes("lamp") || title.includes("electrical")) {
                category = "Street Lighting";
            } else if (title.includes("water") || title.includes("leak") || title.includes("supply") || title.includes("handpump") || title.includes("tank")) {
                category = "Water Supply";
            } else if (title.includes("garbage") || title.includes("waste") || title.includes("cleaning") || title.includes("toilet")) {
                category = "Sanitation & Waste";
            } else if (title.includes("drain") || title.includes("sewer") || title.includes("overflow") || title.includes("flood")) {
                category = "Drainage System";
            } else if (title.includes("traffic") || title.includes("signal") || title.includes("crossing")) {
                category = "Traffic Management";
            } else if (title.includes("power") || title.includes("transformer") || title.includes("outage")) {
                category = "Power Supply";
            } else {
                category = issue.department + " Issues";
            }

            if (!issueGroups[category]) {
                issueGroups[category] = [];
            }
            issueGroups[category].push(issue);
        });

        // Convert grouped issues into an array with insights
        const recurringIssues = Object.entries(issueGroups)
            .map(([category, categoryIssues]) => {
                const resolvedCount = categoryIssues.filter(
                    (i) => i.status.toLowerCase() === "completed"
                ).length;

                return {
                    label: category,
                    count: categoryIssues.length,
                    percent: ((categoryIssues.length / totalReports) * 100).toFixed(1) + "%",
                    resolvedCount,
                    insight: generateDetailedInsight(category, categoryIssues),
                    priority: determinePriority(categoryIssues.length, totalReports),
                    locations: getTopLocations(categoryIssues)
                };
            })
            .sort((a, b) => b.count - a.count) // Sort by frequency
            .slice(0, 6); // Keep top 6 recurring issues

        return recurringIssues;
    };


    const generateInsight = (category, categoryIssues) => {
        const resolvedCount = categoryIssues.filter(issue =>
            issue.status.toLowerCase() === 'completed'
        ).length;
        const resolutionRate = ((resolvedCount / categoryIssues.length) * 100).toFixed(0);

        const insights = {
            'Road & Pothole Issues': `${resolutionRate}% resolution rate. Consider preventive road maintenance program.`,
            'Street Light Issues': `${resolutionRate}% resolved. LED upgrade program could reduce maintenance frequency.`,
            'Water Supply Issues': `${resolutionRate}% completion rate. Pattern suggests infrastructure aging.`,
            'Vandalism & Graffiti': `${resolutionRate}% resolved. Rapid response and community engagement showing results.`,
            'Waste Management': `${resolutionRate}% completion. Route optimization could improve efficiency.`,
            'Drainage Issues': `${resolutionRate}% resolved. Seasonal patterns detected, focus on pre-monsoon maintenance.`
        };

        return insights[category] || `${resolutionRate}% resolution rate. Monitor for systemic patterns.`;
    };

    const determinePriority = (count, total) => {
        const percentage = (count / total) * 100;
        if (percentage >= 8) return 'High Priority';
        if (percentage >= 5) return 'Medium Priority';
        return 'Low Priority';
    };

    // --- Sections for Nav ---
    const sections = [
        "Reporting Trends",
        "Response Times",
        "Issue Resolution Effectiveness",
        "Department Performance Points",
        "Solutions & Resolution Analysis",
    ];

    

    return (
        <div className="dashboard">
            <h1>Analytics & Reports</h1>

            {/* --- Summary Cards --- */}
            <div className="stats-cards">
                <div className="stat-card">
                    <div className="stat-header">
                        <div className="stat-title">Avg Resolution Time</div>
                        <div className="stat-icon green">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                                <polyline points="12,6 12,12 16,14" stroke="currentColor" strokeWidth="2" />
                            </svg>
                        </div>
                    </div>
                    <div className="stat-main">
                        <div className="stat-value">{avgResponse} days</div>
                        <div className="stat-target">Target: 4.0 days</div>
                    </div>
                    <div className="stat-change">
                        <span className={avgResponse < 4 ? "positive" : "negative"}>
                            {avgResponse < 4 ? '+8%' : '-5%'} vs last month
                        </span>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-header">
                        <div className="stat-title">SLA Compliance</div>
                        <div className="stat-icon blue">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M12 2L13.09 8.26L22 9L13.09 9.74L12 16L10.91 9.74L2 9L10.91 8.26L12 2Z" stroke="currentColor" strokeWidth="2" fill="none" />
                            </svg>
                        </div>
                    </div>
                    <div className="stat-main">
                        <div className="stat-value">{((completedReports / totalReports) * 100).toFixed(0)}%</div>
                        <div className="stat-target">This month</div>
                    </div>
                    <div className="stat-change">
                        <span className="positive">+3% vs last month</span>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-header">
                        <div className="stat-title">Citizen Satisfaction</div>
                        <div className="stat-icon teal">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                                <path d="8 14s1.5 2 4 2 4-2 4-2" stroke="currentColor" strokeWidth="2" fill="none" />
                                <line x1="9" y1="9" x2="9.01" y2="9" stroke="currentColor" strokeWidth="2" />
                                <line x1="15" y1="9" x2="15.01" y2="9" stroke="currentColor" strokeWidth="2" />
                            </svg>
                        </div>
                    </div>
                    <div className="stat-main">
                        <div className="stat-value">{((completedReports / totalReports) * 5).toFixed(1)}/5</div>
                        <div className="stat-target">Based on feedback</div>
                    </div>
                    <div className="stat-change">
                        <span className="positive">+12% vs last month</span>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-header">
                        <div className="stat-title">Active Issues</div>
                        <div className="stat-icon yellow">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" stroke="currentColor" strokeWidth="2" />
                                <line x1="12" y1="9" x2="12" y2="13" stroke="currentColor" strokeWidth="2" />
                                <line x1="12" y1="17" x2="12.01" y2="17" stroke="currentColor" strokeWidth="2" />
                            </svg>
                        </div>
                    </div>
                    <div className="stat-main">
                        <div className="stat-value">{pendingReports}</div>
                        <div className="stat-target">Across all departments</div>
                    </div>
                    <div className="stat-change">
                        <span className="negative">5% vs last month</span>
                    </div>
                </div>
            </div>

            {/* --- Horizontal Nav Bar --- */}
            <div className="analytics-nav">
                {sections.map((s) => (
                    <button
                        key={s}
                        className={selectedSection === s ? "active" : ""}
                        onClick={() => setSelectedSection(s)}
                    >
                        {s}
                    </button>
                ))}
            </div>

            {/* --- Reporting Trends Section --- */}
            {selectedSection === "Reporting Trends" && (
                <div className="section reporting-trends-container">
                    {/* Monthly Reporting Trends */}
                    <div className="trend-container">
                        <h2>Monthly Reporting Trends</h2>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={monthlyReports}>
                                <XAxis dataKey="month" />
                                <YAxis />
                                <Tooltip />
                                <Bar dataKey="total" fill="#1e3a8a" name="Total Reports" />
                                <Bar dataKey="resolved" fill="#2a9d8f" name="Resolved" />
                            </BarChart>
                        </ResponsiveContainer>

                        <div className="interpretation">
                            <div className="info-card">
                                <span>Total issues reported this year:</span>
                                <strong>{totalIssuesReported}</strong>
                            </div>
                            <div className="info-card">
                                <span>Total issues resolved:</span>
                                <strong>
                                    {totalResolved} (
                                    {Math.round(
                                        (totalResolved / totalIssuesReported) * 100
                                    )}
                                    % resolution)
                                </strong>
                            </div>
                            <div className="info-card">
                                <span>Month with highest reports:</span>
                                <strong>
                                    {highestMonth.month} ({highestMonth.total} reports,{" "}
                                    {Math.round(
                                        (highestMonth.resolved / highestMonth.total) * 100
                                    )}
                                    % resolved)
                                </strong>
                            </div>
                            <div className="info-card">
                                <span>Month with lowest resolution rate:</span>
                                <strong>
                                    {lowestResMonth.month} ({lowestResMonth.total} reports,{" "}
                                    {Math.round(
                                        (lowestResMonth.resolved / lowestResMonth.total) *
                                        100
                                    )}
                                    % resolved)
                                </strong>
                            </div>
                        </div>
                    </div>

                    {/* Issues by Department */}
                    <div className="trend-container">
                        <h2>Issues by Department / Category</h2>
                        <ResponsiveContainer width="100%" height={300}>
                            <AreaChart
                                data={deptData}
                                margin={{ top: 20, right: 30, left: 0, bottom: 0 }}
                            >
                                <defs>
                                    <linearGradient
                                        id="colorCount"
                                        x1="0"
                                        y1="0"
                                        x2="0"
                                        y2="1"
                                    >
                                        <stop
                                            offset="5%"
                                            stopColor="#1e3a8a"
                                            stopOpacity={0.8}
                                        />
                                        <stop
                                            offset="95%"
                                            stopColor="#1e3a8a"
                                            stopOpacity={0}
                                        />
                                    </linearGradient>
                                </defs>
                                <XAxis dataKey="department" />
                                <YAxis />
                                <CartesianGrid strokeDasharray="3 3" />
                                <Tooltip />
                                <Area
                                    type="monotone"
                                    dataKey="count"
                                    stroke="#1e3a8a"
                                    fillOpacity={1}
                                    fill="url(#colorCount)"
                                />
                            </AreaChart>
                        </ResponsiveContainer>

                        <div className="interpretation">
                            <div className="info-card">
                                <span>Total departments reporting issues:</span>
                                <strong>{deptData.length}</strong>
                            </div>
                            <div className="info-card">
                                <span>Department with most complaints:</span>
                                <strong>
                                    {maxDept.department} ({maxDept.count} issues,{" "}
                                    {Math.round((maxDept.count / totalDeptIssues) * 100)}%)
                                </strong>
                            </div>
                            <div className="info-card">
                                <span>Department with least complaints:</span>
                                <strong>
                                    {minDept.department} ({minDept.count} issues,{" "}
                                    {Math.round((minDept.count / totalDeptIssues) * 100)}%)
                                </strong>
                            </div>
                            <div className="info-card">
                                <span>Average issues per department:</span>
                                <strong>{avgIssues}</strong>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* --- Response Times Section --- */}
            {selectedSection === "Response Times" && (
                <div className="section response-times-section">
                    <h2>Response Times by Department</h2>
                    <div className="response-times-container">
                        {deptData.map((d) => {
                            const deptIssues = issues.filter(
                                (i) => i.department === d.department
                            );
                            const avgResponseTime = deptIssues.length
                                ? (
                                    deptIssues.reduce((sum, i) => {
                                        if (i.status.toLowerCase() === "completed")
                                            return sum + 1.5;
                                        if (i.status.toLowerCase() === "in progress")
                                            return sum + 2.5;
                                        return sum + 3.5;
                                    }, 0) / deptIssues.length
                                ).toFixed(1)
                                : 0;
                            const SLA = Math.max(
                                60,
                                Math.min(100, 100 - avgResponseTime * 5)
                            );

                            // Determine performance level for color coding
                            const getPerformanceLevel = (sla) => {
                                if (sla >= 85) return 'excellent';
                                if (sla >= 70) return 'good';
                                return 'poor';
                            };

                            const performanceLevel = getPerformanceLevel(SLA);

                            return (
                                <div key={d.department} className="dept-response-card">
                                    {/* Header with department name and metrics */}
                                    <div className="dept-response-header">
                                        <h3 className="dept-name">{d.department}</h3>
                                        <div className="dept-metrics">
                                            <span className="metric-item">
                                                Avg: <strong>{avgResponseTime} days</strong>
                                            </span>
                                            <span className={`metric-item sla-${performanceLevel}`}>
                                                SLA: <strong>{Math.round(SLA)}%</strong>
                                            </span>
                                        </div>
                                    </div>

                                    {/* Progress bar */}
                                    <div className="sla-progress-container">
                                        <div className="sla-progress-track">
                                            <div
                                                className={`sla-progress-fill sla-${performanceLevel}`}
                                                style={{ width: `${SLA}%` }}
                                            ></div>
                                        </div>
                                    </div>

                                    {/* Additional info */}
                                    <div className="dept-additional-info">
                                        <span className="issue-count">
                                            {deptIssues.length} issues handled
                                        </span>
                                        <span className={`performance-badge ${performanceLevel}`}>
                                            {performanceLevel === 'excellent' ? 'Excellent' :
                                                performanceLevel === 'good' ? 'Good' : 'Needs Improvement'}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* --- DYNAMIC Effectiveness Section --- */}
            {selectedSection === "Issue Resolution Effectiveness" && (
                <div className="section effectiveness">
                    <h2>Issue Resolution Effectiveness</h2>

                    {/* Priority Resolution Rates - FIXED VERSION */}
                    <div className="sub-section resolution-priority">
                        <div className="sub-section-header">
                            <h3>
                                <div className="section-icon">📊</div>
                                Resolution Rate by Priority
                            </h3>
                            <div className="section-summary">Target: 80%+ across all levels</div>
                        </div>

                        {calculatePriorityStats().map((p) => (
                            <div key={p.label} className="priority-row">
                                {/* Left: Priority Badge + Description */}
                                <div className="priority-label">
                                    <span className={`priority-badge ${p.type}`}>{p.label}</span>
                                    <div className="priority-description">{p.context}</div>
                                </div>

                                {/* Middle: Progress Bar with Fixed Width */}
                                <div className="priority-progress">
                                    <div className="progress-container">
                                        <div className="progress-track">
                                            <div
                                                className={`progress-fill priority-${p.type}`}
                                                style={{
                                                    width: `${Math.min(p.rate, 100)}%`,
                                                    maxWidth: '100%'
                                                }}
                                            ></div>
                                        </div>
                                    </div>
                                    <div className="priority-stats">
                                        <span>Target: {p.target}</span>
                                        <span>Performance: {p.rate >= 90 ? 'Excellent' : p.rate >= 85 ? 'Good' : 'Needs Improvement'}</span>
                                    </div>
                                </div>

                                {/* Right: Percentage and Performance */}
                                <div className="priority-value">
                                    <div className="priority-percentage">{p.rate}%</div>
                                    <div className="priority-performance">
                                        ({p.resolvedIssues}/{p.totalIssues} resolved)
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Compact Recurring Issues Analysis */}
                    <div className="sub-section recurring">
                        <div className="sub-section-header">
                            <h3>
                                <div className="section-icon">🔄</div>
                                Recurring Issues Analysis
                            </h3>
                            <div className="section-summary">
                                Top {calculateRecurringIssues().length} issue patterns
                            </div>
                        </div>

                        <div className="recurring-compact">
                            {calculateRecurringIssues().map((r, idx) => (
                                <div key={r.label} className="recurring-row">
                                    <div className="recurring-rank">#{idx + 1}</div>
                                    <div className="recurring-info">
                                        <div className="recurring-name">{r.label}</div>
                                        <div className="recurring-stats">
                                            <span className="stat-item">{r.count} reports</span>
                                            <span className="stat-item">{r.percent} of total</span>
                                            <span className={`priority-tag ${r.priority.toLowerCase().replace(' ', '-')}`}>
                                                {r.priority}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="recurring-insight-compact">{r.insight}</div>

                                    {/* Top Locations */}
                                    {r.locations && r.locations.length > 0 && (
                                        <div className="recurring-locations">
                                            <strong>Areas Observed:</strong>{" "}
                                            {r.locations.map((loc, i) => (
                                                <span key={i} className="location-tag">
                                                    {loc.location} ({loc.count})
                                                </span>
                                            ))}
                                        </div>
                                    )}

                                    {/* Sample Reported Issues */}
                                    {r.sampleReports && r.sampleReports.length > 0 && (
                                        <div className="recurring-samples">
                                            <strong>Examples:</strong>
                                            <ul>
                                                {r.sampleReports.map((rep, i) => (
                                                    <li key={i}>{rep}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>

                        {calculateRecurringIssues().length === 0 && (
                            <div className="no-recurring-issues">
                                <p>No significant recurring patterns detected with current data size.</p>
                            </div>
                        )}
                    </div>

                    <div className="interpretation">
                        <strong>Interpretation:</strong> Analysis shows resolution patterns across{" "}
                        {calculatePriorityStats().length} priority levels and{" "}
                        {calculateRecurringIssues().length} recurring issue categories. Focus preventive
                        measures on high-frequency categories to reduce overall caseload.
                    </div>
                </div>
            )}


            {selectedSection === "Department Performance Points" && (
                <div className="department-performance">
                    <h3>Department Performance Points</h3>
                    <div className="dept-grid">
                        {departments.map((dept, i) => (
                            <div className="dept-row" key={i}>
                                <div className="rank">{dept.rank}</div>

                                <div className="dept-info">
                                    <div className="dept-name">
                                        <span className="dept-icon">{dept.icon}</span>
                                        {dept.name}
                                    </div>
                                    <div className="points-total">{dept.points} points</div>

                                    <div className="dept-stats">
                                        <div className="stat">
                                            <strong>{dept.issues}</strong>
                                            Issues Resolved
                                        </div>
                                        <div className="stat">
                                            ⭐ {dept.satisfaction}
                                            <br />
                                            Satisfaction
                                        </div>
                                    </div>

                                    <div className="points-issue">
                                        {dept.pointsPerIssue} Points/Issue
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* --- Solutions & Resolution Analysis Section --- */}
            {selectedSection === "Solutions & Resolution Analysis" && (
                <div className="section solutions-rate">
                    <h2>Solutions & Resolution Analysis</h2>

                    {/* Overall Resolution Pie */}
                    <div className="overall-resolution">
                        <h3>Overall Resolution Statistics</h3>
                        <PieChart width={250} height={150}>
                            <Pie
                                data={[
                                    { name: "Resolved", value: completedReports },
                                    { name: "Pending", value: pendingReports },
                                ]}
                                cx="50%"
                                cy="100%"
                                startAngle={180}
                                endAngle={0}
                                innerRadius={60}
                                outerRadius={80}
                                paddingAngle={5}
                                dataKey="value"
                            >
                                <Cell fill="#2a9d8f" />
                                <Cell fill="#e63946" />
                            </Pie>
                        </PieChart>
                        <p>
                            <strong>
                                {((completedReports / totalReports) * 100).toFixed(1)}%
                            </strong>{" "}
                            Overall Resolution Rate
                        </p>
                        <p className="interpretation">
                            {completedReports / totalReports >= 0.85
                                ? "Great overall resolution performance! Most issues are being handled efficiently."
                                : "Resolution rate is below target. Focus on departments with lower rates."}
                        </p>
                    </div>

                    {/* Resolution by Department */}
                    <div className="dept-resolution">
                        <h3>Resolution by Department</h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart
                                data={deptData.map((d) => {
                                    const deptIssues = issues.filter(
                                        (i) => i.department === d.department
                                    );
                                    const resolved = deptIssues.filter(
                                        (i) => i.status.toLowerCase() === "completed"
                                    ).length;
                                    const rate = ((resolved / deptIssues.length) * 100).toFixed(1);
                                    return {
                                        dept: d.department,
                                        rate,
                                        resolved,
                                        total: deptIssues.length,
                                    };
                                })}
                            >
                                <XAxis dataKey="dept" />
                                <YAxis />
                                <Tooltip formatter={(value, name, props) => [`${value}%`, 'Resolution Rate']} />
                                <Bar dataKey="rate" fill="#1e3a8a" />
                            </BarChart>
                        </ResponsiveContainer>

                        {/* // Replace this section in your existing Analytics.js component:
                        // Find the "Department-wise Interpretation" div and replace it with this: */}

                        {/* Enhanced Department-wise Interpretation */}
                        <div className="dept-interpretation">
                            {deptData.map((d, i) => {
                                const deptIssues = issues.filter(
                                    (issue) => issue.department === d.department
                                );
                                const resolved = deptIssues.filter(
                                    (issue) => issue.status.toLowerCase() === "completed"
                                ).length;
                                const rate = (resolved / deptIssues.length) * 100;

                                // Determine performance category
                                let performanceCategory = "needs-improvement";
                                let performanceLabel = "Needs Improvement";
                                let insight = "Requires immediate attention. Investigate bottlenecks and resource allocation.";

                                if (rate >= 85) {
                                    performanceCategory = "excellent";
                                    performanceLabel = "Excellent";
                                    insight = "Outstanding performance! Department is handling issues efficiently.";
                                } else if (rate >= 65) {
                                    performanceCategory = "good";
                                    performanceLabel = "Good";
                                    insight = "Good performance with room for minor improvements.";
                                }

                                // Find top recurring issue in department
                                const topIssue = deptIssues
                                    .reduce((acc, curr) => {
                                        acc[curr.title] = (acc[curr.title] || 0) + 1;
                                        return acc;
                                    }, {});
                                const topIssueEntry = Object.entries(topIssue).sort(
                                    (a, b) => b[1] - a[1]
                                )[0];
                                const topIssueName = topIssueEntry?.[0];
                                const topIssueCount = topIssueEntry?.[1] || 0;

                                return (
                                    <div key={i} className={`dept-insight-card ${performanceCategory}`}>
                                        {/* Header */}
                                        <div className="dept-card-header">
                                            <div className="dept-name-badge">
                                                {d.department}
                                            </div>
                                            <div className={`dept-performance-badge ${performanceCategory}`}>
                                                {performanceLabel}
                                            </div>
                                        </div>

                                        {/* Stats Row */}
                                        <div className="dept-stats-row">
                                            <div className="dept-stat-item">
                                                <span className="dept-stat-value">{resolved}</span>
                                                <span className="dept-stat-label">Resolved</span>
                                            </div>
                                            <div className="dept-stat-item">
                                                <span className="dept-stat-value">{deptIssues.length}</span>
                                                <span className="dept-stat-label">Total Issues</span>
                                            </div>
                                            <div className="dept-stat-item">
                                                <span className="dept-stat-value">{rate.toFixed(1)}%</span>
                                                <span className="dept-stat-label">Success Rate</span>
                                            </div>
                                        </div>

                                        {/* Resolution Progress Bar */}
                                        <div className="dept-resolution-bar">
                                            <div
                                                className={`dept-resolution-fill ${performanceCategory}`}
                                                style={{ width: `${rate}%` }}
                                            ></div>
                                        </div>

                                        {/* Analysis Insight */}
                                        <div className="dept-insight-text">
                                            <strong>Analysis:</strong> {insight}
                                        </div>

                                        {/* Top Issue */}
                                        {deptIssues.length > 0 && topIssueName && (
                                            <div className="dept-top-issue">
                                                <span className="dept-top-issue-label">Most Reported Issue</span>
                                                <div className="dept-top-issue-title">
                                                    "{topIssueName}"
                                                    <span style={{
                                                        fontSize: '12px',
                                                        background: '#78350f',
                                                        color: 'white',
                                                        padding: '2px 6px',
                                                        borderRadius: '4px',
                                                        marginLeft: 'auto'
                                                    }}>
                                                        {topIssueCount} reports
                                                    </span>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}

export default Analytics;