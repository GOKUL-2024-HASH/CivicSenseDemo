// Escalation.js

import React, { useState, useEffect } from "react";
import {
  FiAlertTriangle,
  FiCheckCircle,
  FiClock,
  FiUser,
  FiLayers,
  FiInfo,
  FiArrowUp,
  FiMapPin,
  FiCalendar,
  FiActivity,
  FiTarget,
  FiTrendingUp,
  FiTrendingDown,
  FiBarChart2,
  FiChevronDown
} from "react-icons/fi";
import "./Escalation.css";

function Escalation() {
  const [activeTab, setActiveTab] = useState("escalation");
  const [activeSlaView, setActiveSlaView] = useState("departments"); // departments, priorities, breaches
  const [escalations, setEscalations] = useState([]);
  const [stats, setStats] = useState({});
  const [slaMetrics, setSlaMetrics] = useState(null);
  const [slaBreaches, setSlaBreaches] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch escalations and stats from backend
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [escalationsRes, statsRes, slaMetricsRes, slaBreachesRes] = await Promise.all([
          fetch("http://localhost:5000/api/escalations"),
          fetch("http://localhost:5000/api/escalations/stats"),
          fetch("http://localhost:5000/api/sla/metrics"),
          fetch("http://localhost:5000/api/sla/breaches")
        ]);

        const [escalationsData, statsData, slaMetricsData, slaBreachesData] = await Promise.all([
          escalationsRes.json(),
          statsRes.json(),
          slaMetricsRes.json(),
          slaBreachesRes.json()
        ]);

        setEscalations(escalationsData);
        setStats(statsData);
        setSlaMetrics(slaMetricsData);
        setSlaBreaches(slaBreachesData);
        setLoading(false);
      } catch (err) {
        console.error("Error fetching data:", err);
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString() + ", " + date.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const getIconForAction = (iconType) => {
    switch (iconType) {
      case 'report': return <FiAlertTriangle className="timeline-icon" />;
      case 'assign': return <FiUser className="timeline-icon" />;
      case 'escalate': return <FiArrowUp className="timeline-icon" />;
      case 'deploy': case 'dispatch': return <FiActivity className="timeline-icon" />;
      case 'resolve': return <FiCheckCircle className="timeline-icon" />;
      default: return <FiInfo className="timeline-icon" />;
    }
  };

  const getSLAStatusColor = (percentage) => {
    if (percentage >= 95) return 'sla-excellent';
    if (percentage >= 85) return 'sla-good';
    if (percentage >= 70) return 'sla-warning';
    return 'sla-critical';
  };

  const getBreachSeverityColor = (severity) => {
    switch (severity) {
      case 'Severe': return 'breach-severe';
      case 'Major': return 'breach-major';
      case 'Minor': return 'breach-minor';
      default: return 'breach-minor';
    }
  };

  const getSectionTitle = () => {
    switch (activeSlaView) {
      case 'departments': return 'Department SLA Performance';
      case 'priorities': return 'Priority-wise SLA Performance';
      case 'breaches': return `Current SLA Breaches (${slaBreaches?.length || 0})`;
      default: return 'Department SLA Performance';
    }
  };

  if (loading) return <div className="loading">Loading escalation data...</div>;

  return (
    <div className="escalation-page">
      <h1>Escalation & SLA Tracking</h1>

      {/* Tab Navigation */}
      <div className="tab-header">
        <button
          className={activeTab === "escalation" ? "active" : ""}
          onClick={() => setActiveTab("escalation")}
        >
          <FiArrowUp className="tab-icon" />
          Escalation History
        </button>
        <button
          className={activeTab === "sla" ? "active" : ""}
          onClick={() => setActiveTab("sla")}
        >
          <FiClock className="tab-icon" />
          SLA Tracking
        </button>
      </div>

      {/* Escalation History Tab */}
      {activeTab === "escalation" && (
        <div className="escalation-history-tab">
          {/* Stats Cards */}
          <div className="summary-cards">
            <div className="stat-card escalation-card">
              <div className="stat-content">
                <FiArrowUp className="stat-icon escalation-icon" />
                <div className="stat-text">
                  <h3>Active Escalations</h3>
                  <p className="stat-number danger">{stats.activeEscalations || 0}</p>
                </div>
              </div>
            </div>
            <div className="stat-card resolved-card">
              <div className="stat-content">
                <FiCheckCircle className="stat-icon resolved-icon" />
                <div className="stat-text">
                  <h3>Resolved This Month</h3>
                  <p className="stat-number success">{stats.resolvedThisMonth || 0}</p>
                </div>
              </div>
            </div>
            <div className="stat-card time-card">
              <div className="stat-content">
                <FiClock className="stat-icon time-icon" />
                <div className="stat-text">
                  <h3>Avg Resolution Time</h3>
                  <p className="stat-number">{stats.avgResolutionTime || "N/A"}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Escalation Details */}
          <div className="escalation-details-container">
            {escalations.map((escalation) => (
              <div className="escalation-detail-card" key={escalation.id}>
                <div className="escalation-header">
                  <div className="escalation-title-section">
                    <h3>{escalation.title}</h3>
                    <p className="issue-id">Issue ID: {escalation.id}</p>
                  </div>
                  <div className="escalation-badges">
                    <span className={`badge ${escalation.severity.toLowerCase()}`}>
                      {escalation.severity}
                    </span>
                    <span className={`badge ${escalation.status.toLowerCase()}`}>
                      {escalation.status}
                    </span>
                  </div>
                </div>

                <div className="escalation-info">
                  <div className="department-transfer">
                    <p>
                      <FiLayers className="info-icon" />
                      <strong>Department Transfer</strong>
                    </p>
                    <div className="transfer-flow">
                      <span className="dept-from">{escalation.department}</span>
                      <FiArrowUp className="transfer-arrow" />
                      <span className="dept-to">{escalation.transferredTo}</span>
                    </div>
                  </div>

                  <div className="escalation-meta">
                    <div className="meta-row">
                      <div className="meta-item">
                        <FiUser className="info-icon" />
                        <span><strong>Escalated:</strong> By {escalation.escalatedBy} on {new Date(escalation.escalatedDate).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="meta-row">
                      <div className="meta-item">
                        <FiInfo className="info-icon" />
                        <span><strong>Reason for Escalation</strong></span>
                      </div>
                    </div>
                    <p className="escalation-reason">{escalation.reason}</p>
                  </div>
                </div>

                <div className="escalation-timeline-section">
                  <h4>Escalation Timeline</h4>
                  <div className="timeline">
                    {escalation.timeline && escalation.timeline.map((event, index) => (
                      <div className="timeline-item" key={index}>
                        <div className="timeline-marker">
                          {getIconForAction(event.icon)}
                        </div>
                        <div className="timeline-content">
                          <div className="timeline-header">
                            <span className="timeline-action">{event.action}</span>
                            <span className="timeline-time">{formatTimestamp(event.timestamp)}</span>
                          </div>
                          <span className="timeline-department">{event.department}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SLA Tracking Tab */}
      {activeTab === "sla" && slaMetrics && (
        <div className="sla-tracking-tab sla-tracking">
          {/* Overall SLA Stats */}
          <div className="sla-overview">
            <div className="sla-summary-cards">
              <div className="sla-card">
                <div className="sla-card-content">
                  <FiTarget className="sla-icon sla-target-icon" />
                  <div className="sla-text">
                    <h3>Overall SLA</h3>
                    <p className={`sla-number ${getSLAStatusColor(slaMetrics.overall.overallSLA)}`}>
                      {slaMetrics.overall.overallSLA}%
                    </p>
                  </div>
                </div>
              </div>
              <div className="sla-card">
                <div className="sla-card-content">
                  <FiCheckCircle className="sla-icon sla-within-icon" />
                  <div className="sla-text">
                    <h3>Within SLA</h3>
                    <p className="sla-number success">{slaMetrics.overall.withinSLA}</p>
                  </div>
                </div>
              </div>
              <div className="sla-card">
                <div className="sla-card-content">
                  <FiAlertTriangle className="sla-icon sla-breach-icon" />
                  <div className="sla-text">
                    <h3>SLA Breaches</h3>
                    <p className="sla-number danger">{slaMetrics.overall.slaBreaches}</p>
                  </div>
                </div>
              </div>
              <div className="sla-card">
                <div className="sla-card-content">
                  <FiBarChart2 className="sla-icon sla-total-icon" />
                  <div className="sla-text">
                    <h3>Total Issues</h3>
                    <p className="sla-number">{slaMetrics.overall.totalIssues}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Section Header with Dropdown Filter */}
            <div className="sla-section-header">
              <h2>{getSectionTitle()}</h2>
              <div className="sla-filter-dropdown">
                <select
                  value={activeSlaView}
                  onChange={(e) => setActiveSlaView(e.target.value)}
                  className="sla-dropdown"
                >
                  <option value="departments">Department Performance</option>
                  <option value="priorities">Priority Analysis</option>
                  <option value="breaches">SLA Breaches ({slaBreaches?.length || 0})</option>
                </select>
                <FiChevronDown className="dropdown-icon" />
              </div>
            </div>

            {/* Content based on active SLA view */}
            {activeSlaView === "departments" && (
              <div className="sla-section">
                <div className="department-sla-grid">
                  {slaMetrics.departments.map((dept, index) => (
                    <div className="department-sla-card" key={index}>
                      <div className="dept-sla-header">
                        <h3>{dept.department}</h3>
                        <span className={`sla-percentage ${getSLAStatusColor(dept.slaPercentage)}`}>
                          {dept.slaPercentage}%
                        </span>
                      </div>
                      <div className="dept-sla-stats">
                        <div className="stat-item">
                          <span className="stat-label">Total Issues:</span>
                          <span className="stat-value">{dept.total}</span>
                        </div>
                        <div className="stat-item">
                          <span className="stat-label">Within SLA:</span>
                          <span className="stat-value success">{dept.withinSLA}</span>
                        </div>
                        <div className="stat-item">
                          <span className="stat-label">Breaches:</span>
                          <span className="stat-value danger">{dept.breaches}</span>
                        </div>
                        <div className="stat-item">
                          <span className="stat-label">Resolution Rate:</span>
                          <span className="stat-value">{dept.resolutionRate}%</span>
                        </div>
                      </div>
                      <div className="sla-progress-bar">
                        <div
                          className={`sla-progress-fill ${getSLAStatusColor(dept.slaPercentage)}`}
                          style={{ width: `${dept.slaPercentage}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeSlaView === "priorities" && (
              <div className="sla-section">
                <div className="priority-sla-grid">
                  {slaMetrics.priorities.map((priority, index) => (
                    <div className="priority-sla-card" key={index}>
                      <div className="priority-header">
                        <span className={`priority-badge ${priority.priority.toLowerCase()}`}>
                          {priority.priority}
                        </span>
                        <span className="sla-target">Target: {priority.target}h</span>
                      </div>
                      <div className="priority-metrics">
                        <div className="metric-row">
                          <span>SLA Compliance:</span>
                          <span className={`metric-value ${getSLAStatusColor(priority.slaPercentage)}`}>
                            {priority.slaPercentage}%
                          </span>
                        </div>
                        <div className="metric-row">
                          <span>Total Issues:</span>
                          <span className="metric-value">{priority.total}</span>
                        </div>
                        <div className="metric-row">
                          <span>Breaches:</span>
                          <span className="metric-value danger">{priority.breaches}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeSlaView === "breaches" && slaBreaches && slaBreaches.length > 0 && (
              <div className="sla-section">
                <div className="breach-cards">
                  {slaBreaches.slice(0, 10).map((breach, index) => (
                    <div className="breach-card" key={breach.id}>
                      <div className="breach-header">
                        <div className="breach-title-section">
                          <h4>{breach.title}</h4>
                          <p className="breach-location">
                            <FiMapPin className="location-icon" />
                            {breach.location}
                          </p>
                        </div>
                        <div className="breach-badges">
                          <span className={`badge ${breach.priority.toLowerCase()}`}>
                            {breach.priority}
                          </span>
                          <span className={`breach-severity ${getBreachSeverityColor(breach.breachSeverity)}`}>
                            {breach.breachSeverity}
                          </span>
                        </div>
                      </div>
                      <div className="breach-details">
                        <div className="breach-timing">
                          <div className="timing-item">
                            <FiClock className="timing-icon" />
                            <span>Open for: {Math.floor(breach.hoursOpen / 24)}d {breach.hoursOpen % 24}h</span>
                          </div>
                          <div className="timing-item">
                            <FiTarget className="timing-icon" />
                            <span>Target: {breach.slaTarget}h</span>
                          </div>
                          <div className="timing-item overdue">
                            <FiTrendingUp className="timing-icon" />
                            <span>Overdue: {breach.overdueDays} days</span>
                          </div>
                        </div>
                        <div className="breach-meta">
                          <span>Department: <strong>{breach.department}</strong></span>
                          <span>Assigned to: <strong>{breach.assignedTo}</strong></span>
                          <span>Population Affected: <strong>{breach.populationAffected}</strong></span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {slaBreaches.length > 10 && (
                  <div className="breach-summary">
                    <p>Showing 10 of {slaBreaches.length} total SLA breaches</p>
                  </div>
                )}
              </div>
            )}

            {activeSlaView === "breaches" && (!slaBreaches || slaBreaches.length === 0) && (
              <div className="sla-section">
                <div className="no-breaches">
                  <FiCheckCircle className="no-breach-icon" />
                  <h3>No SLA Breaches</h3>
                  <p>All issues are currently within SLA targets.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SLA Tab Loading/Error State */}
      {activeTab === "sla" && !slaMetrics && (
        <div className="sla-tracking-tab">
          <div className="sla-message">
            <FiInfo className="info-icon" />
            <p>Loading SLA tracking data...</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default Escalation;