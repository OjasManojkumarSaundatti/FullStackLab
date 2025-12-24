import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true, 
        unique: true, 
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true, 
        trim: true,
        lowercase: true
    },
    passwordHash: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ['user', 'admin'],
        default: 'user'
    },
    resetPasswordToken: String, 
    resetPasswordExpires: Date, 
    lastLogin: {
        type: Date,
        default: Date.now
    },
    settings: {
        theme: {
            type: String,
            default: 'light'
        },
        notifications: {
            type: Boolean,
            default: true
        },
        currency: { // Added currency support
            type: String,
            default: 'USD'
        }
    }
}, { timestamps: true });

const User = mongoose.model('User', userSchema);
export default User;