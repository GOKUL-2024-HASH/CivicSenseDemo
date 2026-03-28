import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import Analytics from "./pages/Analytics";
import Tasks from "./pages/Tasks";
import Escalation from "./pages/Escalation";
import FakeReports from "./pages/FakeReports";
import Predictivemaintenance from "./pages/Predictivemaintenance"; // ✅ Import it
import "./App.css";

function App() {
  return (
    <Router>
      <div className="app">
        <Sidebar />
        <div className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route path="/escalation" element={<Escalation />} />
            <Route path="/fake-reports" element={<FakeReports />} />
            <Route path="/predictive-maintenance" element={<Predictivemaintenance />} />
            {/* ✅ Gave it a unique path */}
          </Routes>
        </div>
      </div>
    </Router>
  );
}

export default App;
