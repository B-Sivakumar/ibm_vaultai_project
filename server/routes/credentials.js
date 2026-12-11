import express from 'express';
import bcrypt from 'bcrypt'; // Added to verify master password
import User from '../models/User.js'; // Added to fetch user details
import Credential from '../models/Credential.js';
import { verifyToken } from '../middleware/authMiddleware.js';
import { encrypt, decrypt } from '../utils/encryption.js';
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();
const router = express.Router();

// Hybrid AI Engine (Unchanged)
function getFallbackCategory(website) {
    const url = website.toLowerCase();
    if (url.includes('amazon') || url.includes('flipkart') || url.includes('myntra')) return 'Shopping';
    if (url.includes('netflix') || url.includes('spotify') || url.includes('prime')) return 'Entertainment';
    if (url.includes('hdfc') || url.includes('sbi') || url.includes('pay')) return 'Finance';
    if (url.includes('instagram') || url.includes('facebook') || url.includes('linkedin')) return 'Social';
    if (url.includes('github') || url.includes('aws') || url.includes('vercel')) return 'Work';
    if (url.includes('edu') || url.includes('canvas') || url.includes('skct')) return 'Education';
    return 'Other'; 
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function getCategory(website) {
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-pro" });
        const prompt = `Categorize this website: ${website}. Reply with ONLY ONE WORD from this exact list: Shopping, Entertainment, Finance, Social, Education, Work, Other. No punctuation.`;
        const result = await model.generateContent(prompt);
        const category = result.response.text().trim();
        if (category.length > 15) throw new Error("AI returned invalid format");
        return category;
    } catch (error) {
        return getFallbackCategory(website);
    }
}

// 1. Route: Add New Credential
router.post('/add', verifyToken, async (req, res) => {
    try {
        const { website, username, password } = req.body;
        const category = await getCategory(website);
        const encryptedPassword = encrypt(password);
        
        const newCredential = new Credential({
            userId: req.user.userId, website, username, password: encryptedPassword, category
        });

        await newCredential.save();
        res.status(201).json({ message: 'Credential secured & categorized!' });
    } catch (error) {
        res.status(500).json({ message: 'Failed to save credential.' });
    }
});

// 2. Route: Fetch All Credentials (NOW SENDS ENCRYPTED DATA)
router.get('/', verifyToken, async (req, res) => {
    try {
        const credentials = await Credential.find({ userId: req.user.userId }).sort({ createdAt: -1 });
        
        // We do NOT decrypt here anymore for maximum security
        const secureCreds = credentials.map(cred => ({
            _id: cred._id,
            website: cred.website,
            username: cred.username,
            password: cred.password, // This is the ugly AES-256 string
            category: cred.category
        }));

        res.status(200).json(secureCreds);
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch vault data.' });
    }
});

// 3. NEW ROUTE: Verify Master Password & Reveal Single Credential
router.post('/reveal/:id', verifyToken, async (req, res) => {
    try {
        const { masterPassword } = req.body;

        // Verify who is asking
        const user = await User.findById(req.user.userId);
        const isMatch = await bcrypt.compare(masterPassword, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Incorrect Master Password.' });
        }

        // Find the requested credential
        const credential = await Credential.findOne({ _id: req.params.id, userId: req.user.userId });
        if (!credential) {
            return res.status(404).json({ message: 'Credential not found.' });
        }

        // Decrypt only this specific password and send it back
        const decryptedPassword = decrypt(credential.password);
        res.status(200).json({ decryptedPassword });

    } catch (error) {
        console.error("Reveal Error:", error);
        res.status(500).json({ message: 'Failed to decrypt credential.' });
    }
});

export default router;