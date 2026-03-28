# Civic Admin Dashboard

This is a full-stack dashboard application with a React frontend and an Express Node.js backend.

## Prerequisites

Make sure you have [Node.js](https://nodejs.org/) installed on your system.

## How to Run the Project

Follow these steps to get both the frontend and backend running locally:

### 1. Install Dependencies

In the root directory of the project, run the following command. This custom script will automatically install all dependencies for the root, frontend, and backend environments:

```bash
npm run install-all
```

*(Alternatively, you can install them manually by running `npm install` in the root, `backend`, and `frontend` folders separately).*

### 2. Start the Application

Once the dependencies are successfully installed, you can start both the backend and frontend simultaneously with a single command:

```bash
npm start
```
*(You can also use `npm run dev` which runs the same script)*

### 3. Access the Application

- **Frontend:** Open your browser and navigate to [http://localhost:3000](http://localhost:3000) (or [http://localhost:3001](http://localhost:3001) if port 3000 is occupied).
- **Backend API:** The backend server handles the data at [http://localhost:5000](http://localhost:5000).

---

## Project Structure

- `/frontend` - Contains the React user interface code.
- `/backend` - Contains the Express.js server and API routes handling project data.

## Troubleshooting

- **"Something is already running on port 3000" Error:**
  If another application is using port 3000, you have two options:
  1. Press `Y` in the terminal when prompted to switch to a different port.
  2. Create a `.env` file inside the `frontend/` directory containing `PORT=3001` to permanently change the frontend's default port.
