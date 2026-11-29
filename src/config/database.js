const mongoose = require('mongoose');
require('dotenv').config();

const connectDB = async () => {
    if (!process.env.MONGO_URI) {
        throw new Error('MONGO_URI is not defined. Add it to your .env file.');
    }
    await mongoose.connect(process.env.MONGO_URI);
};
module.exports = connectDB;  
