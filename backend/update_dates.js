const fs = require('fs');
const path = require('path');

const issuesPath = path.join(__dirname, 'data', 'issues.json');

try {
    const data = fs.readFileSync(issuesPath, 'utf8');
    let issues = JSON.parse(data);

    const jan2026 = new Date('2026-01-01T00:00:00.000Z');

    issues = issues.map((issue, index) => {
        // Distribute dates across Jan 2026
        // Use index to vary the day slightly, wrapping around 25 days
        const dayOffset = (index % 25) + 1; 
        const newDate = new Date(jan2026);
        newDate.setDate(dayOffset);

        const isoDate = newDate.toISOString();
        const localDateString = newDate.toLocaleDateString('en-US'); // MM/DD/YYYY format often used like "1/14/2026"

        let updatedIssue = { ...issue };

        // Update reportedDate
        updatedIssue.reportedDate = isoDate;
        
        // Update date field (often formatted MM/DD/YYYY or similar)
        updatedIssue.date = `${newDate.getMonth() + 1}/${newDate.getDate()}/${newDate.getFullYear()}`;

        // Update assignedDate if it exists and is not "Not Assigned"
        if (updatedIssue.assignedDate && updatedIssue.assignedDate !== "Not Assigned") {
             const assigned = new Date(newDate);
             assigned.setDate(assigned.getDate() + 1); // Assigned 1 day later
             updatedIssue.assignedDate = assigned.toISOString().split('T')[0]; // YYYY-MM-DD
        }

        // Update deadline if it exists
        if (updatedIssue.deadline) {
             const deadline = new Date(newDate);
             deadline.setDate(deadline.getDate() + 7); // Deadline 7 days later
             updatedIssue.deadline = deadline.toISOString();
        }

        // Update estimatedCompletion if it looks like a date
        if (updatedIssue.estimatedCompletion && updatedIssue.estimatedCompletion.match(/^\d{4}-\d{2}-\d{2}$/)) {
             const est = new Date(newDate);
             est.setDate(est.getDate() + 5); 
             updatedIssue.estimatedCompletion = est.toISOString().split('T')[0];
        }

        return updatedIssue;
    });

    fs.writeFileSync(issuesPath, JSON.stringify(issues, null, 2));
    console.log(`Successfully updated ${issues.length} issues to January 2026.`);

} catch (err) {
    console.error("Error updating issues:", err);
}
