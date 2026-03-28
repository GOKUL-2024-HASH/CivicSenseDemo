// index.js (backend\index.js)

const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const app = express();
app.use(cors());

// Endpoint to serve issues.json
app.get("/issues", (req, res) => {
    const filePath = path.join(__dirname, "data", "issues.json");
    fs.readFile(filePath, "utf8", (err, data) => {
        if (err) {
            return res.status(500).json({ error: "Error reading issues.json" });
        }
        res.json(JSON.parse(data));
    });
});

// API endpoint to serve issues.json
app.get("/api/issues", (req, res) => {
    const filePath = path.join(__dirname, "data", "issues.json");
    fs.readFile(filePath, "utf8", (err, data) => {
        if (err) {
            return res.status(500).json({ error: "Error reading issues.json" });
        }
        res.json(JSON.parse(data));
    });
});

app.get("/api/ratings", (req, res) => {
    const ratingsPath = path.join(__dirname, "data", "ratings.json");
    fs.readFile(ratingsPath, "utf8", (err, data) => {
        if (err) {
            console.error("Error reading ratings.json:", err);
            return res.status(500).json({ error: "Failed to read ratings.json" });
        }
        res.json(JSON.parse(data));
    });
});

app.get("/api/department-performance", (req, res) => {
    const filePath = path.join(__dirname, "data", "issues.json");
    fs.readFile(filePath, "utf8", (err, data) => {
        if (err) {
            return res.status(500).json({ error: "Error reading issues.json" });
        }
        const issues = JSON.parse(data);

        // Group by department
        const performance = {};
        issues.forEach(issue => {
            const dept = issue.department;
            if (!performance[dept]) {
                performance[dept] = { resolved: 0, pending: 0, total: 0 };
            }
            performance[dept].total++;
            if (issue.status.toLowerCase() === "completed") {
                performance[dept].resolved++;
            } else if (issue.status.toLowerCase() === "pending") {
                performance[dept].pending++;
            }
        });

        // Transform into array + SLA%
        const departmentArray = Object.keys(performance).map(dept => {
            const { resolved, pending, total } = performance[dept];
            const sla = total > 0 ? ((resolved / total) * 100).toFixed(1) : 0;
            return {
                dept,
                resolved,
                pending,
                rate: sla
            };
        });

        // Sort by SLA descending
        departmentArray.sort((a, b) => b.rate - a.rate);
        res.json(departmentArray);
    });
});

// Endpoint for escalations
app.get("/api/escalations", (req, res) => {
    const escalationsPath = path.join(__dirname, "data", "escalations.json");
    const issuesPath = path.join(__dirname, "data", "issues.json");

    Promise.all([
        new Promise((resolve, reject) => {
            fs.readFile(escalationsPath, "utf8", (err, data) => {
                if (err) reject(err);
                else resolve(JSON.parse(data));
            });
        }),
        new Promise((resolve, reject) => {
            fs.readFile(issuesPath, "utf8", (err, data) => {
                if (err) reject(err);
                else resolve(JSON.parse(data));
            });
        })
    ]).then(([escalations, issues]) => {
        // Merge escalation data with issue details
        const enrichedEscalations = escalations.map(escalation => {
            const relatedIssue = issues.find(issue => issue.id === escalation.issueId);
            return {
                ...escalation,
                issueDetails: relatedIssue
            };
        });
        res.json(enrichedEscalations);
    }).catch(err => {
        console.error("Error reading escalation files:", err);
        res.status(500).json({ error: "Failed to read escalation data" });
    });
});

// Endpoint for escalation statistics
app.get("/api/escalations/stats", (req, res) => {
    const escalationsPath = path.join(__dirname, "data", "escalations.json");
    fs.readFile(escalationsPath, "utf8", (err, data) => {
        if (err) {
            return res.status(500).json({ error: "Error reading escalations.json" });
        }

        const escalations = JSON.parse(data);
        const currentMonth = new Date().getMonth();

        const stats = {
            activeEscalations: escalations.filter(e => e.status === "Active").length,
            resolvedThisMonth: escalations.filter(e => {
                if (e.resolvedDate) {
                    const resolvedMonth = new Date(e.resolvedDate).getMonth();
                    return resolvedMonth === currentMonth;
                }
                return false;
            }).length,
            avgResolutionTime: "18h" // This could be calculated based on actual data
        };

        res.json(stats);
    });
});

// New endpoint for detailed analytics
app.get("/api/analytics/recurring-issues", (req, res) => {
    const filePath = path.join(__dirname, "data", "issues.json");
    fs.readFile(filePath, "utf8", (err, data) => {
        if (err) {
            return res.status(500).json({ error: "Error reading issues.json" });
        }
        const issues = JSON.parse(data);

        // Group issues by category
        const issueGroups = {};
        issues.forEach(issue => {
            const title = issue.title.toLowerCase();
            let category = 'Other';

            if (title.includes('pothole') || title.includes('road') || title.includes('street repair')) {
                category = 'Road & Infrastructure';
            } else if (title.includes('light') || title.includes('lamp') || title.includes('electrical')) {
                category = 'Street Lighting';
            } else if (title.includes('water') || title.includes('leak') || title.includes('supply') || title.includes('handpump') || title.includes('tank')) {
                category = 'Water Supply';
            } else if (title.includes('garbage') || title.includes('waste') || title.includes('cleaning') || title.includes('toilet')) {
                category = 'Sanitation & Waste';
            } else if (title.includes('drain') || title.includes('sewer') || title.includes('overflow') || title.includes('flood')) {
                category = 'Drainage System';
            } else if (title.includes('traffic') || title.includes('signal') || title.includes('crossing')) {
                category = 'Traffic Management';
            } else if (title.includes('power') || title.includes('transformer') || title.includes('outage')) {
                category = 'Power Supply';
            } else {
                category = issue.department + ' Issues';
            }

            if (!issueGroups[category]) {
                issueGroups[category] = [];
            }
            issueGroups[category].push(issue);
        });

        // Process each category
        const recurringIssues = Object.entries(issueGroups)
            .map(([category, categoryIssues]) => {
                const totalIssues = categoryIssues.length;
                const resolvedCount = categoryIssues.filter(issue =>
                    issue.status.toLowerCase() === 'completed'
                ).length;
                const inProgressCount = categoryIssues.filter(issue =>
                    issue.status.toLowerCase() === 'in progress'
                ).length;
                const pendingCount = categoryIssues.filter(issue =>
                    issue.status.toLowerCase() === 'pending'
                ).length;

                const resolutionRate = totalIssues > 0 ?
                    ((resolvedCount / totalIssues) * 100).toFixed(0) : 0;

                const avgPopulationAffected = Math.round(
                    categoryIssues.reduce((sum, issue) => sum + (issue.populationAffected || 0), 0) / totalIssues
                );

                // Get most recent issue
                const recentIssue = categoryIssues.sort((a, b) =>
                    new Date(b.reportedDate) - new Date(a.reportedDate)
                )[0];

                // Get top locations
                const locationCounts = {};
                categoryIssues.forEach(issue => {
                    const location = issue.location.split(',')[0].trim();
                    locationCounts[location] = (locationCounts[location] || 0) + 1;
                });

                const topLocations = Object.entries(locationCounts)
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 3)
                    .map(([location, count]) => ({ location, count }));

                const topLocation = topLocations[0];

                return {
                    label: category,
                    count: totalIssues,
                    percent: ((totalIssues / issues.length) * 100).toFixed(1) + '%',
                    resolvedCount,
                    inProgressCount,
                    pendingCount,
                    resolutionRate: parseInt(resolutionRate),
                    avgPopulationAffected,
                    priority: totalIssues >= Math.ceil(issues.length * 0.08) ? 'High Priority' :
                        totalIssues >= Math.ceil(issues.length * 0.05) ? 'Medium Priority' : 'Low Priority',
                    insight: {
                        summary: `${resolutionRate}% resolved (${resolvedCount}/${totalIssues})`,
                        details: `${pendingCount} pending, ${inProgressCount} in progress`,
                        impact: `Avg. ${avgPopulationAffected} people affected per incident`,
                        hotspot: topLocation ? `Most issues in ${topLocation.location} (${topLocation.count} reports)` : 'No clear hotspot',
                        recentExample: recentIssue ? `Latest: "${recentIssue.title}" in ${recentIssue.location}` : 'No recent issues',
                        trend: totalIssues >= 5 ? 'High frequency pattern' : 'Moderate frequency'
                    },
                    locations: topLocations,
                    issues: categoryIssues.map(issue => ({
                        id: issue.id,
                        title: issue.title,
                        location: issue.location,
                        status: issue.status,
                        reportedDate: issue.reportedDate
                    }))
                };
            })
            .sort((a, b) => b.count - a.count);

        res.json(recurringIssues);
    });
});

// Priority-based resolution stats
// app.get("/api/analytics/priority-stats", (req, res) => {
//     const filePath = path.join(__dirname, "data", "issues.json");
//     fs.readFile(filePath, "utf8", (err, data) => {
//         if (err) {
//             return res.status(500).json({ error: "Error reading issues.json" });
//         }
//         const issues = JSON.parse(data);

//         const priorities = ['Critical', 'High', 'Medium', 'Low'];
//         const targets = { 'Critical': 95, 'High': 90, 'Medium': 85, 'Low': 80 };
//         const contexts = {
//             'Critical': 'Urgent issues requiring immediate attention',
//             'High': 'Important issues affecting daily operations',
//             'Medium': 'Standard issues with moderate impact',
//             'Low': 'Minor issues with minimal impact'
//         };

//         const priorityStats = priorities.map(priority => {
//             const priorityIssues = issues.filter(issue =>
//                 issue.priority.toLowerCase() === priority.toLowerCase()
//             );

//             const resolvedIssues = priorityIssues.filter(issue =>
//                 issue.status.toLowerCase() === 'completed'
//             );

//             const rate = priorityIssues.length > 0 ?
//                 Math.round((resolvedIssues.length / priorityIssues.length) * 100) : 0;

//             return {
//                 label: priority,
//                 rate: rate,
//                 type: priority.toLowerCase(),
//                 context: contexts[priority],
//                 target: `Target: ${targets[priority]}%`,
//                 totalIssues: priorityIssues.length,
//                 resolvedIssues: resolvedIssues.length
//             };
//         }).filter(item => item.totalIssues > 0); // Only show priorities that have issues

//         res.json(priorityStats);
//     });
// });

// In your backend index.js, update the priority-stats endpoint:
app.get("/api/analytics/priority-stats", (req, res) => {
    const filePath = path.join(__dirname, "data", "issues.json");
    fs.readFile(filePath, "utf8", (err, data) => {
        if (err) {
            return res.status(500).json({ error: "Error reading issues.json" });
        }
        const issues = JSON.parse(data);

        const priorities = ['Critical', 'High', 'Medium', 'Low'];
        const targets = { 'Critical': 95, 'High': 90, 'Medium': 85, 'Low': 80 };

        const priorityStats = priorities.map(priority => {
            const priorityIssues = issues.filter(issue =>
                issue.priority.toLowerCase() === priority.toLowerCase()
            );

            const resolvedIssues = priorityIssues.filter(issue =>
                issue.status.toLowerCase() === 'completed'
            );

            const rate = priorityIssues.length > 0 ?
                Math.round((resolvedIssues.length / priorityIssues.length) * 100) : 0;

            return {
                label: priority,
                rate: rate, // This should be the actual percentage, not always 100
                type: priority.toLowerCase(),
                context: `${priority} priority issues`,
                target: `${targets[priority]}%`,
                totalIssues: priorityIssues.length,
                resolvedIssues: resolvedIssues.length
            };
        }).filter(item => item.totalIssues > 0);

        res.json(priorityStats);
    });
});


// Monthly trends endpoint
app.get("/api/analytics/monthly-trends", (req, res) => {
    const filePath = path.join(__dirname, "data", "issues.json");
    fs.readFile(filePath, "utf8", (err, data) => {
        if (err) {
            return res.status(500).json({ error: "Error reading issues.json" });
        }
        const issues = JSON.parse(data);

        const months = [
            "Jan", "Feb", "Mar", "Apr", "May", "Jun",
            "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
        ];

        const monthlyReports = months.map((month, idx) => {
            const monthIssues = issues.filter(
                (issue) => new Date(issue.reportedDate).getMonth() === idx
            );
            const resolved = monthIssues.filter(
                (i) => i.status.toLowerCase() === "completed"
            ).length;

            return monthIssues.length > 0 ? {
                month,
                total: monthIssues.length,
                resolved
            } : null;
        }).filter(Boolean);

        res.json(monthlyReports);
    });
});

// Department statistics endpoint
app.get("/api/analytics/department-stats", (req, res) => {
    const filePath = path.join(__dirname, "data", "issues.json");
    fs.readFile(filePath, "utf8", (err, data) => {
        if (err) {
            return res.status(500).json({ error: "Error reading issues.json" });
        }
        const issues = JSON.parse(data);

        const deptNames = [...new Set(issues.map((i) => i.department))];
        const deptData = deptNames.map((dept) => {
            const deptIssues = issues.filter((i) => i.department === dept);
            const resolvedCount = deptIssues.filter((i) => i.status.toLowerCase() === "completed").length;
            const avgResponseTime = deptIssues.length
                ? (deptIssues.reduce((sum, i) => {
                    if (i.status.toLowerCase() === "completed") return sum + 1.5;
                    if (i.status.toLowerCase() === "in progress") return sum + 2.5;
                    return sum + 3.5;
                }, 0) / deptIssues.length).toFixed(1)
                : 0;
            const sla = Math.max(60, Math.min(100, 100 - avgResponseTime * 5));

            return {
                department: dept,
                count: deptIssues.length,
                resolved: resolvedCount,
                resolutionRate: deptIssues.length > 0 ? ((resolvedCount / deptIssues.length) * 100).toFixed(1) : 0,
                avgResponseTime: parseFloat(avgResponseTime),
                sla: Math.round(sla)
            };
        });

        res.json(deptData);
    });
});

// Add these endpoints to your existing server.js file

app.use(express.json()); // Add this middleware for handling JSON requests

// Update/Create escalation endpoint
app.put("/api/escalations/:id", (req, res) => {
    const escalationId = req.params.id;
    const escalationsPath = path.join(__dirname, "data", "escalations.json");

    fs.readFile(escalationsPath, "utf8", (err, data) => {
        if (err) {
            return res.status(500).json({ error: "Error reading escalations.json" });
        }

        let escalations = JSON.parse(data);
        const escalationIndex = escalations.findIndex(e => e.id === escalationId);

        if (escalationIndex !== -1) {
            // Update existing escalation
            escalations[escalationIndex] = { ...escalations[escalationIndex], ...req.body };
        } else {
            // Create new escalation
            escalations.push({ id: escalationId, ...req.body });
        }

        fs.writeFile(escalationsPath, JSON.stringify(escalations, null, 2), (writeErr) => {
            if (writeErr) {
                return res.status(500).json({ error: "Error writing escalations.json" });
            }
            res.json({ message: "Escalation updated successfully", escalation: escalations[escalationIndex] || req.body });
        });
    });
});

// SLA Tracking endpoint - comprehensive SLA metrics
app.get("/api/sla/metrics", (req, res) => {
    const filePath = path.join(__dirname, "data", "issues.json");
    fs.readFile(filePath, "utf8", (err, data) => {
        if (err) {
            return res.status(500).json({ error: "Error reading issues.json" });
        }

        const issues = JSON.parse(data);
        const now = Date.now();

        // Define SLA targets (in hours)
        const slaTargets = {
            'Critical': 4,   // 4 hours
            'High': 24,      // 24 hours  
            'Medium': 72,    // 72 hours
            'Low': 168       // 168 hours (7 days)
        };

        // Calculate SLA metrics
        let totalIssues = issues.length;
        let slaBreaches = 0;
        let withinSLA = 0;
        let departmentMetrics = {};
        let priorityMetrics = {};

        issues.forEach(issue => {
            const reportedTime = new Date(issue.reportedDate).getTime();
            const hoursOpen = (now - reportedTime) / (1000 * 60 * 60);
            const slaTarget = slaTargets[issue.priority] || 72;
            const isCompleted = issue.status.toLowerCase() === 'completed';
            const isBreach = !isCompleted && hoursOpen > slaTarget;

            // Overall metrics
            if (isBreach) {
                slaBreaches++;
            } else {
                withinSLA++;
            }

            // Department metrics
            if (!departmentMetrics[issue.department]) {
                departmentMetrics[issue.department] = {
                    total: 0,
                    withinSLA: 0,
                    breaches: 0,
                    resolved: 0
                };
            }

            departmentMetrics[issue.department].total++;
            if (isBreach) {
                departmentMetrics[issue.department].breaches++;
            } else {
                departmentMetrics[issue.department].withinSLA++;
            }
            if (isCompleted) {
                departmentMetrics[issue.department].resolved++;
            }

            // Priority metrics
            if (!priorityMetrics[issue.priority]) {
                priorityMetrics[issue.priority] = {
                    total: 0,
                    withinSLA: 0,
                    breaches: 0,
                    target: slaTarget,
                    resolved: 0
                };
            }

            priorityMetrics[issue.priority].total++;
            if (isBreach) {
                priorityMetrics[issue.priority].breaches++;
            } else {
                priorityMetrics[issue.priority].withinSLA++;
            }
            if (isCompleted) {
                priorityMetrics[issue.priority].resolved++;
            }
        });

        // Calculate percentages for departments
        const departmentData = Object.entries(departmentMetrics).map(([dept, metrics]) => ({
            department: dept,
            total: metrics.total,
            withinSLA: metrics.withinSLA,
            breaches: metrics.breaches,
            resolved: metrics.resolved,
            slaPercentage: Math.round((metrics.withinSLA / metrics.total) * 100),
            resolutionRate: Math.round((metrics.resolved / metrics.total) * 100)
        })).sort((a, b) => b.slaPercentage - a.slaPercentage);

        // Calculate percentages for priorities
        const priorityData = Object.entries(priorityMetrics).map(([priority, metrics]) => ({
            priority: priority,
            total: metrics.total,
            withinSLA: metrics.withinSLA,
            breaches: metrics.breaches,
            resolved: metrics.resolved,
            target: metrics.target,
            slaPercentage: Math.round((metrics.withinSLA / metrics.total) * 100),
            resolutionRate: Math.round((metrics.resolved / metrics.total) * 100)
        }));

        const overallSLA = Math.round((withinSLA / totalIssues) * 100);

        res.json({
            overall: {
                totalIssues,
                withinSLA,
                slaBreaches,
                overallSLA
            },
            departments: departmentData,
            priorities: priorityData,
            targets: slaTargets
        });
    });
});

// SLA Breach Details endpoint
app.get("/api/sla/breaches", (req, res) => {
    const filePath = path.join(__dirname, "data", "issues.json");
    fs.readFile(filePath, "utf8", (err, data) => {
        if (err) {
            return res.status(500).json({ error: "Error reading issues.json" });
        }

        const issues = JSON.parse(data);
        const now = Date.now();

        const slaTargets = {
            'Critical': 4,
            'High': 24,
            'Medium': 72,
            'Low': 168
        };

        const breaches = issues
            .filter(issue => {
                const reportedTime = new Date(issue.reportedDate).getTime();
                const hoursOpen = (now - reportedTime) / (1000 * 60 * 60);
                const slaTarget = slaTargets[issue.priority] || 72;
                const isCompleted = issue.status.toLowerCase() === 'completed';
                return !isCompleted && hoursOpen > slaTarget;
            })
            .map(issue => {
                const reportedTime = new Date(issue.reportedDate).getTime();
                const hoursOpen = (now - reportedTime) / (1000 * 60 * 60);
                const slaTarget = slaTargets[issue.priority] || 72;
                const overdueDays = Math.floor((hoursOpen - slaTarget) / 24);

                return {
                    ...issue,
                    hoursOpen: Math.floor(hoursOpen),
                    slaTarget,
                    overdueDays,
                    breachSeverity: overdueDays > 7 ? 'Severe' : overdueDays > 3 ? 'Major' : 'Minor'
                };
            })
            .sort((a, b) => b.overdueDays - a.overdueDays);

        res.json(breaches);
    });
});

// Add this route to your existing server.js file, after the other app.get() routes

// Endpoint to serve reports.json (fake reports data)
app.get("/reports.json", (req, res) => {
    const filePath = path.join(__dirname, "data", "reports.json");
    fs.readFile(filePath, "utf8", (err, data) => {
        if (err) {
            return res.status(500).json({ error: "Error reading reports.json" });
        }
        res.json(JSON.parse(data));
    });
});

// app.use('/api/images', express.static(path.join(__dirname, 'data', 'images')));

// // Serve voice recordings
// // Add this to your backend index.js
// app.use('/api/voice', (req, res, next) => {
//     res.header('Access-Control-Allow-Origin', '*');
//     res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
//     next();
// }, express.static(path.join(__dirname, 'data', 'voice')));

// Serve static images with proper headers

app.use('/api/images', (req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
    res.header('Cache-Control', 'public, max-age=86400'); // Cache for 1 day
    next();
}, express.static(path.join(__dirname, 'data', 'images')));

// Serve voice recordings with proper headers
app.use('/api/voice', (req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
    res.header('Cache-Control', 'public, max-age=86400');
    next();
}, express.static(path.join(__dirname, 'data', 'voice')));

// Test endpoint to check if images directory exists
app.get('/api/test-images', (req, res) => {
    const imagesDir = path.join(__dirname, 'data', 'images');
    const voiceDir = path.join(__dirname, 'data', 'voice');

    try {
        const imageFiles = fs.existsSync(imagesDir) ? fs.readdirSync(imagesDir) : [];
        const voiceFiles = fs.existsSync(voiceDir) ? fs.readdirSync(voiceDir) : [];

        res.json({
            imagesDirectory: imagesDir,
            voiceDirectory: voiceDir,
            imageFilesFound: imageFiles,
            voiceFilesFound: voiceFiles,
            imagesDirExists: fs.existsSync(imagesDir),
            voiceDirExists: fs.existsSync(voiceDir)
        });
    } catch (error) {
        res.status(500).json({
            error: error.message,
            imagesDirectory: imagesDir,
            voiceDirectory: voiceDir
        });
    }
});


// API endpoint to serve reports.json
app.get("/api/reports", (req, res) => {
    const filePath = path.join(__dirname, "data", "reports.json");
    fs.readFile(filePath, "utf8", (err, data) => {
        if (err) {
            return res.status(500).json({ error: "Error reading reports.json" });
        }
        res.json(JSON.parse(data));
    });
});

// Fake reports statistics endpoint
app.get("/api/fake-reports/stats", (req, res) => {
    const filePath = path.join(__dirname, "data", "reports.json");
    fs.readFile(filePath, "utf8", (err, data) => {
        if (err) {
            return res.status(500).json({ error: "Error reading reports.json" });
        }

        const reports = JSON.parse(data);
        const total = reports.length;
        const confirmed = reports.filter(r => r.status === 'confirmed fake').length;
        const underReview = reports.filter(r => r.status === 'under review').length;
        const detectionRate = total > 0 ? Math.round(((confirmed + underReview) / total) * 100) : 0;

        // Type breakdown
        const typeStats = {};
        reports.forEach(report => {
            typeStats[report.type] = (typeStats[report.type] || 0) + 1;
        });

        // Monthly trend (simplified for demo)
        const monthlyTrend = [
            { month: 'Jan', detected: 0 },
            { month: 'Feb', detected: 2 },
            { month: 'Mar', detected: 3 }
        ];

        res.json({
            overview: {
                totalDetected: total,
                confirmedFake: confirmed,
                underReview: underReview,
                detectionRate: detectionRate
            },
            typeBreakdown: typeStats,
            monthlyTrend: monthlyTrend
        });
    });
});

// Individual fake report details endpoint
app.get("/api/fake-reports/:id", (req, res) => {
    const reportId = req.params.id;
    const filePath = path.join(__dirname, "data", "reports.json");

    fs.readFile(filePath, "utf8", (err, data) => {
        if (err) {
            return res.status(500).json({ error: "Error reading reports.json" });
        }

        const reports = JSON.parse(data);
        const report = reports.find(r => r.id === reportId);

        if (!report) {
            return res.status(404).json({ error: "Report not found" });
        }

        res.json(report);
    });
});


// Update issue by ID
app.put("/api/issues/:id", (req, res) => {
    const issueId = parseInt(req.params.id);
    const filePath = path.join(__dirname, "data", "issues.json");

    fs.readFile(filePath, "utf8", (err, data) => {
        if (err) {
            return res.status(500).json({ error: "Error reading issues.json" });
        }

        let issues = JSON.parse(data);
        const issueIndex = issues.findIndex(i => i.id === issueId);

        if (issueIndex === -1) {
            return res.status(404).json({ error: "Issue not found" });
        }

        // Update the issue with new fields
        issues[issueIndex] = { ...issues[issueIndex], ...req.body };

        fs.writeFile(filePath, JSON.stringify(issues, null, 2), (writeErr) => {
            if (writeErr) {
                return res.status(500).json({ error: "Error writing issues.json" });
            }
            res.json({ message: "Issue updated successfully", issue: issues[issueIndex] });
        });
    });
});

// Add this endpoint to your server.js file to handle predictive maintenance data
app.get("/api/predictive-maintenance", (req, res) => {
    const filePath = path.join(__dirname, "data", "predictive.json");
    fs.readFile(filePath, "utf8", (err, data) => {
        if (err) {
            console.error("Error reading predictive.json:", err);
            return res.status(500).json({ error: "Error reading predictive.json" });
        }

        try {
            const predictiveData = JSON.parse(data);

            // Transform the data to match what the frontend expects
            const transformedData = predictiveData.map(item => ({
                id: item.id,
                asset: item.asset,
                category: item.category,
                location: item.location,
                lastMaintenance: item.lastMaintenance,
                predictedFailure: item.predictedFailure,
                risk: item.risk,
                frequencyWeeks: item.frequencyWeeks,
                duration: item.duration,
                assignedDept: item.assignedDept || null,
                maintenanceStart: item.maintenanceStart || null,
                maintenanceEnd: item.maintenanceEnd || null,
                status: item.status || 'unassigned'
            }));

            res.json({
                details: transformedData,
                summary: {
                    total: transformedData.length,
                    assigned: transformedData.filter(item => item.assignedDept).length,
                    highRisk: transformedData.filter(item => item.risk === 'high').length
                }
            });
        } catch (parseErr) {
            console.error("Error parsing predictive.json:", parseErr);
            res.status(500).json({ error: "Invalid predictive.json format" });
        }
    });
});

// Update the existing PUT endpoint to properly handle the assignment
app.put("/api/predictive-maintenance/:id", (req, res) => {
    const itemId = parseInt(req.params.id);
    const filePath = path.join(__dirname, "data", "predictive.json");

    fs.readFile(filePath, "utf8", (err, data) => {
        if (err) {
            console.error("Error reading predictive.json:", err);
            return res.status(500).json({ error: "Error reading predictive.json" });
        }

        try {
            let predictiveData = JSON.parse(data);
            const itemIndex = predictiveData.findIndex(item => item.id === itemId);

            if (itemIndex === -1) {
                return res.status(404).json({ error: "Predictive maintenance item not found" });
            }

            // Update the item with new assignment data
            predictiveData[itemIndex] = {
                ...predictiveData[itemIndex],
                assignedDept: req.body.assignedDept,
                maintenanceStart: req.body.maintenanceStart,
                maintenanceEnd: req.body.maintenanceEnd,
                status: req.body.status || 'assigned',
                assignedAt: new Date().toISOString()
            };

            // Write back to file
            fs.writeFile(filePath, JSON.stringify(predictiveData, null, 2), (writeErr) => {
                if (writeErr) {
                    console.error("Error writing predictive.json:", writeErr);
                    return res.status(500).json({ error: "Error writing predictive.json" });
                }

                console.log(`Successfully updated predictive maintenance item ${itemId}:`, {
                    assignedDept: req.body.assignedDept,
                    maintenanceStart: req.body.maintenanceStart,
                    maintenanceEnd: req.body.maintenanceEnd
                });

                res.json({
                    message: "Predictive maintenance assignment updated successfully",
                    item: predictiveData[itemIndex]
                });
            });
        } catch (parseErr) {
            console.error("Error parsing predictive.json:", parseErr);
            res.status(500).json({ error: "Invalid predictive.json format" });
        }
    });
});


const PORT = 5000;
app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));