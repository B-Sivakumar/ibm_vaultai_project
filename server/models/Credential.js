import mongoose from 'mongoose';

const credentialSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    website: { type: String, required: true },
    username: { type: String, required: true },
    password: { type: String, required: true }, 
    category: { type: String, default: 'Uncategorized' } 
}, { timestamps: true });

// This export line is critical for .find() and .save() to work
export default mongoose.model('Credential', credentialSchema);