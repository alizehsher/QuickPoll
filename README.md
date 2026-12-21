# QuickPoll – Online Polling System

## Live Demo

**Try QuickPoll here:**  
https://quick-poll-sbjc.vercel.app/

**Backend URL:**  
https://quick-poll-sigma.vercel.app/

## Demo Video

Watch the complete QuickPoll demonstration (2:05):

[**Watch QuickPoll Demo**](https://drive.google.com/file/d/1aeXz5ja16XIlUX_RZoklS0afB6iCxc7r/view?usp=sharing)

## About the Project

QuickPoll is a web-based polling application that allows users to create polls, share them with others, cast votes, and view results in real time.

The main goal of QuickPoll is to provide a simple, interactive, and user-friendly platform for conducting online polls.

## Features

- User Registration and Login
- Secure Password Hashing
- JWT-Based Authentication
- Create and Manage Polls
- Add Multiple Poll Options
- Submit Votes
- Duplicate Vote Prevention
- Real-Time Poll Results
- QR Code Poll Sharing
- Public and Trending Polls
- Close Poll Functionality
- Responsive User Interface

## Technologies Used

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

### Development Tools
- Visual Studio Code
- pgAdmin
- Git
- GitHub

## Database Structure

QuickPoll uses four main database tables:

1. **Users:** Stores user account details.
2. **Polls:** Stores poll questions and settings.
3. **Poll Options:** Stores available options for each poll.
4. **Votes:** Stores submitted votes and their relationships with users and polls.

### Entity Relationship Diagram (ERD)

The following diagram illustrates the database tables, primary keys, foreign keys, and relationships.

![QuickPoll ERD](docs/QuickPoll_ERD.png)

The editable pgAdmin ERD project is also available in the `docs` folder as `QuickPoll_ERD.pgerd`.

**Duplicate Vote Prevention:** A unique constraint on `(user_id, poll_id)` prevents the same registered user from voting more than once in a poll.

## Project Structure

```text
QuickPoll/
│
├── backend/
│   ├── routes/
│   ├── middleware/
│   ├── db.js
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── index.html
│   └── package.json
│
├── docs/
│   ├── QuickPoll_ERD.png
│   └── QuickPoll_ERD.pgerd
│
├── .gitignore
└── README.md
```

## Installation and Setup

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

Create a `.env` file inside the backend folder and configure your own PostgreSQL database credentials and JWT secret.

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

## Deployment

QuickPoll is deployed using Vercel.

- **Frontend:** https://quick-poll-sbjc.vercel.app/
- **Backend:** https://quick-poll-sigma.vercel.app/

The deployed backend uses environment variables for database connectivity and authentication.

## Security

- Passwords are hashed before being stored.
- JWT authentication protects private routes.
- Database credentials and secret keys are stored in environment variables.
- Sensitive environment files are excluded from GitHub.
- Parameterized database queries are used to help prevent SQL injection.

## Future Improvements

- Email Verification
- Advanced Poll Analytics
- User Profile Management
- Additional Poll Customization
- Improved Reporting Features

## Project Repository

[QuickPoll GitHub Repository](https://github.com/alizehsher/QuickPoll)

## Conclusion

QuickPoll is an interactive online polling system that combines frontend development, backend programming, database management, and authentication.

It provides users with an easy way to create polls, collect votes, share polls, and view live results.