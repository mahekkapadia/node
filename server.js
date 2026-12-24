const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const dotenv = require("dotenv");

const Faculty = require("./models/Faculty");
const Attendance = require("./models/Attendance");
const auth = require("./middleware/auth");

dotenv.config();

const app = express();

app.use(express.json());


// Faculty Registration API

app.post("/register", async (req, res) => {

    try {

        if (!process.env.SETUP_KEY ||
            req.headers["x-setup-key"] !== process.env.SETUP_KEY) {

            return res.status(403).json({
                message: "Access denied"
            });

        }

        const { name, email, password } = req.body;

        if (!name || !email || !password) {

            return res.status(400).json({
                message: "All fields are required"
            });

        }

        const existingFaculty = await Faculty.findOne({
            email: email
        });

        if (existingFaculty) {

            return res.status(400).json({
                message: "Faculty already exists"
            });

        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const faculty = new Faculty({

            name: name,
            email: email,
            password: hashedPassword

        });

        await faculty.save();

        res.status(201).json({
            message: "Faculty Registered Successfully"
        });

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});


// Faculty Login API

app.post("/login", async (req, res) => {

    try {

        const { email, password } = req.body;

        if (!email || !password) {

            return res.status(400).json({
                message: "Email and password required"
            });

        }

        const faculty = await Faculty.findOne({
            email: email
        });

        if (!faculty) {

            return res.status(404).json({
                message: "Faculty not found"
            });

        }

        const isMatch = await bcrypt.compare(
            password,
            faculty.password
        );

        if (!isMatch) {

            return res.status(401).json({
                message: "Invalid Password"
            });

        }

        const token = jwt.sign(
            { id: faculty._id },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );

        res.status(200).json({

            message: "Login Successful",
            token: token

        });

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});


// Function to Get Today's Date

function getTodayDate() {

    return new Date().toLocaleDateString("en-CA", {
        timeZone: "Asia/Kolkata"
    });

}


// Mark Attendance API

app.post("/attendance", auth, async (req, res) => {

    try {

        const {
            employeeId,
            employeeName,
            status
        } = req.body;

        const date = getTodayDate();

        const attendance = new Attendance({

            employeeId: employeeId,
            employeeName: employeeName,
            date: date,
            status: status,
            faculty: req.faculty.id

        });

        await attendance.save();

        res.status(201).json({

            message: "Attendance Marked Successfully",
            attendance: attendance

        });

    } catch (error) {

        if (error.code === 11000) {

            return res.status(400).json({
                message: "Attendance already marked"
            });

        }

        res.status(500).json({
            message: error.message
        });

    }

});


// Get Today's Attendance API

app.get("/attendance/today", auth, async (req, res) => {

    try {

        const today = getTodayDate();

        const attendance = await Attendance.find({

            date: today,
            faculty: req.faculty.id

        });

        res.status(200).json({

            message: "Today's Attendance",
            attendance: attendance

        });

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});


// Date-Based Attendance API

app.get("/attendance/date/:date", auth, async (req, res) => {

    try {

        const date = req.params.date;

        const attendance = await Attendance.find({

            date: date,
            faculty: req.faculty.id

        });

        res.status(200).json({

            message: "Attendance by Date",
            attendance: attendance

        });

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});


// MongoDB Connection and Start Server

const PORT = process.env.PORT || 5000;

console.log("Connecting to MongoDB...");

mongoose.connect(process.env.MONGO_URI, {

    serverSelectionTimeoutMS: 10000

})
.then(() => {

    console.log("MongoDB Connected Successfully");

    app.listen(PORT, () => {

        console.log("Server running on port " + PORT);

    });

})
.catch((error) => {

    console.log("Database Error:", error.message);

});