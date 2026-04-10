const express = require("express");
const fetch = require("node-fetch");
const fs = require("fs");
const jwt = require("jsonwebtoken");

const app = express();
app.use(express.json());

// 🔑 JSON file load
const serviceAccount = require("./serviceAccountKey.json");

function getAccessToken() {
    const token = jwt.sign(
        {
            iss: serviceAccount.client_email,
            scope: "https://www.googleapis.com/auth/firebase.messaging",
            aud: "https://oauth2.googleapis.com/token",
            exp: Math.floor(Date.now() / 1000) + 3600,
            iat: Math.floor(Date.now() / 1000)
        },
        serviceAccount.private_key,
        { algorithm: "RS256" }
    );

    return fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${token}`
    })
        .then(res => res.json())
        .then(data => data.access_token);
}

app.post("/send", async (req, res) => {
    try {
        const { title, message, topic } = req.body;

        const accessToken = await getAccessToken();

        const response = await fetch(
            `https://fcm.googleapis.com/v1/projects/${serviceAccount.project_id}/messages:send`,
            {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${accessToken}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    message: {
                        topic: topic || "all",
                        notification: {
                            title: title,
                            body: message
                        }
                    }
                })
            }
        );

        const data = await response.json();
        res.send(data);

    } catch (err) {
        res.send({ error: err.message });
    }
});

app.listen(10000, () => {
    console.log("Server running");
});