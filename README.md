MSLR Online Referendum System

This Web App based projects implements
 1. An application portal for Voters and the EC (Task 1)
 2. A RESTful Data API (Task 2)

To run this project, firstly install dependencies, npm install. Start the server by using the terminal 'cd backend' followed by 'node server.js'. The server will run at http://localhost:3000 

To view the webpage, go to http://localhost:3000/register.html

The SQL was altered so that bcrypt characters can be extended, and voting storage, open/closed referendums & SCC logic

Task 1 Contains the following features
 - 2 User Roles (Voter and EC)
 - Login and Logout functionality
 - Register using a valid SCC & web cam QR use (based on the spec)
 - Viewing open referendums & Casting a vote 
 - Create and editing referendums (only for EC login)
 - View live voting results using charts

User passwords are securely hashed using bcrypt

Task 2 REST endpoints were implemented and were tested user browser commands such as http://localhost:3000/mslr/referendums?status=open


