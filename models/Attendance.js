const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema({

    employeeId: {
        type: String,
        required: true
    },

    employeeName: {
        type: String,
        required: true
    },

    date: {
        type: String,
        required: true
    },

    status: {
        type: String,
        enum: ["Present", "Absent"],
        required: true
    },

    faculty: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Faculty",
        required: true
    }

});

attendanceSchema.index(
    { employeeId: 1, date: 1 },
    { unique: true }
);

module.exports = mongoose.model("Attendance", attendanceSchema);