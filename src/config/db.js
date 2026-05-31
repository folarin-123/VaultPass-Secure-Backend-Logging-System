const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URL);
        console.log(' MongoDB Connected Successfully!');
    } catch (error) {
        console.error('Error Connecting to MongoDB!:', error.message);
        process.exit(1);
    }
};

module.exports = connectDB;
