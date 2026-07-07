const express = require("express");
const cors = require("cors");
const crypto = require("crypto");
const db = require("./database/database");

const app = express();

app.use(cors());
app.use(express.json());

const ADMIN_KEY = process.env.ADMIN_KEY;

function generateLicenseKey() {
    const random = crypto.randomBytes(12).toString("hex").toUpperCase();
    return `TS-${random.slice(0,4)}-${random.slice(4,8)}-${random.slice(8,12)}-${random.slice(12,16)}`;
}

function requireAdmin(req, res, next) {
    const auth = req.headers.authorization;

    if (auth !== `Bearer ${ADMIN_KEY}`) {
        return res.status(401).json({
            success: false,
            message: "Unauthorized."
        });
    }

    next();
}

app.get("/", (req, res) => {
    res.send("Tribe Sentinel License Server Online");
});

app.post("/create-license", requireAdmin, (req, res) => {
    const licenseKey = generateLicenseKey();

    db.prepare(`
        INSERT INTO licenses (licenseKey, createdAt)
        VALUES (?, ?)
    `).run(licenseKey, new Date().toISOString());

    res.json({
        success: true,
        licenseKey
    });
});

app.post("/activate", (req, res) => {
    const { licenseKey, machineId } = req.body;

    const license = db.prepare(`
        SELECT * FROM licenses WHERE licenseKey = ?
    `).get(licenseKey);

    if (!license) {
        return res.json({
            success: false,
            message: "License not found."
        });
    }

    if (!license.active) {
        return res.json({
            success: false,
            message: "License disabled."
        });
    }

    if (!license.activated) {
        db.prepare(`
            UPDATE licenses
            SET machineId = ?, activated = 1
            WHERE licenseKey = ?
        `).run(machineId, licenseKey);

        return res.json({
            success: true,
            message: "License activated."
        });
    }

    if (license.machineId === machineId) {
        return res.json({
            success: true,
            message: "License already activated on this PC."
        });
    }

    return res.json({
        success: false,
        message: "License already used on another PC."
    });
});

app.post("/verify", (req, res) => {
    const { licenseKey, machineId } = req.body;

    const license = db.prepare(`
        SELECT * FROM licenses
        WHERE licenseKey = ?
        AND machineId = ?
        AND activated = 1
        AND active = 1
    `).get(licenseKey, machineId);

    if (!license) {
        return res.json({
            success: false
        });
    }

    res.json({
        success: true
    });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`License server running on port ${PORT}`);
});