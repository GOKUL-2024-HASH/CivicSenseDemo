// FakeReports.js

import React, { useEffect, useState } from "react";
import "./FakeReports.css";
import { NotebookPenIcon, ImageIcon, MapPin, SearchIcon, UserIcon, EyeIcon, AlertTriangleIcon } from "lucide-react"

const FakeReports = () => {
  const [reports, setReports] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);

  useEffect(() => {
    fetch("http://localhost:5000/api/reports")
      .then((res) => res.json())
      .then((data) => {
        const fakeReports = data.filter(
          (r) =>
            r.status?.toLowerCase() === "confirmed fake" ||
            r.status?.toLowerCase() === "under review"
        );
        const sortedReports = fakeReports.sort((a, b) => {
          return new Date(b.detectedDate) - new Date(a.detectedDate);
        });

        setReports(sortedReports);
      })
      .catch((err) => console.error("Error fetching reports:", err));
  }, []);


  const confidenceColor = (conf) => {
    if (!conf) return "#ccc";
    const value = parseInt(conf);
    if (value >= 90) return "#e74c3c"; // red
    if (value >= 70) return "#f1c40f"; // yellow
    return "#2ecc71"; // green
  };

  const getValueClass = (value, type) => {
    if (type === 'suspicious') {
      return value?.toLowerCase() === 'yes' ? 'negative' : 'positive';
    }
    if (type === 'aiGenerated') {
      return value?.toLowerCase() === 'yes' ? 'negative' : 'positive';
    }
    if (type === 'duplicateFound') {
      return value?.toLowerCase() === 'yes' ? 'negative' : 'positive';
    }
    return '';
  };

  const formatActionTaken = (action) => {
    const actions = action.split('. ');
    return actions.map((act, index) => {
      if (act.toLowerCase().includes('removed') || act.toLowerCase().includes('flagged')) {
        return <span key={index} className="action-badge removed">{act}</span>;
      }
      if (act.toLowerCase().includes('contacted') || act.toLowerCase().includes('clarification')) {
        return <span key={index} className="action-badge contacted">{act}</span>;
      }
      if (act.toLowerCase().includes('suspended')) {
        return <span key={index} className="action-badge suspended">{act}</span>;
      }
      return <span key={index} className="action-badge">{act}</span>;
    });
  };

  // Function to extract ward/locality information from location string
  const extractLocationDetails = (location) => {
    if (!location) return { area: 'N/A', ward: 'N/A' };

    // Split location by comma to get different parts
    const parts = location.split(',').map(part => part.trim());

    // Look for ward information
    const wardPart = parts.find(part =>
      part.toLowerCase().includes('ward') ||
      part.toLowerCase().includes('block') ||
      part.toLowerCase().includes('sector')
    );

    // Extract main area (usually the first part or the part with specific area names)
    const areaPart = parts.find(part =>
      !part.toLowerCase().includes('ward') &&
      !part.toLowerCase().includes('block') &&
      !part.toLowerCase().includes('sector') &&
      part.length > 3
    ) || parts[0];

    // Extract city/district (usually the last part)
    const cityPart = parts.length > 1 ? parts[parts.length - 1] : '';

    return {
      area: areaPart || 'N/A',
      ward: wardPart || 'Not specified',
      city: cityPart || 'N/A'
    };
  };

  return (
    <div className="fake-reports-container">
      {/* Left Panel */}
      <div className="reports-list">
        <h2>Fake Reports</h2>
        {reports.length === 0 ? (
          <p>No fake reports found.</p>
        ) : (
          reports.map((report) => (
            <div
              key={report.id}
              className={`report-item ${selectedReport?.id === report.id ? "active" : ""}`}
              onClick={() => setSelectedReport(report)}
            >
              <h3>{report.title}</h3>
              <div className="report-pills">
                <span className={`pill status ${report.status.replace(" ", "-")}`}>
                  {report.status}
                </span>
                <span className="pill type">{report.type}</span>
                <span
                  className="pill confidence"
                  style={{ background: confidenceColor(report.confidenceLevel) }}
                >
                  {report.confidenceLevel}
                </span>
              </div>
              <p className="report-summary">
                {report.location} | Detected: {report.detectedDate} | Reporter: {report.reporter}
              </p>
              <div className="view-details">View Details</div>
            </div>
          ))
        )}
      </div>

      {/* Right Panel */}
      <div className="report-details">
        {selectedReport ? (
          <>
            {/* Report Info Header */}
            <div className="report-info-header">
              <h2><NotebookPenIcon /> Report Info</h2>
              <div className="report-info-grid">
                <div className="info-item">
                  <div className="label">Issue ID</div>
                  <div className="value">{selectedReport.id}</div>
                </div>
                <div className="info-item">
                  <div className="label">Type</div>
                  <div className="value">{selectedReport.type}</div>
                </div>
                <div className="info-item">
                  <div className="label">Status</div>
                  <div className="value">{selectedReport.status}</div>
                </div>
                <div className="info-item">
                  <div className="label">Confidence</div>
                  <div className="value">{selectedReport.confidenceLevel}</div>
                </div>
                <div className="info-item">
                  <div className="label">Location</div>
                  <div className="value">{selectedReport.location}</div>
                </div>
                <div className="info-item">
                  <div className="label">Date</div>
                  <div className="value">{selectedReport.detectedDate}</div>
                </div>
                <div className="info-item">
                  <div className="label">Reporter</div>
                  <div className="value">{selectedReport.reporter}</div>
                </div>
                <div className="info-item">
                  <div className="label">GPS</div>
                  <div className="value">{selectedReport.gpsCoords}</div>
                </div>
                <div className="info-item">
                  <div className="label">Size</div>
                  <div className="value">{selectedReport.imageMeta?.size || 'N/A'}</div>
                </div>
                <div className="info-item">
                  <div className="label">Resolution</div>
                  <div className="value">{selectedReport.imageMeta?.resolution || 'N/A'}</div>
                </div>
                <div className="info-item">
                  <div className="label">Format</div>
                  <div className="value">{selectedReport.imageMeta?.format || 'N/A'}</div>
                </div>
              </div>
            </div>

            {/* Image Analysis */}
            <div className="detail-section image-analysis-section">
              <h3><ImageIcon /> Image Analysis</h3>
              <div className="detail-grid">
                <div className="image-placeholder">
                  {selectedReport.imageUrl ? (
                    <img
                      src={selectedReport.imageUrl}
                      alt="Report evidence"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '12px' }}
                    />
                  ) : (
                    'Image Placeholder'
                  )}
                </div>
                <div className="analysis-details">
                  <div className="detail-item">
                    <div className="label">AI Generated</div>
                    <div className={`value ${getValueClass(selectedReport.analysis.aiGenerated, 'aiGenerated')}`}>
                      {selectedReport.analysis.aiGenerated}
                    </div>
                  </div>
                  <div className="detail-item">
                    <div className="label">Indicators</div>
                    <div className="indicators-list">
                      {selectedReport.analysis.indicators.map((indicator, index) => (
                        <div key={index} className="indicator-item">{indicator}</div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Location Verification */}
            <div className="detail-section">
              <h3> <MapPin /> Location Verification</h3>
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="label">Reported Location</div>
                  <div className="value">{selectedReport.location}</div>
                </div>
                <div className="detail-item">
                  <div className="label">Area/Locality</div>
                  <div className="value">{extractLocationDetails(selectedReport.location).area}</div>
                </div>
                <div className="detail-item">
                  <div className="label">Ward/Block</div>
                  <div className="value">{extractLocationDetails(selectedReport.location).ward}</div>
                </div>
                <div className="detail-item">
                  <div className="label">City/District</div>
                  <div className="value">{extractLocationDetails(selectedReport.location).city}</div>
                </div>
                <div className="detail-item">
                  <div className="label">GPS Coordinates</div>
                  <div className="value">{selectedReport.gpsCoords}</div>
                </div>
                <div className="detail-item">
                  <div className="label">Image Metadata</div>
                  <div className="value">
                    {selectedReport.imageMeta
                      ? `Size: ${selectedReport.imageMeta.size}, Resolution: ${selectedReport.imageMeta.resolution}, Format: ${selectedReport.imageMeta.format}`
                      : "No GPS data in metadata"
                    }
                  </div>
                </div>
                <div className="detail-item">
                  <div className="label">Location Mismatch</div>
                  <div className="value warning">{selectedReport.analysis.mismatch || "Unknown difference"}</div>
                </div>
              </div>
            </div>

            {/* Duplicate Detection */}
            <div className="detail-section">
              <h3><SearchIcon /> Duplicate Detection</h3>
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="label">Duplicate Found</div>
                  <div className={`value ${getValueClass(selectedReport.analysis.duplicateDetection.found, 'duplicateFound')}`}>
                    {selectedReport.analysis.duplicateDetection.found}
                  </div>
                </div>
                <div className="detail-item">
                  <div className="label">Original Source</div>
                  <div className="value">{selectedReport.analysis.duplicateDetection.source || "N/A"}</div>
                </div>
              </div>
            </div>

            {/* User Profile */}
            <div className={`detail-section user-profile-section ${selectedReport.userProfile.suspiciousActivity === "Yes" ? "suspicious" : ""}`}>
              <h3><UserIcon /> User Profile</h3>
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="label">Account Age</div>
                  <div className="value">{selectedReport.userProfile.accountAge}</div>
                </div>
                <div className="detail-item">
                  <div className="label">Previous Reports</div>
                  <div className="value">{selectedReport.userProfile.previousReports}</div>
                </div>
                <div className="detail-item">
                  <div className="label">Suspicious Activity</div>
                  <div className={`value ${getValueClass(selectedReport.userProfile.suspiciousActivity, 'suspicious')}`}>
                    {selectedReport.userProfile.suspiciousActivity}
                  </div>
                </div>
              </div>
            </div>

            {/* Investigation Results */}
            <div className="detail-section">
              <h3><EyeIcon /> Investigation Results</h3>
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="label">Investigator</div>
                  <div className="value">{selectedReport.investigation.investigator}</div>
                </div>
                <div className="detail-item">
                  <div className="label">Team</div>
                  <div className="value">{selectedReport.investigation.team}</div>
                </div>
                <div className="detail-item">
                  <div className="label">Investigation Date</div>
                  <div className="value">{selectedReport.investigation.date}</div>
                </div>
                <div className="detail-item">
                  <div className="label">Conclusion</div>
                  <div className="value">{selectedReport.investigation.conclusion}</div>
                </div>
                <div className="detail-item">
                  <div className="label"><AlertTriangleIcon /> Action Taken</div>
                  <div className="value">
                    {formatActionTaken(selectedReport.investigation.actionTaken)}
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="no-selection">
            <p>📋 Select a report to view details</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default FakeReports;