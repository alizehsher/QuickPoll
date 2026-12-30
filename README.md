# QuickPoll – Online Polling System

## 🌐 Live Demo

**Frontend:**  
https://quick-poll-sbjc.vercel.app/

**Backend:**  
https://quick-poll-sigma.vercel.app/

**GitHub Repository:**  
https://github.com/alizehsher/QuickPoll

## 🎥 Demo Video

Watch the complete QuickPoll demonstration (2:05):

[**Watch QuickPoll Demo**](https://drive.google.com/file/d/1aeXz5ja16XIlUX_RZoklS0afB6iCxc7r/view?usp=sharing)

## 📌 About the Project

QuickPoll is a web-based polling application that allows users to create polls, share them with others, cast votes, and view results in real time.

The main goal of QuickPoll is to provide a simple, interactive, and user-friendly platform for collecting opinions without requiring participants to create an account.

Poll creators can manage their polls through a private Secret Admin Link, while participants can access public polls and vote without signing up.

## ✨ Features

### User Authentication
- User Registration and Login
- Secure Password Hashing
- JWT-Based Authentication

### Demo Credentials

- Email: alizeh123+test@gmail.com
- Password: Available upon request.

### Poll Management
- Create and Manage Polls
- Add 2–10 Poll Options
- Optional Poll Expiration Date and Time
- Close Poll Functionality
- Delete Poll Functionality
- Private Secret Admin Link for Poll Management

### Voting System
- Public Poll Viewing Without Login
- Anonymous Voting Without Registration
- Single-Choice Voting
- Multiple-Selection Voting
- Duplicate Vote Prevention
- Closed Poll Voting Restrictions
- Expired Poll Voting Restrictions

### How Voting Works

1. Users can open public poll links without creating an account or logging in.
2. Each anonymous voter is identified using a browser-based voter token.
3. For single-choice polls, voters can select one option per poll.
4. For multiple-selection polls, voters can select multiple options and submit them together.
5. Duplicate votes are prevented using database-level unique constraints.
6. Poll results update in real time using Server-Sent Events (SSE).
7. Voting is disabled when a poll is closed or its expiration time has passed.
8. Poll creators can manage their polls through their private Secret Admin Link.

### Results and Sharing
- Real-Time Poll Results Using Server-Sent Events (SSE)
- QR Code Poll Sharing
- Public Poll Links
- Trending Polls

### User Interface
- Responsive User Interface
- Desktop and Mobile Support
- Interactive Dashboard

## 🖥️ Screenshots

### Desktop Dashboard

![QuickPoll Desktop Dashboard](docs/screenshots/desktop_screenshot.JPG)

### Mobile Screenshot 1

![QuickPoll Mobile Screenshot 1](docs/screenshots/s1.jpeg)

### Mobile Screenshot 2

![QuickPoll Mobile Screenshot 2](docs/screenshots/s2.jpeg)

### Mobile Screenshot 3

![QuickPoll Mobile Screenshot 3](docs/screenshots/s3.jpeg)

## 🛠️ Technologies Used

### Frontend
- React.js
- Vite
- JavaScript
- CSS

### Backend
- Node.js
- Express.js
- REST API
- JWT Authentication
- bcryptjs

### Database
- PostgreSQL
- Neon Database

### Development Tools
- Visual Studio Code
- pgAdmin
- Git
- GitHub
- Vercel

## 🗄️ Database Structure

QuickPoll uses four main PostgreSQL database tables:

1. **Users:** Stores registered user account details.
2. **Polls:** Stores poll questions, settings, ownership, and expiration information.
3. **Poll Options:** Stores the available options for each poll.
4. **Votes:** Stores submitted votes and their relationships with polls and options.

### Entity Relationship Diagram (ERD)

![QuickPoll ERD](docs/QuickPoll_ERD.png)

The editable pgAdmin ERD project is available in the `docs` folder as `QuickPoll_ERD.pgerd`.

### Database Schema SQL

The PostgreSQL database schema, including table definitions and database constraints, is available here:

[**View Database Schema (database_schema.sql)**](docs/database_schema.sql)

### Duplicate Vote Prevention

QuickPoll uses database-level unique constraints to help prevent duplicate voting.

Anonymous voters are identified using a voter token. Database constraints enforce the voting rules for single-choice and multiple-selection polls.

## 🔐 Security

- Passwords are hashed before being stored.
- JWT authentication protects account-related routes.
- Public poll viewing and voting do not require registration.
- Secret Admin Links allow poll creators to manage their polls.
- Admin tokens are kept separate from public poll information.
- Database credentials and secret keys are stored in environment variables.
- Sensitive environment files are excluded from GitHub.
- Database constraints help prevent duplicate votes.
- Poll management operations require valid admin authorization.

**Important:** Secret Admin Links should be kept private because anyone possessing a valid link may be able to manage the associated poll.

## 📁 Project Structure

```text
QuickPoll/
│
├── backend/
│   ├── routes/
│   ├── middleware/
│   ├── utils/
│   ├── db.js
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── index.html
│   ├── vercel.json
│   └── package.json
│
├── docs/
│   ├── QuickPoll_ERD.png
│   ├── QuickPoll_ERD.pgerd
│   ├── database_schema.sql
│   └── screenshots/
│       ├── desktop s.JPG
│       ├── s1.jpeg
│       ├── s2.jpeg
│       └── s3.jpeg
│
├── API.md
├── .gitignore
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/alizehsher/QuickPoll.git
cd QuickPoll
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder and configure your own PostgreSQL database connection string, JWT secret, and other required environment variables.

Start the backend server:

```bash
node server.js
```

The local backend runs on:

`http://localhost:5000`

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

### 4. Open the Application

Open the local URL provided by Vite, usually:

`http://localhost:5173`

## 🚀 Deployment

QuickPoll is deployed using Vercel.

- **Frontend:** https://quick-poll-sbjc.vercel.app/
- **Backend:** https://quick-poll-sigma.vercel.app/

The deployed backend uses environment variables for database connectivity and authentication.

The frontend includes Vercel rewrite configuration to support direct navigation to application routes.

## 📄 API Documentation

Detailed API documentation is available in:

[**View API Documentation (API.md)**](API.md)

## 🔮 Future Improvements

- Email Verification
- Advanced Poll Analytics
- User Profile Management
- Anonymous Comments
- CSV Export
- Additional Poll Customization

## 📝 Conclusion

QuickPoll is an interactive online polling system that combines frontend development, backend programming, database management, authentication, and real-time communication.

It provides users with a convenient way to create polls, collect anonymous votes, share polls, prevent duplicate voting, and view live results.

The application demonstrates the integration of modern web technologies to develop a practical and responsive polling platform.